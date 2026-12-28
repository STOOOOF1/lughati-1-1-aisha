"""Export a standalone version that can be opened directly from disk."""
from base64 import b64encode
from pathlib import Path
import json
import sys

root = Path(__file__).resolve().parent
types = {'.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp'}

def read(path):
    return (root / path).read_text(encoding='utf8')

def bundle(output):
    html = read('index.html').replace('<link rel="stylesheet" href="style.css">', '<style>'+read('style.css')+'</style>')
    assets = {}
    for path in sorted((root/'assets').rglob('*')):
        if path.suffix not in types:
            continue
        name = path.relative_to(root).as_posix()
        data = 'data:'+types[path.suffix]+';base64,'+b64encode(path.read_bytes()).decode('ascii')
        if name in html:
            html = html.replace(name, data)
        if path.suffix in {'.mp3', '.svg'}:
            assets[name] = data
    licenses = '\n'.join(p.read_text() for p in sorted((root/'assets/licenses').glob('*.txt')))
    code = 'window.embeddedAssets='+json.dumps(assets)+';\n'+read('assets/three.min.js')
    html = html.replace('</head>', '<script type="text/plain" id="licenses">'+licenses+'</script></head>')
    for file in ['lessons.js','world.js','sound.js','game.js']:
        source = (code+'\n;' if file=='lessons.js' else '') + read(file)
        html = html.replace('<script src="'+file+'"></script>','<script>'+source.replace('</script',r'<\/script')+'</script>')
    output.write_text(html,encoding='utf8')

if __name__=='__main__':
    bundle(Path(sys.argv[1] if len(sys.argv)>1 else 'Lughati.html'))
