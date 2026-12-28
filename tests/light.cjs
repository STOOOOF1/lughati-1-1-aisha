// ٧٤ نشاطًا في الوضع الخفيف، موزّعة على متصفحات متوازية: node tests/light.cjs [size=390x844] [url=] [shots=]
const {chromium} = require('playwright'), assert = require('assert/strict'), fs = require('fs');
const opt = Object.fromEntries(process.argv.slice(2).map(a => a.split(/=(.*)/s))), [w, h] = (opt.size || '390x844').split('x').map(Number), url = opt.url || 'http://localhost:8100/index.html', KEY = 'lughati-progress-v2';
const starts = [0, 8, 15, 20, 27, 39, 51, 59, 63, 68, 74]; let bad = 0;
(async () => {
  const browser = await chromium.launch(); const queue = starts.slice(0, -1).map((s, i) => [s, starts[i + 1]]);
  async function part([from, to]) {
    const c = await browser.newContext({viewport: {width: w, height: h}, hasTouch: w < 1000}), p = await c.newPage(), errors = []; p.on('pageerror', e => errors.push(e.stack)); p.on('console', m => m.type() === 'error' && errors.push(m.text()));
    await p.addInitScript(([KEY, done]) => { if (!localStorage.getItem(KEY)) localStorage.setItem(KEY, JSON.stringify({v: 2, name: 'سارة', done, intro: true, letters: {}, words: [], quills: [], wear: {}, quality: 0})); }, [KEY, from]);
    await p.addInitScript(() => { window.pic = b => { const src = b.querySelector('img')?.src || '', name = src.startsWith('data:') ? Object.keys(embeddedAssets).find(k => embeddedAssets[k] === src) : src; return name?.match(/([\w-]+)\.svg/)?.[1]; }; }); // الملف الواحد يضمّن الصور بلا أسماء
    await p.goto(url); await p.click('#play'); await p.waitForSelector('#light:not([hidden])'); const done = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)).done, KEY);
    let last = Date.now(), n = from, shot = false;
    while (n < to) { if (Date.now() - last > 30000) throw Error('توقف عند ' + (n + 1));
      if (await p.locator('.lt-cover').isVisible()) {
        const q = await p.evaluate(n => { const q = Engine.tasks[n].q; return {trace: !!q.trace, answer: [].concat(q.answer ?? [])}; }, n);
        if (opt.shots && !shot) { shot = true; await p.waitForTimeout(400); fs.mkdirSync(opt.shots, {recursive: true}); await p.screenshot({path: `${opt.shots}/light-${n + 1}-${w}.png`}); }
        const before = n; await p.evaluate(({q}) => { // خطأ ثم صواب بالأزرار الظاهرة
          const B = () => [...document.querySelectorAll('.lt-card button')].filter(b => !b.disabled && b.offsetParent), v = b => b.dataset.choice ?? b.dataset.value ?? pic(b) ?? b.textContent.trim();
          window.tapWrong = B().find(b => (b.dataset.choice || b.closest('.lt-choices, .answers, .lt-options')) && !q.answer.includes(v(b))); window.tapWrong?.click(); }, {q});
        if (await done() !== before) errors.push('الخطأ غيّر التقدم'); await p.waitForTimeout(650);
        if (q.trace) { const b = await p.locator('.lt-card canvas').boundingBox(); for (let x = 10; x < 950; x += 16) { await p.mouse.move(b.x + x / 960 * b.width, b.y + 4); await p.mouse.down(); for (let y = 6; y < b.height; y += 9) await p.mouse.move(b.x + (x + (y % 2)) / 960 * b.width, b.y + y); await p.mouse.up(); if (await p.locator('.lt-card button', {hasText: 'تمّت'}).isEnabled()) break; } await p.locator('.lt-card button', {hasText: 'تمّت'}).click(); }
        else for (const a of q.answer) { await p.evaluate(a => { const b = [...document.querySelectorAll('.lt-card button')].find(b => !b.disabled && [b.dataset.choice, b.dataset.value, b.textContent.trim(), pic(b)].includes(a)); if (!b) throw Error('لا زر ' + a); b.click(); }, a); await p.waitForTimeout(200); }
        await p.waitForFunction(([k, n]) => JSON.parse(localStorage.getItem(k)).done > n, [KEY, n], {timeout: 5000}); n++; last = Date.now(); await p.waitForTimeout(500); if (n === to) break;
        for (let i = 0; i < 12; i++) { const b = p.locator('.lt-card button.green:visible, .lt-card #next:visible'); if (await b.count() && await b.first().isEnabled()) await b.first().click({timeout: 2000}).catch(() => {}); await p.waitForTimeout(350); if (!await p.locator('.lt-cover').isVisible() || await p.evaluate(() => [...document.querySelectorAll('.lt-card button')].some(b => b.dataset.choice || b.querySelector('img'))) || await p.locator('.lt-card canvas').count()) break; }
      } else { if (opt.shots && !fs.existsSync(`${opt.shots}/trail-${from}-${w}.png`)) { fs.mkdirSync(opt.shots, {recursive: true}); await p.screenshot({path: `${opt.shots}/trail-${from}-${w}.png`}); } await p.locator('.lt-go').click({timeout: 1500}).catch(() => {}); await p.waitForTimeout(300); }
    }
    assert.deepEqual(errors, []); await c.close(); console.log('✓ خفيف', from + 1, '-', to);
  }
  await Promise.all([1, 2, 3].map(async () => { while (queue.length) { const q = queue.shift(); try { await part(q); } catch (e) { bad++; console.log('✗ خفيف', q, e.message.split('\n')[0]); } } }));
  await browser.close(); process.exit(bad ? 1 : 0);
})();
