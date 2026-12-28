// لقطات التوثيق: قبل الإجابة وبعدها لكل منطقة. node tests/screens.cjs [zones=1,2] [size=1366x768] [out=docs/screens] [url=]
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const opt = Object.fromEntries(process.argv.slice(2).map(a => a.split(/=(.*)/s))), zones = (opt.zones || '1,2,3,4,5,6,7,8,9').split(',').map(Number), [w, h] = (opt.size || '1366x768').split('x').map(Number), out = opt.out || path.join(__dirname, '../docs/screens'), url = opt.url || 'http://localhost:8100/index.html';
const first = [0, 8, 15, 20, 27, 51, 59, 63, 68], count = [8, 7, 5, 7, 24, 8, 4, 5, 6]; fs.mkdirSync(out, {recursive: true});
(async () => { const b = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  for (const z of zones) for (const when of ['before', 'after']) { const n = first[z - 1] + (when === 'after' ? count[z - 1] : 0), p = await (await b.newContext({viewport: {width: w, height: h}, deviceScaleFactor: +(opt.scale || 1)})).newPage();
    await p.addInitScript(done => localStorage.setItem('lughati-progress-v2', JSON.stringify({v: 2, name: 'سارة', done, intro: true, letters: {}, words: [], quills: [], wear: {}, quality: 2})), Math.min(n, 73)); await p.goto(url); await p.click('#play'); await p.waitForFunction(() => window.lughati?.state().zone !== undefined && lughati.state().mode === 'free', null, {timeout: 40000});
    if (when === 'before') { await p.evaluate(() => lughati.goTo()); await p.waitForFunction(() => lughati.state().task, null, {timeout: 60000}); await p.waitForTimeout(4000); }
    else { if (n === 74) await p.evaluate(() => save.write({done: 74})); await p.evaluate(i => lughati.enter(i), z - 1); await p.waitForTimeout(6000); }
    await p.screenshot({path: `${out}/${z}-${when}-${w}.jpg`, type: 'jpeg', quality: 82}); await p.context().close(); }
  await b.close(); })();
