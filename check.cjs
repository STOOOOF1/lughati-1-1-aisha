// فحص المحتوى والمحرك والحفظ بلا متصفح ولا حزم: node check.cjs
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
process.chdir(__dirname);
const read = file => fs.readFileSync(file, 'utf8');
const {stations, words, Engine, createSave} = vm.runInNewContext(
  ['lessons.js', 'js/engine.js', 'js/save.js'].map(read).join('\n') + '\n;({stations,words,Engine,createSave})');
const plain = value => JSON.parse(JSON.stringify(value));

// ١. المحتوى والأصول
const audio = new Set(['welcome','name','go','guide','goal','next','next2','finish','certificate',
  'ok','great','right','excellent','write','valley']);
const images = new Set(['trophy','star','bear','rose','palm','sun']);
const counts = [8,7,5,7,24,8,4,5,6];
assert.deepEqual(plain(stations.map(s => s.tasks.length)), counts);
for (const station of stations) for (const task of station.tasks) {
  const {answer, choices, sequence, trace} = task;
  assert.ok(task.audio.length);
  if (!trace) assert.ok(task.retry?.length && task.hint, task.text);
  for (const key of [...task.audio, ...(task.retry||[]), ...(task.practice||[]), ...(task.reply||[]), ...(sequence||[])]) audio.add(key);
  if (task.image) images.add(task.image);
  if (task.pictures) for (const key of choices) { assert.ok(words[key]); images.add(key); audio.add(key); }
  if (trace) { assert.ok(task.text); continue; }
  assert.equal(new Set(choices).size, choices.length);
  if (sequence) {
    assert.equal(sequence.length, answer.length);
    assert.equal(answer.join(''), task.text);
    assert.deepEqual([...choices].sort(), [...answer].sort());
  } else assert.ok(choices.includes(answer), task.text);
}
for (const name of audio) assert.ok(fs.statSync('assets/audio/'+name+'.mp3').size > 500, name);
for (const file of fs.readdirSync('assets/audio')) assert.ok(audio.has(file.replace(/\.mp3$/,'')), file);
for (const name of images) assert.ok(fs.statSync('assets/img/'+name+'.svg').size > 200, name);
assert.ok(plain(stations[3].tasks[0].choices).includes('إِ'), 'الهمزة المكسورة');

// قائمة العمل بلا إنترنت مطابقة للملفات، وإلا رفض المتصفح تنزيلها
const offline = JSON.parse(/^const files = (.*);$/m.exec(read('sw.js'))[1]);
for (const [file, [hash]] of Object.entries(offline)) assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('base64'), hash, file + ': شغّل python3 bundle.py');
for (const [, file] of read('index.html').matchAll(/<script src="([^"]+)"/g)) assert.ok(offline[file], file);
for (const name of audio) assert.ok(offline['assets/audio/' + name + '.mp3'], name);
for (const file of ['assets/three.min.js', 'assets/models.js', 'assets/sfx.mp3']) assert.ok(offline[file], file);

// ٢. المحرك: كل إجابة صحيحة وخاطئة
assert.equal(Engine.total, 74);
assert.deepEqual(counts.map((n, i) => Engine.firstOf(i + 1) - Engine.firstOf(i)), counts);
assert.equal(new Set(Engine.tasks.map(t => t.id)).size, 74);
const permutations = list => list.length < 2 ? [list] : list.flatMap((x, i) => permutations(list.filter((_, k) => k !== i)).map(p => [x, ...p]));
let right = 0, wrong = 0, orders = 0;
for (const task of Engine.tasks) {
  const {q} = task;
  if (q.trace) {
    const a = Engine.attempt(task);
    assert.equal(a.submit(null).status, 'locked');
    assert.equal(a.submitTrace(.6499).status, 'short');
    assert.equal(a.solved, false);
    assert.equal(a.submitTrace(.65).status, 'solved');
    assert.equal(a.submitTrace(1).status, 'locked', 'ضغط مزدوج');
  } else if (q.sequence) {
    for (const order of permutations(plain(q.answer))) {
      const a = Engine.attempt(task), results = order.map(x => a.submit(x));
      if (order.join() === q.answer.join()) {
        assert.equal(results.at(-1).status, 'solved');
        results.slice(0, -1).forEach((r, i) => assert.deepEqual(plain(r.audio), [q.sequence[i]]));
        assert.equal(results.at(-1).audio[0], q.sequence.at(-1));
        assert.equal(a.submit(order.at(-1)).status, 'locked');
      } else { assert.ok(results.some(r => r.status === 'wrong')); assert.equal(a.solved, false); orders++; }
    }
  } else {
    for (const choice of q.choices) {
      const a = Engine.attempt(task), result = a.submit(choice);
      if (choice !== q.answer) {
        assert.equal(result.status, 'wrong'); assert.equal(result.hint, q.hint); assert.deepEqual(result.audio, q.retry);
        assert.equal(a.solved, false); wrong++;
      }
      assert.equal(a.submit(q.answer).status, choice === q.answer ? 'locked' : 'solved');
    }
  }
  const shown = Engine.attempt(task).choices;
  if (q.ordered) assert.deepEqual(plain(shown), plain(q.choices));
  assert.deepEqual([...shown].sort(), [...q.choices].sort());
  right++;
}
assert.deepEqual([right, wrong, orders], [74, 157, 6]);

