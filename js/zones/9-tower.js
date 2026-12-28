// برج النسّاخ: طريق حلزوني على تلّ من الصفحات. كل صفحة تُنسخ تطير إلى البرج فيضيء طابقها ومصابيح الطريق بعدها.
Zones[8] = (() => {
  const TOP = 12.8, TURN = 7.6, R0 = 25, R1 = 10.4, A0 = .2, FLOOR = 1.86, BASE = TOP + .5, AHEAD = 3.7, UP = 2.2;
  const PAGE = 5.6, TALL = 2.1, PEN = 5.2, TILT = .15;
  // نقاط الطريق مع طولها المتراكم
  const road = []; { let far = 0; for (let i = 0; i <= 90; i++) { const t = i / 90, a = A0 + TURN * t, r = R0 + (R1 - R0) * t, q = {x: Math.sin(a) * r, z: Math.cos(a) * r, h: 1.2 + (TOP - 1.2) * t, a, r}; if (i) far += Math.hypot(q.x - road[i - 1].x, q.z - road[i - 1].z); q.s = far; road.push(q); } }
  const LONG = road.at(-1).s, along = s => { let i = 1; while (i < road.length - 1 && road[i].s < s) i++; const p = road[i - 1], q = road[i], k = Math.max(0, Math.min(1, (s - p.s) / (q.s - p.s))), m = f => p[f] + (q[f] - p[f]) * k; return {x: m('x'), z: m('z'), h: m('h'), a: m('a'), r: m('r'), s}; };
  const stops = Array.from({length: 6}, (_, i) => 9 + (LONG - 9.5) * i / 5), swing = [.3, -.28, .24, -.3, .26, 0];
  const spots = stops.map((s, i) => { const q = along(s); return {x: q.x, z: q.z, h: i === 5 ? TOP : q.h, a: q.a, yaw: q.a + Math.PI + swing[i]}; });
  const ahead = (s, d) => ({x: s.x + Math.sin(s.yaw) * d, z: s.z + Math.cos(s.yaw) * d});
  const first = {x: Math.sin(A0 - .14) * 32.5, z: Math.cos(A0 - .14) * 32.5};
  const lastA = spots[5].a, EXIT = {x: Math.sin(lastA - .62) * 8.4, z: Math.cos(lastA - .62) * 8.4};
  const BOOKS = [0xd8493c, 0x1d8f8a, 0xf0a529, 0x3a62b8, 0x3f9d55, 0x8a4aa8], css = v => '#' + v.toString(16).padStart(6, '0');

  // ---------- صفحة الرَّقّ: فارغة، أو فيها الحرف مطعّمًا بالذهب
  function parchment(c, w, h, glyph, tint = '#b9783a') {
    const g = c.createRadialGradient(w / 2, h / 2, h * .2, w / 2, h / 2, w * .6); g.addColorStop(0, '#fffdf3'); g.addColorStop(.7, '#fff3d2'); g.addColorStop(1, '#f3d79c'); c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, w, h, h * .06); c.fill();
    const u = h / 210; c.strokeStyle = glyph ? tint : '#dfbd80'; c.lineWidth = 3 * u; c.beginPath(); c.roundRect(11 * u, 11 * u, w - 22 * u, h - 22 * u, 9 * u); c.stroke(); c.lineWidth = 1.4 * u; c.beginPath(); c.roundRect(18 * u, 18 * u, w - 36 * u, h - 36 * u, 6 * u); c.stroke();
    for (const [x, y, kx, ky] of [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]]) { c.save(); c.translate(x, y); c.scale(kx * u, ky * u); c.strokeStyle = glyph ? tint : '#dfbd80'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(30, 62); c.bezierCurveTo(32, 34, 46, 30, 74, 30); c.moveTo(34, 50); c.bezierCurveTo(52, 60, 62, 48, 50, 34); c.stroke(); c.fillStyle = glyph ? '#e8a92a' : '#e9cd96'; for (const [a, b, r] of [[78, 30, 4], [30, 66, 4], [44, 44, 5]]) { c.beginPath(); c.arc(a, b, r, 0, 7); c.fill(); } c.restore(); }
    if (!glyph) { c.strokeStyle = 'rgba(190,150,90,.28)'; c.lineWidth = 2 * u; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(w * .16, h * (.32 + k * .13)); c.lineTo(w * .84, h * (.32 + k * .13)); c.stroke(); } return; }
    let size = h * .9; c.font = size + 'px Naskh'; let m = c.measureText(glyph); const ink = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; size *= Math.min(1.35, w * .6 / m.width, h * .64 / ink); c.font = size + 'px Naskh'; m = c.measureText(glyph); const y = h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    c.lineJoin = 'round'; c.save(); c.shadowColor = 'rgba(80,40,10,.45)'; c.shadowBlur = 8 * u; c.shadowOffsetY = 5 * u; c.strokeStyle = '#6b3a14'; c.lineWidth = 13 * u; c.strokeText(glyph, w / 2, y); c.restore(); c.strokeStyle = '#ffe9a8'; c.lineWidth = 5 * u; c.strokeText(glyph, w / 2, y);
    const q = c.createLinearGradient(0, y - m.actualBoundingBoxAscent, 0, y + m.actualBoundingBoxDescent); q.addColorStop(0, '#ffd24a'); q.addColorStop(.45, '#f0a01e'); q.addColorStop(.55, '#d97f12'); q.addColorStop(1, '#ffc53d'); c.fillStyle = q; c.fillText(glyph, w / 2, y);
  }
  const light = (c, w, h) => { c.save(); c.scale(1, h / w); const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,244,190,1)'); g.addColorStop(.25, 'rgba(255,226,130,.6)'); g.addColorStop(1, 'rgba(255,210,90,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); c.restore(); };

  return {
    title: 'برج النسّاخ', surface: 'stone', ambient: [['wind', 0, .3], ['gull', 2, .25], ['bird', 2, .3], ['page', 3, .2]],
    theme: {sky: ['#3f94da', '#a8dcf0', '#ffe9bd'], fog: ['#ffeed0', 75, 280], hemi: ['#fffaf0', '#f6dfb4', 1.7], sun: ['#ffe0a0', 2.55], sunWay: [.5, .66, .6], sea: ['#8fe8d4', '#2f9fc8'], glow: '#ffcf70', mountainTint: 0xffe9d0},
    start: {...first, yaw: A0 + Math.PI + .25}, spots,
    ground: {
      seed: 41, level: 1.2, colors: {grass: '#b7cb4c', grass2: '#dbe072', path: '#fff0cc', edge: '#c07f3c', cliff: '#fbeac4', ink: '#a8662c', sand: '#fbe6b4'},
      base(x, z) { const r = Math.hypot(x, z), a = Math.atan2(x, z), rise = r > 26.5 ? 0 : Math.min(1, (26.5 - r) / 16), own = 1.2 + rise * (TOP - 1.2) + (r < 26 ? Math.sin(a * 5 + r) * .35 : 0), edge = 34.4 + Math.sin(a * 3 + .6) * 1.7 + 2.6 * Math.max(0, Math.cos(a - A0 + .14)) ** 6;
        return own + (r > 26.5 ? Math.sin(x * .3) * Math.cos(z * .27) * .5 + .15 : 0) - Math.max(0, r - edge) * 1.1; },
      paths: [{points: road.map(q => [q.x, q.z, q.h]), width: 4.1, soft: 2.7}, {points: [[first.x, first.z, 1.2], [road[4].x, road[4].z, road[4].h]], width: 4, soft: 3.4}],
      flats: [{...first, r: 4, h: 1.2}, {x: 0, z: 0, r: 8.9, h: TOP, soft: 2.6}, ...spots.slice(0, 5).map(s => ({...ahead(s, 2.5), r: 3.9, h: s.h, soft: 2.2}))],
      paint(c, at, k) { // نقش دائري حول البرج وحروف على الطريق
        c.strokeStyle = '#e2ac5c'; c.lineWidth = .16 * k; for (const r of [5.6, 8.1]) { c.beginPath(); c.arc(at(0), at(0), r * k, 0, 7); c.stroke(); } c.fillStyle = '#f0c273'; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; c.beginPath(); c.ellipse(at(Math.sin(a) * 6.85), at(Math.cos(a) * 6.85), .62 * k, .24 * k, Math.PI / 2 - a, 0, 7); c.fill(); }
        c.fillStyle = '#c98a45'; c.globalAlpha = .42; c.textAlign = 'center'; const letters = 'صفسقتح'; for (let i = 3, n = 0; i < 88; i += 4, n++) { const q = road[i]; if (spots.some(s => Math.hypot(s.x - q.x, s.z - q.z) < 3.4)) continue; c.save(); c.translate(at(q.x), at(q.z)); c.rotate(-q.a + Math.PI / 2); c.font = 1.7 * k + 'px Naskh'; c.fillText(letters[n % 6], 0, .4 * k); c.restore(); } c.globalAlpha = 1; },
    },
    build(z) {
      const {T, ground, statics: b} = z, glyphs = stations[8].tasks.map(t => t.text), V = (x, y, zz) => new T.Vector3(x, y, zz);
      const halo = (w, h) => { const m = Kit.board(w, h, light, {density: 128 / w}); m.material.blending = T.AdditiveBlending; m.material.depthWrite = false; m.material.alphaTest = 0; m.material.fog = false; return m; };
      // كتاب راقد: غلافان وكعب وصفحات. الكعب نحو ‎+z
      function book(m, o, w, h, d, cover, {paper = 0xfff2d0, lines = 3, r = .03, shadow = true, thick = .16, rule = 0xd8b67c} = {}) {
        m.push(o); const t = Math.min(thick, h * .2), f = {shadow: false, r: 0}; m.box(w, t, d, cover, {y: t / 2, r, shadow}).box(w, t, d, cover, {y: h - t / 2, r, shadow}).box(w, h - t * .6, t * 1.5, cover, {y: h / 2, z: d / 2 - t * .7, r, shadow}).box(w - .22, h - t * 1.9, d - .3, paper, {y: h / 2, z: -.05, r: 0, shadow});
        for (let k = 1; k <= lines; k++) m.box(w - .19, .022, d - .27, rule, {...f, y: t + (h - t * 2) * k / (lines + 1), z: -.05}); m.pop();
      }
      // ---- البرج: ستة كتب، كعب كل كتاب ينظر إلى منصة صفحته
      b.cyl(5.3, 5.6, .5, 0xf3d9a2, {y: TOP + .24, seg: 28}).cyl(4.9, 4.9, .12, 0xc98a45, {y: TOP + .5, seg: 28}); ground.solid({x: 0, z: 0, r: 5.4, y0: TOP - 2, y1: TOP + .5, surface: 'stone', sight: false}); ground.solid({x: 0, z: 0, r: 3.7, y0: TOP - 2, y1: BASE + 6 * FLOOR + 6, sight: true});
      const floors = spots.map((s, i) => {
        const w = 7.3 - i * .3, d = 6 - i * .26, y = BASE + i * FLOOR, turn = s.a, g = z.group(0, y, 0, turn), color = BOOKS[i], soft = new T.Color(color).lerp(new T.Color(0xfff0c8), .62).getHex();
        const body = (cover, paper, frame, dark, rule) => z.build(m => { book(m, {}, w, FLOOR, d, cover, {paper, rule, lines: 4, r: .06, thick: .34});
          m.box(3.7, 1.46, .1, frame, {y: FLOOR / 2, z: d / 2 + .02, r: .03}); for (const k of [-1, 1]) { m.box(.16, FLOOR + .02, .12, frame, {x: k * (w / 2 - .42), y: FLOOR / 2, z: d / 2 + .02, r: .03}); m.box(.72, .98, .1, frame, {x: k * 2.45, y: FLOOR / 2 - .08, z: d / 2 + .02, r: .03}).cyl(.36, .36, .1, frame, {x: k * 2.45, y: FLOOR / 2 + .41, z: d / 2 + .02, rx: Math.PI / 2, seg: 14}); if (dark) m.box(.5, .8, .06, 0x9c8a72, {x: k * 2.45, y: FLOOR / 2 - .06, z: d / 2 + .06, r: 0}).cyl(.25, .25, .06, 0x9c8a72, {x: k * 2.45, y: FLOOR / 2 + .34, z: d / 2 + .06, rx: Math.PI / 2, seg: 12}); }
          for (const k of [-1, 1]) for (const q of [-1.2, .9]) { m.box(.1, .86, .62, frame, {x: k * (w / 2 - .08), y: FLOOR / 2, z: q, r: 0}); if (dark) m.box(.06, .64, .42, 0x9c8a72, {x: k * (w / 2 - .02), y: FLOOR / 2, z: q, r: 0}); } });
        const pale = body(0xd9cdb6, 0xf4ecda, 0xc8b999, true, 0xc4b392), bright = body(color, soft, 0xffcf5a, false, color), lamps = z.build(m => { for (const k of [-1, 1]) { m.box(.5, .8, .06, 0xffe98a, {x: k * 2.45, y: FLOOR / 2 - .06, z: d / 2 + .06, r: 0}).cyl(.25, .25, .06, 0xffe98a, {x: k * 2.45, y: FLOOR / 2 + .34, z: d / 2 + .06, rx: Math.PI / 2, seg: 12}); for (const q of [-1.2, .9]) m.box(.06, .64, .42, 0xffe98a, {x: k * (w / 2 - .02), y: FLOOR / 2, z: q, r: 0}); } }, {shine: true});
        const title = Kit.board(3.44, 1.29, (c, W, H) => parchment(c, W, H, glyphs[i], css(color)), {density: 130}); title.position.set(0, FLOOR / 2, d / 2 + .1); g.add(pale, bright, lamps, title);
        const seat = V(0, FLOOR / 2, d / 2 + .14).applyAxisAngle(V(0, 1, 0), turn).add(V(0, y, 0)); return {g, pale, bright, lamps, title, seat, turn, y, d};
      });
      // المصباح فوق البرج، وسقفه كتاب مفتوح
      const deck = BASE + 6 * FLOOR; b.cyl(3.1, 2.7, .3, 0xb87339, {y: deck + .15, seg: 24}).torus(2.9, .09, 0xffcf5a, {y: deck + 1, rx: Math.PI / 2, seg: 28, shadow: false}); for (let k = 0; k < 12; k++) b.cyl(.06, .06, .8, 0xffcf5a, {x: Math.sin(k * Math.PI / 6) * 2.9, y: deck + .6, z: Math.cos(k * Math.PI / 6) * 2.9, seg: 5, shadow: false});
      for (const x of [-1, 1]) for (const zz of [-1, 1]) b.cyl(.13, .16, 3.9, 0xa8662f, {x: x * 2, y: deck + 2.1, z: zz * 1.7, seg: 8});
      b.cyl(1.25, 1.45, .35, 0xd9952f, {y: deck + .5, seg: 8}).cyl(1.15, 1.3, .3, 0xffcf5a, {y: deck + 3.2, seg: 8}).cone(1.35, .8, 0xd9952f, {y: deck + 3.7, seg: 8}); for (let k = 0; k < 8; k++) { const a = (k + .5) * Math.PI / 4; b.box(.1, 2.5, .1, 0xd9952f, {x: Math.sin(a) * 1.13, y: deck + 1.85, z: Math.cos(a) * 1.13, r: 0}); }
      for (const k of [-1, 1]) { b.push({x: k * 1.72, y: deck + 4.75, rz: -k * .5}).box(4.1, .17, 5.2, 0xc23f34, {r: .05}).box(3.9, .2, 4.9, 0xfff2d0, {y: -.18, r: .03}); for (let n = 0; n < 5; n++) b.box(2.9, .02, .1, 0xd8a860, {x: k * .2, y: .1, z: -1.8 + n * .9, r: 0, shadow: false}); b.pop(); } b.cyl(.2, .2, 5.2, 0xffcf5a, {y: deck + 5.72, rx: Math.PI / 2, seg: 10});
      b.push({y: deck + 5.8, rz: -.16}); b.cyl(.05, .03, 3.4, 0xfff6e0, {y: 1.6, seg: 6}); for (let k = 0; k < 9; k++) b.sphere(.36 - Math.abs(k - 5) * .035, k > 6 ? 0xffd45a : 0x3fb7e0, {y: 1.2 + k * .26, sx: 1.3, sz: .24, seg: 8}); b.pop();
      const lampY = deck + 1.9, glass = z.add(z.build(m => m.cyl(1.05, 1.05, 2.4, 0xdcd6c4, {seg: 8})), 0, lampY, 0), core = z.add(z.build(m => { m.cyl(1.06, 1.06, 2.4, 0xffe27a, {seg: 8}).sphere(.6, 0xfffbe0, {sy: 1.4, seg: 12}); }, {shine: true}), 0, lampY, 0), glow = z.add(halo(17, 17), 0, lampY, 0);
      const rays = z.group(0, lampY, 0); { const geo = new T.BufferGeometry(), p = [], c = []; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, w = .13, L = 30; for (const [q, l, v] of [[0, 1, .34], [a - w, L, 0], [a + w, L, 0]]) { const f = l === 1 ? a : q; p.push(Math.sin(f) * l, l * .03, Math.cos(f) * l); c.push(v, v * .85, v * .5); } } geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(c, 3)); rays.add(new T.Mesh(geo, new T.MeshBasicMaterial({vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false}))); }
      // ---- منصات النسخ
      const desks = spots.map((s, i) => {
        const p = ahead(s, AHEAD), face = s.yaw + Math.PI, tint = BOOKS[i]; b.push({x: p.x, y: s.h, z: p.z, ry: face});
        book(b, {y: -.1, z: -.5}, 5, .62, 1.9, tint); b.box(3.2, 1.1, .5, 0xa8662f, {y: 1, z: -.62, r: .06}).box(.7, 1.3, .8, 0xb87339, {x: -1.5, y: 1.05, z: -.55, r: .08}).box(.7, 1.3, .8, 0xb87339, {x: 1.5, y: 1.05, z: -.55, r: .08});
        b.push({y: UP, rx: -TILT}).box(PAGE + .62, TALL + .56, .24, 0xb87339, {z: -.2, r: .1}).box(PAGE + .34, TALL + .28, .14, 0xfff2d0, {z: -.09, r: .03}).box(PAGE + .7, .16, .42, 0x8f5426, {y: -TALL / 2 - .24, z: 0, r: .03}); for (const k of [-1, 1]) b.cyl(.17, .17, TALL + .7, 0xffcf5a, {x: k * (PAGE / 2 + .36), z: -.12, seg: 10}).sphere(.26, 0xffcf5a, {x: k * (PAGE / 2 + .36), y: TALL / 2 + .42, z: -.12, seg: 8, shadow: false}).sphere(.26, 0xffcf5a, {x: k * (PAGE / 2 + .36), y: -TALL / 2 - .42, z: -.12, seg: 8, shadow: false}); b.pop();
        // دواة وريشة، وكتب صغيرة
        const k = i % 2 ? 1 : -1; b.cyl(.34, .44, .5, 0x2d4f9e, {x: k * 3.75, y: .2, z: .2, seg: 14}).cyl(.2, .24, .2, 0x2d4f9e, {x: k * 3.75, y: .52, z: .2, seg: 12}).torus(.21, .05, 0xffcf5a, {x: k * 3.75, y: .62, z: .2, rx: Math.PI / 2, seg: 12, shadow: false}); b.push({x: k * 3.78, y: .5, z: .2, rz: -k * .3}); b.cyl(.03, .02, 1.7, 0xfff6e0, {y: .8, seg: 5}); for (let n = 0; n < 6; n++) b.sphere(.16 - Math.abs(n - 3) * .02, n > 4 ? 0xffd45a : tint, {y: .75 + n * .2, sx: 1.2, sz: .24, seg: 6, shadow: false}); b.pop();
        book(b, {x: -k * 3.7, y: -.08, z: 0, ry: .5}, 1.1, .32, .8, BOOKS[(i + 2) % 6], {lines: 1}); book(b, {x: -k * 3.65, y: .24, z: .04, ry: -.2}, .95, .28, .7, BOOKS[(i + 4) % 6], {lines: 1});
        b.pop(); ground.solid({x: p.x + Math.sin(s.yaw) * .4, z: p.z + Math.cos(s.yaw) * .4, hw: 3.3, hd: .85, ry: face, y0: s.h - 1, y1: s.h + 3.5, sight: true}); for (const q of [-1, 1]) { const e = z.at(s, q * 3.7, AHEAD - .1); ground.solid({x: e.x, z: e.z, r: .55, y0: s.h - 1, y1: s.h + .6, sight: false}); }
        const g = z.group(p.x, s.h + UP, p.z, face), lean = new T.Group(); lean.rotation.x = -TILT; g.add(lean);
        const aura = halo(9.4, 5), blank = Kit.board(PAGE, TALL, (c, w, h) => parchment(c, w, h), {density: 90}), done = Kit.board(PAGE, TALL, (c, w, h) => parchment(c, w, h, glyphs[i], css(tint)), {density: 115}); aura.position.z = .01; blank.position.z = .03; done.position.z = .05; aura.renderOrder = 1; lean.add(aura, blank, done);
        return {g, lean, aura, blank, done, p, center: V(p.x, s.h + UP, p.z), out: V(-Math.sin(s.yaw), 0, -Math.cos(s.yaw)), right: V(-Math.cos(s.yaw), 0, Math.sin(s.yaw)), face};
      });
      // ---- مصابيح الطريق وسور من الكتب على الحافة
      const posts = []; for (let s = 3.5; s < LONG - 5; s += 5.6) { const q = along(s), x = q.x + Math.sin(q.a) * 2.75, zz = q.z + Math.cos(q.a) * 2.75; if (spots.some(o => Math.hypot(o.x - q.x, o.z - q.z) < 3.4) || Math.hypot(x - first.x, zz - first.z) < 7) continue; const y = q.h - .15; posts.push({x, y: y + 2.3, z: zz, s}); b.cyl(.07, .11, 2.1, 0x8f5426, {x, y: y + 1, z: zz, seg: 6}).cyl(.24, .16, .16, 0xffcf5a, {x, y: y + 2.02, z: zz, seg: 8, shadow: false}).cone(.34, .28, 0xc23f34, {x, y: y + 2.76, z: zz, seg: 8}).sphere(.22, 0xe5dcc6, {x, y: y + 2.32, z: zz, seg: 8, shadow: false}); ground.solid({x, z: zz, r: .16, y0: y - 1, y1: y + 2.6, sight: false}); }
      for (let s = 7, k = 0; s < LONG - 4; s += 2.15, k++) { const q = along(s), x = q.x + Math.sin(q.a) * 2.72, zz = q.z + Math.cos(q.a) * 2.72; if (posts.some(o => Math.abs(o.s - s) < .85) || spots.some(o => Math.hypot(o.x - q.x, o.z - q.z) < 1.6)) continue; const ry = q.a + .05, h = .5 + (k * 7 % 3) * .1; book(b, {x, y: q.h - .12, z: zz, ry}, 1.75, h, .56, BOOKS[(k * 5) % 6], {lines: 1, r: 0}); if (k % 4 === 1) book(b, {x, y: q.h - .12 + h, z: zz, ry: ry + .25}, 1.1, .26, .46, BOOKS[(k * 5 + 2) % 6], {lines: 0, r: 0}); ground.solid({x, z: zz, hw: .92, hd: .26, ry, y0: q.h - 2, y1: q.h + h - .1, surface: 'wood', sight: false}); }
      const bulbs = new T.InstancedMesh(new T.SphereGeometry(.3, 10, 7), new T.MeshBasicMaterial({color: 0xffeb9a}), posts.length), dummy = new T.Object3D(); bulbs.frustumCulled = false; z.root.add(bulbs);
      const shine = posts.map(() => 0); function bulb(i, k) { const q = posts[i]; dummy.position.set(q.x, q.y, q.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(Math.max(.001, k)); dummy.updateMatrix(); bulbs.setMatrixAt(i, dummy.matrix); bulbs.instanceMatrix.needsUpdate = true; }
      const lit = n => n >= 6 ? 1e9 : stops[n];
      // ---- صفحات تطير حول البرج كالطيور
      const wing = new T.BufferGeometry(); wing.setAttribute('position', new T.Float32BufferAttribute([0, 0, -.36, 0, 0, .36, .62, .3, .3, .62, .3, -.36, 0, 0, -.36, 0, 0, .36, -.62, .3, .3, -.62, .3, -.36], 3)); wing.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]); wing.computeVertexNormals();
      const flock = new T.InstancedMesh(wing, new T.MeshLambertMaterial({color: 0xfffaea, emissive: 0x6b5a34, side: T.DoubleSide}), 44); flock.frustumCulled = false; flock.count = 0; z.root.add(flock);
      z.update((dt, t) => {
        for (let i = 0; i < flock.count; i++) { const r = 6.2 + (i * 37 % 11) * .75, v = .32 + (i * 17 % 7) * .035, a = i * 2.4 + t * v, y = BASE + 2 + (i * 29 % 44) / 44 * 15 + Math.sin(t * .7 + i) * .8; dummy.position.set(Math.sin(a) * r, y, Math.cos(a) * r); dummy.rotation.set(0, a + Math.PI / 2, 0); dummy.rotateZ(-.25); const s = .85 + (i % 4) * .14; dummy.scale.set(s, s * Math.sin(t * (6 + i % 4) + i * 1.7) * 1.25, s); dummy.updateMatrix(); flock.setMatrixAt(i, dummy.matrix); } if (flock.count) flock.instanceMatrix.needsUpdate = true;
        if (glow.visible) { glow.quaternion.copy(z.stage.camera.quaternion); glow.scale.setScalar(1 + Math.sin(t * 1.7) * .06); rays.rotation.y = t * .22; }
        for (let i = 0; i < 6; i++) if (desks[i].aura.visible) desks[i].aura.material.opacity = (i !== shown ? .28 : busy ? .16 : .62) + Math.sin(t * 2.2 + i) * (busy ? .05 : .14);
        if (shown < 6 && Math.random() < dt * 3) { const {center: c, out: o} = desks[shown]; z.fx.puff('glow', c.x + o.x * .3, c.y - .6, c.z + o.z * .3, {n: 1, spread: 2.6}); }
      });
      // ---- غيوم قريبة تدور ببطء حول التل
      const mist = z.group(); mist.add(z.build(m => { for (let k = 0; k < 8; k++) { const a = A0 + .5 + k * .7, r = 42 + (k * 13 % 7), s = 2.2 + (k * 7 % 4) * .5; m.model(k % 4 ? 'cloud-small' : 'cloud-big', {x: Math.sin(a) * r, y: 5.4 + (k * 5 % 4) * 1.1, z: Math.cos(a) * r, s, sy: s * .62, ry: a + 1.57, }); } }, {shadow: false})); mist.children[0].receiveShadow = false; z.update((dt, t) => { mist.rotation.y = t * .008; });
      // ---- كتب عملاقة وأشجار وزهور
      const giant = (x, zz, ry, w, h, d, color) => { const y = ground.height(x, zz) - .5; book(b, {x, y, z: zz, ry}, w, h, d, color, {lines: 4}); ground.solid({x, z: zz, hw: w / 2, hd: d / 2, ry, y0: y - 1, y1: y + h, surface: 'wood', sight: false}); return y + h; };
      const ring = (a, r) => [Math.sin(a) * r, Math.cos(a) * r]; for (const [a, r, ry, w, h, d, c] of [[A0 + .62, 30.5, .4, 3.4, 1.5, 2.5, 1], [A0 - .75, 30, 1.2, 3.8, 1.3, 2.8, 2], [2.4, 30.6, .9, 4, 1.6, 3, 3], [3.6, 30.6, 2.1, 3.6, 1.4, 2.6, 0], [5, 30, .2, 3.8, 1.5, 2.8, 5]]) { const [x, zz] = ring(a, r), y = giant(x, zz, ry, w, h, d, BOOKS[c]); book(b, {x, y, z: zz, ry: ry + .5}, w * .74, h * .66, d * .76, BOOKS[(c + 2) % 6], {lines: 2}); ground.solid({x, z: zz, hw: w * .37, hd: d * .38, ry: ry + .5, y0: y - .5, y1: y + h * .66, surface: 'wood', sight: false}); }
      const keep = [{...first, r: 7}, ...spots.flatMap(s => [-9, -6, -3, 0, 3].map(d => ({...ahead(s, d), r: 5.2})))];
      z.scatter(['tree-5-a', 'tree-4-a', 'tree-1-a', 'tree-5-a'], 19, {from: 28, to: 34, s: [1.3, 2], solid: .26, sway: .5, clear: 1.6, avoid: keep, tint: 0xffe0a0}); z.scatter(['tree-5-a', 'tree-5-a'], 8, {from: 12, to: 24, s: [.8, 1.1], solid: .24, sway: .4, clear: 1.5, avoid: keep, tint: 0xffd890});
      z.scatter(['bush-1-c', 'bush-3-c', 'rock-3-e', 'bush-1-c'], 24, {from: 10, to: 34, s: [.8, 1.5], clear: .7, avoid: keep, tint: 0xffe6a0, shadow: false}); z.scatter(['flower-yellow-c', 'flower-red-c', 'flower-yellow-c', 'flower-purple-a'], 84, {from: 9.6, to: 34, s: [2.4, 3.4], clear: .4, sway: .2, shadow: false});
      // ---- درج كتب طائر حول البرج إلى الريشة المخفية
      const HOP = lastA + 1.5; for (let k = 0; k < 6; k++) { const a = HOP + k * .64, y = TOP + 1.5 + k * 1.5, [x, zz] = ring(a, 6.6); z.platform(x, y, zz, 2.5, 2.3, {ry: a, color: BOOKS[(k + 1) % 6]}); b.box(.26, .26, 2.6, 0x8f5426, {x: Math.sin(a) * 4.9, y: y - .62, z: Math.cos(a) * 4.9, ry: a, r: .03}); if (k === 5) z.quill = {x, y: y + .1, z: zz}; }
      { const e = [stops[0] + 11, stops[2] + 9, stops[4] - 8].map(along); z.letters = e.map((q, k) => ({x: q.x, z: q.z, up: k === 1 ? 1.5 : 1})); }
      // لافتة البداية ونسّاخون صغار
      { const q = {x: Math.sin(A0 - .36) * 28.6, z: Math.cos(A0 - .36) * 28.6}, y = ground.height(q.x, q.z), ry = A0 - .1; b.push({x: q.x, y, z: q.z, ry}); for (const k of [-1, 1]) b.cyl(.13, .16, 3.4, 0x8f5426, {x: k * 1.7, y: 1.5, seg: 8}).sphere(.24, 0xffcf5a, {x: k * 1.7, y: 3.3, seg: 9}); b.box(3.6, .14, .14, 0x8f5426, {y: 3, r: .03}); b.pop(); for (const k of [-1, 1]) ground.solid({x: q.x + Math.cos(ry) * k * 1.7, z: q.z - Math.sin(ry) * k * 1.7, r: .2, y1: y + 3, sight: false}); z.add(Kit.label('بُرْجُ النُّسَّاخِ', 3.3, 1, {font: 'Baloo', y: .68, double: true}), q.x, y + 2.3, q.z, ry); }
      [['panda', 0xffffff, 0x1d8f8a, 1, 5.3]].forEach(([kind, coat, dress, i, side]) => { const s = spots[i], q = along(stops[i] + (side > 0 ? 1 : -1) * 6.2), x = q.x - Math.sin(q.a) * 2.5, zz = q.z - Math.cos(q.a) * 2.5, c = createCritter(kind, {coat, dress}); z.add(c, x, ground.height(x, zz), zz, q.a); c.children[0].castShadow = false; c.children[0].add(z.build(m => { m.box(.66, .06, .48, 0xc23f34, {y: .62, z: .52, rx: .5, r: .02}).box(.6, .07, .42, 0xfff6e0, {y: .65, z: .53, rx: .5, r: .01}); }, {shadow: false})); z.update(c.userData.update); ground.solid({x, z: zz, r: .5, y1: s.h + 4, sight: false}); });

      let shown = 0, busy = false;
      const hoop = z.group(); { const m = z.build(q => q.torus(5.4, .16, 0xfff0a0, {rx: Math.PI / 2, seg: 48}).torus(5.4, .32, 0x7a5a18, {rx: Math.PI / 2, seg: 48}), {shine: true}); m.material = new T.MeshBasicMaterial({vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false}); hoop.add(m); hoop.visible = false; }
      function storey(i, on) { const f = floors[i]; f.pale.visible = !on; f.bright.visible = f.lamps.visible = f.title.visible = on; f.bright.scale.setScalar(1); }
      function beacon(on) { glass.visible = !on; core.visible = glow.visible = rays.visible = on; }
      function restore(n) { shown = n; floors.forEach((_, i) => storey(i, i < n)); desks.forEach((d, i) => { d.done.visible = i < n; d.done.scale.setScalar(1); d.blank.visible = i >= n; d.aura.visible = i >= n; }); posts.forEach((q, i) => { shine[i] = q.s < lit(n) ? 1 : 0; bulb(i, shine[i]); }); flock.count = n >= 6 ? 44 : n * 3; beacon(n >= 6); hoop.visible = false; }
      let temp = []; const drop = o => { Kit.dispose(o); temp = temp.filter(q => q !== o); };
      return {
        restore,
        present(i) {
          const d = desks[i], s = spots[i], f = floors[i], tall = z.stage.rig.w < z.stage.rig.h, spot = z.at(i, tall ? 1.2 : (i % 2 ? -3.1 : 3.1), tall ? 1.6 : 2.1), foot = {x: spot.x, z: spot.z}; let live = true, solved = false; busy = true;
          const c = new T.Quaternion().setFromEuler(new T.Euler(-TILT, d.face, 0, 'YXZ')), hh = PEN * 330 / 960 / 2, corner = (a, u) => { const v = V(a, u, .08).applyQuaternion(c).add(d.center); return {x: v.x, y: v.y, z: v.z}; };
          return {
            board: {corners: [corner(PEN / 2, hh), corner(-PEN / 2, hh), corner(-PEN / 2, -hh), corner(PEN / 2, -hh)]}, yaw: s.yaw, pitch: TILT, near: 3.6, stand: foot,
            async solve() {
              solved = true; await z.wait(.55); if (!live || !z.alive) return;
              // يظهر الحرف مطعّمًا بالذهب
              busy = false; d.done.visible = true; d.aura.visible = true; z.effect('quill', {gain: .7}); const o = d.center; for (let k = -2; k < 3; k++) z.fx.puff('spark', o.x + d.right.x * k * 1.1 + d.out.x * .3, o.y - .5, o.z + d.right.z * k * 1.1 + d.out.z * .3, {n: 6});
              await z.tween(.95, k => { if (live) d.done.scale.setScalar(1 + Math.sin(k * Math.PI) * .07); }, 'inOut'); if (!live || !z.alive) return;
              // ترتفع نسخة من الصفحة وتطير إلى طابقها
              { const q = z.at(i, tall ? 2.3 : (i % 2 ? -3.9 : 3.9), 1); foot.x = q.x; foot.z = q.z; }
              const page = z.group(); temp.push(page); const sheet = Kit.board(PAGE, TALL, (g, w, h) => parchment(g, w, h, glyphs[i], css(BOOKS[i])), {density: 100, double: true}), shineBack = halo(9, 5.4); shineBack.position.z = -.05; page.add(shineBack, sheet); page.position.copy(o); page.quaternion.copy(c);
              wide(i); z.effect('page', {variants: 3}); z.effect('wind', {gain: .6}); const from = o.clone(), mid = o.clone().addScaledVector(d.out, 3.4).lerp(f.seat, .35), to = f.seat.clone(), q1 = new T.Quaternion().setFromEuler(new T.Euler(0, f.turn, 0)), small = 3.44 / PAGE, flat = new T.Quaternion(), e = new T.Euler(); mid.y = Math.max(from.y, to.y) + 3; let beat = 0;
              await z.tween(2.4, k => { if (!live) return; const a = (1 - k) ** 2, m = 2 * k * (1 - k), n = k * k; page.position.set(from.x * a + mid.x * m + to.x * n, from.y * a + mid.y * m + to.y * n, from.z * a + mid.z * m + to.z * n); const w = Math.sin(k * Math.PI); e.set(Math.sin(k * 15) * .32 * w, Math.sin(k * 9) * .4 * w, Math.sin(k * 12) * .28 * w); page.quaternion.copy(c).slerp(q1, k).multiply(flat.setFromEuler(e)); page.scale.setScalar(1 + (small - 1) * k + w * .35); if (k * 6 > beat && k < .95) { beat++; z.effect('flap', {gain: .5}); } if (Math.random() < .7) z.fx.puff('glow', page.position.x, page.position.y, page.position.z, {n: 2, spread: 1.6, size: [.2, .5]}); }, 'inOut');
              if (!live || !z.alive) return; drop(page);
              // يضيء الطابق وتصعد حلقة النور
              storey(i, true); z.effect('match'); z.effect('bell', {gain: .5}); z.fx.burst(to.x * 1.25, to.y + .4, to.z * 1.25, 26, .9); flock.count = i >= 5 ? 44 : (i + 1) * 3; hoop.visible = true;
              const y0 = TOP + .6, y1 = i === 5 ? lampY : f.y + FLOOR; z.tween(.7, k => { if (live) f.bright.scale.set(k, 1, k); }, 'pop'); const path = posts.map((q, n) => n).filter(n => posts[n].s >= lit(i) && posts[n].s < lit(i + 1));
              await z.tween(1.25, k => { if (!live) return; hoop.position.y = y0 + (y1 - y0) * k; hoop.children[0].material.opacity = Math.min(1, (1 - k) * 3); path.forEach((n, j) => { const v = Math.max(0, Math.min(1, k * (path.length + 1) - j)); if (v !== shine[n]) { shine[n] = v; bulb(n, v); } }); }, 'inOut'); if (!live || !z.alive) return; hoop.visible = false;
              if (i === 5) { beacon(true); z.effect('burst'); z.effect('match'); for (let k = 0; k < 8; k++) z.fx.puff('spark', Math.sin(k) * 2, lampY, Math.cos(k) * 2, {n: 8, size: [.3, .8], v: [5, 5]}); await z.tween(1, k => { if (live) glow.material.opacity = k; }); }
              if (live && z.alive) restore(i + 1);
            },
            close() { live = busy = false; [...temp].forEach(drop); glow.material.opacity = 1; if (solved) restore(i + 1); },
          };
        },
        // تعود الصفحة الأخيرة من المصباح إلى الدب
        async finish() {
          const p = z.player, a = Math.atan2(p.x, p.z), side = a + .5, rig = z.stage.rig, tall = rig.w < rig.h, far = tall ? 34 : 25; z.shot([Math.sin(side) * far, TOP + 7, Math.cos(side) * far], [0, TOP + 8.6, 0], {k: 1.4}); z.effect('bell', {gain: .6}); z.effect('wind', {gain: .5});
          const page = z.group(0, lampY, 0); temp.push(page); page.add(halo(5, 5), Kit.board(1.7, 2.2, (c, w, h) => { parchment(c, w, h); c.fillStyle = '#f0a01e'; c.beginPath(); for (let k = 0; k < 10; k++) { const q = k * Math.PI / 5, r = w * (k % 2 ? .13 : .27); c[k ? 'lineTo' : 'moveTo'](w / 2 + Math.sin(q) * r, h / 2 - Math.cos(q) * r); } c.closePath(); c.fill(); }, {double: true, density: 90}));
          await z.wait(.8); if (!z.alive) return; z.effect('page', {variants: 3}); let beat = 0;
          await z.tween(3.2, k => { if (!z.alive) return; const q = a + (1 - k) * 5.2, r = 1.4 + Math.sin(Math.min(1, k * 1.25) * Math.PI / 2) * 6.6 * (1 - k * k) + Math.hypot(p.x, p.z) * k * k; page.position.set(Math.sin(q) * r, lampY + (p.y + 2.7 - lampY) * k, Math.cos(q) * r); page.rotation.set(Math.sin(k * 14) * .3, side + Math.sin(k * 7) * .8, Math.sin(k * 11) * .25); if (k * 7 > beat) { beat++; z.effect('flap', {gain: .4}); } z.fx.puff('glow', page.position.x, page.position.y, page.position.z, {n: 1, spread: .8}); }, 'inOut');
          if (z.alive) { z.effect('quill'); drop(page); }
        },
        // نظرة أولى إلى البرج قبل الصعود، تنتهي إن تحرك الدب
        async enter() {
          if (shown || z.review) return; const s = z.stage, tall = s.rig.w < s.rig.h, a = A0 - .3, r = tall ? 70 : 62; z.shot([Math.sin(a) * r, 15, Math.cos(a) * r], [0, 18, 0], {k: 1.5});
          for (let k = 0; k < 24 && z.alive && z.player.speed < .15; k++) await z.wait(.1); if (z.alive && s.rig.mode === 'frame') z.release(A0 + .25);
        },
        exit: EXIT,
      };
      // لقطة تجمع المنصة والبرج كله
      function wide(i) {
        const rig = z.stage.rig, d = desks[i], s = spots[i], yaw = s.a + Math.PI, r = {x: -Math.cos(yaw), z: Math.sin(yaw)}, top = $('#task').getBoundingClientRect().bottom + 4;
        const pts = [{x: 0, y: deck + 7.6, z: 0}]; for (const k of [-1, 1]) pts.push({x: d.p.x + r.x * k * 4, y: s.h - .4, z: d.p.z + r.z * k * 4}, {x: r.x * k * 5.4, y: TOP + 2, z: r.z * k * 5.4});
        z.stage.frame({points: pts, yaw, pitch: .04, region: {top, bottom: rig.h - (rig.h < 500 ? 62 : 92), left: 8, right: rig.w - 8}, min: 8, max: 70}); if (rig.goal) rig.goal.k = 1.9;
      }
    },
  };
})();
