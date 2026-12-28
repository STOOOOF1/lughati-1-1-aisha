// ساحة المكتبة: كتاب عملاق يتلوّن بالصفحات المستعادة، وتسع بوابات إلى المناطق.
const GATE_COLORS = [0x3f7fd6, 0xf0812f, 0xe8557a, 0x55b03a, 0x2f57c4, 0x8e6be0, 0x23a6b8, 0xf2b01e, 0xb8693a];
Zones[9] = {
  title: 'ساحة المكتبة', surface: 'stone', ambient: [['bird', 2, .3], ['page1', 0, .16], ['wind', 0, .16]],
  theme: {sky: ['#4a9fe8', '#a5d8f2', '#fbeecb'], sea: ['#74e0d2', '#3aa0d2'], glow: '#ffcf80'},
  start: {x: 0, z: 9.5, yaw: Math.PI},
  ground: {
    seed: 23, level: 1.2, colors: {path: '#f6e3b8', grass: '#8cc94a'},
    base: (x, z) => { const r = Math.hypot(x, z); return 2 + Math.sin(x * .2 + 1) * Math.cos(z * .18) * .9 + Math.max(0, 1 - Math.abs(r - 28) / 5) * 1.6 - Math.max(0, r - 31 - Math.sin(Math.atan2(x, z) * 5) * 1.5) * .9; },
    paths: Array.from({length: 9}, (_, i) => { const a = Zones_gate(i); return {points: [[0, 0], [Math.sin(a) * 21, Math.cos(a) * 21]], width: 3.2}; }),
    flats: [{x: 0, z: 0, r: 14.5}, ...Array.from({length: 9}, (_, i) => { const a = Zones_gate(i); return {x: Math.sin(a) * 20.5, z: Math.cos(a) * 20.5, r: 2.8}; })],
    paint(c, at, k) {
      c.strokeStyle = '#d9ab63'; c.lineWidth = .22 * k; for (const r of [6.4, 13.4]) { c.beginPath(); c.arc(at(0), at(0), r * k, 0, 7); c.stroke(); }
      c.fillStyle = '#c98f45'; c.font = 1.9 * k + 'px Naskh'; c.textAlign = 'center';
      [...'أبتثجحخدذرزسشصضطظعغفقكلمنهوي'].forEach((l, i) => { const a = -i / 28 * Math.PI * 2; c.save(); c.translate(at(Math.sin(a) * 11.2), at(Math.cos(a) * 11.2)); c.rotate(-a); c.fillText(l, 0, .7 * k); c.restore(); });
    },
  },
  build(z) {
    const {T, ground, statics: b} = z, H = 1.2, done = () => save.data.done, stageNow = () => Engine.locate(done()).stage;
    // ---- الكتاب العملاق على منصة
    b.cyl(4.4, 4.8, .5, 0xe9c88d, {y: H + .2, seg: 40}).cyl(4.1, 4.1, .14, 0xfff3d8, {y: H + .47, seg: 40}); ground.solid({x: 0, z: 0, r: 4.5, y1: H + .52, surface: 'stone'});
    b.box(2.6, 1.7, 1.7, 0xb8693a, {y: H + 1.2, r: .12}).box(2.9, .24, 2, 0xffd98a, {y: H + 2.05, r: .06}); ground.solid({x: 0, z: 0, hw: 2.9, hd: 1.5, y1: H + 4.8, sight: false});
    const book = z.group(0, H + 2.4, .1); book.rotation.x = .42;
    book.add(z.build(m => {
      for (const s of [-1, 1]) {
        m.box(3.7, .2, 4.7, 0x1d7fb8, {x: s * 1.86, y: .05, rz: s * .1, r: .09}); m.box(3.3, .5, 4.3, 0xfff6de, {x: s * 1.72, y: .42, rz: s * .1, r: .07});
        for (let i = 0; i < 4; i++) m.box(3.32, .02, 4.32, 0xe2c891, {x: s * 1.72, y: .24 + i * .11, rz: s * .1, r: 0});
        for (const q of [-1, 1]) m.box(.5, .26, .5, 0xffc93c, {x: s * 3.52, y: .24, z: q * 2.14, rz: s * .1, r: .08});
      }
      m.box(.34, .3, 4.7, 0x15638f, {y: -.02, r: .1});
    }));
    const slots = [], cards = Array.from({length: 9}, (_, i) => {
      const side = i < 5 ? 1 : -1, k = i < 5 ? i : i - 5, cx = side * (i < 5 ? [.95, 2.5, .95, 2.5, 1.72][k] : [.95, 2.5, .95, 2.5][k]), cz = (i < 5 ? [-1.45, -1.45, 0, 0, 1.45] : [-.95, -.95, .8, .8])[k];
      const y = .72 + Math.abs(cx) * .1; slots.push({x: cx, y, z: cz, side});
      const card = Kit.board(1.35, 1.3, () => {}, {density: 120}); card.position.set(cx, y, cz); card.rotation.set(-Math.PI / 2, side * .1, 0, 'YXZ'); card.rotation.order = 'YXZ'; card.rotation.set(-Math.PI / 2, 0, 0); book.add(card); return card;
    });
    const star = new Image(); star.src = asset('assets/img/star.svg');
    function paintCard(i, on) {
      const color = '#' + GATE_COLORS[i].toString(16).padStart(6, '0');
      cards[i].redraw((c, w, h) => {
        c.fillStyle = on ? color : '#eadfc4'; c.beginPath(); c.roundRect(w * .05, h * .05, w * .9, h * .9, w * .12); c.fill();
        c.fillStyle = on ? '#fffdf2' : '#f7efd9'; c.beginPath(); c.roundRect(w * .12, h * .12, w * .76, h * .76, w * .08); c.fill();
        if (on && star.naturalWidth) c.drawImage(star, w * .29, h * .16, w * .42, h * .42);
        c.fillStyle = on ? color : '#cbb98f'; c.font = (on ? h * .28 : h * .5) + 'px Baloo'; c.fillText(number(i + 1), w / 2, on ? h * .8 : h * .66);
      });
    }
    star.decode().catch(() => {}).then(() => z.alive && restore());
    // ضوء فوق الكتاب وصفحات تدور
    const halo = Kit.board(9, 9, (c, w) => { const g = c.createRadialGradient(w/2, w/2, 0, w/2, w/2, w/2); g.addColorStop(0, 'rgba(255,240,170,.85)'); g.addColorStop(.5, 'rgba(255,225,130,.25)'); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }, {density: 24}); halo.material.depthWrite = false; halo.material.blending = T.AdditiveBlending; halo.position.set(0, H + 4.6, -2.2); z.root.add(halo);
    const loose = z.group(0, H + 6.2, 0), sheet = Kit.build(m => m.box(.62, .86, .03, 0xfffdf4, {r: .01}));
    const flying = Array.from({length: 9}, (_, i) => { const m = i ? new T.Mesh(sheet.geometry, sheet.material) : sheet; m.castShadow = true; loose.add(m); return m; });

    // ---- قاعة مفتوحة: أعمدة ورفوف خلف الكتاب
    const back = Math.PI;
    for (let i = 0; i < 7; i++) { const a = (i - 3) * .36 + back, r = 27.5, x = Math.sin(a) * r, zz = Math.cos(a) * r; b.push({x, y: ground.height(x, zz) - .2, z: zz, ry: a + Math.PI});
      b.box(5.6, 6.4, 1.1, 0xb8693a, {y: 3.4, r: .12}).box(6, .5, 1.6, 0xffd98a, {y: 6.7, r: .1}); const tones = [0xe8557a, 0x3f9fd8, 0xffc23c, 0x6cbf45, 0x8e6be0, 0xf0812f, 0xfff0cf];
      for (let row = 0; row < 4; row++) { b.box(5.1, 1.2, .3, 0x7a4320, {y: 1 + row * 1.45, z: .5, r: 0, shadow: false}); let u = -2.4; while (u < 2.35) { const w = z.rand(.2, .42), h = z.rand(.75, 1.08); b.box(w, h, .5, tones[Math.floor(z.random() * 7)], {x: u + w / 2, y: .44 + row * 1.45 + h / 2, z: .62, r: 0, shadow: false}); u += w + .03; } }
      b.pop(); ground.solid({x, z: zz, hw: 2.9, hd: .9, ry: a + Math.PI, y1: 9}); }
    // ---- البوابات التسع
    const gates = GATE_COLORS.map((color, i) => {
      const a = Zones_gate(i), x = Math.sin(a) * 20.2, zz = Math.cos(a) * 20.2, y = ground.height(x, zz), g = z.group(x, y, zz, a + Math.PI);
      b.push({x, y, z: zz, ry: a + Math.PI});
      for (const s of [-1, 1]) { b.box(.8, 3.5, .8, 0xfff0d2, {x: s * 1.75, y: 1.7, r: .12}).box(1, .34, 1, 0xe6c48e, {x: s * 1.75, y: .15, r: .06}).box(1, .3, 1, color, {x: s * 1.75, y: 3.45, r: .08}).sphere(.24, 0xffd24a, {x: s * 1.75, y: 3.85}); ground.solid({x: x + Math.cos(a + Math.PI) * s * 1.75, z: zz - Math.sin(a + Math.PI) * s * 1.75, r: .5, y1: y + 4, sight: false}); }
      b.torus(1.75, .26, color, {y: 3.5, arc: Math.PI, seg: 22}); b.pop();
      const sign = Kit.label(stations[i].name, 3.5, .86, {font: 'Baloo', edge: '#' + color.toString(16).padStart(6, '0'), y: .66}); sign.position.set(0, 4.05, .42); g.add(sign);
      const plate = Kit.board(.9, .9, (c, w) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(w/2, w/2, w * .48, 0, 7); c.fill(); c.fillStyle = '#' + color.toString(16).padStart(6, '0'); c.beginPath(); c.arc(w/2, w/2, w * .41, 0, 7); c.fill(); Kit.write(c, number(i + 1), w, w, {font: 'Baloo', size: w * .62, color: '#fff', y: .7}); }); plate.position.set(0, 5.1, .4); g.add(plate);
      // المفتوحة: ستارة ضوء. المغلقة: وشاح علامة كتاب
      const veil = Kit.board(2.7, 4.6, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); const hex = '#' + color.toString(16).padStart(6, '0'); q.addColorStop(0, hex + '00'); q.addColorStop(.35, hex + '66'); q.addColorStop(1, '#fffbe0ee'); c.fillStyle = q; c.beginPath(); c.moveTo(0, h); c.lineTo(0, w / 2); c.arc(w/2, w/2, w/2, Math.PI, 0); c.lineTo(w, h); c.fill(); }, {density: 40, double: true}); veil.position.y = 2.3; veil.material.depthWrite = false; g.add(veil);
      const ribbon = z.build(m => { for (const s of [-1, 1]) m.box(3.9, .42, .08, color, {y: 1.7, rz: s * .62, z: s * .05, r: .03}); m.sphere(.42, 0xffd24a, {y: 1.7, z: .1, sz: .5}); m.box(.12, .26, .1, 0x7a4320, {y: 1.66, z: .32, r: .02}); }); g.add(ribbon);
      const wall = ground.solid({x, z: zz, hw: 1.4, hd: .25, ry: a + Math.PI, y1: y + 4, sight: false});
      const badge = Kit.picture('star', .8, {frame: false}); badge.position.set(1.75, 2.4, .46); g.add(badge);
      z.interact({x: Math.sin(a) * 18.6, z: Math.cos(a) * 18.6, r: 2.3, up: 2.4, get label() { return i <= stageNow() ? 'ادخل' : 'مغلقة'; }, run: () => visit(i)});
      return {a, veil, ribbon, wall, badge, i};
    });
    function visit(i) { if (i <= stageNow() && i < 9) { sound.effect('door'); window.lughati.enter(i, {arrive: true}); } else { sound.effect('wrong'); window.lughati.banner('أكمل «' + stations[Math.min(8, stageNow())].name + '» أولًا'); } }
    // السير عبر البوابة المفتوحة يدخل المنطقة
    let leaving = false;
    z.update((dt, t) => {
      halo.lookAt(z.stage.camera.position); halo.material.opacity = .35 + .4 * Engine.locate(done()).stage / 9 + Math.sin(t * 1.4) * .06;
      loose.rotation.y = t * .25; flying.forEach((m, i) => { const a = i / 9 * 6.283; m.visible = i >= stageNow(); m.position.set(Math.sin(a) * (3.4 + Math.sin(t + i) * .4), Math.sin(t * 1.2 + i * 2) * .7, Math.cos(a) * 3.4); m.rotation.set(Math.sin(t * 1.3 + i) * .7, a + t * .3, Math.cos(t + i) * .5); });
      gates.forEach(g => { if (g.veil.visible) g.veil.material.opacity = .72 + Math.sin(t * 2.2 + g.i) * .2; });
      if (leaving) return; for (const g of gates) if (g.i <= stageNow()) { const x = Math.sin(g.a) * 20.4, zz = Math.cos(g.a) * 20.4; if (Math.hypot(z.player.x - x, z.player.z - zz) < 1.15 && z.player.y < ground.height(x, zz) + 3.4) { leaving = true; visit(g.i); } }
    });
    // ---- الحديقة والأسرار: ريش النسخ المجموعة على رف
    z.scatter(['tree-1-a', 'tree-7-a', 'tree-1-b', 'tree-6-a'], 17, {from: 22, to: 31, s: [1.3, 2], solid: .3, sway: .5, clear: 1.3});
    z.scatter(['bush-1-c', 'bush-3-c'], 16, {from: 15, to: 31, s: [1.1, 1.7], clear: .6});
    z.scatter(['flower-purple-a', 'flower-red-c', 'flower-yellow-c'], 54, {from: 14.8, to: 30, s: [2.6, 3.8], clear: .25, sway: .2});
    for (const s of [-1, 1]) { z.put('lamp-standing', s * 6.4, 5.4, {s: 1.3, solid: .3}); z.put('armchair-pillows', s * 8.8, 3.2, {s: 1, ry: -s * 1.2, solid: .8, tall: 1.2}); z.put('book-set', s * 6.6, 6.6, {s: 1.4, dy: .35, ry: s}); }
    save.data.quills.forEach((q, i) => b.push({x: -2.2 + i * .55, y: H + .55, z: 3.7, rz: .15}).cyl(.02, .01, .8, 0xfff6e0, {y: .4}).sphere(.1, GATE_COLORS[q], {y: .72, sy: 2.8, sz: .3}).cyl(.09, .11, .16, 0x26324a, {y: .06}).pop());

    function restore() { const n = stageNow(); for (let i = 0; i < 9; i++) { paintCard(i, i < n); gates[i].veil.visible = i <= n; gates[i].ribbon.visible = i > n; gates[i].wall.on = i > n; gates[i].badge.visible = i < n; } ground.refresh(); }
    const target = () => { const n = stageNow(); if (n > 8) return {x: 0, z: 5.6}; const a = Zones_gate(n); return {x: Math.sin(a) * 18.4, z: Math.cos(a) * 18.4}; };
    if (stageNow() > 8) z.interact({x: 0, z: 5.6, r: 2.6, up: 2, label: 'شهادتي', run: () => window.lughati.award()});
    return {
      restore, goal: target, goalRun: () => { if (leaving) return; if (stageNow() > 8) return window.lughati.award(); leaving = true; visit(stageNow()); }, goalLabel: () => stageNow() > 8 ? 'شهادتي' : stations[stageNow()].name,
      // عودة صفحة: تطير إلى مكانها في الكتاب ثم تُفتح البوابة التالية
      async receive(i) {
        const play = window.lughati; play.scene(true); paintCard(i, false); const next = gates[i + 1]; if (next) { next.veil.visible = false; next.ribbon.visible = true; }
        z.shot([0, 8.6, 9.4], [0, 3.6, 0], {cut: true}); z.bear.cheer(1);
        const page = z.add(Kit.build(m => { m.box(1.35, 1.3, .05, GATE_COLORS[i], {r: .02}); m.star(.36, 0xffcf2e, {z: .06, depth: .06}); }), 3, 6, 7), from = new T.Vector3(3.4, 6.5, 8), s = slots[i], to = book.localToWorld(new T.Vector3(s.x, s.y + .1, s.z)); z.effect('flap');
        await z.tween(1.8, k => { page.position.lerpVectors(from, to, k); page.position.y += Math.sin(k * Math.PI) * 2.6; page.rotation.set(-Math.PI / 2 * k + .42 * k + Math.sin(k * 9) * (1 - k), k * 6.283, Math.sin(k * 7) * (1 - k) * .6); }, 'inOut'); if (!z.alive) return;
        Kit.dispose(page); paintCard(i, true); z.effect('page2'); z.effect('burst'); z.fx.puff('spark', to.x, to.y, to.z, {n: 40}); z.fx.burst(to.x, to.y + .5, to.z, 50); await z.wait(1.1); if (!z.alive) return;
        if (i === 8) { z.effect('applause'); for (let q = 0; q < 4; q++) { z.fx.burst(Math.sin(q * 2) * 4, 5.5, Math.cos(q * 2) * 4, 34); await z.wait(.7); if (!z.alive) return; } play.award(); return; }
        const a = next.a; z.shot([Math.sin(a) * 9, 4.6, Math.cos(a) * 9], [Math.sin(a) * 20, 3, Math.cos(a) * 20], {k: 2.6}); await z.wait(1); if (!z.alive) return;
        z.effect('shutter'); z.effect('door'); await z.tween(.6, k => next.ribbon.scale.setScalar(Math.max(.01, 1 - k)), 'in'); if (!z.alive) return; next.ribbon.scale.setScalar(1); restore(); const q = target(); z.fx.puff('spark', q.x, 2.6, q.z, {n: 30}); await z.wait(1.1); if (!z.alive) return;
        play.scene(false); z.release(a + Math.PI); sound.play(i % 2 ? 'next' : 'next2');
      },
    };
  },
};
// البوابة الأولى قبالة اللاعب يمين الكتاب، ثم تدور البوابات حول الساحة.
function Zones_gate(i) { return (62 - i * 38 + (i > 4 ? -20 : 0)) * Math.PI / 180; }
