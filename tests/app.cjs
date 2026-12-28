// التطبيق المثبّت: التحميل، واللعب والخادم مقطوع، واستئناف المنقطع، والتحديث، وزر التحميل لكل جهاز. node tests/app.cjs [shots=dir] [base=/]
const {chromium} = require('playwright'), assert = require('assert/strict'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const opt = Object.fromEntries(process.argv.slice(2).map(a => a.split('='))), root = path.resolve(__dirname, '..'), base = opt.base || '/lughati-1-1-aisha/';
const types = {html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', mp3: 'audio/mpeg', woff2: 'font/woff2', webmanifest: 'application/manifest+json', txt: 'text/plain'};
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'], sleep = ms => new Promise(r => setTimeout(r, ms));
async function serve() { // خادم يمكن قطعه وتبديل ملفاته، من مسار فرعي كالموقع
  const s = {log: [], down: false, swap: {}, limit: Infinity};
  s.server = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'), name = decodeURIComponent(u.pathname.slice(base.length)) || 'index.html'; s.log.push(name + u.search);
    if (s.down || u.search.startsWith('?v') && s.limit-- <= 0) return q.socket.destroy();
    const body = s.swap[name] ?? (fs.existsSync(path.join(root, name)) ? fs.readFileSync(path.join(root, name)) : null); if (body === null) { r.writeHead(404); return r.end(); }
    r.writeHead(200, {'Content-Type': types[name.split('.').pop()] || 'text/plain'}); r.end(body); });
  await new Promise(r => s.server.listen(0, r)); s.url = `http://localhost:${s.server.address().port}${base}?app`; return s;
}
const ready = p => p.waitForSelector('#getting .done', {timeout: 40000});
const tests = {
  async بلا_إنترنت() {
    const s = await serve(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lughati-')), c = await chromium.launchPersistentContext(dir, {args, viewport: {width: 844, height: 390}}), p = await c.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message)); await p.goto(s.url);
    const cdp = await c.newCDPSession(p), m = await cdp.send('Page.getAppManifest'), inst = await cdp.send('Page.getInstallabilityErrors'); assert.deepEqual(m.errors, []); assert.deepEqual(inst.installabilityErrors, []);
    assert.equal(s.log.filter(x => x.includes('?v=')).length, 0, 'لا تحميل قبل ضغط الزر');
    await p.click('#get'); await ready(p); await p.click('#close'); await p.fill('#player', 'سارة');
    s.down = true; const n = s.log.length; await p.reload(); await p.fill('#player', 'سارة'); await p.click('#play'); await p.waitForFunction(() => window.lughati?.state().zone === 0, null, {timeout: 40000});
    if (await p.isVisible('#skip')) await p.click('#skip'); await p.waitForFunction(() => lughati.state().mode === 'free', null, {timeout: 30000});
    await p.evaluate(() => lughati.goTo()); await p.waitForFunction(() => lughati.state().task, null, {timeout: 40000}); await sleep(900);
    const right = await p.evaluate(() => Engine.tasks[0].q.answer); await p.locator(`.option[data-choice="${right}"]`).click({force: true}); await p.waitForFunction(() => save.data.done === 1);
    const r = await p.evaluate(async () => { const f = await fetch('assets/audio/ok.mp3', {headers: {Range: 'bytes=10-19'}}), a = new Audio('assets/audio/ok.mp3'); const d = await new Promise((y, n) => { a.onloadedmetadata = () => y(a.duration); a.onerror = () => n(Error('audio')); }); return [f.status, (await f.arrayBuffer()).byteLength, f.headers.get('content-range'), d > 0]; });
    assert.equal(r[0], 206); assert.equal(r[1], 10); assert.match(r[2], /^bytes 10-19\//); assert.ok(r[3]);
    const missing = s.log.slice(n).filter(x => !/^sw\.js|favicon/.test(x)); assert.deepEqual(missing, []); assert.deepEqual(errors, []);
    await c.close(); s.server.close(); fs.rmSync(dir, {recursive: true, force: true});
  },
  async انقطاع_وتحديث() {
    const s = await serve(), b = await chromium.launch({args}), p = await b.newPage({viewport: {width: 1000, height: 600}}); s.limit = 60; await p.goto(s.url); await p.click('#get'); await p.waitForSelector('#retry', {timeout: 30000});
    const kept = await p.evaluate(async () => (await (await caches.open('lughati-files')).keys()).length); assert.ok(kept > 40, 'بقي ' + kept);
    s.limit = Infinity; s.log.length = 0; await p.click('#retry'); await ready(p); const total = await p.evaluate(async () => (await (await caches.open('lughati-files')).keys()).length); assert.equal(s.log.filter(x => x.includes('?v=')).length, total - kept, 'يستأنف ولا يعيد');
    // تحديث: يتغيّر ملف واحد
    await p.evaluate(() => save.write({name: 'سارة', done: 3})); const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8') + '\n#marker{}\n#start{--release:2}', sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), files = JSON.parse(/^const files = (.*);$/m.exec(sw)[1]);
    files['style.css'] = [crypto.createHash('sha256').update(css).digest('base64'), Buffer.byteLength(css)]; s.swap['style.css'] = css; s.swap['sw.js'] = sw.replace(/^const files = .*;$/m, () => 'const files = ' + JSON.stringify(files) + ';'); s.log.length = 0;
    await p.reload(); await p.waitForFunction(() => getComputedStyle(document.querySelector('#start')).getPropertyValue('--release') === '2', null, {timeout: 20000});
    assert.deepEqual(s.log.filter(x => x.includes('?v=')).map(x => x.split('?')[0]), ['style.css']); assert.equal(await p.evaluate(() => save.data.done), 3); await sleep(1500);
    assert.equal(await p.evaluate(async () => (await (await caches.open('lughati-files')).keys()).length), total, 'حُذف القديم'); await b.close(); s.server.close();
  },
  async الزر() {
    const s = await serve(), b = await chromium.launch({args}), shot = async (p, n) => { if (opt.shots) await p.screenshot({path: `${opt.shots}/app-${n}.png`}); };
    const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
    for (const [n, w, h, ua] of [['iphone', 390, 844, iphone], ['small', 360, 640, iphone], ['land', 844, 390], ['wide', 1366, 768]]) {
      const c = await b.newContext({viewport: {width: w, height: h}, hasTouch: w < 900, isMobile: w < 900, ...(ua && {userAgent: ua})}), p = await c.newPage(); await p.goto(s.url); await p.waitForTimeout(400); await shot(p, n + '-start');
      const box = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), g = r('#get'), h = r('#help'), e = r('#entry'), f = r('#rights'); return {same: Math.abs(g.top - h.top) < 2, inside: g.left >= e.left && h.right <= e.right && g.bottom <= e.bottom, clear: e.bottom <= f.top, scroll: document.querySelector('#start').scrollHeight <= innerHeight}; }); assert.deepEqual(box, {same: true, inside: true, clear: true, scroll: true}, n);
      await p.click('#get'); await ready(p); const text = await p.textContent('#content'); assert.equal(text.includes('Safari'), !!ua); assert.equal(text.includes('ملف واحد'), w > 900); await shot(p, n + '-done');
      if (w > 900) { await p.evaluate(() => { const e = new Event('beforeinstallprompt', {cancelable: true}); e.prompt = () => window.asked = true; e.userChoice = Promise.resolve({outcome: 'accepted'}); dispatchEvent(e); }); await shot(p, 'install'); await p.click('#install'); assert.ok(await p.evaluate(() => window.asked && !document.querySelector('#modal').open)); await p.evaluate(() => dispatchEvent(new Event('appinstalled'))); assert.ok(!await p.isVisible('#get'));
      }
      await c.close();
    }
    // المثبّت على الآيفون: ينزّل وحده، ويختفي الزر عند الاكتمال
    const c = await b.newContext({userAgent: iphone, viewport: {width: 390, height: 844}}), q = await c.newPage(); await q.addInitScript(() => { navigator.__defineGetter__('standalone', () => true); }); await q.goto(s.url); await q.waitForFunction(() => document.querySelector('#get').hidden, null, {timeout: 40000}); assert.ok(await q.evaluate(async () => !!(await navigator.serviceWorker.ready).active)); await c.close();
    const p = await b.newPage(); for (const f of ['Lughati.html', 'index.html']) { await p.goto('file://' + path.join(root, f)); assert.ok(!await p.isVisible('#get'), f); } await b.close(); s.server.close();
  },
};
Promise.all(Object.entries(tests).map(async ([name, run]) => { try { await run(); console.log('✓', name); } catch (e) { console.log('✗', name, String(e.message).slice(0, 500), (e.stack.match(/app\.cjs:\d+/) || [''])[0]); process.exitCode = 1; } })).then(() => process.exit());
