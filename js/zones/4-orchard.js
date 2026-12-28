// بستان الأصوات: دربٌ يلتفّ صاعدًا حول شجرة عملاقة. الثمرة الصحيحة تسقط في السلة فتنمو من جانبي الدرب أغصانٌ تصنع نفقًا مزهرًا يبقى.
{
  const TAU = Math.PI * 2, STEP = .72, FIRST = .35, BROOK = FIRST + 1.5 * STEP, TOP = 7.2;
  const radius = a => a <= 4.9 ? 29.5 - 2.05 * a : 19.45 - (a - 4.9) * 9, rise = a => 1.25 + .72 * Math.min(4.9, a);
  const polar = (a, r, h) => [Math.sin(a) * r, Math.cos(a) * r, h];
  const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  const trail = Array.from({length: 51}, (_, i) => polar(i * .1 - .1, radius(i * .1 - .1), rise(i * .1 - .1)));
  trail.push(polar(5.1, 17.8, 5), polar(5.3, 15.6, 5.3), polar(5.5, 12.8, 5.9), polar(5.62, 9.8, 6.6), polar(5.7, 6.4, TOP));
  const cut = 14.7; // موضع الجدول بين نقاط الدرب
  const TILT = [-.16, .2, -.05, .24, -.22, .1, -.12], FORWARD = 6.4;
  const spots = TILT.map((t, i) => { const a = FIRST + i * STEP; return {x: Math.sin(a) * radius(a), z: Math.cos(a) * radius(a), yaw: a + Math.PI + t}; });
  // درجات البستان: كل بضعة أمتار مصطبة
  const steps = (v, size) => { const n = Math.floor(v / size), f = v / size - n; return n + smooth(.82, 1, f); };
  function base(x, z) {
    const r = Math.hypot(x, z), a = (Math.atan2(x, z) + TAU) % TAU;
    const h = a > 5.3 ? rise(5) + (rise(0) - rise(5)) * smooth(5.45, 6.2, a) : rise(a), rp = a > 5.3 ? 17 + (29.5 - 17) * smooth(5.45, 6.2, a) : radius(a), d = rp - r;
    let y = d > 0 ? Math.min(TOP - .5, h + .15 + steps(Math.max(0, d - 2), 5.2) * 1.35) : Math.max(.95, h - .1 - steps(Math.max(0, -d - 1.2), 4.4) * 1.25);
    y += Math.sin(x * .4) * Math.cos(z * .37) * .12; y -= Math.max(0, r - 34.5 - Math.sin(a * 4) * 1.6) * .8;
    const away = Math.cos(a - BROOK) > 0 ? Math.abs(Math.sin(a - BROOK)) * r : 99;
    return y - (r > 8 ? (1 - smooth(.7, 2.3, away)) * 1.05 : 0);
  }
  Zones[3] = {
    title: 'بستان الأصوات', surface: 'grass', ambient: [['bird', 2, .35], ['leaves', 2, .3], ['bird', 2, .28]],
    theme: {sky: ['#4a9df0', '#a9d8f7', '#ffe6d3'], fog: ['#ffe9d8', 60, 240], sea: ['#7ce3cf', '#35a5cf'], hemi: ['#fff7f2', '#e2c893', 1.75], sun: ['#ffedc6', 2.45], sunWay: [-.42, .8, .5], glow: '#ffcf9a', mountainTint: '#ffe9e0', cloudTint: '#fff3ee'},
    start: {...(([x, z]) => ({x, z}))(polar(.02, radius(.02))), yaw: Math.PI / 2 + .1},
    spots,
    ground: {
      seed: 41, level: 1.2, base,
      colors: {grass: '#8cc63f', grass2: '#bfe05a', path: '#f8dfb4', edge: '#d99a5b', cliff: '#f0d3a2', ink: '#94572c'},
      paths: [{points: trail.slice(0, 15), width: 3.6, soft: 2.3}, {points: trail.slice(17), width: 3.6, soft: 2.3}],
      flats: [{x: 0, z: 0, r: 6.2, h: TOP, soft: 4, color: '#f8dfb4'}, ...spots.map((s, i) => ({x: s.x + Math.sin(s.yaw) * (FORWARD + .6), z: s.z + Math.cos(s.yaw) * (FORWARD + .6), r: 3.6, h: rise(FIRST + i * STEP), soft: 2.6, hidden: true}))],
    },
    build,
  };

  function build(z) {
    const {T, ground, statics: b} = z, V = (x, y, zz) => new T.Vector3(x, y, zz);
    const GREEN = [0x6fb83a, 0x86cc45, 0x5aa636, 0x9ad653], PINK = [0xffb3c9, 0xffd0dc, 0xff98b5, 0xfff0f0], BARK = 0x96582f, FRUIT = 0xf2673f;
    // أنبوب ناعم يمر بنقاط، لغصن أو جذع
    // صندوق قليل المضلعات: r=0 حواف حادة للقطع الرفيعة
    const bx = (w, h, d, color, o = {}) => b.add(Kit.shape('box', [w, h, d, o.r > .07 ? o.r : 0, 1]), color, o);
    const puffy = new T.SphereGeometry(1, 9, 5), clump = new T.SphereGeometry(1, 8, 4), pip = new T.SphereGeometry(1, 6, 3), blob = (m, r, color, o, geo = puffy) => m.add(geo, color, {...o, sx: r, sz: r, sy: r * (o.sy ?? 1)});
    function tube(points, r0, r1, sides = 7, first = 0, end = 99) {
      const n = points.length, P = [], N = [], I = [], up = V(0, 1, 0), t = V(), u = V(), w = V();
      points.forEach((p, i) => {
        if (i < first || i > end) return; const j = i - first;
        t.subVectors(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)]).normalize(); u.crossVectors(t, Math.abs(t.y) > .95 ? V(1, 0, 0) : up).normalize(); w.crossVectors(t, u);
        const r = r0 + (r1 - r0) * i / (n - 1);
        for (let k = 0; k < sides; k++) { const a = k / sides * TAU, c = Math.cos(a), s = Math.sin(a), x = u.x * c + w.x * s, y = u.y * c + w.y * s, q = u.z * c + w.z * s; P.push(p.x + x * r, p.y + y * r, p.z + q * r); N.push(x, y, q);
          if (j) { const a0 = (j - 1) * sides + k, a1 = (j - 1) * sides + (k + 1) % sides, b0 = j * sides + k, b1 = j * sides + (k + 1) % sides; I.push(a0, a1, b0, a1, b1, b0); } }
      });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
    }
    // زهرة بخمس بتلات، وورقة مطوية
    const flower = (() => { const P = [0, .02, 0], N = [0, 1, 0], I = []; for (let k = 0; k < 15; k++) { const a = k / 15 * TAU, r = k % 3 ? 1 : .52; P.push(Math.sin(a) * r, k % 3 ? .3 : .06, Math.cos(a) * r); N.push(0, 1, 0); I.push(0, 1 + k, 1 + (k + 1) % 15); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; })();
    const hoop = new T.TorusGeometry(1, .1, 5, 14);
    const heart = new T.ConeGeometry(.3, .16, 6, 1, true); heart.translate(0, .14, 0);
    const leaf = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, .34, .1, .45, 0, 0, 1.1, -.34, .1, .45], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, .3, .9, 0, 0, 1, 0, -.3, .9, 0], 3)); g.setIndex([0, 2, 1, 0, 3, 2, 0, 1, 2, 0, 2, 3]); return g; })();
    const rnd = z.rand, pick = list => list[Math.floor(z.random() * list.length)];
    const bloom = (m, x, y, zz, s, color, rx = 0, rz = 0) => { m.add(flower, color, {x, y, z: zz, s, rx, rz, ry: rnd(0, 6)}); m.add(heart, 0xffd54a, {x, y, z: zz, s, rx, rz}); };

    // ---------- الدرب مقيسًا بالطول
    const curve = (() => {
      const pts = trail.map(([x, zz, h]) => ({x, z: zz, h})), len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
      return {total: len.at(-1), at(s) { let i = 1; while (i < len.length - 1 && len[i] < s) i++; const k = Math.max(0, Math.min(1, (s - len[i - 1]) / (len[i] - len[i - 1]))), a = pts[i - 1], c = pts[i], prev = pts[Math.max(0, i - 2)], next = pts[Math.min(pts.length - 1, i + 1)];
        const d0 = Math.atan2(c.x - prev.x, c.z - prev.z), d1 = Math.atan2(next.x - a.x, next.z - a.z); return {x: a.x + (c.x - a.x) * k, z: a.z + (c.z - a.z) * k, h: a.h + (c.h - a.h) * k, dir: d0 + Math.atan2(Math.sin(d1 - d0), Math.cos(d1 - d0)) * k}; },
        near(x, zz) { let best = 0, far = 1e9; for (let s = 0; s < this.total; s += .5) { const q = this.at(s), d = Math.hypot(q.x - x, q.z - zz); if (d < far) { far = d; best = s; } } return best; }};
    })();
    const stops = spots.map(s => curve.near(s.x, s.z));

    // ---------- أجزاء النفق السبعة: قطع مرتبة من الجذر إلى القمة، تنمو بزيادة ما يُرسم منها
    const HALF = 3.85, HIGH = 6.7;
    const tunnel = stops.map((from, i) => {
      const s0 = from + 4.4, s1 = i < 6 ? stops[i + 1] - 4.4 : curve.total - 1.6, n = Math.max(3, Math.round((s1 - s0) / 2.9) + 1), parts = [];
      const place = (s, side, y) => { const q = curve.at(s); return V(q.x - Math.cos(q.dir) * side, q.h + y, q.z + Math.sin(q.dir) * side); };
      const shell = (s, t, out = 1) => { const a = t * Math.PI, c = Math.cos(a); return place(s, Math.sign(c) * Math.abs(c) ** .82 * HALF * out, Math.sin(a) * HIGH * out - .1); }; // t: ‏0 يمين، ‏.5 القمة، 1 يسار
      const m = new Kit.Builder(), put = (order, draw) => { const k = m.parts.length; draw(m); for (let j = k; j < m.parts.length; j++) parts.push({order, part: m.parts[j]}); };
      for (let h = 0; h < n; h++) {
        const s = s0 + (s1 - s0) * h / (n - 1);
        for (const flip of [0, 1]) {
          const pts = Array.from({length: 10}, (_, k) => { const t = k / 9 * .5; const q = shell(s + Math.sin(k * 1.3 + h) * .13, flip ? 1 - t : t); return q; });
          for (let k = 0; k < 9; k += 3) put(k / 9 * .8, m => m.add(tube(pts, .27, .1, 6, k, k + 3), BARK));
          const q = place(s, flip ? -HALF : HALF, 0); blob(b, .5, 0xa86a3c, {x: q.x, y: ground.height(q.x, q.z) - .05, z: q.z, sy: .4, shadow: false}, pip); for (const r of [0, 2.1, 4.2]) b.add(leaf, pick(GREEN), {x: q.x, y: ground.height(q.x, q.z) + .1, z: q.z, ry: r + h, rx: -.8, s: .7});
          ground.solid({x: q.x, z: q.z, r: .26, y1: q.y + 4, sight: false, on: false, arch: i});
        }
      }
      // عروق تصل الأقواس ثم أوراق وزهور
      for (const t of [.24, .42, .58, .76]) put(.45 + (.5 - Math.abs(t - .5)) * .6, m => m.add(tube(Array.from({length: 7}, (_, k) => shell(s0 + (s1 - s0) * k / 6, t + Math.sin(k * 2.1 + t * 20) * .025)), .075, .075, 3), 0x7d9a3a));
      const area = s1 - s0 + 1, clumps = Math.round(area * 4.7);
      for (let k = 0; k < clumps; k++) { const t = k % 7 === 0 ? rnd(.1, .25) + (k % 2 ? 0 : .65) : rnd(.27, .73), p = shell(rnd(s0 - .4, s1 + .4), t, 1.03), s = rnd(.6, 1.02); put(.3 + (.5 - Math.abs(t - .5)) * 1.15, m => blob(m, s, pick(GREEN), {x: p.x, y: p.y, z: p.z, sy: .62, ry: rnd(0, 6), shade: .3, sway: .5}, clump)); }
      for (let k = 0; k < area * 6; k++) { const t = rnd(.05, .95), p = shell(rnd(s0 - .5, s1 + .5), t, 1.05); put(.36 + (.5 - Math.abs(t - .5)) * 1.1, m => m.add(leaf, pick(GREEN), {x: p.x, y: p.y, z: p.z, s: rnd(.45, .8), rx: rnd(-.5, 1.2), ry: rnd(0, 6), sway: .6})); }
      for (let k = 0; k < area * 5; k++) { const t = rnd(.04, .96), inside = k % 2, q = curve.at(s0), p = shell(rnd(s0 - .3, s1 + .3), t, inside ? .9 : 1.13), tilt = (.5 - t) * Math.PI; put(.7 + rnd(0, .3), m => { const c = V(-Math.cos(q.dir) * Math.cos(t * Math.PI), Math.sin(t * Math.PI) + .15, Math.sin(q.dir) * Math.cos(t * Math.PI)).multiplyScalar(inside ? -1 : 1).normalize(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), c), 'YXZ'), o = {x: p.x, y: p.y, z: p.z, rx: e.x, ry: e.y, rz: e.z, s: rnd(.26, .42)}; m.add(flower, pick(PINK), o); m.add(heart, 0xffd54a, o); }); }
      parts.sort((a, c) => a.order - c.order);
      // الأغصان والأوراق الكبيرة تلقي ظلًا، والزهور والوريقات لا
      const meshes = [true, false].map(big => { m.parts = parts.filter(p => (p.part.geo.index.count > 90) === big).map(p => p.part); const mesh = m.mesh({shadow: big}), count = mesh.geometry.index.count / 3; z.root.add(mesh); mesh.visible = false; return {mesh, count}; });
      const mid = curve.at((s0 + s1) / 2);
      return {mid, shell, s0, s1, meshes, grow(k) { for (const {mesh, count} of meshes) { mesh.visible = k > 0; mesh.geometry.setDrawRange(0, Math.floor(count * k) * 3); } }};
    });

    // ---------- الشجرة العملاقة على الربوة
    b.push({x: 0, y: TOP, z: 0});
    b.add(tube([V(0, -1, 0), V(.1, 2, .1), V(.35, 5, .2), V(.1, 9, -.1), V(-.3, 13, 0), V(0, 17.5, .2)], 2.25, 1.35, 12), BARK);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + .35, c = Math.sin(a), s = Math.cos(a), l = k % 2 ? 1 : .8; b.add(tube([V(c * 1.2, 3.2, s * 1.2), V(c * 2.1, 1.35, s * 2.1), V(c * 3.1 * l, .4, s * 3.1 * l), V(c * 4.5 * l, -.25, s * 4.5 * l)], .75, .2, 7), k % 2 ? 0x8a4f2a : BARK); }
    const crown = [[0, 23.5, 0, 6.2], [5.6, 20, 2.4, 4.6], [-5.2, 20.4, 3.2, 4.7], [1.4, 19.8, -6, 4.8], [-4.4, 20.2, -4.2, 4.5], [5, 20.6, -3.4, 4.3], [.6, 19.4, 6.4, 4.4], [8.6, 18.2, -.6, 3.1], [-8.6, 18.4, -.4, 3.2], [3.8, 25.4, 2.6, 3.8], [-3.4, 25.2, -2.4, 3.8]];
    crown.forEach(([x, y, zz, r], k) => { b.sphere(r, GREEN[k % 4], {x, y, z: zz, sy: .72, seg: 13, shade: .42, sway: .5}); if (k && k < 9) b.add(tube([V(0, 12.5 + k * .3, 0), V(x * .45, 15.2, zz * .45), V(x * .85, y - r * .5, zz * .85)], .75, .3, 6), BARK); });
    const spread = (k, dy) => { const [x, y, zz, r] = crown[k % crown.length], a = rnd(0, TAU), u = dy ?? rnd(-.35, .9), w = Math.sqrt(1 - u * u); return [x + Math.sin(a) * w * r, y + u * r * .72, zz + Math.cos(a) * w * r, a, Math.acos(u)]; };
    for (let k = 0; k < 20; k++) { const [x, y, zz] = spread(k + 1, -.55); blob(b, .66, [FRUIT, 0xffa63a, 0xf2673f][k % 3], {x, y: y - .5, z: zz}, clump).cyl(.05, .05, .5, BARK, {x, y: y + .2, z: zz, seg: 4}).add(leaf, GREEN[1], {x, y: y + .1, z: zz, s: .9, ry: k}); }
    b.pop();
    // باب صغير مستدير ونافذة في الجذع
    const doorway = 5.7; b.push({ry: doorway, y: TOP}); b.sphere(.95, 0x6b3a1e, {z: 1.95, y: 1.15, sz: .42, seg: 14}).sphere(.8, 0x3aa0c8, {z: 2.12, y: 1.15, sz: .35, seg: 14}).sphere(.09, 0xffd24a, {x: .42, y: 1.15, z: 2.4, seg: 8}).sphere(.52, 0x6b3a1e, {x: .3, y: 4.3, z: 1.75, sz: .4, seg: 12}).sphere(.4, 0xffe27a, {x: .3, y: 4.3, z: 1.86, sz: .4, seg: 12}); b.pop();
    ground.solid({x: 0, z: 0, r: 2.35, y1: 26});
    // زهور التاج تزيد مع كل إجابة
    const crownBloom = (() => { const m = new Kit.Builder(); for (let k = 0; k < 168; k++) { const [x, y, zz, a, tilt] = spread(k), e = {x, y: y + TOP, z: zz, ry: a, rx: tilt, s: rnd(.55, .95)}; m.add(flower, pick(PINK), e); m.add(heart, 0xffd54a, e); } const mesh = m.mesh({shadow: false}), count = mesh.geometry.index.count; z.root.add(mesh); return k => { mesh.visible = k > 0; mesh.geometry.setDrawRange(0, Math.floor(count / 3 * k) * 3); }; })();

    // ---------- الجدول والجسر
    const flow = Kit.board(1, 2, (c, w, h) => { c.fillStyle = '#6fd3ea'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = w * (.06 + .88 * ((i * .37) % 1)), y = (i * 53) % h; c.fillStyle = i % 3 ? 'rgba(255,255,255,.55)' : 'rgba(56,160,214,.55)'; for (const o of [0, -h, h]) { c.beginPath(); c.ellipse(x, y + o, w * .025, h * (.05 + (i % 4) * .02), 0, 0, 7); c.fill(); } } c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(0, 0, w * .05, h); c.fillRect(w * .95, 0, w * .05, h); }, {density: 128, shine: false, transparent: false});
    { const P = [], N = [], U = [], I = [], x = Math.sin(BROOK), zz = Math.cos(BROOK), rows = []; for (let r = 37; r >= 7.6; r -= .6) rows.push({r, y: Math.max(rows.at(-1)?.y ?? -.02, Math.min(ground.height(x * r, zz * r) + .42, TOP - .6), .02)});
      let along = 0; rows.forEach((q, i) => { if (i) along += Math.hypot(.6, q.y - rows[i - 1].y); const w = 1.35 + Math.sin(q.r * .8) * .18; for (const s of [-1, 1]) { P.push(x * q.r + zz * s * w, q.y, zz * q.r - x * s * w); N.push(0, 1, 0); U.push((s + 1) / 2, along / 3.4); } if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
      flow.geometry = g; flow.material.side = T.DoubleSide; flow.material.map.wrapS = flow.material.map.wrapT = T.RepeatWrapping; flow.receiveShadow = true; z.root.add(flow);
      rows.forEach((q, i) => { if (i && q.y - rows[i - 1].y > .28) for (let k = -2; k <= 2; k++) { const r = rows[i - 1].r + .3; blob(b, .26, 0xffffff, {x: x * r + zz * k * .5, y: rows[i - 1].y + .05, z: zz * r - x * k * .5, sy: .6, shadow: false}, pip); } });
      for (let k = 0; k < 24; k++) { const r = rnd(9, 36), s = (k % 2 ? 1 : -1) * rnd(1.6, 2.3), px = x * r + zz * s, pz = zz * r - x * s; if (z.onPath(px, pz) < .6 || Math.abs(r - radius(BROOK)) < 3) continue; b.model(k % 8 ? 'rock-6-a' : 'waterplant-c', {x: px, y: ground.height(px, pz) - .05, z: pz, shadow: false, s: k % 8 ? rnd(2.4, 4.4) : 4, ry: k}); }
      // نبع أسفل الشجرة
      b.torus(1.7, .34, 0xdcc6a0, {x: x * 7.4, y: TOP - .75, z: zz * 7.4, rx: Math.PI / 2, seg: 14});
    }
    { const r = radius(BROOK), mid = {x: Math.sin(BROOK) * r, z: Math.cos(BROOK) * r}, dir = Math.PI / 2 + BROOK - .06, h = rise(BROOK), n = 13, long = 8.6;
      for (let k = 0; k < n; k++) { const t = (k + .5) / n * 2 - 1, y = h + .1 + (1 - t * t) * .75 + t * .1, x = mid.x + Math.sin(dir) * t * long / 2, zz = mid.z + Math.cos(dir) * t * long / 2, tilt = t * .33;
        bx(3.9, .16, long / n - .05, k % 2 ? 0xe9a95f : 0xf0bb74, {x, y, z: zz, ry: dir, rx: tilt, r: .03}); ground.solid({x, z: zz, hw: 1.95, hd: long / n / 2 + .06, ry: dir, y0: y - .3, y1: y + .08, walk: true, surface: 'wood', sight: false});
        for (const s of [-1, 1]) { const px = x + Math.cos(dir) * s * 1.98, pz = zz - Math.sin(dir) * s * 1.98; if (k % 3 === 0) b.cyl(.13, .13, 1.15, 0xb8693a, {x: px, y: y + .5, z: pz, seg: 8}).sphere(.2, 0xffd24a, {x: px, y: y + 1.15, z: pz, seg: 8}); bx(.15, .15, long / n + .06, 0xc87b45, {x: px, y: y + .82, z: pz, ry: dir, rx: tilt, r: .03}); }
      }
      for (const s of [-1, 1]) ground.solid({x: mid.x + Math.cos(dir) * s * 2, z: mid.z - Math.sin(dir) * s * 2, hw: .14, hd: long / 2 - .5, ry: dir, y0: h - .5, y1: h + 1.6, wall: true, sight: false});
    }

    // ---------- سبع محطات: شجرة، عريشة، شجيرات، غصن مائل، حائط أخضر، حبل بين شجرتين، قوس
    const fruitR = .8, stations7 = [];
    const canopy = (list, tone) => list.forEach(([x, y, zz, r], k) => b.sphere(r, tone[k % tone.length], {x, y, z: zz, sy: .7, seg: 9, shade: .4, sway: .35}));
    const trunk = (x, y, zz, r, lean = 0) => { b.add(tube([V(x - lean, -.4, zz), V(x - lean * .8, y * .35, zz + .1), V(x - lean * .2, y * .7, zz - .05), V(x, y, zz)], r, r * .55, 8), BARK); };
    const tops = [
      () => { trunk(0, 5.4, -1.9, .62); for (const s of [-1, 1]) b.add(tube([V(0, 3.4, -1.8), V(s * 1.5, 4.7, -1.2), V(s * 3, 5.3, -.6)], .3, .14, 6), BARK); canopy([[0, 6.6, -1.4, 2.5], [2.6, 5.9, -.8, 1.9], [-2.6, 5.9, -.8, 1.9], [0, 5.5, -.2, 1.5], [1.4, 7.4, -1.8, 1.5]], [0x8ad04a, 0x74bf3c, 0x9bdc5a]); },
      () => { for (const s of [-1, 1]) for (const d of [.5, -1.6]) { bx(.3, 5, .3, 0xc87b45, {x: s * 3.7, y: 2.2, z: d, r: .05}); } for (const d of [.5, -1.6]) bx(8.3, .26, .3, 0xb8693a, {y: 4.8, z: d, r: .06}); for (let k = -4; k <= 4; k++) bx(.2, .18, 3.3, 0xe0a45c, {x: k * .92, y: 5, z: -.55, r: .04}); for (let k = 0; k < 17; k++) blob(b, rnd(.45, .75), pick([0x74bf3c, 0x8ad04a, 0xffb3c9]), {x: (k - 8) * .5, y: 5.25 + rnd(-.1, .15), z: rnd(-1.6, .6), sy: .6, shade: .25}); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.sphere(.5, GREEN[k], {x: s * 3.7, y: .5 + k * 1.2, z: .5, sy: .7, seg: 7, shade: .25}); },
      () => { for (let k = 0; k < 7; k++) { const x = (k - 3) * 1.35; b.sphere(1.25 + (k % 2) * .25, GREEN[k % 4], {x, y: 1.2 + (k % 2) * .4, z: -1.5 - (k % 2) * .5, sy: 1.1, seg: 11, shade: .4}); } bx(9, .7, .5, 0xe6c48e, {y: .2, z: -.55, r: .12}); for (let k = 0; k < 10; k++) bloom(b, (k - 4.5) * .95, .75 + rnd(0, .2), -.4, .26, pick(PINK)); },
      () => { b.add(tube([V(5, -.5, -1.4), V(4.9, 2, -1.3), V(4, 4.2, -1), V(2, 5.2, -.6), V(-.6, 5.1, -.4), V(-3.4, 4.6, -.3)], .72, .16, 8), BARK); canopy([[5, 6, -1.8, 2.3], [3.2, 6.4, -1.2, 1.8], [.8, 6.1, -.7, 1.5], [-1.4, 5.8, -.5, 1.25], [-3.4, 5.3, -.4, 1.1]], [0xffc3d4, 0xffa9c2, 0xffdbe5]); },
      () => { bx(8.6, .9, .7, 0xe6c48e, {y: .3, z: -1.6, r: .14}); bx(8, 4.6, .55, 0x74bf3c, {y: 3, z: -1.7, r: .27, shade: .3}); for (let k = 0; k < 6; k++) b.sphere(.85, GREEN[k % 4], {x: (k - 2.5) * 1.5, y: 5.35, z: -1.6, sy: .75, seg: 8, shade: .2}); for (let k = 0; k < 22; k++) { const x = rnd(-3.7, 3.7), y = rnd(1, 5); m5(x, y); } },
      () => { trunk(-4.3, 5, -1.2, .5, .4); trunk(4.3, 5, -1.2, .5, -.4); canopy([[-4.6, 6.1, -1.4, 2], [-3.2, 5.6, -1, 1.3], [4.6, 6.1, -1.4, 2], [3.2, 5.6, -1, 1.3]], [0xffa94d, 0xffc163, 0xff9a4a]); b.add(tube(Array.from({length: 9}, (_, k) => V((k / 4 - 1) * 3.9, 5.2 - (1 - (k / 4 - 1) ** 2) * .55, -.35)), .08, .08, 5), 0xc9935c); for (let k = 0; k < 9; k++) b.add(leaf, pick(GREEN), {x: (k - 4) * .85, y: 4.75, z: -.35, s: .7, rx: 1.2, ry: k}); },
      () => { for (const s of [-1, 1]) b.add(tube(Array.from({length: 8}, (_, k) => V(s * 4.2 * Math.cos(k / 7 * 1.57), Math.sin(k / 7 * 1.57) * 5.3 - .2, -.9)), .5, .22, 8), BARK); for (let k = 0; k < 13; k++) { const a = k / 12 * Math.PI; blob(b, rnd(.8, 1.15), k % 3 ? pick(GREEN) : 0xffb3c9, {x: Math.cos(a) * 4.3, y: Math.sin(a) * 5.4 + .1, z: -1.1, sy: .72, shade: .3}); } },
    ];
    function m5(x, y) { b.push({x, y, z: -1.38, rx: Math.PI / 2}); bloom(b, 0, 0, 0, .24, pick(PINK)); b.pop(); }
    function basket(m) { m.cyl(1.02, .76, .92, 0xd99a55, {y: .46, seg: 14}).add(hoop, 0xb8743a, {y: .92, rx: Math.PI / 2, s: 1.02}).add(hoop, 0xb8743a, {y: .52, rx: Math.PI / 2, s: .9}).cyl(.94, .94, .05, 0x8a5226, {y: .9, seg: 14}); }
    spots.forEach((s, i) => {
      const o = z.at(i, 0, FORWARD), y = rise(FIRST + i * STEP), frame = {x: o.x, y, z: o.z, ry: s.yaw + Math.PI}, side = 1;
      b.push(frame); tops[i]();
      b.push({z: 1.5}); basket(b); b.pop();
      // حامل الرسم
      b.push({x: side * 5.1, z: 1.3, ry: -side * .42}); for (const k of [-1, 1]) bx(.14, 3, .14, 0xb8693a, {x: k * .62, y: 1.35, rz: k * .13, rx: -.12, r: .03}); bx(.14, 2.7, .14, 0x9a5b30, {y: 1.2, z: -.6, rx: .28, r: .03}); bx(1.9, .14, .34, 0xc87b45, {y: .95, z: .12, r: .04}); bx(1.98, 1.98, .1, 0xa4632f, {y: 2, z: .03, r: .04, rx: -.12}); b.pop(); b.pop();
      const matrix = new T.Object3D(); matrix.position.set(o.x, y, o.z); matrix.rotation.y = frame.ry; matrix.updateMatrix();
      const world = (x, yy, zz) => V(x, yy, zz).applyMatrix4(matrix.matrix), picture = Kit.picture(Engine.tasks[Engine.firstOf(3) + i].q.image, 1.8), e = world(side * 5.1 - side * .04, 2.01, 1.42);
      picture.position.copy(e); picture.rotation.set(-.12, frame.ry - side * .42, 0, 'YXZ'); z.root.add(picture);
      const solid = (x, zz, r, tall = 5) => { const q = world(x, 0, zz); ground.solid({x: q.x, z: q.z, r, y1: y + tall, sight: false}); };
      solid(0, 1.5, .95, .95); solid(side * 5.1, 1.2, .7, 3); if (i === 0) solid(0, -1.9, .7); if (i === 1 || i === 5) { solid(3.7, 0, .4); solid(-3.7, 0, .4); } if (i === 3) solid(4.9, -1.3, .8); if (i === 2 || i === 4) for (let k = -3; k <= 3; k++) solid(k * 1.3, -1.4, .9); if (i === 6) { solid(4.2, -.9, .6); solid(-4.2, -.9, .6); }
      // الثمرة التي سقطت تبقى في السلة بحرفها
      const got = z.group(); got.add(fruitMesh(0)); const at = world(0, 1.2, 1.5); got.position.copy(at); got.rotation.y = frame.ry; const text = Engine.tasks[Engine.firstOf(3) + i].q.answer;
      const tag = Kit.board(1.02, 1.02, (c, w) => { c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(w / 2, w / 2, w * .48, 0, 7); c.fill(); Kit.write(c, text, w, w, {size: w * .66, color: '#4a1408', y: .66}); }); tag.position.set(0, .42, .8); tag.rotation.x = -.45; got.add(tag); got.visible = false;
      stations7.push({world, got, y});
    });
    function fruitMesh(stem) { const g = new T.Group(); g.add(z.build(m => { m.sphere(fruitR, FRUIT, {seg: 16, sy: .96}).sphere(.2, 0xffd3a8, {x: -.32, y: .42, z: .52, sz: .4, seg: 7}).cyl(.055, .07, .3 + stem, 0x7a4a21, {y: fruitR + stem / 2 + .08, seg: 5}).add(leaf, 0x6fb83a, {y: fruitR + .02, ry: 1.2, rx: -.25, s: .95}).add(leaf, 0x8ad04a, {y: fruitR + .02, ry: -1.4, rx: -.25, s: .85}); })); return g; }

    // ---------- أشجار البستان في صفوف، خارج الدرب وخارج مجال كاميرا المهام
    const views = (x, zz) => spots.some(s => { const dx = x - s.x, dz = zz - s.z, f = dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw), side = Math.abs(-dx * Math.cos(s.yaw) + dz * Math.sin(s.yaw)); return f > -20 && f < 11 && side < (f < -4 ? 4.4 : 7); });
    const brookSide = (x, zz) => { const a = Math.atan2(x, zz) - BROOK; return Math.cos(a) > 0 ? Math.abs(Math.sin(a)) * Math.hypot(x, zz) : 99; };
    let trees = 0;
    for (let r = 12; r < 36 && trees < 27; r += 4.7) for (let k = 0, n = Math.round(TAU * r / 5.4); k < n; k++) {
      const a = k / n * TAU + r * .1, x = Math.sin(a) * r + rnd(-.4, .4), zz = Math.cos(a) * r + rnd(-.4, .4), y = ground.height(x, zz);
      if (y < .8 || ground.slope(x, zz) > .45 || z.onPath(x, zz) < 3.6 || views(x, zz) || brookSide(x, zz) < 3.4 || Math.hypot(x - spots[0].x, zz - spots[0].z - 4) < 7) continue;
      const s = rnd(.9, 1.25), tone = [[0xffc0d2, 0xffa6c0], [0x86cc45, 0x6fb83a], [0xfff0ee, 0xffd6df], [0x9ad653, 0x78c240]][(Math.round(r / 4.7) + (k % 7 === 0)) % 4]; trees++;
      b.push({x, y, z: zz, ry: rnd(0, 6), s}); b.cyl(.2, .34, 2, BARK, {y: .85, seg: 7}); [[0, 2.9, 0, 1.45], [.95, 2.4, .3, .95], [-.8, 2.5, -.5, 1]].forEach(([u, v, w, q], j) => blob(b, q, tone[j % 2], {x: u, y: v, z: w, sy: .82, shade: .38, sway: .3, shadow: !j}, clump)); if (tone[0] < 0xaa0000) for (let j = 0; j < 4; j++) blob(b, .2, FRUIT, {x: Math.sin(j * 1.7) * 1.35, y: 2.6 + (j % 2) * .5, z: Math.cos(j * 1.7) * 1.35, shadow: false}, pip); b.pop();
      ground.solid({x, z: zz, r: .4, y1: y + 3, sight: false});
    }
    z.scatter(['flower-red-c', 'flower-yellow-c', 'flower-purple-a', 'mushroom-red'], 34, {from: 7, to: 34, s: [2.6, 4], clear: .35, sway: .2, shadow: false});
    z.scatter(['bush-1-c', 'rock-3-e', 'bush-1-c'], 14, {from: 9, to: 35, s: [1, 1.7], clear: 1.2});
    for (let s = 3; s < curve.total - 2; s += 2.6) for (const side of [-1, 1]) { const q = curve.at(s), w = 2.35 + (s * 7 % 1) * .4, x = q.x - Math.cos(q.dir) * w * side, zz = q.z + Math.sin(q.dir) * w * side; if (brookSide(x, zz) < 5 || stops.some(o => Math.abs(o - s) < 3.4)) continue; b.model(['flower-red-c', 'flower-yellow-c', 'flower-purple-a'][Math.round(s * 2 + side) % 3], {x, y: ground.height(x, zz) - .03, z: zz, s: 2.8, ry: s, sway: .2, shadow: false}); }

    // زينة صغيرة ثابتة (بلا ظل) في الخلايا البعيدة تُخفى حتى يقترب اللاعب
    let far = null; const farParts = () => { const list = []; z.root.traverse(o => { if (o.isMesh && !o.matrixAutoUpdate && !o.castShadow && o.material === Kit.mat) { o.geometry.computeBoundingSphere(); const c = o.geometry.boundingSphere.center; if (o.geometry.boundingSphere.radius < 30) list.push({mesh: o, x: c.x, z: c.z}); } }); return list; };

    // ---------- خلايا النحل وعربة وسلال قرب البداية
    const hives = [[.62, 24.6], [2.3, 30.6], [4.05, 27]].map(([a, r]) => ({x: Math.sin(a) * r, z: Math.cos(a) * r}));
    hives.forEach((h, k) => { h.y = ground.height(h.x, h.z); b.push({x: h.x, y: h.y, z: h.z, ry: k * 2}); bx(1.7, .16, 1.3, 0xc87b45, {y: .72, r: .05}); for (const s of [-1, 1]) for (const d of [-1, 1]) bx(.14, .8, .14, 0x9a5b30, {x: s * .65, y: .35, z: d * .45, r: .02}); [.72, .8, .7, .5].forEach((r, j) => b.sphere(r, j % 2 ? 0xffc83d : 0xf5b32c, {y: 1.05 + j * .34, sy: .42, seg: 11})); b.sphere(.2, 0x5a3418, {y: 1.2, z: .7, sz: .5, seg: 8}); b.pop(); ground.solid({x: h.x, z: h.z, r: .9, y1: h.y + 2.2, sight: false}); });
    const bees = new T.InstancedMesh(z.build(m => { m.sphere(.14, 0xffc83d, {sz: 1.35, seg: 7}).sphere(.143, 0x5a3418, {sz: .35, seg: 7}).sphere(.09, 0x5a3418, {z: .19, seg: 6}).sphere(.11, 0xf4fbff, {x: .15, y: .12, sy: .25, seg: 5}).sphere(.11, 0xf4fbff, {x: -.15, y: .12, sy: .25, seg: 5}); }).geometry, Kit.mat, 12), dummy = new T.Object3D();
    bees.frustumCulled = false; z.root.add(bees);
    z.update((dt, t) => { flow.material.map.offset.y = t * .42 % 1; for (let k = 0; k < 12; k++) { const h = hives[k % 3], a = t * (.8 + k * .07) + k * 2.1, r = 1.3 + Math.sin(t * .7 + k) * .6; dummy.position.set(h.x + Math.sin(a) * r, h.y + 1.8 + Math.sin(t * 2.1 + k) * .45, h.z + Math.cos(a) * r); dummy.rotation.y = a + Math.PI / 2; dummy.updateMatrix(); bees.setMatrixAt(k, dummy.matrix); } bees.instanceMatrix.needsUpdate = true;
      // البعيد من النفق بلا زهور ولا ظل: لا يُرى الفرق ويخفّ الرسم
      for (let k = 0; k < 7; k++) { const g = tunnel[k], d = Math.hypot(z.player.x - g.mid.x, z.player.z - g.mid.z), [big, tiny] = g.meshes; big.mesh.castShadow = d < 13; tiny.mesh.visible = big.mesh.visible && (d < 24 || wideShot); }
      far ??= farParts(); for (const f of far) f.mesh.visible = wideShot || Math.hypot(z.player.x - f.x, z.player.z - f.z) < 27; if (Math.random() < dt * .8) { const a = Math.random() * TAU; z.fx.puff('leaf', z.player.x + Math.sin(a) * 6, z.player.y + 6, z.player.z + Math.cos(a) * 6, {n: 1, color: ['#ffc3d4', '#ffe3ea'], up: [-.4, 0], g: .3, life: [2.4, 3.4]}); } });

    // داخل النفق تتبع الكاميرا منتصف الدرب خلف الدب فلا تخترق الأغصان
    { const n = Math.floor(curve.total * 2) + 1, X = new Float32Array(n), Z = new Float32Array(n), {rig} = z.stage; for (let k = 0; k < n; k++) { const q = curve.at(k / 2); X[k] = q.x; Z[k] = q.z; }
      const off = k => (X[k] - z.player.x) ** 2 + (Z[k] - z.player.z) ** 2; let at = 0;
      z.update(dt => {
        for (let k = at % 7; k < n; k += 7) if (off(k) < off(at) - 9) at = k;
        while (at < n - 1 && off(at + 1) < off(at)) at++; while (at > 0 && off(at - 1) < off(at)) at--;
        const p = z.player; if (rig.mode !== 'follow' || rig.idle < 1.2 || p.speed < .3 || off(at) > 14) return;
        const fore = Math.min(n - 1, at + 3), back = Math.max(0, at - 3), way = Math.sin(p.heading) * (X[fore] - X[back]) + Math.cos(p.heading) * (Z[fore] - Z[back]); if (Math.abs(way) < 1.6) return;
        const k = at - Math.sign(way) * 15; if (k < 0 || k >= n) return;
        const d = Math.atan2(X[k] - p.x, Z[k] - p.z) - rig.yaw; rig.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 2.6);
      }); }

    // ---------- بوابة البستان
    { const q = curve.at(5.4), x = q.x, zz = q.z; b.push({x, y: q.h, z: zz, ry: q.dir}); for (const s of [-1, 1]) { b.cyl(.24, .32, 4.4, 0xb8693a, {x: s * 2.75, y: 2, seg: 9}).sphere(.42, FRUIT, {x: s * 2.75, y: 4.5, seg: 10}); for (let k = 0; k < 4; k++) b.sphere(.42, k % 2 ? 0xffb3c9 : GREEN[k], {x: s * 2.75 + rnd(-.2, .2), y: .3 + k * .45, z: .1, sy: .7, seg: 7, shade: .2}); ground.solid({x: x + Math.cos(q.dir) * s * 2.75, z: zz - Math.sin(q.dir) * s * 2.75, r: .36, y1: q.h + 4.4, sight: false}); } bx(5.9, .3, .3, 0xc87b45, {y: 4.4, r: .08}); bx(4.5, 1.12, .16, 0xa4632f, {y: 3.7, z: 0, r: .08}); b.pop();
      for (const s of [0, 1]) { const sign = Kit.label('بُسْتَانُ الْأَصْوَاتِ', 4.3, .98, {font: 'Baloo', y: .66}); const off = s ? .1 : -.1; z.add(sign, x + Math.sin(q.dir) * off, q.h + 3.7, zz + Math.cos(q.dir) * off, q.dir + (s ? 0 : Math.PI)); } }
    for (const [n, a, r, s] of [['barrel', .03, 32.4, 4.6], ['crate-open', .1, 32.8, 4.4], ['wheelbarrow', 1.79, 30.4, 4.4], ['crate-long-a', 3.36, 25.4, 4.6]]) z.put(n, Math.sin(a) * r, Math.cos(a) * r, {s, ry: a * 3, solid: .7, tall: 1.4});

    // ---------- مسار القفز: ألواح حول جذع الشجرة إلى عشّ
    let last; for (let k = 0; k < 6; k++) { const a = 2.6 + k * .74, r = 4.15, x = Math.sin(a) * r, zz = Math.cos(a) * r, y = TOP + 1.3 * (k + 1); bx(2.3, .3, 2, [0xc87b45, 0xe0a45c][k % 2], {x, y: y - .22, z: zz, ry: a, r: .1}); bx(2.16, .1, 1.86, 0xffe2ad, {x, y: y - .05, z: zz, ry: a}); ground.solid({x, z: zz, hw: 1.15, hd: 1, ry: a, y0: y - .36, y1: y, surface: 'wood'}); bx(.3, .3, 2.6, BARK, {x: x * .62, y: y - .45, z: zz * .62, ry: a, r: .06}); last = {x, y, z: zz}; }
    b.torus(.8, .2, 0xb07b45, {x: last.x, y: last.y + .16, z: last.z, rx: Math.PI / 2, seg: 14});
    z.quill = {x: last.x, y: last.y + .3, z: last.z};
    { const q = s => { const c = curve.at(s); return {x: c.x, z: c.z}; }; z.letters = [q((stops[0] + stops[1]) / 2), {...q((stops[3] + stops[4]) / 2), up: 2.3}, q((stops[5] + stops[6]) / 2)]; }
    let shaking = false; z.interact({x: Math.sin(doorway) * 3.6, z: Math.cos(doorway) * 3.6, r: 3.2, label: 'هزّ الشجرة', when: () => !shaking && shown >= 7, run() { shaking = true; z.effect('leaves', {variants: 2, gain: .8}); for (let k = 0; k < 14; k++) z.fx.puff('leaf', z.rand(-7, 7), TOP + 13, z.rand(-7, 7), {n: 3, color: ['#ffc3d4', '#ffe3ea', '#a5db57'], up: [-1.4, 0], g: 1.6, life: [2, 3]}); z.wait(1.4).then(() => shaking = false); }});

    // ---------- الحالة
    let shown = 0, wideShot = false;
    function restore(n) { shown = n; tunnel.forEach((g, i) => g.grow(i < n ? 1 : 0)); stations7.forEach((s, i) => s.got.visible = i < n); crownBloom(n / 7); for (const c of ground.colliders) if (c.arch !== undefined) c.on = c.arch < n; ground.refresh(); }
    const wide = [[[2.9, 2.45], [.97, 2.95], [-.97, 2.95], [-2.9, 2.45]], [[2.85, 3.1], [.95, 2.3], [-.95, 3.1], [-2.85, 2.3]], [[2.95, 2.3], [.98, 2.6], [-.98, 2.6], [-2.95, 2.3]], [[2.9, 3.2], [.97, 2.9], [-.97, 2.6], [-2.9, 2.3]], [[2.85, 2.3], [.95, 3.15], [-.95, 2.3], [-2.85, 3.15]], [[2.9, 3.1], [.97, 2.55], [-.97, 2.55], [-2.9, 3.1]], [[2.85, 2.35], [.95, 3.15], [-.95, 3.15], [-2.85, 2.35]]];
    return {
      restore,
      present(i, q, choices) {
        const {rig} = z.stage, tall = rig.w < rig.h, low = rig.h < 500, s = spots[i], st = stations7[i], side = tall && i % 2 ? 1 : -1, group = z.group();
        const plan = tall ? [[1.5, i % 2 ? 4.05 : 2.25], [.5, i % 2 ? 2.25 : 4.05], [-.5, i % 2 ? 4.05 : 2.25], [-1.5, i % 2 ? 2.25 : 4.05]] : low ? wide[i].map(([x, y]) => [x, 2.05 + (y - 2.7) * .2]) : wide[i];
        const slots = plan.map(([x, y]) => { const p = st.world(x, y, .1); return {x: p.x, y: p.y, z: p.z}; }), start = slots.map(p => ({...p})), limb = tall ? 5.4 : 4.9;
        const fruits = plan.map(([x, y], k) => { const g = fruitMesh(i === 2 ? .1 : Math.max(.2, limb - y - fruitR)); g.position.copy(slots[k]); g.rotation.y = s.yaw + Math.PI; group.add(g); z.pop(g, .4 + k * .1); return g; });
        const right = {x: -Math.cos(s.yaw), z: Math.sin(s.yaw)}; let closed = false;
        const move = (k, dx, dy, tilt) => { Object.assign(slots[k], {x: start[k].x + right.x * dx, y: start[k].y + dy, z: start[k].z + right.z * dx}); const f = fruits[k]; f.position.copy(slots[k]); f.rotation.z = tilt; };
        return {
          slots, size: 1.85, style: 'fruit', yaw: s.yaw, pitch: low ? .16 : .2, stand: low ? z.at(i, side * 3.6, 3.6) : z.at(i, side * (tall ? 1.5 : 3), tall ? 2.4 : 2.5), also: tall || low ? [] : [st.world(-side * 6, .4, 1.3)], near: 7, drop: st.world(0, 1.2, 1.5),
          miss(j) { z.effect('leaves', {variants: 2, gain: .4}); z.tween(1, k => { if (closed) return; const a = Math.sin(k * 15) * .34 * (1 - k); move(j, Math.sin(a) * 1, (1 - Math.cos(a)) * .8, a * 1.2); }, 'linear'); },
          async solve(j) {
            await z.wait(.35); if (closed || !z.alive) return;
            // تبتعد مواضع الأزرار المخفية حتى يبقى زر الثمرة الساقطة واضحًا
            const from = {...start[j]}, to = st.world(0, 1.2, 1.5), f = fruits[j];
            slots.forEach((p, k) => { if (k !== j) { const d = plan[k][0] - plan[j][0]; p.x += right.x * Math.sign(d) * 3; p.z += right.z * Math.sign(d) * 3; } });
            await z.tween(.6, k => { if (closed) return; Object.assign(slots[j], {x: from.x + (to.x - from.x) * Math.min(1, k * 1.15), y: from.y + (to.y - from.y) * k * k + Math.sin(k * Math.PI) * .25, z: from.z + (to.z - from.z) * Math.min(1, k * 1.15)}); f.position.copy(slots[j]); }, 'linear');
            if (closed || !z.alive) return; z.effect('pop', {variants: 3}); z.effect('plank', {gain: .5}); z.fx.puff('leaf', to.x, to.y + .4, to.z, {n: 14}); f.visible = false; st.got.visible = true; shown = i + 1;
            z.tween(.45, k => st.got.scale.set(1 + (1 - k) * .16, 1 - (1 - k) * .22, 1 + (1 - k) * .16), 'out');
            await z.wait(.45); if (closed || !z.alive) return;
            // تنمو الأغصان من جانبي الدرب
            const g = tunnel[i], view = rig.goal, m = g.mid, a = Math.atan2(m.x, m.z), away = tall ? 17 : i === 6 ? 13 : 11.5, turn = a - 7.5 / Math.hypot(m.x, m.z), r = Math.hypot(m.x, m.z) + away;
            z.shot([Math.sin(turn) * r, m.h + (tall ? 10.5 : 6.4), Math.cos(turn) * r], [m.x, m.h + 2, m.z], {k: 2.6}); z.effect('grow'); let puffs = 0;
            await z.tween(1.9, k => { if (closed) return; g.grow(Math.max(.02, k)); if (k * 16 > puffs) { puffs++; const p = g.shell(g.s0 + (g.s1 - g.s0) * ((puffs * .37) % 1), puffs % 2 ? .5 - k * .4 + .02 : .5 + k * .4); z.fx.puff('leaf', p.x, m.h + k * 5, p.z, {n: 3}); } }, 'inOut');
            if (closed || !z.alive) return; restore(i + 1); z.effect('leaves', {variants: 2, gain: .6}); z.fx.puff('leaf', m.x, m.h + 5.4, m.z, {n: 18, spread: 4, color: ['#ffc3d4', '#ffe3ea', '#ffffff']});
            await z.wait(.7); if (closed || !z.alive) return; rig.goal = view;
          },
          close() { closed = true; Kit.dispose(group); if (shown > i || st.got.visible) { st.got.scale.setScalar(1); restore(Math.max(shown, i + 1)); } },
        };
      },
      async finish() {
        wideShot = true;
        z.shot([-23, 30, 47], [0, 10, 0], {k: 1.1}); z.effect('leaves', {variants: 2, gain: .8}); z.effect('bird', {variants: 2, gain: .5});
        for (let n = 0; n < 9 && z.alive; n++) { for (let k = 0; k < 4; k++) z.fx.puff('leaf', z.rand(-9, 9), TOP + z.rand(14, 20), z.rand(-9, 9), {n: 4, color: ['#ffc3d4', '#ffe3ea', '#ffd54a'], life: [1.6, 2.6], size: [.4, .8]}); await z.wait(.48); }
        wideShot = false;
      },
      exit: {x: Math.sin(5.62) * 5, z: Math.cos(5.62) * 5},
    };
  }
}