// ٣. تغطية التتبّع
const line = Array.from({length: 100}, (_, i) => ({x: i * 6, y: 0}));
const pen = Engine.coverage(line, 5);
for (let i = 0; i < 64; i++) pen.mark(6 * i, 0);
assert.ok(pen.fraction < .65);
assert.ok(pen.mark(6 * 64, 0) >= .65);
const far = Engine.coverage(line, 25); far.mark(0, 0); assert.equal(far.mark(594, 0), 1, 'وصل العينات المتباعدة');
const lifted = Engine.coverage(line, 5); lifted.mark(0, 0); lifted.lift(); assert.ok(lifted.mark(594, 0) < .1, 'رفع القلم لا يصل الخط');

// ٤. الحفظ والمهاجرة
function memory(initial = {}) {
  const map = new Map(Object.entries(initial).map(([k, v]) => [k, JSON.stringify(v)]));
  return {map, getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v)};
}
const settings = {quality: 2, muted: true, voiceLevel: 40, natureLevel: 0};
for (const [stage, index, done] of [[0,0,0],[0,5,5],[4,13,40],[8,5,73],[9,0,74]]) {
  const box = memory({'lughati-progress': {name: 'سارة', stage, index, ...settings}}), before = box.map.get('lughati-progress');
  const save = createSave(() => box);
  assert.equal(save.data.done, done);
  if (done < 74) assert.deepEqual(plain(Engine.locate(done)), {stage, index});
  assert.equal(save.data.name, 'سارة');
  for (const key in settings) assert.equal(save.data[key], settings[key], key);
  assert.equal(box.map.get('lughati-progress'), before, 'الحفظ القديم لا يتغير');
  assert.equal(createSave(() => box).data.done, done);
}
{
  const box = memory(), save = createSave(() => box);
  assert.equal(save.complete(Engine.tasks[1]), false, 'لا يُقفز نشاط');
  assert.equal(save.complete(Engine.tasks[0]), true);
  assert.equal(save.complete(Engine.tasks[0]), false, 'لا يُحفظ مرتين');
  assert.equal(createSave(() => box).data.done, 1);
  for (const task of Engine.tasks.slice(1)) assert.ok(save.complete(task));
  assert.equal(save.data.done, 74); assert.deepEqual(plain(save.data.words), [], 'الإكمال بلا مقتنيات');
  save.reset('نورة'); assert.equal(createSave(() => box).data.name, 'نورة'); assert.equal(save.data.done, 0);
}
for (const broken of [() => { throw new Error('blocked'); }, () => ({getItem: () => null, setItem() { throw new Error('full'); }}), () => ({getItem: () => '{bad', setItem() {}})]) {
  let warnings = 0; const save = createSave(broken, () => warnings++);
  save.complete(Engine.tasks[0]); save.complete(Engine.tasks[1]);
  assert.equal(save.data.done, 2, 'اللعب يستمر'); assert.ok(warnings <= 1);
}

// ٥. كل ملف تذكره الصفحة موجود، وكل مؤثر مستعمل معرّف
const html = read('index.html');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
for (const file of scripts) assert.ok(fs.existsSync(file), file);
for (const file of fs.readdirSync('js', {recursive: true}).filter(f => f.endsWith('.js'))) assert.ok(scripts.includes('js/' + file.replaceAll('\\', '/')), file + ' غير مستخدم');
console.log(`74 activities (${right} right paths, ${wrong} wrong choices, ${orders} wrong orders), ${audio.size-1} voice clips, one ambient loop and ${images.size} illustrations checked.`);
