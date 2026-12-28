/* ميناء المقاطع: سفينتان شراعيتان عند رصيفين خشبيين. في التحليل تسدّ ألواح المقاطع فتحة جنب السفينة من اليمين إلى اليسار،
   وفي التركيب يُثبَّت لوح الاسم فتنفتح الأشرعة وتبحر، ثم تبقى تجوب الخليج. */
(() => {
  const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  const DECK = 1.32, PIER = 9, BERTH = {x: 14.75, z: -8.2}, HALF = 6.8, PITCH = 1.86, PARTS = -3.35, NAME = 3.1, MID = 3.22;
  const LIGHT = {x: 34, z: -15};
  const wide = u => 2.3 * (u < 0 ? 1 - .2 * u ** 4 : Math.max(0, 1 - u ** 5) ** .8), rail = u => 4.22 + (u > 0 ? 1.15 : .8) * u * u;

  // بدن سفينة: مقاطع عرضية متتابعة، والألوان أحزمة. scale يصنع منه القارب الصغير.
  function hull(T, colors, {n = 14, deck = 3.05} = {}) {
    const P = [], C = [], q = (a, b, c, d, col) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); const k = Kit.rgb(col); for (let i = 0; i < 6; i++) C.push(...k); };
    const rib = u => { const w = wide(u), top = rail(u), lift = u > 0 ? u ** 3 * 1.1 : -(u ** 3) * .4, z = u * HALF; return [[w * 1.03, top, z + (u > .5 ? (u - .5) * 1.6 : 0)], [w * 1.03, top - .34, z + (u > .5 ? (u - .5) * 1.4 : 0)], [w, 2.05, z + (u > .5 ? (u - .5) * .7 : 0)], [w * .98, 1.55, z], [w * .9, .55 + lift * .3, z], [w * .5, -.6 + lift, z], [0, -.95 + lift, z]]; };
    for (let i = 0; i < n; i++) { const a = rib(-1 + 2 * i / n), b = rib(-1 + 2 * (i + 1) / n); for (let k = 0; k < 6; k++) for (const s of [1, -1]) { const f = p => [p[0] * s, p[1], p[2]], quad = [f(a[k]), f(a[k + 1]), f(b[k + 1]), f(b[k])]; if (s > 0) quad.reverse(); q(...quad, colors[k]); }
      const w = u => wide(u) * .97, u = -1 + 2 * i / n, v = -1 + 2 * (i + 1) / n; q([-w(u), deck, u * HALF], [-w(v), deck, v * HALF], [w(v), deck, v * HALF], [w(u), deck, u * HALF], i % 2 ? '#e2b377' : '#d9a566');
      for (const s of [1, -1]) { const p = [[s * w(u), deck, u * HALF], [s * w(u), rail(u), u * HALF], [s * w(v), rail(v), v * HALF], [s * w(v), deck, v * HALF]]; if (s > 0) p.reverse(); q(...p, '#c98d52'); } }
    const e = rib(-1); for (let k = 0; k < 6; k++) q([e[k + 1][0], e[k + 1][1], -HALF], [-e[k + 1][0], e[k + 1][1], -HALF], [-e[k][0], e[k][1], -HALF], [e[k][0], e[k][1], -HALF], colors[k]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); g.setIndex(Array.from({length: P.length / 3}, (_, i) => i)); return g;
  }
  // شراع مثلث على سارية مائلة: y=0 عند السارية ويتدلى إلى الأسفل، فيكفي تغيير المقياس ليُطوى أو يُنشر.
  function sail(T, L, H, back, stripe) {
    const P = [], C = [], R = 9, U = 8, at = (u, v) => { const a = -L / 2 + (back + L / 2) * v, b = L / 2 + (back - L / 2) * v; return [Math.sin(Math.PI * Math.min(1, v * 1.05)) * Math.sin(Math.PI * u) * .85, -H * v, a + (b - a) * u]; };
    for (let i = 0; i < R; i++) { const k = Kit.rgb(i % 3 === 1 ? stripe : '#fff6e2'); for (let j = 0; j < U; j++) { const a = at(j / U, i / R), b = at((j + 1) / U, i / R), c = at((j + 1) / U, (i + 1) / R), d = at(j / U, (i + 1) / R); for (const p of [a, c, b, a, d, c, a, b, c, a, c, d]) { P.push(...p); C.push(...k); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); g.setIndex(Array.from({length: P.length / 3}, (_, i) => i)); return g;
  }

  Zones[6] = {
    title: 'ميناء المقاطع', surface: 'stone', ambient: [['gull', 2, .32], ['wave', 0, .3], ['gull', 2, .22], ['wave', 0, .22], ['bell', 0, .08]],
    theme: {sky: ['#2b93e6', '#86d6f6', '#fff2d2'], fog: ['#dff2ee', 70, 260], hemi: ['#f6fcff', '#e8d2a4', 1.75], sun: ['#fff0cc', 2.4], sunWay: [.35, .8, .55], sea: ['#74ecdc', '#1d9fd2'], mountains: false},
    start: {x: 0, z: 17.5, yaw: Math.PI},
    spots: [{x: -8.2, z: -4.9, yaw: -Math.PI / 2}, {x: -8.2, z: -11.3, yaw: -Math.PI / 2}, {x: 8.2, z: -4.9, yaw: Math.PI / 2}, {x: 8.2, z: -11.3, yaw: Math.PI / 2}],
    ground: {
      size: 96, seed: 41, level: 1.3,
      colors: {grass: '#a3cf58', grass2: '#c9e27a', path: '#f4dfb6', edge: '#dba764', sand: '#fdebc0', cliff: '#f4d3a0', ink: '#b0703e'},
      base(x, z) {
        // الساحل: رصيف مستقيم في الوسط، وشاطئ ولسان جبلي في الغرب، وطرف قصير في الشرق
        const west = smooth(-22, -31, x), east = smooth(23, 30, x), shore = 4 - west * (15 + Math.sin(x * .4) * 2) + east * 1.5, t = z - shore;
        if (t < 0) return Math.max(-3.4, 1.05 + t * (west > .1 || east > .1 ? .55 : 1.7));
        const up = smooth(9, 12.5, t) * 1.7 + smooth(18, 22, t + Math.sin(x * .3)) * 2.4 + smooth(26, 34, t) * 3.4, hill = west * smooth(-25, -38, x) * smooth(2, 13, t) * (5.5 + Math.sin(z * .35) * 1.4);
        return 1.05 + smooth(0, 3, t) * .25 + up + hill - smooth(40, 47, z) * 3;
      },
      paths: [
        {points: [[-24, 7.2], [24, 7.2]], width: 6.6, soft: 2},
        {points: [[0, 30, 3], [0, 17, 3], [0, 8.5, 1.3]], width: 4.6, soft: 3},
        {points: [[-22, 17.4, 3], [22, 17.4, 3]], width: 3.4, soft: 3},
        {points: [[23, 7.2], [29.5, 2.5, 1.5], [33, -5, 1.7], [34, -11, 1.9]], width: 3.4, soft: 2.6},
      ],
      flats: [{...LIGHT, r: 4.6, h: 1.9, soft: 3}, {x: -25, z: 1.6, r: 2.2, h: .8, soft: 3, hidden: true}],
      paint(c, at, k) { // بلاط الرصيف
        const x0 = at(-23.5), x1 = at(23.5), z0 = at(3.4), z1 = at(10.6); c.save(); c.fillStyle = '#ecd9b4'; c.beginPath(); c.roundRect(x0, z0, x1 - x0, z1 - z0, k); c.fill(); c.clip();
        for (let j = 0, z = 3.4; z < 10.6; z += 1.2, j++) for (let x = -24 + j % 2 * .9; x < 24; x += 1.8) { c.fillStyle = ['#f6e6c6', '#efd9b0', '#f9edd2', '#e8cfa2'][(j * 7 + Math.round(x * 3)) % 4 & 3]; c.beginPath(); c.roundRect(at(x) + .06 * k, at(z) + .06 * k, 1.68 * k, 1.08 * k, .16 * k); c.fill(); } c.restore();
      },
    },
    build(z) {
      const {T, ground, statics: b} = z, V = (x = 0, y = 0, q = 0) => new T.Vector3(x, y, q), W0 = 0xc78a4e, W1 = 0xdba564, W2 = 0xb27640, DARK = 0x8a5630, CORAL = 0xf2705a, WHITE = 0xfffaf0;

      // ---- الرصيف الحجري والأرصفة الخشبية
      for (let i = 0; i < 24; i++) b.box(1.94, 1.5, .8, [0xe9cf9e, 0xdcbb86, 0xf2dcb2][i * 5 % 3], {x: -22 + i * 1.95, y: .5, z: 3.75, r: .035}).box(1.97, .16, 1, 0xfff0d2, {x: -22 + i * 1.95, y: 1.27, z: 3.75, r: .03});
      ground.solid({x: .5, z: 4.5, hw: 23, hd: 1.25, y1: DECK, walk: true, surface: 'stone', sight: false});
      function pier(x, zz, hw, hd, along) {
        const n = Math.round((along ? hd : hw) * 2 / .56); for (let i = 0; i < n; i++) { const t = (i + .5) / n * 2 - 1, c = [W0, W1, W0, W2, W1][(i * 7 + Math.round(x)) % 5 & 7] ?? W1; along ? b.box(hw * 2 + (i % 3 - 1) * .08, .14, .5, c, {x, y: DECK - .07, z: zz + t * hd, r: .02}) : b.box(.5, .14, hd * 2 + (i % 3 - 1) * .08, c, {x: x + t * hw, y: DECK - .075, z: zz, r: .02}); }
        for (const s of [-1, 1]) { along ? b.box(.22, .22, hd * 2, DARK, {x: x + s * (hw - .3), y: DECK - .26, z: zz, r: .02}) : b.box(hw * 2, .22, .22, DARK, {x, y: DECK - .26, z: zz + s * (hd - .3), r: .02}); const m = Math.round((along ? hd : hw) * 2 / 3.4); for (let i = 0; i <= m; i++) { const t = i / m * 2 - 1, px = along ? x + s * (hw - .1) : x + t * hw, pz = along ? zz + t * (hd - .3) : zz + s * (hd - .1); b.cyl(.17, .2, 3.9, DARK, {x: px, y: -.55, z: pz, seg: 7}); } }
        ground.solid({x, z: zz, hw, hd, y0: DECK - .5, y1: DECK, walk: true, surface: 'wood', sight: false});
      }
      pier(-PIER, -6.6, 2.1, 10.6, true); pier(PIER, -6.6, 2.1, 10.6, true); pier(0, -8, 5.1, 1.8, false); pier(-6, -8, .98, 5.3, true); pier(6, -8, .98, 5.3, true);
      const bollard = (x, q, y = DECK) => b.cyl(.2, .25, .55, 0x51606e, {x, y: y + .25, z: q, seg: 9}).cyl(.3, .3, .13, 0x64757f, {x, y: y + .55, z: q, seg: 9});
      for (const s of [-1, 1]) for (const q of [-.8, -15.6]) { bollard(s * 10.6, q); b.torus(.33, .07, 0xf0dfb8, {x: s * 10.6, y: DECK + .16, z: q, rx: Math.PI / 2, seg: 10}); }
      for (const x of [-19, -5, 5, 19]) bollard(x, 4.3);
      const shine = new Kit.Builder(), lamp = (x, q, y) => { // فانوس بحري على عمود
        b.cyl(.2, .26, .3, 0x2b5d73, {x, y: y + .15, z: q, seg: 8}).cyl(.075, .1, 2.5, 0x2b5d73, {x, y: y + 1.4, z: q, seg: 8}).cyl(.26, .2, .1, 0x2b5d73, {x, y: y + 2.65, z: q, seg: 8}).cone(.34, .32, 0xf2705a, {x, y: y + 3.36, z: q, seg: 8}); shine.cyl(.24, .17, .5, 0xfff0b0, {x, y: y + 2.95, z: q, seg: 8}); ground.solid({x, z: q, r: .25, y1: y + 3, sight: false}); };
      lamp(-10.4, -16.6, DECK); lamp(10.4, -16.6, DECK); lamp(-4.4, 9.8, 1.3); lamp(4.4, 9.8, 1.3); lamp(-21, 9.8, 1.3); lamp(21, 9.8, 1.3);

      // ---- بيوت الساحل البيضاء بأبواب ومظلات ملوّنة
      function house(x, q, ry, w, h, d, wall, trim, {awning, top} = {}) {
        const y = ground.height(x, q); b.push({x, y, z: q, ry});
        b.box(w, h + .6, d, wall, {y: h / 2 - .3, r: .1, shade: .1}).box(w + .2, .22, d + .2, trim, {y: h, r: .03}).box(w + .06, .42, .16, wall, {y: h + .28, z: d / 2, r: .02}).box(w + .06, .42, .16, wall, {y: h + .28, z: -d / 2, r: .02}).box(.16, .42, d, wall, {x: w / 2, y: h + .28, r: .02}).box(.16, .42, d, wall, {x: -w / 2, y: h + .28, r: .02});
        b.box(1.05, 1.8, .14, trim, {y: .9, z: d / 2 + .03, r: .03}).cyl(.525, .525, .14, trim, {y: 1.8, z: d / 2 + .03, rx: Math.PI / 2, seg: 14}).box(.06, 1.9, .05, WHITE, {y: 1, z: d / 2 + .11, r: 0}).box(1.5, .16, .7, 0xe6cfa4, {y: .06, z: d / 2 + .4, r: .03});
        for (const s of w > 3.6 ? [-1, 1] : [1]) for (const yy of h > 3.6 ? [1.35, 3.3] : [1.35]) { const wx = w > 3.6 ? s * (w / 2 - .85) : w / 2 - .6; b.box(.86, 1, .12, W2, {x: wx, y: yy, z: d / 2 + .02, r: .03}).box(.62, .76, .06, 0x7fd0ea, {x: wx, y: yy, z: d / 2 + .08, r: 0}).box(.07, .78, .05, WHITE, {x: wx, y: yy, z: d / 2 + .12, r: 0}).box(.64, .07, .05, WHITE, {x: wx, y: yy, z: d / 2 + .12, r: 0}).box(.96, .2, .28, W1, {x: wx, y: yy - .6, z: d / 2 + .16, r: .02}); for (let i = 0; i < 3; i++) b.sphere(.12, [0xf0578a, 0xffc23d, 0xff8a5a][i], {x: wx - .28 + i * .28, y: yy - .44, z: d / 2 + .2, seg: 6, shadow: false}); }
        if (awning) for (let i = 0; i < 6; i++) b.box((w - .3) / 6, .06, 1.25, i % 2 ? WHITE : awning, {x: (i - 2.5) * (w - .3) / 6, y: 2.45, z: d / 2 + .6, rx: .34, r: 0});
        if (top) { b.box(w * .5, 1.7, d * .6, top, {x: -w * .2, y: h + .85, z: -d * .12, r: .06}).box(w * .56, .18, d * .68, trim, {x: -w * .2, y: h + 1.72, z: -d * .12, r: .03}); }
        b.pop(); ground.solid({x, z: q, hw: w / 2 + .1, hd: d / 2 + .1, ry, y1: y + h + 1, sight: false});
      }
      house(-21, 21.4, .12, 4.4, 4.6, 3.6, 0xfff6e6, 0x2f9fc4, {top: 0xffe2c0}); house(-15.6, 21.8, -.04, 3.6, 3.2, 3.4, 0xffdcb8, 0xe0654e, {awning: 0xf2705a}); house(-10, 21.6, .05, 4.6, 4.9, 3.6, 0xfffaf0, 0x3a8f7c, {}); 
      house(10, 21.6, -.05, 4.4, 3.4, 3.6, 0xfff2dc, 0x2f86c9, {awning: 0x2f9fe0, top: 0xffe9cf}); house(15.8, 21.8, .04, 3.7, 4.8, 3.4, 0xffcfb4, 0x9a5b30, {}); house(21.2, 21.4, -.12, 4.4, 3.3, 3.6, 0xfffaf0, 0xe0654e, {awning: 0xffc23d, top: 0xd8f0f2});
      house(-15, 29, .1, 4.6, 4.6, 3.6, 0xffe6cc, 0x2f9fc4, {}); house(15.5, 29, -.1, 4.6, 4.6, 3.6, 0xfff6e6, 0x3a8f7c, {}); 
      // حواجز المصطبة العليا
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * (4 + i * 2.1); b.box(.24, .8, .24, WHITE, {x, y: 3.2, z: 14.9, r: .03}); if (i < 8) b.box(2.1, .13, .15, 0xf6dcae, {x: x + s * 1.05, y: 3.55, z: 14.9, r: .02}); }
      ground.solid({x: -12.4, z: 14.9, hw: 8.5, hd: .15, y1: 3.7, sight: false}); ground.solid({x: 12.4, z: 14.9, hw: 8.5, hd: .15, y1: 3.7, sight: false});

      // ---- نخيل
      const frond = (() => { const P = [], N = 5; for (let i = 0; i < N; i++) { const f = t => [0, .55 * t * 1.7 - 1.75 * t * t, 2.5 * t], w = t => .46 * Math.sin(Math.PI * Math.min(1, .12 + t * .88)) + .02, a = i / N, c = (i + 1) / N, A = f(a), C = f(c); for (const s of [-1, 1]) { const p = [A, C, [s * w(c), C[1] - .16, C[2]], [s * w(a), A[1] - .16, A[2]]]; for (const k of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) P.push(...p[k]); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.setIndex(Array.from({length: P.length / 3}, (_, i) => i)); return g; })();
      function palm(x, q, h, ry = 0, shadow = true) { const y = ground.height(x, q) - .1, bend = .05 * h; for (let i = 0; i < 5; i++) { const t = i / 5; b.cyl(.17 - t * .05, .22 - t * .05, h / 5 + .06, i % 2 ? 0xb67a45 : 0xc98d55, {x: x + Math.sin(ry) * bend * t * t * 2.4, y: y + h * (t + .1), z: q + Math.cos(ry) * bend * t * t * 2.4, rx: Math.cos(ry) * .1 * t, rz: -Math.sin(ry) * .1 * t, seg: 7, shadow}); }
        const tx = x + Math.sin(ry) * bend * 2, tz = q + Math.cos(ry) * bend * 2; for (let i = 0; i < 9; i++) b.add(frond, [0x4fb84a, 0x3fa647, 0x6cc954][i % 3], {x: tx, y: y + h + (i % 2) * .12, z: tz, ry: ry + i * .698, rx: i % 2 ? -.22 : .12, s: .85 + h * .04, shadow}); for (let i = 0; i < 3; i++) b.sphere(.16, 0xa8642f, {x: tx + Math.sin(i * 2.1) * .22, y: y + h - .12, z: tz + Math.cos(i * 2.1) * .22, seg: 7, shadow}); ground.solid({x, z: q, r: .28, y1: y + h, sight: false}); }
      for (const [x, q, h, r] of [[-12.6, 13.2, 5, .4], [12.4, 13.2, 5.4, -.5], [-20, 13.2, 4.6, 1], [20, 13, 5, 2], [-27, 8, 5.4, -1], [-30, 3.6, 4.8, 2], [-26.4, 12.6, 4.4, 1], [27, 9.6, 5.2, 1], [30.6, 13, 4.4, 2.4], [-33, -4, 5, .6], [-6.4, 24.6, 5.6, 2], [6.2, 24.8, 5.2, -1], [36.6, -12.4, 4.2, .8], [-37, 6, 5.6, 1]]) palm(x, q, h, r);

      // ---- سوق السمك والشباك والصناديق
      const net = (c, w, h) => { c.strokeStyle = '#2f8f9e'; c.lineWidth = w * .008; c.beginPath(); for (let i = -20; i < 40; i++) { c.moveTo(i * w / 20, 0); c.lineTo(i * w / 20 + h, h); c.moveTo(i * w / 20, 0); c.lineTo(i * w / 20 - h, h); } c.stroke(); c.lineWidth = w * .02; c.strokeRect(0, 0, w, h); };
      for (const [x, ry] of [[-14.2, .05], [15.4, -.08]]) { b.cyl(.09, .11, 2.5, DARK, {x: x - 1.9, y: 2.4, z: 11.4, seg: 7}).cyl(.09, .11, 2.5, DARK, {x: x + 1.9, y: 2.4, z: 11.4, seg: 7}).box(4.2, .12, .12, W2, {x, y: 3.55, z: 11.4, r: .02}); const m = Kit.board(3.7, 1.9, net, {double: true, density: 70, shine: false}); z.add(m, x, 2.55, 11.4, ry); for (let i = 0; i < 6; i++) b.sphere(.13, i % 2 ? CORAL : 0xffc23d, {x: x - 1.6 + i * .64, y: 1.6, z: 11.45, seg: 7, shadow: false}); ground.solid({x, z: 11.4, hw: 2, hd: .15, y1: 3.6, sight: false}); }
      function crate(x, q, ry, fish, y = 1.3) { b.box(1.1, .5, .75, W1, {x, y: y + .25, z: q, ry, r: .03}).box(.94, .1, .6, 0x9c6534, {x, y: y + .47, z: q, ry, r: 0}); for (let i = 0; i < 5; i++) { b.push({x, y: y + .56, z: q, ry}); b.sphere(.17, fish[i % fish.length], {x: -.34 + i * .17, z: (i % 2 - .5) * .2, sx: .55, sy: .5, sz: 1.35, seg: 8, shadow: false}).cone(.1, .18, fish[i % fish.length], {x: -.34 + i * .17, z: (i % 2 - .5) * .2 - .27, rx: Math.PI / 2, seg: 4, sx: .5, shadow: false}); b.pop(); } }
      crate(-10.6, 10.7, .1, [0x7fb6d8, 0xa7cfe2]); crate(-9.3, 10.9, -.15, [0xff9a6b, 0xffb98a]); crate(9.6, 10.8, .1, [0xffd25c, 0xf9b43a]); crate(11, 10.7, -.1, [0x7fb6d8, 0x9fe0d0]);
      for (const [n, x, q, s, r] of [['barrel', -17.6, 5.2, 4.6, 0], ['barrel', -18.5, 5.8, 4.6, 1], ['crate-a-big', -20.4, 5.6, 4.6, .3], ['crate-b-small', 17.4, 5.4, 4.6, .2], ['barrel', 18.4, 5.7, 4.6, 0], ['crate-open', 20.6, 5.5, 4.6, .8], ['anchor', -12.4, 10.6, 5.4, .4], ['sack', 13, 10.6, 5.5, .2], ['sack', 13.6, 10.2, 5.5, 1.2], ['crate-long-a', -23, 9, 4.4, 1.4]]) z.put(n, x, q, {s, ry: r, solid: .55, tall: 1.1});
      for (const [x, q] of [[-6, 10.6], [7.4, 10.5], [-22, 5]]) for (let i = 0; i < 3; i++) b.torus(.36 - i * .05, .075, 0xe9d3a2, {x, y: 1.4 + i * .12, z: q, rx: Math.PI / 2, seg: 12, shadow: false});
      // رافعتان خشبيتان
      for (const s of [-1, 1]) { const x = s * 21.4, y = 1.3; b.box(1.7, .3, 1.7, DARK, {x, y: y + .15, z: 4.6, r: .03}).box(.42, 6.4, .42, W0, {x, y: y + 3.3, z: 4.6, r: .035}).box(.3, .3, 6.2, W1, {x, y: y + 6.2, z: 2.6, rx: .16, r: .03}).box(.2, .2, 3, DARK, {x, y: y + 5, z: 3.5, rx: -.72, r: .02}).cyl(.4, .4, .3, 0x64757f, {x, y: y + 1.5, z: 4.6, rz: Math.PI / 2, seg: 10}).cyl(.03, .03, 3.6, 0xf0dfb8, {x, y: y + 4.7, z: 0, seg: 5}); b.model('crate-a-big', {x, y: y + 1.9, z: 0, s: 5}); b.box(1.06, .07, .16, CORAL, {x, y: y + 2.95, z: 0, r: 0}); ground.solid({x, z: 4.6, r: .9, y1: 8, sight: false}); }
      // لافتة المدخل وزينة مثلثات بين الأعمدة
      b.cyl(.11, .14, 3.2, DARK, {x: -5.7, y: 2.6, z: 11, seg: 7}).cyl(.11, .14, 3.2, DARK, {x: -2.9, y: 2.6, z: 11, seg: 7}); z.add(Kit.label('مِينَاءُ الْمَقَاطِعِ', 3.7, .95, {font: 'Baloo', y: .66, paper: '#e9fbff', edge: '#2f86a8', color: '#17506e'}), -4.3, 3.6, 11.12); ground.solid({x: -4.3, z: 11, hw: 1.6, hd: .2, y1: 4, sight: false});
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const x0 = s * (7 + k * 7), len = 7; for (let i = 0; i <= 10; i++) { const t = i / 10, x = x0 + s * len * t, y = 5 - Math.sin(t * Math.PI) * .75; if (i < 10) b.box(len / 10 + .05, .035, .035, WHITE, {x: x + s * len / 20, y: 5 - Math.sin((t + .05) * Math.PI) * .75, z: 13.6, rz: -s * Math.cos((t + .05) * Math.PI) * -.28, r: 0, shadow: false}); b.cone(.24, .5, [CORAL, 0xffc23d, 0x36b9c9, 0x7fce62][i % 4], {x, y: y - .28, z: 13.6, rx: Math.PI, seg: 3, sz: .12, shadow: false}); } b.cyl(.07, .09, 4, WHITE, {x: x0 + s * len, y: 3.2, z: 13.6, seg: 6}); if (!k) b.cyl(.07, .09, 4, WHITE, {x: x0, y: 3.2, z: 13.6, seg: 6}); }

      // ---- المنارة
      { const y = 1.9, r = i => 2.35 - i * .19; for (let i = 0; i < 6; i++) b.cyl(r(i + 1), r(i), 2.3, i % 2 ? CORAL : WHITE, {x: LIGHT.x, y: y + 1.15 + i * 2.3, z: LIGHT.z, seg: 22}); const top = y + 13.8;
        b.cyl(3, 3.3, .7, 0xe9cf9e, {x: LIGHT.x, y: y + .15, z: LIGHT.z, seg: 20}).cyl(1.95, 1.5, .4, 0x9c4236, {x: LIGHT.x, y: top + .15, z: LIGHT.z, seg: 22}); for (let i = 0; i < 12; i++) b.cyl(.045, .045, .8, WHITE, {x: LIGHT.x + Math.sin(i * .5236) * 1.8, y: top + .7, z: LIGHT.z + Math.cos(i * .5236) * 1.8, seg: 5}); b.torus(1.8, .055, WHITE, {x: LIGHT.x, y: top + 1.1, z: LIGHT.z, rx: Math.PI / 2, seg: 20});
        b.cyl(.95, .95, 1.7, 0xbfeaf4, {x: LIGHT.x, y: top + 1.2, z: LIGHT.z, seg: 10}).cone(1.45, 1.35, CORAL, {x: LIGHT.x, y: top + 2.7, z: LIGHT.z, seg: 16}).sphere(.2, 0xffd24a, {x: LIGHT.x, y: top + 3.45, z: LIGHT.z, seg: 8});
        b.push({x: LIGHT.x, y, z: LIGHT.z, ry: -.5}).box(1.2, 2, .3, 0x2f86a8, {y: 1.3, z: 2.25, r: .04}).cyl(.6, .6, .3, 0x2f86a8, {y: 2.3, z: 2.25, rx: Math.PI / 2, seg: 12}).sphere(.08, 0xffd24a, {x: .35, y: 1.2, z: 2.44, seg: 6}); for (const [yy, a] of [[5.6, 0], [9, .5]]) b.push({ry: a}).box(.62, .9, .2, 0x7fd0ea, {y: yy, z: 2.3 - yy * .083, rx: -.08, r: .03}).pop(); b.pop();
        ground.solid({...LIGHT, r: 2.7, y1: 16, sight: false}); }
      const beamMat = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying float q; void main(){ q = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float q; void main(){ gl_FragColor = vec4(vec3(1., .93, .66) * q * q * .26, 1.); }'});
      const beam = new T.Group(); beam.position.set(LIGHT.x, 16.9, LIGHT.z); { const g = new T.CylinderGeometry(.5, 3.6, 26, 14, 1, true); g.translate(0, -13.4, 0); g.rotateX(-Math.PI / 2); for (const a of [0, Math.PI]) { const m = new T.Mesh(g, beamMat); m.rotation.y = a; m.renderOrder = 2; beam.add(m); } z.root.add(beam); }
      shine.sphere(.62, 0xfff2b0, {x: LIGHT.x, y: 16.9, z: LIGHT.z, seg: 12}); z.root.add(shine.mesh({shine: true}));
      // صخور كاسر الموج والشاطئ
      for (let i = 0; i < 40; i++) { const t = i / 40, side = i % 2 ? 1 : -1, a = t * 3, k = Math.min(2, a | 0), P = [[24, 5.6], [29.5, 1.5], [33, -5], [34, -10]], x = P[k][0] + (P[k + 1][0] - P[k][0]) * (a - k), q = P[k][1] + (P[k + 1][1] - P[k][1]) * (a - k); const nx = x + side * (k ? 3.4 : 1.6), nz = q + side * (k ? .6 : 3.6); if (z.onPath(nx, nz) < .4) continue; b.rock(.6 + i % 4 * .22, [0xe2c79a, 0xcfae7e, 0xf0dab2][i % 3], {x: nx, y: Math.max(-.2, ground.height(nx, nz)), z: nz, ry: i, rx: i * .3, shadow: false}); }
      for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, r = 7 + i % 3 * .6, x = LIGHT.x + Math.sin(a) * r, q = LIGHT.z + Math.cos(a) * r; if (z.onPath(x, q) < .3) continue; b.rock(.8 + i % 4 * .3, [0xe2c79a, 0xcfae7e, 0xf0dab2][i % 3], {x, y: Math.max(-.1, ground.height(x, q) - .1), z: q, ry: i, rx: i, shadow: false}); }

      // ---- قوارب صغيرة وعوّامات في الحوض
      const small = hull(T, ['#ffffff', '#f2705a', '#f2705a', '#fff6e2', '#fff6e2', '#c5503f', '#c5503f'], {n: 8, deck: 1.6}), small2 = hull(T, ['#ffffff', '#2f9fc4', '#2f9fc4', '#fff6e2', '#fff6e2', '#1f6f8f', '#1f6f8f'], {n: 8, deck: 1.6});
      const dinghy = (g, x, q, ry, s = .3) => { b.push({x, y: -.12, z: q, ry, s}); b.add(g, null, {}).box(4.2, .3, 1.1, W1, {y: 3, z: -1.6, r: .03}).box(4.2, .3, 1.1, W1, {y: 3, z: 2, r: .03}); b.pop(); };
      dinghy(small, -3.4, -.4, .5); dinghy(small2, 3.2, -1.2, -.7); dinghy(small2, -29, -1.4, 2.2, .32); { const x = -27.6, q = 4.2; b.push({x, y: ground.height(x, q) + .25, z: q, ry: 1.1, rz: .16, s: .34}); b.add(small, null, {}); b.pop(); }
      const floats = z.build(m => { for (const [x, q, c] of [[0, 1.6, CORAL], [-2.4, -4.6, 0xffc23d], [2.2, -4.9, CORAL], [-6, 2.4, 0xffc23d], [6, 2, CORAL], [-20.5, -4, CORAL], [20.6, -4, 0xffc23d], [-4, -22, CORAL], [5, -25, 0xffc23d], [24, -24, CORAL], [-24, -22, 0xffc23d]]) m.sphere(.38, c, {x, y: .08, z: q, seg: 10}).cyl(.4, .4, .13, WHITE, {x, y: .1, z: q, seg: 10}).cyl(.05, .05, .5, DARK, {x, y: .6, z: q, seg: 5}); }); z.root.add(floats);

      // ---- مسار القفز: ألواح على أوتاد قديمة حتى صخرة البحر
      [[-25.4, -2.6, 1.5], [-26, -6, 2.5], [-23.8, -8.9, 3.5], [-24.8, -12.4, 4.5], [-27.6, -14.8, 5.4]].forEach(([x, q, y], i) => { z.platform(x, y, q, 2.3, 2.3, {ry: i * .5, color: [CORAL, 0xffc23d, 0x36b9c9, 0x7fce62, CORAL][i], thick: .42}); for (const s of [-1, 1]) b.cyl(.15, .19, y + 3, DARK, {x: x + s * .6, y: (y - 3) / 2 - .3, z: q + s * .5, seg: 7}); });
      { const x = -30.8, q = -17.2; b.cyl(2.2, 2.9, 4.4, 0xe2c79a, {x, y: 1.7, z: q, seg: 9}).cyl(2.6, 3.4, 2.4, 0xcfae7e, {x: x - .3, y: -.4, z: q, seg: 9}).cyl(2.15, 2.25, .5, 0xa9d864, {x, y: 5.75, z: q, seg: 12}).cyl(2.2, 2.2, 2.4, 0xefd7ac, {x, y: 4.6, z: q, seg: 9}); ground.solid({x, z: q, r: 2.15, y1: 6, surface: 'grass', sight: false}); b.model('chest-gold', {x: x - .9, y: 6, z: q - .7, s: 1, ry: .8}); z.quill = {x: x + .3, y: 6, z: q + .2}; }
      z.letters = [{x: -13.6, z: 7.6}, {x: 0, z: -8}, {x: 9, z: -15.4}];
      z.scatter(['bush-1-c', 'bush-3-c', 'rock-3-e'], 26, {from: 14, to: 43, s: [1, 1.8], clear: .8, low: .9}); z.scatter(['flower-red-c', 'flower-yellow-c', 'flower-purple-a'], 40, {from: 12, to: 42, s: [2.6, 3.8], clear: .3, sway: .2, low: .9});

      // ---- النوارس: أجنحة ترفرف بنداءي رسم
      const birds = 9, wing = (() => { const g = new T.BufferGeometry(), p = [0, 0, .22, 1, .14, .1, 0, 0, -.2, 1, .14, .1, 1.7, -.02, -.28, 0, 0, -.2], P = [], C = []; for (let i = 0; i < p.length; i += 9) for (const o of [[0, 1, 2], [0, 2, 1]]) for (const k of o) { P.push(...p.slice(i + k * 3, i + k * 3 + 3)); C.push(...(p[i + k * 3] > 1.2 ? Kit.rgb('#7b8794') : Kit.rgb('#ffffff'))); } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('sway', new T.Float32BufferAttribute(new Float32Array(P.length / 3), 1)); g.computeVertexNormals(); return g; })();
      const wings = new T.InstancedMesh(wing, new T.MeshBasicMaterial({vertexColors: true}), birds * 2), bodies = new T.InstancedMesh(new Kit.Builder().sphere(.17, 0xffffff, {sz: 2.3, seg: 8}).cone(.06, .2, 0xffb02e, {z: .46, rx: Math.PI / 2, seg: 5}).geometry(), new T.MeshLambertMaterial({vertexColors: true}), birds);
      wings.frustumCulled = bodies.frustumCulled = false; z.root.add(wings, bodies); const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(0, 0, 0, 'YXZ'), p3 = V(), one = V(1, 1, 1), mirror = V(-1, 1, 1);
      function gulls(t) { for (let i = 0; i < birds; i++) { const r = 9 + i * 2.7, w = (.16 + i % 3 * .03) * (i % 2 ? 1 : -1), a = t * w + i * 2.3, x = Math.sin(a) * r + (i % 3 - 1) * 9, y = 8.5 + i % 4 * 1.6 + Math.sin(t * .7 + i) * .8, q = -13 + Math.cos(a) * r * .8, h = a + (w > 0 ? Math.PI / 2 : -Math.PI / 2), glide = Math.max(0, Math.sin(t * .5 + i * 1.7)), f = Math.sin(t * 7 + i) * .55 * glide + .12; p3.set(x, y, q); bodies.setMatrixAt(i, m4.compose(p3, q4.setFromEuler(e3.set(0, h, w > 0 ? -.2 : .2)), one)); wings.setMatrixAt(i * 2, m4.compose(p3, q4.setFromEuler(e3.set(0, h, f)), one)); wings.setMatrixAt(i * 2 + 1, m4.compose(p3, q4.setFromEuler(e3.set(0, h, -f)), mirror)); } wings.instanceMatrix.needsUpdate = bodies.instanceMatrix.needsUpdate = true; }

      // ---- السفينتان
      const tasks = stations[6].tasks, plankFace = (text, w, h) => (c, W, H) => { c.fillStyle = '#fff3dc'; c.beginPath(); c.roundRect(0, 0, W, H, H * .16); c.fill(); for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#efc48c' : '#f4cf9b'; c.fillRect(H * .06, H * .06 + i * H * .22, W - H * .12, H * .22); } Kit.write(c, text, W, H, {size: H * .52, y: .65, max: .86}); };
      const plank = (text, w, h, both = false) => { const g = new T.Group(); g.add(z.build(m => m.box(w + .1, h + .1, .16, W2, {r: .05}))); for (const s of both ? [1, -1] : [1]) { const f = Kit.board(w, h, plankFace(text, w, h), {density: 130}); f.position.z = s * .09; f.rotation.y = s > 0 ? 0 : Math.PI; g.add(f); } return g; };
      function makeShip(k) {
        const side = k ? 1 : -1, q = tasks[k * 2].answer, name = tasks[k * 2 + 1].answer, n = q.length, tint = ['#f2705a', '#2aa3b8'][k], dark = ['#b9473a', '#1b7488'][k], sailTint = ['#ff9a6b', '#7fd6df'][k];
        const g = z.group((k ? 1 : -1) * BERTH.x, 0, BERTH.z, Math.PI), body = new T.Group(); g.add(body);
        body.add(z.build(m => {
          m.add(hull(T, ['#fff3dc', tint, tint, '#fff3dc', dark, dark]), null, {});
          m.box(3.3, 1.9, 2.5, 0xfff0d2, {y: 4, z: -4.95, r: .1}).box(3.7, .2, 2.9, tint, {y: 5, z: -4.95, r: .03}); for (const x of [-1, 1]) { m.box(.7, .8, .1, 0x7fd0ea, {x, y: 4.2, z: -3.73, r: .02}); m.box(.1, .6, .8, 0x7fd0ea, {x: x * 1.66, y: 4.5, z: -4.95, r: .02}); }
          m.cyl(.17, .24, 9, W0, {y: 7.2, z: .4, rx: .06, seg: 10}).cyl(.13, .18, 6.2, W0, {y: 5.9, z: 4.4, rx: .1, seg: 9}).cyl(.12, .16, 2.6, W0, {y: 5.4, z: 7.4, rx: 1.15, seg: 8});
          m.push({y: 9.2, z: .55, rx: .5}).cyl(.09, .13, 10.4, W1, {rx: Math.PI / 2, seg: 7}).pop(); m.push({y: 7.6, z: 4.5, rx: .5}).cyl(.07, .1, 7, W1, {rx: Math.PI / 2, seg: 7}).pop();
          m.cone(.34, 1.3, sailTint, {y: 11.6, z: -.25, rx: -Math.PI / 2, seg: 3, sx: .16}).sphere(.18, 0xffd24a, {y: 11.85, z: .7, seg: 8});
          // إطار الفتحة وإطار لوح الاسم
          const x = side * 2.31, w = n * PITCH + .1; m.box(.2, 1.62, w + .34, 0xfff3dc, {x: x - side * .02, y: MID, z: PARTS, r: .03}).box(.2, 1.34, w, 0x6d4327, {x: x + side * .02, y: MID, z: PARTS, r: 0}); for (let i = 1; i < n; i++) m.box(.2, 1.34, .07, 0xc98d52, {x: x + side * .03, y: MID, z: PARTS - w / 2 + i * w / n, r: 0});
          for (const s of [1, -1]) m.box(.5, 1.42, 3.5, 0xfff3dc, {x: s * 2.12, y: MID, z: NAME, r: .03}).box(.5, 1.2, 3.26, 0xe0bb85, {x: s * 2.16, y: MID, z: NAME, r: 0});
          m.torus(.36, .1, 0xffffff, {x: 1.2, y: 4.3, z: -3.7, seg: 12});
        }));
        const sails = [[10.2, 6, -1.9, .5, 9.15], [6.9, 4.3, -1.3, 4.5, 7.55]].map(([L, H, back, zz, y], i) => { const mesh = new Kit.Builder().add(sail(T, L, H, back, sailTint), null, {}).mesh(); mesh.position.set(0, y, zz); mesh.rotation.x = .5; mesh.scale.y = .07; body.add(mesh); return mesh; });
        const parts = q.map((text, i) => { const p = plank(text, PITCH - .16, 1.14); p.position.set(side * 2.5, MID, PARTS + side * (i - (n - 1) / 2) * PITCH); p.rotation.y = side * Math.PI / 2; body.add(p); return p; });
        const names = [1, -1].map(s => { const p = plank(name, 3.1, 1.04); p.position.set(s * 2.52, MID, NAME); p.rotation.y = s * Math.PI / 2; body.add(p); return p; });
        const cargo = [['crate-a-big', 5, 0, -1.3], ['barrel', 5, -.7, 1.9], ['crate-b-small', 5, .8, 2.4]].map(([m, s, x, zz], i) => { const o = z.build(b => b.model(m, {s, ry: i})); o.userData.seat = V(x, 3.05, zz); z.root.add(o); return o; });
        [...parts, ...names, ...cargo].forEach(o => o.traverse(m => { m.castShadow = false; }));
        const wx = (k ? 1 : -1), dock = i => V(wx * 10.2, DECK, [1.3, 2.4, .4][i]);
        const plankway = z.build(m => { m.box(2.3, .1, 1.1, W1, {r: .02}); for (let i = 0; i < 4; i++) m.box(.1, .06, 1.1, DARK, {x: -.85 + i * .57, y: .07, r: 0}); }); plankway.position.set(wx * 11.6, 2.6, BERTH.z - .48); plankway.rotation.z = wx * .62; z.root.add(plankway);
        const wall = ground.solid({x: wx * BERTH.x, z: BERTH.z, hw: 2.3, hd: HALF, y1: 9, sight: false});
        return {k, side, g, body, sails, parts, names, cargo, dock, plankway, wall, n, mode: 'moored', sunk: 1, open: 0, a: 0, s: 0, v: 0, wake: 0, set(o) { Object.assign(this, o); }};
      }
      const ships = [makeShip(0), makeShip(1)], openSails = (s, k) => { s.open = k; s.sails.forEach(m => { m.scale.y = .07 + .93 * k; m.scale.x = .5 + .5 * k; }); };
      const LOOP = {z: -47, rx: 37, rz: 14.5, join: [-.32, .72]}, loopAt = (a, o) => o.set(Math.sin(a) * LOOP.rx, 0, LOOP.z + Math.cos(a) * LOOP.rz), slopeAt = (a, o) => o.set(Math.cos(a) * LOOP.rx, 0, -Math.sin(a) * LOOP.rz), va = V(), vb = V(), vc = V(), vd = V();
      function leaving(s, k, out, dir) { // منحنى من المرسى إلى الدورة
        loopAt(LOOP.join[s.k], vc); slopeAt(LOOP.join[s.k], vd).normalize(); const x0 = (s.k ? 1 : -1) * BERTH.x, z0 = BERTH.z, x1 = x0, z1 = z0 - 13, x2 = vc.x - vd.x * 9, z2 = vc.z - vd.z * 9, u = 1 - k;
        out.set(u ** 3 * x0 + 3 * u * u * k * x1 + 3 * u * k * k * x2 + k ** 3 * vc.x, 0, u ** 3 * z0 + 3 * u * u * k * z1 + 3 * u * k * k * z2 + k ** 3 * vc.z);
        dir.set(3 * u * u * (x1 - x0) + 6 * u * k * (x2 - x1) + 3 * k * k * (vc.x - x2), 0, 3 * u * u * (z1 - z0) + 6 * u * k * (z2 - z1) + 3 * k * k * (vc.z - z2)); }
      function depart(s) { if (s.mode !== 'moored') return; s.mode = 'leaving'; s.s = 0; s.v = .3; s.wall.on = false; s.plankway.visible = false; ground.refresh(); }
      function moor(s) { s.mode = 'moored'; s.g.position.set((s.k ? 1 : -1) * BERTH.x, 0, BERTH.z); s.g.rotation.y = Math.PI; s.wall.on = true; }
      function seat(s, aboard) { s.cargo.forEach((c, i) => { if (aboard) { s.body.add(c); c.position.copy(c.userData.seat); } else { z.root.add(c); c.position.copy(s.dock(i)); } c.rotation.set(0, 0, 0); c.scale.setScalar(1); }); s.plankway.visible = aboard && s.mode === 'moored'; }
      function sailing(s, dt, t) {
        s.body.position.y = Math.sin(t * .9 + s.k * 2) * .06 - s.sunk * .3; s.body.rotation.z = Math.sin(t * .7 + s.k) * .012 + s.sunk * s.side * .05; s.body.rotation.x = Math.sin(t * .8 + s.k * 3) * .008;
        if (s.mode === 'moored') return; s.v = Math.min(3.4, s.v + dt * (s.mode === 'leaving' ? 1.3 : .8));
        if (s.mode === 'leaving') { leaving(s, s.s, va, vb); s.s += s.v * dt / Math.max(6, vb.length()); if (s.s >= 1) { s.mode = 'cruise'; s.a = LOOP.join[s.k]; } }
        if (s.mode === 'cruise') { const o = ships[1 - s.k], gap = o.mode === 'cruise' ? ((o.a - s.a) % 6.2832 + 6.2832) % 6.2832 : 9; slopeAt(s.a, vb); s.a += s.v * (gap < 1.3 ? .45 : 1) * dt / vb.length(); loopAt(s.a, va); slopeAt(s.a, vb); }
        s.g.position.set(va.x, 0, va.z); s.g.rotation.y = Math.atan2(vb.x, vb.z); s.body.rotation.z += .035 * s.side * Math.min(1, s.v / 3);
        if ((s.wake += dt) > .22 && Math.hypot(va.x - z.player.x, va.z - z.player.z) < 48) { s.wake = 0; const r = s.g.rotation.y; for (const e of [-1, 1]) z.fx.puff('water', va.x + Math.sin(r) * 5.6 + Math.cos(r) * e * 1.5, .15, va.z + Math.cos(r) * 5.6 - Math.sin(r) * e * 1.5, {n: 1, size: [.3, .6], up: [.8, 1.8]}); }
      }

      // ---- قارب النزهة بعد اكتمال المهام
      const boat = z.group(0, 0, -11.1, Math.PI / 2); boat.add(z.build(m => { m.push({y: -.15, s: .34}).add(small2, null, {}).box(4.2, .3, 1.1, W1, {y: 3, z: 1.2, r: .03}).box(4.2, .3, 1.3, W1, {y: 3, z: -2.6, r: .03}).cyl(.2, .26, 9, W0, {y: 6, z: 2.6, seg: 8}).pop(); })); { const s = new Kit.Builder().add(sail(T, 3.6, 2.2, -.7, '#ffc23d'), null, {}).mesh(); s.position.set(0, 2.9, .85); s.rotation.x = .5; boat.add(s); }
      const trip = new T.CatmullRomCurve3([[0, -11.1], [5.5, -14.5], [12, -20.5], [20, -24.5], [23.5, -20.5], [20.6, -13], [14.5, -8.5], [13.4, -14.5], [8, -24], [-3, -27], [-13, -24], [-18, -14], [-14.4, -8], [-12.8, -15.5], [-6.5, -15]].map(([x, q]) => V(x, 0, q)), true, 'centripetal'), tripLength = trip.getLength(); let riding = 0, tripAt = 0, tripPlay = 0; trip.arcLengthDivisions = 300;
      z.interact({x: 0, z: -8.7, r: 2.3, up: 1.6, label: 'اركب القارب', when: () => shown >= 4 && !riding, run() { if (riding) return; riding = 1; tripAt = 0; tripPlay = 0; z.effect('bell', {gain: .5}); z.effect('splash', {gain: .4}); z.carry(boat, {x: 0, y: 1, z: -.75}, {sit: true}); } });
      function sailBoat(dt, t) {
        if (riding) { $('#act').hidden = true; const u = tripAt / tripLength; tripAt = Math.min(tripLength, tripAt + dt * 6.2 * Math.min(1, .15 + tripAt / 4, .12 + (tripLength - tripAt) / 5)); trip.getPointAt(Math.min(1, u), va); trip.getTangentAt(Math.min(.9999, u), vb); boat.position.x = va.x; boat.position.z = va.z; boat.rotation.y = Math.atan2(vb.x, vb.z); if (Math.random() < dt * 9) z.fx.puff('water', va.x + vb.x * 1.7, .1, va.z + vb.z * 1.7, {n: 2, size: [.18, .4], up: [.8, 1.9]}); if ((tripPlay -= dt) < 0) { tripPlay = 5; z.effect('wave', {gain: .4}); }
          if (tripAt >= tripLength - .02) { riding = 0; boat.position.set(0, 0, -11.1); boat.rotation.y = Math.PI / 2; z.drop(0, -8.4); z.effect('land'); } }
        boat.position.y = Math.sin(t * 1.4) * .05; boat.rotation.z = Math.sin(t * 1.1) * .03;
      }

      let shown = 0, track = null;
      z.update((dt, t) => { sailing(ships[0], dt, t); sailing(ships[1], dt, t); sailBoat(dt, t); gulls(t); beam.rotation.y = t * .5; floats.position.y = Math.sin(t * 1.2) * .06; track?.(); });
      function settle(k, step) { // step: 0 مكسورة، 1 أُصلحت وحُمّلت، 2 أبحرت
        const s = ships[k]; if (step < 2) { moor(s); openSails(s, 0); } s.sunk = step ? 0 : 1; s.parts.forEach(p => { p.visible = step > 0; }); s.names.forEach(p => { p.visible = step > 1; p.scale.setScalar(1); }); seat(s, step > 0);
        if (step === 2) openSails(s, 1); ground.refresh();
      }
      function restore(n) {
        shown = n; ships.forEach((s, k) => { const step = Math.max(0, Math.min(2, n - k * 2)), far = s.mode !== 'moored'; settle(k, step); if (step === 2 && !far) { depart(s); s.mode = 'cruise'; s.v = 3; s.a = k ? ships[0].a + Math.PI : .1; } s.plankway.visible = step === 1; }); ships.forEach(s => sailing(s, .001, z.now));
      }
      const world = (s, p) => { s.g.updateMatrixWorld(true); return s.body.localToWorld(vc.copy(p)); };
      return {
        restore,
        present(i, q, choices) {
          const k = i >> 1, s = ships[k], split = !!q.sequence, n = choices.length, low = z.stage.rig.h < 500, spot = z.spots[i], run = {on: true, done: false}, w = split ? PITCH - .16 : 2.3, h = split ? 1.14 : 1.1, size = split ? 1.22 : i === 3 ? 1.1 : 1.18;
          const row = z.row(i, n, split ? {gap: n === 2 ? 2.5 : 2.25, forward: 2.15, stand: 2.7} : {gap: low ? 3.5 : 2.62, forward: [0, 2.1, 0, 1.9][i], stand: 2.7}), lift = i === 3 ? j => .24 - j * .12 : () => 0;
          const slots = row.map((p, j) => ({...p, y: DECK + (split ? .9 : .94) + lift(j)})), ry = spot.yaw + Math.PI;
          const boards = slots.map((p, j) => { const g = plank(choices[j], w, h); g.position.set(p.x, p.y, p.z); g.rotation.y = ry; z.root.add(g); z.pop(g, .4 + j * .1); return g; });
          // حامل خشبي تحت الألواح، أو حبال رافعة في المهمة الأخيرة
          const rack = z.build(m => slots.forEach((p, j) => { m.push({x: p.x, y: DECK, z: p.z, ry}); const e = w * .36; for (const a of [-e, e]) m.box(.12, p.y - DECK - h / 2 + .1, .3, DARK, {x: a, y: (p.y - DECK - h / 2 + .1) / 2, z: -.05, r: .02}); m.box(w * .9, .1, .4, W2, {y: p.y - DECK - h / 2 - .06, r: .02}); m.pop(); })); z.root.add(rack);
          const move = (j, to, sec) => { const g = boards[j], from = g.position.clone(); return z.tween(sec, a => { if (!run.on) return; const p = to(), u = a * a * (3 - 2 * a), up = Math.min(1, a * 1.7); g.position.set(from.x + (p.x - from.x) * u, from.y + (p.y - from.y) * up + Math.sin(a * Math.PI) * .25, from.z + (p.z - from.z) * u); g.rotation.z = Math.sin(a * 9) * .06 * (1 - a); }, 'linear'); };
          const placed = new Map(); track = () => { for (let j = 0; j < n; j++) { const g = boards[j]; if (!g) continue; if (placed.has(j) && placed.get(j).stuck) { const p = world(s, placed.get(j).at); g.position.copy(p); } slots[j].x = g.position.x; slots[j].y = g.position.y; slots[j].z = g.position.z; } };
          const place = async (j, part) => { const at = s.parts[part].position, rec = {at, stuck: false}; placed.set(j, rec); z.effect('cloth', {gain: .5}); await move(j, () => world(s, at), .62); if (!run.on || !z.alive) return; rec.stuck = true; const p = boards[j].position; z.effect('hammer', {variants: 2}); z.fx.puff('dust', p.x + Math.sin(ry) * .2, p.y - .4, p.z, {n: 6}); };
          const mid = V(s.side * 2.4, MID, split ? PARTS : NAME), m0 = V((k ? 1 : -1) * (BERTH.x - 2.4), MID, BERTH.z - mid.z);
          const drop = {x: m0.x, y: MID, z: m0.z};
          return {
            slots, size, style: split ? 'plank wide' : 'plank long', yaw: spot.yaw + [0, .1, 0, .17][i], pitch: [.34, .32, .36, .3][i], stand: z.at(i, 0, -1), drop, near: 6,
            also: [{x: m0.x, y: MID + .8, z: m0.z + (split ? 2.6 : 1.7)}, {x: m0.x, y: MID + .8, z: m0.z - (split ? 2.6 : 1.7)}, ...(split ? [] : (low ? [-4.8, 4.8] : [-3.95, 3.95]).map(e => ({...z.at(i, e, 2.1), y: DECK + .9})))],
            miss(j) { const g = boards[j], y = g.position.y; z.effect('plank', {gain: .4}); z.tween(.7, a => { if (!run.on || placed.has(j)) return; g.position.y = y + Math.abs(Math.sin(a * 9.4)) * .16 * (1 - a); g.rotation.z = Math.sin(a * 19) * .09 * (1 - a); }, 'linear'); },
            part(j, count) { place(j, count - 1); },
            async solve(j) {
              run.done = true;
              if (split) {
                await place(j, n - 1); if (!run.on || !z.alive) return; await z.wait(.5); if (!run.on || !z.alive) return;
                // لا يدخل الماء بعد الآن: ترتفع السفينة، ويُمد الممر، وتصعد البضائع
                z.effect('splash', {gain: .5}); z.effect('wave', {gain: .5}); for (const e of [-3, 0, 3]) z.fx.puff('splash', (k ? 1 : -1) * 12, .1, BERTH.z + e, {n: 9});
                z.shot([(k ? -1 : 1) * 1.2, 7.4, 1.6], [(k ? 1 : -1) * 13, 3, -6.6], {k: 1.9}); await z.tween(.9, a => { if (run.on) s.sunk = 1 - a; }, 'inOut'); if (!run.on || !z.alive) return;
                s.plankway.visible = true; z.effect('plank'); s.plankway.scale.x = .01; await z.tween(.35, a => { if (run.on) s.plankway.scale.x = Math.max(.01, a); }); if (!run.on || !z.alive) return;
                await Promise.all(s.cargo.map(async (c, m) => { await z.wait(m * .3); if (!run.on || !z.alive) return; const from = c.position.clone(); z.effect('pop' + (m + 1), {gain: .7}); await z.tween(.75, a => { if (!run.on) return; const p = world(s, c.userData.seat); c.position.set(from.x + (p.x - from.x) * a, from.y + (p.y - from.y) * a + Math.sin(a * Math.PI) * 2.2, from.z + (p.z - from.z) * a); c.rotation.y = a * 6.283; }, 'linear'); if (run.on && z.alive) { z.effect('plank', {gain: .5}); z.fx.puff('dust', c.position.x, c.position.y, c.position.z, {n: 4}); } })); if (!run.on || !z.alive) return;
                shown = i + 1; settle(k, 1); z.effect('bell', {gain: .35});
              } else {
                const at = s.names[k ? 0 : 1].position, rec = {at, stuck: false}; placed.set(j, rec); z.effect('cloth', {gain: .5}); const g = boards[j], grow = 3.1 / w; z.tween(.8, a => { if (run.on) g.scale.set(1 + (grow - 1) * a, 1 + (1.04 / h - 1) * a, 1); }); await move(j, () => world(s, at), .8); if (!run.on || !z.alive) return; rec.stuck = true;
                boards.forEach((o, m) => { if (m !== j) z.tween(.4, a => { if (run.on) o.scale.setScalar(Math.max(.001, 1 - a)); }); }); z.effect('hammer', {variants: 2}); const p = g.position; z.fx.puff('spark', p.x, p.y, p.z, {n: 18}); s.names.forEach(o => o.visible = true); await z.wait(.75); if (!run.on || !z.alive) return;
                document.querySelectorAll('#options .option').forEach(o => o.classList.add('gone')); z.effect('bell', {gain: .8}); z.shot([(k ? -1 : 1) * 1.5, 9, 7.5], [(k ? 1 : -1) * 12, 4.6, -13], {k: 1.9});
                z.effect('cloth'); z.wait(.35).then(() => run.on && z.alive && z.effect('flap')); await z.tween(1.15, a => { if (run.on) openSails(s, a); }, 'pop'); if (!run.on || !z.alive) return;
                g.visible = false; shown = i + 1; depart(s); z.effect('wave'); z.effect('gull', {variants: 2, gain: .5}); z.fx.puff('splash', (k ? 1 : -1) * 13, .1, -15, {n: 22}); z.fx.burst((k ? 1 : -1) * 12.5, 6, -9, 22);
              }
            },
            next: null,
            close() { run.on = false; track = null; boards.forEach(g => Kit.dispose(g)); Kit.dispose(rack); if (!run.done) { return; } if (shown < i + 1) { shown = i + 1; settle(k, split ? 1 : 2); if (!split) depart(s); } s.plankway.scale.x = 1; },
          };
        },
        async finish() { z.shot([-3, 11.5, 13], [5, 2.4, -24], {k: 1.1}); z.effect('bell', {gain: .7}); z.effect('gull', {variants: 2, gain: .6}); await z.wait(1.6); if (!z.alive) return; z.effect('wave', {gain: .8}); for (let i = 0; i < 4; i++) z.fx.burst(-9 + i * 6, 5, -10, 14); await z.wait(2.4); },
        exit: {x: 0, z: 7.4},
      };
    },
  };
})();
