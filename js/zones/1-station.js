// محطة الصور: أربع عربات بأربع صور. العربة الصحيحة تلتحق بالقطار ويلتحم جزء من السكة.
Zones[0] = {
  title: 'محطة الصور', surface: 'grass', ambient: [['bird', 2, .35], ['bird', 2, .3], ['leaves', 2, .2]],
  theme: {sky: ['#3f9fe6', '#8fd0f3', '#e9f4e4'], sea: ['#6be0d6', '#2f9fd0']},
  start: {x: 0, z: 2.4, yaw: 0},
  spots: Array.from({length: 8}, (_, i) => { const a = (i * 40) * Math.PI / 180; return {x: Math.sin(a) * 10.4, z: Math.cos(a) * 10.4, yaw: a}; }),
  ground: {
    seed: 11, level: 1.1,
    base: (x, z) => { const r = Math.hypot(x, z), a = Math.atan2(x, z); return 2.1 + Math.sin(x * .19) * Math.cos(z * .16) * 1.2 + Math.max(0, 1 - Math.abs(r - 27) / 6) * 1.8 - Math.max(0, r - 30 - Math.sin(a * 3) * 2.5) * .85; },
    paths: [
      {points: Array.from({length: 37}, (_, i) => [Math.sin(i * Math.PI / 18) * 15.4, Math.cos(i * Math.PI / 18) * 15.4]), width: 6.2, soft: 3.6, color: '#d9c08d'},
      {points: Array.from({length: 37}, (_, i) => [Math.sin(i * Math.PI / 18) * 9.6, Math.cos(i * Math.PI / 18) * 9.6]), width: 3.4},
      {points: [[0, 0], [0, 9]], width: 2.6}, {points: [[0, 0], [-7, -6.6]], width: 2.2},
    ],
    flats: [{x: 0, z: 0, r: 4.4}, {x: Math.sin(-.7) * 21, z: Math.cos(-.7) * 21, r: 4.5, h: 1.1}],
  },
  build(z) {
    const {T, ground, statics: b} = z, R = 15.2, STEP = 40 * Math.PI / 180, HOME = -STEP, y0 = 1.12;
    const point = (a, r = R) => ({x: Math.sin(a) * r, z: Math.cos(a) * r});
    // ---- السكة: قوس المحطة ثابت وثمانية أجزاء تلتحم مع الإجابات
    const rail = (from, to) => z.build(m => {
      const n = 14;
      for (let i = 0; i < n; i++) { const a = from + (to - from) * (i + .5) / n, q = point(a); m.box(2.1, .1, .34, 0x9a5b30, {x: q.x, y: y0, z: q.z, ry: a + Math.PI / 2, r: .03}); }
      for (const s of [-.62, .62]) for (let i = 0; i < 10; i++) { const a = from + (to - from) * (i + .5) / 10, q = point(a, R + s), len = (R + s) * (to - from) / 10 + .03; m.box(len, .12, .12, 0xb9c4cf, {x: q.x, y: y0 + .12, z: q.z, ry: a, r: .03}); }
    });
    z.add(rail(HOME - STEP / 2, HOME + STEP / 2));
    const pieces = z.spots.map((s, i) => { const g = z.group(); const m = rail(i * STEP - STEP / 2, i * STEP + STEP / 2); const q = point(i * STEP); g.position.set(q.x, 0, q.z); m.position.set(-q.x, 0, -q.z); g.add(m); g.visible = false;
      return g; });
    // آثار السكة الناقصة: علامات خشبية متباعدة
    z.spots.forEach((s, i) => { for (const k of [-.36, .36]) { const a = (i + k) * STEP, q = point(a); b.box(1.7, .05, .16, 0xc9a877, {x: q.x, y: y0 - .02, z: q.z, ry: a + Math.PI / 2, r: .02, rz: .02}); } });

    // ---- القطار
    const cars = [], tints = [0x3f7fd6, 0xf06a4d, 0x4bb35a, 0xf5b62f, 0x9a6be0, 0x2fb2c0, 0xe8609a, 0x8a5a34];
    const loco = z.group(); loco.add(z.build(m => m.model('train-locomotive-c', {ry: 0, s: 1.05})));
    const wheelY = y0 + .16; let front = HOME, laps = false, speed = 0, puffTimer = 0;
    function wagon(tint, id) {
      const g = new T.Group();
      g.add(z.build(m => {
        m.box(1.5, .2, 2.5, tint, {y: .6, r: .04}).box(1.3, .14, 2.62, 0x4a4f63, {y: .43, r: 0}).box(1.3, .03, 2.2, 0xf3d9a4, {y: .71, r: 0});
        for (const q of [-1, 1]) { m.box(1.46, .34, .13, tint, {y: .82, z: q * 1.17, r: .04}); m.box(.2, .1, .3, 0x353a4c, {y: .45, z: q * 1.4, r: 0}); for (const k of [-1, 1]) { m.cyl(.25, .25, .12, 0x353a4c, {x: k * .62, y: .25, z: q * .78, rz: Math.PI / 2, seg: 12}); m.cyl(.11, .11, .14, 0xf5b62f, {x: k * .63, y: .25, z: q * .78, rz: Math.PI / 2, seg: 8}); } }
        if (id) m.box(.1, .4, .14, 0x8a5a34, {y: .84, r: 0});
      }));
      if (id) for (const s of [1, -1]) { const p = Kit.picture(id, 1.25, {}); p.position.set(s * .04, 1.5, 0); p.rotation.y = s * Math.PI / 2; g.add(p); }
      return g;
    }
    const along = (o, a) => { const q = point(a); o.position.set(q.x, wheelY, q.z); o.rotation.y = a + Math.PI / 2; };
    const GAP = 2.95 / R;
    function lay() { along(loco, front); cars.forEach((c, i) => along(c, front - GAP * (i + 1) - .012)); }
    // مواضع وقوف القطار بعد كل إجابة: عند آخر الجزء الملتحم
    const stop = n => n ? (n - 1) * STEP + STEP * .12 : HOME + STEP * .16;
    const solvedId = i => stations[0].tasks[i].answer;
    async function roll(to, seconds) { const from = front; if (to <= from) return; z.effect('whistle', {gain: .5}); await z.tween(seconds, k => { front = from + (to - from) * k; lay(); steam(k < 1 ? .5 : 0); }, 'inOut'); }
    function steam(power) { puffTimer += power; if (puffTimer > 3) { puffTimer = 0; const q = new T.Vector3(0, 1.9, .95).applyMatrix4(loco.matrixWorld); z.fx.puff('steam', q.x, q.y, q.z, {n: 2}); } }
    z.update((dt, t) => {
      loco.children[0].position.y = Math.sin(t * 5) * .012;
      if (!laps) { if (Math.random() < dt * 1.2) { puffTimer = 3; steam(.1); } return; }
      // بعد اكتمال السكة يدور القطار بلا توقف، ويبطئ إن وقف الدب أمامه
      const ahead = point(front + GAP * 1.1), blocked = !riding && Math.hypot(z.player.x - ahead.x, z.player.z - ahead.z) < 2.6;
      speed += ((blocked ? 0 : riding ? .3 : .2) - speed) * Math.min(1, dt * 1.6); front += speed * dt; lay(); steam(dt * 14 * speed * 5);
    });
    // ركوب القطار بعد اكتماله
    let riding = false;
    z.interact({get x() { return loco.position.x; }, get z() { return loco.position.z; }, r: 4.2, up: 2, label: 'اركب القطار', when: () => laps && !riding, run() { riding = true; z.effect('whistle', {gain: .5}); z.carry(cars[0], {x: 0, y: .72, z: 0}, {sit: true}); offRide = z.now; } });
    let offRide = 0; const hopOff = $('#act');
    z.update(() => { if (riding) { hopOff.hidden = false; hopOff.querySelector('span').textContent = 'انزل'; if (z.now - offRide > .5) hopOff.onclickOnce ??= hopOff.addEventListener('click', () => { hopOff.onclickOnce = null; if (!riding) return; riding = false; const a = front - GAP, q = point(a, R - 4); z.drop(q.x, q.z); }, {once: true}) || true; } });

    // ---- المشهد: مبنى المحطة والرصيف والساعة وجسر الماء والأشجار
    const st = {x: Math.sin(HOME) * 21, z: Math.cos(HOME) * 21}, face = HOME + Math.PI;
    b.push({x: st.x, y: 1.1, z: st.z, ry: face});
    b.box(9.4, .5, 3, 0xe6c48e, {y: .1, z: 1.1, r: .1}).box(9.6, .12, .5, 0xfff3d6, {y: .38, z: 2.4, r: .04});
    b.box(5.6, 2.9, 2.8, 0xfff0d2, {y: 1.75, z: -.6, r: .14}).box(5.9, .3, 3.1, 0xb8693a, {y: .45, z: -.6, r: .08});
    for (const s of [-1, 1]) { b.box(3.4, .2, 4.2, 0x3f7fd6, {x: s * 1.55, y: 3.62, z: -.4, rz: -s * .42, r: .07}); b.box(.9, 1.1, .1, 0x7ec8ea, {x: s * 1.85, y: 1.95, z: .82, r: .04}); b.box(1.1, .12, .2, 0xb8693a, {x: s * 1.85, y: 1.36, z: .86, r: .03}); b.cyl(.08, .1, 2.4, 0xb8693a, {x: s * 4.2, y: 1.5, z: 1.9}); b.model('lamp-standing', {x: s * 3.5, y: .35, z: 1.9, s: .8}); }
    b.box(1.1, 1.9, .12, 0x8a4f28, {y: 1.35, z: .82, r: .05}).sphere(.07, 0xffd24a, {x: .36, y: 1.35, z: .92});
    b.box(1.7, 2.6, 1.7, 0xffe3b4, {y: 4.7, z: -.6, r: .12}).cone(1.5, 1.5, 0xf06a4d, {y: 6.75, z: -.6, seg: 4, ry: Math.PI / 4}).sphere(.16, 0xffd24a, {y: 7.6, z: -.6});
    b.pop(); ground.solid({x: st.x, z: st.z, hw: 4.8, hd: 1.6, ry: face, y1: 1.45}); { const q = {x: st.x - Math.sin(HOME) * -.6, z: st.z - Math.cos(HOME) * -.6}; ground.solid({x: q.x, z: q.z, hw: 2.9, hd: 1.5, ry: face, y1: 7, sight: true}); }
    const local = (x, y, zz) => { const v = new T.Vector3(x, y, zz).applyAxisAngle(new T.Vector3(0, 1, 0), face); return [st.x + v.x, 1.1 + v.y, st.z + v.z, face]; };
    z.add(Kit.label('مَحَطَّةُ الصُّوَرِ', 3.6, .85, {font: 'Baloo', y: .66}), ...local(0, 3.05, .88));
    const clock = Kit.board(1.25, 1.25, (c, w) => { c.fillStyle = '#7a4a21'; c.beginPath(); c.arc(w/2, w/2, w * .49, 0, 7); c.fill(); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(w/2, w/2, w * .42, 0, 7); c.fill(); c.fillStyle = '#7a4a21'; c.font = w * .15 + 'px Baloo'; ['١٢','٣','٦','٩'].forEach((n, i) => c.fillText(n, w/2 + Math.sin(i * Math.PI/2) * w * .32, w/2 - Math.cos(i * Math.PI/2) * w * .32 + w * .055)); c.lineWidth = w * .035; c.lineCap = 'round'; c.beginPath(); c.moveTo(w/2, w/2); c.lineTo(w * .5, w * .28); c.moveTo(w/2, w/2); c.lineTo(w * .64, w * .55); c.stroke(); });
    z.add(clock, ...local(0, 4.75, .27));
    // وسط الساحة: حوض زهور منخفض لا يحجب الدب، وصناديق
    b.cyl(1.6, 1.6, .1, 0x8a5a34, {x: 0, y: 1.47, z: -1.2, seg: 20});
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .35 + (i % 4) * .33; b.model(['flower-red-c', 'flower-yellow-c', 'flower-purple-a'][i % 3], {x: Math.sin(a) * r, y: 1.5, z: -1.2 + Math.cos(a) * r, s: 3.2, sway: .2, shadow: false}); }
    b.cyl(1.9, 2.1, .5, 0xe6c48e, {x: 0, y: 1.2, z: -1.2, seg: 20}); ground.solid({x: 0, z: -1.2, r: 1.9, y1: 1.45, surface: 'stone'});
    for (const [n, x, zz, s, r] of [['crate-a-big', 3.2, -3.4, 4.5, .3], ['crate-b-small', 2.4, -4.1, 4.5, 1], ['barrel', 3.9, -2.4, 4.5, 0], ['haybale', -4.1, 2.6, 4, .6], ['cart-merchant', -7.4, -7.2, 3, .8]]) z.put(n, x, zz, {s, ry: r, solid: n === 'cart-merchant' ? 1.3 : .55, tall: 1});
    z.scatter(['tree-1-a', 'tree-7-a', 'tree-1-b', 'tree-5-a', 'tree-6-a'], 34, {from: 19.5, to: 31, s: [1.3, 2.1], solid: .28, sway: .5, clear: 1.4, avoid: [{...st, r: 8}]});
    z.scatter(['bush-1-c', 'bush-3-c', 'rock-3-e', 'bush-1-c'], 26, {from: 4, to: 31, s: [1.1, 1.9], clear: .5});
    z.scatter(['flower-purple-a', 'flower-red-c', 'flower-yellow-c', 'mushroom-red-group'], 60, {from: 4, to: 30, s: [2.6, 3.8], clear: .3, sway: .2});
    // مسار القفز إلى السر: صناديق ثم سقف
    const steps = [[-15.5, -17, 2.7], [-18.5, -15.2, 3.9], [-21.4, -12.4, 5.1], [-23.6, -8.8, 6.2]];
    steps.forEach(([x, zz, y], i) => { z.platform(x, y, zz, 2.6, 2.6, {ry: i * .4, color: tints[i]}); b.box(.4, y - ground.height(x, zz) + 1, .4, 0x9a5b30, {x, y: (y + ground.height(x, zz)) / 2 - .6, z: zz}); });
    b.model('tent', {x: -23.6, y: 6.2, z: -8.8, s: 2});
    z.quill = {x: -23.6, y: 7.4, z: -8.8};
    z.letters = [{x: 0, z: 4.8}, {x: -6.4, z: -6.2}, {x: 18.6 * Math.sin(2.2), z: 18.6 * Math.cos(2.2), up: 1.5}];

    let shown = 0;
    function restore(n) {
      shown = n; pieces.forEach((g, i) => { g.visible = i < n; g.scale.setScalar(1); });
      while (cars.length) Kit.dispose(cars.pop());
      for (let i = 0; i < n; i++) { const c = wagon(tints[i], solvedId(i)); z.root.add(c); cars.unshift(c); }
      front = stop(n); laps = n >= 8; if (laps) front = 7 * STEP; lay();
    }
    return {
      restore,
      present(i, q, choices) {
        const slots = z.row(i, 4, {gap: 2.5, forward: 8.9, up: 1.75, stand: 6}), wagons = choices.map((id, k) => { const g = wagon(tints[(i * 3 + k * 2) % 8]); g.position.set(slots[k].x, 1.28, slots[k].z); g.rotation.y = z.spots[i].yaw + Math.PI / 2; z.root.add(g); z.pop(g, .4 + k * .1); return g; });
        slots.forEach(s => s.y = 2.85);
        return {
          slots, size: 1.75, style: 'wood', yaw: z.spots[i].yaw, pitch: .2, stand: z.at(i, 0, -.2),
          also: [{...z.at(i, 0, 8.9), y: 1.2}],
          miss(j) { const g = wagons[j], x = g.position.x, zz = g.position.z, a = z.spots[i].yaw; z.tween(.5, k => { const o = Math.sin(k * 18) * .1 * (1 - k); g.position.set(x - Math.cos(a) * o, 1.28, zz + Math.sin(a) * o); }, 'linear'); },
          async solve(j) {
            const chosen = wagons[j], id = choices[j], from = chosen.position.clone(), ry = chosen.rotation.y;
            const real = wagon(tints[(i * 3 + j * 2) % 8], id); real.position.copy(from); real.rotation.y = ry; z.root.add(real); Kit.dispose(chosen); wagons[j] = null;
            // تلتحم السكة
            const g = pieces[i]; g.visible = true; z.effect('hammer', {variants: 2}); await z.tween(.55, k => { g.scale.setScalar(Math.max(.01, k)); }, 'pop'); if (!z.alive) return;
            z.effect('rail'); const q = point(i * STEP); z.fx.puff('spark', q.x, 1.5, q.z); shown = i + 1;
            // يتقدم القطار ثم تلحق به العربة
            await roll(stop(i + 1), 1.7); if (!z.alive) return;
            const end = point(front - GAP - .012), ea = front - GAP - .012 + Math.PI / 2; let turn = Math.atan2(Math.sin(ea - ry), Math.cos(ea - ry));
            const others = cars.map(c => c.userData.a = 0); const shift = {k: 0};
            await z.tween(.9, k => { real.position.set(from.x + (end.x - from.x) * k, from.y + (wheelY - from.y) * k + Math.sin(k * Math.PI) * 1.1, from.z + (end.z - from.z) * k); real.rotation.y = ry + turn * k; cars.forEach((c, n) => along(c, front - GAP * (n + 1 + k) - .012)); }, 'inOut'); if (!z.alive) return;
            cars.unshift(real); lay(); z.effect('rail'); z.fx.puff('dust', end.x, 1.4, end.z, {n: 8});
          },
          next: i < 7 ? {label: 'اركب القطار', async run() {
            if (cars.length <= i) restore(i + 1);
            z.carry(cars[0], {x: 0, y: .78, z: 0}); z.release(); await roll(i * STEP + STEP * .44, 2.2); if (!z.alive) return; const q = z.at(i + 1, 3.2, -1); z.drop(q.x, q.z); z.effect('land');
          }} : null,
          close() { wagons.forEach(g => g && Kit.dispose(g)); if (cars.length < shown) restore(shown); },
        };
      },
      async finish() { front = 7 * STEP; laps = true; z.shot([0, 17, -20], [0, 1, 2], {k: 1.2}); z.effect('whistle', {gain: .6}); await z.wait(4.4); },
      exit: {x: 0, z: 2.2},
    };
  },
};
