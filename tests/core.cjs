// سلوك اللعبة العام: الحركة والقفز والسقوط والكاميرا، لوحة المفاتيح واللمس المتعدد، الحفظ والمراجعة، الصوت، الشهادة، البدائل.
// node tests/core.cjs [names=حركة,لمس] [url=...]   كل اختبار سياق متصفح مستقل، وثلاثة في آن واحد.
const {chromium} = require('playwright'), assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path');
const opt = Object.fromEntries(process.argv.slice(2).map(a => a.split(/=(.*)/s))), url = opt.url || 'http://localhost:8100/index.html', KEY = 'lughati-progress-v2';
const slot = new (require('async_hooks').AsyncLocalStorage)(); let browser, live = new Map();
async function open({size = [900, 520], data, old, touch = false, init, play = true, thin = true} = {}) {
  const c = await browser.newContext({viewport: {width: size[0], height: size[1]}, hasTouch: touch, isMobile: touch, acceptDownloads: true}), page = await c.newPage(), errors = [], requests = [];
  page.on('pageerror', e => errors.push(e.name + e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('request', r => requests.push(r.url() + (r.postData() || '')));
  live.set(page, {errors, name: slot.getStore()});
  if (init) await page.addInitScript(init);
  await page.addInitScript(([data, old, KEY]) => { if (sessionStorage.seeded) return; sessionStorage.seeded = 1; if (data) localStorage.setItem(KEY, JSON.stringify({v: 2, name: 'سارة', done: 0, intro: true, letters: {}, words: [], quills: [], wear: {}, quality: 1, ...data})); if (old) localStorage.setItem('lughati-progress', JSON.stringify(old)); }, [data, old, KEY]);
  await page.goto(url);
  const t = {page, c, errors, requests, state: () => page.evaluate(() => lughati.state()), save: () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY),
    until: (f, a, ms = 30000) => page.waitForFunction(f, a, {timeout: ms}),
    async start() { await page.click('#play'); await t.until(() => window.lughati?.state().zone !== undefined && lughati.state().mode === 'free' && document.querySelector('#skip').hidden); if (thin) await page.evaluate(() => { const r = lughati.stage.renderer, f = r.render; let n = 0; r.render = (...x) => { if (n++ % 6 === 0) f.apply(r, x); }; }); },
    async task() { await page.evaluate(() => lughati.goTo()); await t.until(() => lughati.state().task); await page.waitForTimeout(900); },
    answer: () => page.evaluate(() => { const q = Engine.tasks[lughati.state().review >= 0 ? lughati.state().review : save.data.done].q; return [].concat(q.answer); }),
    tap: c => page.locator(`.option[data-choice="${c}"]`).click({force: true, timeout: 8000}),
    async end() { assert.equal(errors.join(' ; ').slice(0, 300), ''); await c.close(); }};
  if (play) await t.start(); return t;
}
async function look(name) { for (const [p, e] of live) if (e.name === name && !p.isClosed()) { console.log('   ', name, e.errors.slice(0, 3), await p.evaluate(() => JSON.stringify(window.lughati?.state?.() || document.body.dataset)).catch(() => '')); await p.context().close().catch(() => {}); } }
const tests = {
  async حركة() {
    const t = await open({data: {}}), {page} = t, hold = async (k, ms) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); };
    let a = await t.state(); await hold('ArrowUp', 900); let b = await t.state(); assert.ok(b.z - a.z > .8, 'أمام: يبتعد عن الكاميرا'); assert.ok(Math.abs(b.x - a.x) < 1);
    a = await t.state(); await hold('ArrowRight', 700); b = await t.state(); const rx = b.x - a.x, cam = b.camera; const f = [a.x - a.camera[0], a.z - a.camera[2]]; assert.ok((b.x - a.x) * -f[1] + (b.z - a.z) * f[0] > 0, 'اليمين يمين الشاشة');
    await page.waitForTimeout(600); a = await t.state(); await page.waitForTimeout(400); b = await t.state(); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < .05, 'يقف بلا انزلاق');
    // الفيزياء بخطوات ثابتة على أرض المنطقة نفسها
    const r = await page.evaluate(() => { const z = lughati.z, g = z.ground, D = 1 / 60, W = () => createWalker(), out = {};
      const w = W(); w.place(0, g.height(0, 3), 3, 0); w.press(); let top = 0, frames = 0; do { w.step(D, g, 0, 0); top = Math.max(top, w.p.y); frames++; } while (w.p.air && frames < 200); out.jump = top - g.height(0, 3); out.air = frames / 60; w.step(D, g, 0, 0);
      let hops = 0; for (let i = 0; i < 40; i++) { w.step(D, g, 0, 0); if (w.p.air) hops++; } out.once = hops; // لا قفز بلا ضغطة جديدة
      const box = g.solid({x: 0, z: 6, hw: 1.2, hd: 1.2, y1: g.height(0, 6) + 1.4, surface: 'wood'}); g.refresh?.();
      const q = W(); q.place(0, g.height(0, 3), 3, 0); for (let i = 0; i < 90; i++) q.step(D, g, 0, 1); out.wall = q.p.z; // لا يخترق الصندوق
      const s = W(); s.place(0, g.height(0, 3), 3, 0); for (let i = 0; i < 90; i++) s.step(D, g, .75, .66); out.slide = Math.hypot(s.p.x, s.p.z - 3);
      const j = W(); j.place(0, g.height(0, 3.4), 3.4, 0); j.press(); for (let i = 0; i < 60; i++) j.step(D, g, 0, j.p.z < 6 ? .6 : 0); out.on = j.p.y - g.height(0, 6); out.body = !!j.p.body;
      const e = W(); e.place(0, j.p.y, 6, 0); e.p.body = box; let off = 0; for (let i = 0; i < 90 && !e.p.air; i++) e.step(D, g, 0, -1); for (let i = 0; i < 4; i++) e.step(D, g, 0, -1); const vy = e.p.vy; e.press(); e.step(D, g, 0, -1); out.coyote = vy < 0 && e.p.vy > 5; e.release();
      const u = W(); u.place(0, g.height(0, 3), 3, 0); u.press(); for (let i = 0; i < 200; i++) { u.step(D, g, 0, 0); if (u.p.vy < 0 && u.p.y - g.height(0, 3) < .9) break; } u.press(); let again = false; for (let i = 0; i < 14; i++) { u.step(D, g, 0, 0); if (u.p.vy > 5) again = true; } out.buffer = again;
      box.on = false; g.refresh();
      const f = W(); f.place(0, g.height(0, 3), 3, 0); for (let i = 0; i < 20; i++) f.step(D, g, 0, 0); let wet = false; f.events.splash = () => wet = true; f.p.x = 40; f.p.z = 0; f.p.y = 1; f.p.air = true; for (let i = 0; i < 120; i++) f.step(D, g, 0, 0); out.water = [wet, Math.hypot(f.p.x, f.p.z - 3)];
      const h = W(); h.place(0, g.height(0, 0), 3, 0); for (let i = 0; i < 1500; i++) h.step(D, g, 1, 0); out.edge = Math.max(Math.abs(h.p.x), Math.abs(h.p.z)); out.edgeY = h.p.y; return out; });
    assert.ok(r.jump > 1.6 && r.jump < 2.5 && r.air < 1, JSON.stringify(r)); assert.equal(r.once, 0); assert.ok(r.wall < 4.5, 'اخترق ' + r.wall); assert.ok(r.slide > 1.5, 'علق ' + r.slide); assert.ok(r.on > 1.3 && r.body, 'لم يصعد ' + r.on); assert.ok(r.coyote && r.buffer, JSON.stringify(r)); assert.ok(r.water[0] && r.water[1] < 1.5, 'الماء ' + r.water); assert.ok(r.edge <= 40.1 && r.edgeY > -.6, 'الحافة');
    await t.end();
  },
  async لوحة_المفاتيح() { // إكمال نشاط كامل بلا فأرة
    const t = await open({data: {done: 1}}), {page} = t; await page.keyboard.press('KeyE'); await t.until(() => lughati.state().task); await page.waitForTimeout(900);
    const [a] = await t.answer(); for (let i = 0; i < 5; i++) { await page.keyboard.press('ArrowLeft'); if (await page.evaluate(() => document.querySelector('.option.sel')?.dataset.choice) === a) break; }
    await page.keyboard.press('KeyE'); await t.until(() => lughati.state().solved); assert.equal((await t.save()).done, 2); await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'next'); await page.keyboard.press('Enter'); await t.until(() => !lughati.state().task);
    await t.until(() => lughati.state().task, null, 40000); await page.keyboard.press('Escape'); await page.waitForTimeout(300); assert.equal((await t.state()).task, null, 'Esc يخرج'); await page.waitForTimeout(1200); assert.equal((await t.state()).task, null, 'لا يعود النشاط فورًا');
    await t.end();
  },
  async لمس() { // عصا وقفز معًا، وسحب الكاميرا
    const t = await open({data: {}, size: [844, 390], touch: true}), {page} = t, cdp = await t.c.newCDPSession(page), S = await page.locator('#stick').boundingBox(), J = await page.locator('#jump').boundingBox();
    const c = b => ({x: b.x + b.width / 2, y: b.y + b.height / 2}), s = c(S), j = c(J); assert.ok(Math.min(S.width, J.width) >= 72);
    const a = await t.state(); await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{...s, id: 1}]}); await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: s.x + 44, y: s.y, id: 1}]}); await page.waitForTimeout(450);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: s.x + 44, y: s.y, id: 1}, {...j, id: 2}]}); let air = false; for (let i = 0; i < 12; i++) { await page.waitForTimeout(50); air ||= (await t.state()).air; }
    const b = await t.state(); assert.ok(air, 'القفز مع العصا'); assert.ok(Math.hypot(b.x - a.x, b.z - a.z) > 1, 'المشي مع القفز');
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); await page.waitForTimeout(700); const p = await t.state(); await page.waitForTimeout(400); const q = await t.state(); assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < .06, 'العصا تعود');
    const yaw = () => page.evaluate(() => lughati.stage.rig.yaw), y0 = await yaw(); await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: 420, y: 200, id: 3}]}); for (let i = 1; i < 8; i++) await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: 420 + i * 14, y: 200, id: 3}]}); const y1 = await yaw(); await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); assert.ok(Math.abs(y1 - y0) > .25, 'الكاميرا تتبع السحب');
    for (const id of ['stick', 'jump', 'recenter', 'goal', 'sound', 'prefs', 'back', 'hub']) { const r = await page.locator('#' + id).boundingBox(); assert.ok(r.width >= 48 && r.height >= 48, id + ' ' + r.width); assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= 844 && r.y + r.height <= 390, id + ' خارج'); }
    await t.end();
  },
  async سحب_الجواب() {
    const t = await open({data: {done: 8}}), {page} = t; await t.task(); const [a] = await t.answer(), b = await page.locator(`.option[data-choice="${a}"]`).boundingBox(), g = await page.locator('#task .blank').boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(600, 300, {steps: 4}); await page.mouse.up(); await page.waitForTimeout(200); assert.equal((await t.state()).solved, false, 'الإفلات بعيدًا لا يجيب');
    const n = await page.locator(`.option[data-choice="${a}"]`).boundingBox(); await page.mouse.move(n.x + n.width / 2, n.y + n.height / 2); await page.mouse.down(); await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2, {steps: 6}); await page.mouse.up(); await t.until(() => lughati.state().solved); await t.end();
  },
  async حفظ_وترحيل() {
    const old = {name: 'نورة', stage: 2, index: 3, voiceLevel: 60}, t = await open({old, play: false}), {page} = t; assert.equal(await page.inputValue('#player'), 'نورة'); const s = await t.save().catch(() => null) || await page.evaluate(() => save.data); assert.equal(s.done, 18);
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('lughati-progress'))), old, 'القديم لا يُمس'); await t.c.close();
    const u = await open({data: {done: 2}}); await u.task(); const [a] = await u.answer(); await u.tap(a); await u.until(() => lughati.state().solved); await u.page.reload(); await u.page.click('#play'); await u.until(() => window.lughati?.state().zone !== undefined && lughati.state().mode === 'free'); assert.equal((await u.state()).done, 3, 'التحديث قبل التالي لا يضيّع'); await u.end();
  },
  async اسم_جديد() {
    const t = await open({data: {done: 5}, play: false}), {page} = t; await page.fill('#player', '٣٤٥'); await page.click('#play'); assert.equal(await page.evaluate(() => document.body.dataset.screen || 'start'), 'start', 'أرقام فقط');
    await page.fill('#player', 'خالد'); await page.click('#play'); assert.ok(await page.locator('#modal').isVisible(), 'تأكيد'); await page.click('#no'); assert.equal((await t.save()).name, 'سارة'); await page.click('#play'); await page.click('#yes'); await t.until(k => JSON.parse(localStorage.getItem(k)).name === 'خالد', KEY); const s = await t.save(); assert.equal(s.done, 0);
    await t.until(() => !document.querySelector('#skip').hidden, null, 30000); const t0 = Date.now(); await page.click('#skip'); await t.until(() => lughati.state().mode === 'free'); assert.ok(Date.now() - t0 < 4000, 'التخطي فوري'); assert.ok((await t.save()).intro);
    assert.ok(!t.requests.some(r => decodeURIComponent(r).includes('خالد')), 'الاسم لا يغادر'); assert.ok(t.requests.every(r => /^(http:\/\/localhost|file:|data:|blob:)/.test(r)), 'لا طلب خارجي'); await t.end();
  },
  async مراجعة_وتدريب() {
    const t = await open({data: {done: 27}}), {page} = t; await page.evaluate(() => lughati.enter(3)); await t.until(() => lughati.state().zone === 3 && lughati.state().mode === 'free'); await page.click('#review'); await t.until(() => lughati.state().task === '4-1', null, 40000); await page.waitForTimeout(900);
    const [a] = await t.answer(); await t.tap(a); await t.until(() => lughati.state().solved); assert.equal((await t.save()).done, 27, 'المراجعة لا تغيّر التقدم');
    await page.waitForTimeout(500); await page.click('#practice'); await page.waitForSelector('#pen canvas'); await page.waitForTimeout(400); assert.ok(await page.locator('#done').isDisabled()); await page.click('#leave'); await page.waitForTimeout(400); const s = await t.state(); assert.equal(s.task, null); assert.equal(s.review, -1); await t.end();
  },
  async مراجعة_كاملة() { // أنشطة السوق الخمسة كلها ثم العودة إلى التجوال، والعالم مكتمل كما كان
    const t = await open({data: {done: 27}}), {page} = t; await page.evaluate(() => lughati.enter(2)); await t.until(() => lughati.state().zone === 2 && lughati.state().mode === 'free'); await page.click('#review');
    for (let i = 1; i <= 5; i++) { await t.until(id => lughati.state().task === id, '3-' + i, 40000); await page.waitForTimeout(700); const [a] = await t.answer(); await t.tap(a); await t.until(() => lughati.state().solved); await page.waitForTimeout(300); await page.click('#next'); }
    await t.until(() => lughati.state().mode === 'free' && lughati.state().review === -1); assert.equal((await t.save()).done, 27); assert.ok(await page.locator('#review').isVisible()); await t.end();
  },
  async صوت() {
    const t = await open({data: {}}), {page} = t; await page.click('#sound'); assert.ok(await page.evaluate(() => sound.muted)); await t.task(); await page.click('#listen'); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => sound.muted), false, 'استمع يعمل بعد الكتم'); assert.ok(await page.evaluate(() => sound.speaking || sound.log.some(x => String(x.name || x).startsWith('voice'))));
    await page.click('#back'); await page.waitForTimeout(200); assert.equal(await page.evaluate(() => sound.speaking), false, 'يتوقف بالخروج');
    await page.click('#prefs'); const v = page.locator('[data-channel=effects]'); await v.fill('0'); assert.equal((await t.save()).effectsLevel, 0); await page.click('#close'); await t.end();
  },
  async شهادة() {
    const name = 'عبدالرحمن محمد عبدالعزيز الغامدي', t = await open({data: {done: 74, name}, play: false}), {page} = t; assert.ok(name.length <= 33); await page.click('#play'); await page.waitForSelector('#award:not([hidden])'); await page.waitForTimeout(700);
    const [d] = await Promise.all([page.waitForEvent('download'), page.click('#save')]), f = await d.path(); assert.equal(fs.readFileSync(f).subarray(1, 4).toString(), 'PNG'); assert.ok(fs.statSync(f).size > 50000);
    const pdf = await page.pdf({preferCSSPageSize: true, printBackground: true}); assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) || []).length, 1, 'صفحة واحدة');
    await page.evaluate(() => window.print = () => window.printed = true); await page.click('#print'); assert.ok(await page.evaluate(() => window.printed)); await page.click('#again'); await page.click('#no'); assert.equal((await t.save()).done, 74); await t.end();
  },
  async تجوّل_بعد_الشهادة() {
    const t = await open({data: {done: 74}, play: false}), {page} = t; await page.click('#play'); await page.click('#tour'); await t.until(() => window.lughati?.state().zone === 9 && lughati.state().mode === 'free'); await page.evaluate(() => lughati.enter(5)); await t.until(() => lughati.state().zone === 5 && lughati.state().mode === 'free'); assert.ok(await page.locator('#review').isVisible());
    await page.click('#hub'); await t.until(() => lughati.state().zone === 9 && lughati.state().mode === 'free'); await page.click('#goal'); await page.waitForSelector('#award:not([hidden])', {timeout: 20000}); await t.end();
  },
  async بلا_WebGL() {
    const t = await open({data: {done: 8}, play: false, init: () => { const f = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : f.call(this, k, ...a); }; }}); await t.page.click('#play'); await t.page.click('#flat'); await t.page.waitForSelector('#light:not([hidden])'); assert.equal((await t.save()).quality, 0); await t.page.click('.lt-deep'); await t.page.click('#flat'); assert.ok(!t.requests.some(r => /three|models/.test(r)), 'لا تُحمّل المكتبة'); await t.end();
  },
  async تعذّر_التنزيل() { // لا انتقال صامت إلى الرسوم البسيطة، والعودة إلى الوادي ممكنة دائمًا
    if (url.startsWith('file:') && url.includes('Lughati.html')) return; // كل شيء مضمّن فيه
    const c = await browser.newContext({viewport: {width: 412, height: 800}}), p = await c.newPage(); let fail = Infinity; await p.route(/three\.min|models\.js/, r => fail-- > 0 ? r.abort() : r.continue());
    await p.goto(url); await p.fill('#player', 'سارة'); await p.click('#play'); await p.waitForSelector('#again3d', {timeout: 15000}); assert.ok(await p.isHidden('#light')); assert.ok(await p.isHidden('.why').catch(() => true));
    await p.click('#flat'); await p.waitForSelector('#light:not([hidden])'); assert.equal(await p.evaluate(() => save.data.quality), 1, 'انقطاع عابر لا يُحفظ');
    const box = s => p.locator(s).boundingBox(), d = await box('.lt-deep'); for (const s of ['.lt-go', '.lt-slots', '.lt-score', '.lt-jump']) { const o = await box(s); assert.ok(d.y >= o.y + o.height || d.y + d.height <= o.y || d.x >= o.x + o.width || d.x + d.width <= o.x, 'تراكب ' + s); }
    if (opt.shots) await p.screenshot({path: opt.shots + '/deep.png'});
    await p.click('#prefs'); await p.click('[data-q="1"]'); await p.waitForSelector('#again3d', {timeout: 15000}); if (opt.shots) await p.screenshot({path: opt.shots + '/trouble.png'}); await p.click('#close'); assert.ok(await p.isVisible('#light'), 'يبقى اللعب');
    fail = 1; await p.click('.lt-deep'); await p.waitForFunction(() => document.body.dataset.screen === 'world' && window.lughati?.state().zone === 0, null, {timeout: 30000}); await c.close(); // فشل مرة ثم نجح وحده
  },
  async جودة_وحركة() {
    const t = await open({data: {done: 1}}), {page} = t; const pick = async q => { await page.click('#prefs'); await page.click(`[data-q="${q}"]`); }; await pick(0); await page.waitForSelector('#light:not([hidden])'); await pick(2); await t.until(() => document.body.dataset.screen === 'world' && window.lughati?.state().zone !== undefined && lughati.state().mode === 'free', null, 40000); const s = await t.state(); assert.equal(s.done, 1); assert.ok(s.calls <= 200 && s.triangles <= 300000, JSON.stringify(s));
    await page.click('#prefs'); await page.check('#calm'); assert.equal((await t.save()).calm, true); await page.click('#close'); await t.end();
  },
};
(async () => {
  browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']}); const names = opt.names ? opt.names.split(',') : Object.keys(tests); let bad = 0; const queue = [...names];
  await Promise.all([1, 2, 3].map(async () => { while (queue.length) { const n = queue.shift(); try { await slot.run(n, () => tests[n]()); console.log('✓', n); } catch (e) { bad++; console.log('✗', n, e.message.split('\n').slice(0, 4).join(' | ').slice(0, 500), (e.stack.match(/core\.cjs:\d+/) || [''])[0]); await look(n); } } }));
  await browser.close(); process.exit(bad ? 1 : 0);
})();
