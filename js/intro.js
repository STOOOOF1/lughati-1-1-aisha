// المقدمة: يفتح الكتاب، وتهب الريح وتتناثر الصفحات، ثم تهبط أولاها قرب المحطة. قابلة للتخطي.
async function playIntro(play) {
  const {z, bear} = play, T = window.THREE, skip = $('#skip'); let stop = false, release; const skipped = new Promise(r => release = r);
  skip.hidden = false; skip.onclick = () => { stop = true; release(); }; play.scene(true); skip.focus({preventScroll: true});
  const book = z.group(0, 5.4, 6); book.rotation.x = -.62;
  const cover = side => { const g = new T.Group(); g.add(Kit.build(b => { b.box(2.5, .16, 3.4, 0x1d7fb8, {x: side * 1.25, r: .07}); b.box(2.25, .3, 3.1, 0xfff6de, {x: side * 1.14, y: .2, r: .05}); for (const q of [-1, 1]) b.box(.36, .2, .36, 0xffc93c, {x: side * 2.36, y: .06, z: q * 1.56, r: .06}); })); book.add(g); return g; };
  const right = cover(1), left = cover(-1); left.rotation.z = -3.1; const stops = [];
  const pages = Array.from({length: 9}, (_, i) => { const m = Kit.build(b => { b.box(.8, 1.05, .03, 0xfffdf4, {r: .01}); b.star(.18, 0xffcf2e, {y: .18, z: .03, depth: .03}); for (let k = 0; k < 3; k++) b.box(.5, .04, .04, 0xd9c9a8, {y: -.16 - k * .13, r: 0}); }); m.visible = false; z.root.add(m); return m; });
  const done = () => { stops.forEach(f => f()); Kit.dispose(book); pages.forEach(p => Kit.dispose(p)); skip.hidden = true; };
  const script = async () => {
    z.shot([0, 9.2, -1.4], [0, 5.2, 6.2], {cut: true}); await z.wait(.5); if (stop) return; z.effect('open'); z.effect('page3');
    await z.tween(1.1, k => left.rotation.z = -3.1 + 3.1 * k, 'inOut'); if (stop) return;
    z.effect('wind'); let t0 = 0; const goal = z.spots[0];
    stops.push(z.update(dt => { t0 += dt; if (Math.random() < dt * 14) z.fx.puff('glow', (Math.random() - .5) * 8, 5 + Math.random() * 3, 6 + (Math.random() - .5) * 6, {n: 1});
      pages.forEach((m, i) => { const q = t0 - i * .12; m.visible = q > 0; if (q <= 0) return; const a = i * .7 + q * 1.5, r = Math.min(26, q * q * 1.1 + q * 1.5);
        if (i) m.position.set(Math.sin(a) * r, 5.6 + q * 1.7 + Math.sin(q * 3 + i), 6 + Math.cos(a) * r); else { const k = Math.min(1, q / 4.2), e = k * k * (3 - 2 * k); m.position.set(Math.sin(q * 2.2) * 5 * (1 - e) * Math.min(1, q), 5.6 + Math.sin(k * Math.PI) * 4 + (2.4 - 5.6) * e, 6 + (goal.z - 6) * e + Math.cos(q * 2.2) * 3 * (1 - e) * Math.min(1, q)); }
        m.rotation.set(q * 2.2 + i, q * 1.7, q * 1.3); }); }));
    for (let i = 0; i < 3; i++) setTimeout(() => !stop && z.alive && z.effect('page' + (i + 1)), i * 260);
    await z.wait(1.5); if (stop) return; z.shot([-14, 13, -13], [2, 3, 8], {k: 1}); z.effect('flap'); await z.wait(1.2); if (stop) return; await z.tween(.8, k => { book.scale.setScalar(1 - k * .98); book.position.y = 5.4 + k * 5; }, 'in'); if (stop) return; book.visible = false;
    z.shot([-5.4, 3.6, 3.6], [0, 1.9, 9.6], {k: 1.4}); await z.wait(1.6); if (stop) return; z.effect('page1'); z.fx.puff('spark', goal.x, 2.4, goal.z, {n: 26}); bear.cheer(1.1); await z.wait(.7);
  };
  await Promise.race([script(), skipped]); stop = true; done(); if (!z.alive) return; save.write({intro: true}); play.scene(false); z.release(z.player.heading + Math.PI); play.hint();
}
