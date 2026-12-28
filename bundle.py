"""يجمع اللعبة كلها في ملف HTML واحد يعمل بالنقر عليه بلا إنترنت."""
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
import json, re, sys

root = Path(__file__).resolve().parent
types = {'.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png'}
lazy = ['assets/three.min.js', 'assets/models.js']  # يحمّلها js/game.js عند الحاجة في نسخة الخادم

def read(path):
    return (root / path).read_text(encoding='utf8')

def script(path):
    return '<script>' + read(path).replace('</script', r'<\/script') + '\n</script>'

def bundle(output):
    html = read('index.html')
    html = re.sub(r'<link rel="(?:manifest|apple-touch-icon)"[^>]*>', '', html)  # للتثبيت من الموقع فقط
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: '<style>' + read(m[1]) + '</style>', html)
    assets, inline = {}, {}
    for path in sorted((root / 'assets').rglob('*')):
        if path.suffix in types:
            name = path.relative_to(root).as_posix()
            data = 'data:' + types[path.suffix] + ';base64,' + b64encode(path.read_bytes()).decode('ascii')
            if name in html: inline[name] = data
            if path.suffix != '.woff2': assets[name] = data
    for name, data in inline.items():
        html = html.replace(name, data)
    first = '<script>window.embeddedAssets=' + json.dumps(assets) + ';</script>\n' + ''.join(script(f) + '\n' for f in lazy)
    licenses = '\n'.join(p.read_text(encoding='utf8') for p in sorted((root / 'assets/licenses').glob('*.txt')))
    html = html.replace('</head>', '<script type="text/plain" id="licenses">' + licenses + '</script></head>')
    sources = re.findall(r'<script src="([^"]+)"></script>', html)
    for i, file in enumerate(sources):
        html = html.replace('<script src="' + file + '"></script>', (first if i == 0 else '') + script(file))
    # لا يبقى في الصفحة طلب لملف خارجي (الروابط التي يضغطها المستخدم ليست طلبات)
    left = re.findall(r'(?:src|href)="(?!data:|#)([^"]+)"|url\(["\']?(?!data:|#)([^)"\']+)', re.sub(r'<script[^>]*>.*?</script>|<a [^>]*>', '', html, flags=re.S))
    if left: sys.exit('لم يُضمَّن: ' + str(left[:5]))
    # كل اسم مورد يذكره الكود يجب أن يكون مضمّنًا
    for file in sources:
        for name in re.findall(r"""['"`](assets/[\w./-]+\.(?:mp3|svg|webp|png))['"`]""", read(file)):
            if name not in assets: sys.exit(file + ': ' + name)
    output.write_text(html, encoding='utf8')
    print(output.name, round(output.stat().st_size / 1e6, 1), 'MB')

def offline():
    """قائمة الملفات التي يحفظها sw.js على الجهاز، ببصماتها وأحجامها."""
    page = read('index.html')
    names = ['index.html'] + re.findall(r'(?:src|href)="(?!data:|#|https?:)([^"]+)"', page)
    names += [p.relative_to(root).as_posix() for p in sorted((root / 'assets').rglob('*')) if p.is_file() and 'licenses' not in p.parts]
    names += ['assets/licenses/credits.txt', 'app/icon-192.png', 'app/icon-512.png']
    names = list(dict.fromkeys(names))
    def replace(path, pattern, text):
        new, n = re.subn(pattern, lambda m: text, read(path), count=1, flags=re.M)
        assert n == 1, path
        (root / path).write_text(new, encoding='utf8')
    total = round(sum((root / n).stat().st_size for n in names) / 1e6, 1)
    replace('js/app.js', r'const size = [\d.]+, fileSize = [\d.]+;', f"const size = {total}, fileSize = {round((root / 'Lughati.html').stat().st_size / 1e6, 1)};")
    files = {n: [b64encode(sha256((root / n).read_bytes()).digest()).decode(), (root / n).stat().st_size] for n in names}
    replace('sw.js', r'^const files = .*;$', 'const files = ' + json.dumps(files, ensure_ascii=False, separators=(',', ':')) + ';')
    print('sw.js', len(files), 'files', total, 'MB')

if __name__ == '__main__':
    bundle(Path(sys.argv[1] if len(sys.argv) > 1 else root / 'Lughati.html'))
    if len(sys.argv) < 2: offline()
