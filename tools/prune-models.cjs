// يحذف من assets/models.js كل نموذج لا يذكر اسمَه أي ملف في js/. node tools/prune-models.cjs
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), file = path.join(root, 'assets/models.js'), text = fs.readFileSync(file, 'utf8');
global.window = {}; eval(text); const {index, data} = window.lughatiModels, bytes = Buffer.from(data, 'base64');
const code = fs.readdirSync(path.join(root, 'js'), {recursive: true}).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(root, 'js', f), 'utf8')).join('\n');
const offsets = Object.values(index).map(v => v[0]).sort((a, b) => a - b), end = o => offsets.find(x => x > o) ?? bytes.length, keep = {}, parts = []; let at = 0, gone = [];
for (const [name, v] of Object.entries(index)) { if (!new RegExp(`['"\`]${name}['"\`]`).test(code)) { gone.push(name); continue; } const part = bytes.subarray(v[0], end(v[0])); keep[name] = [at, ...v.slice(1)]; parts.push(part); at += part.length; }
const head = text.slice(0, text.indexOf('window.lughatiModels')); fs.writeFileSync(file, head + 'window.lughatiModels=' + JSON.stringify({index: keep, data: Buffer.concat(parts).toString('base64')}) + ';\n');
console.log('حُذف', gone.length, gone.join(' '), '\nبقي', Object.keys(keep).length, Math.round(fs.statSync(file).size / 1024) + 'KB');
