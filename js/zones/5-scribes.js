// حيّ الخطاطين: أربع ساحات بحسب موضع الحرف. القالب الصحيح يسدّ فراغ مجرى الحبر فيجري إلى النافورة، وبعد ست إجابات تنفجر وتزهر الساحة.
{
  const DEG = Math.PI / 180, TAU = Math.PI * 2, GAP = 27, MID = 7.1, SPOT = 5, HALF = 2.2, WALL = 12.3;
  const dir = (a, r = 1) => [Math.sin(a) * r, Math.cos(a) * r];
  // turn: اتجاه الدوران بين المهام. links: جهات الاتصال [يمين، يسار]
  const courts = [
    {x: GAP * .866, z: 0, level: 1.3, from: 0, turn: 1, right: 0, left: 1, name: 'بِدَايَةُ الْكَلِمَةِ', tint: 0x19a9a4, deep: 0x0e7d80, soft: '#bfe9e2', flower: 0x4fd6cb},
    {x: 0, z: GAP / 2, level: 1.95, from: 120, turn: -1, right: 1, left: 1, name: 'وَسَطُ الْكَلِمَةِ', tint: 0xf2745c, deep: 0xcf4f3c, soft: '#ffd6c9', flower: 0xff8f7c},
    {x: 0, z: -GAP / 2, level: 2.6, from: 0, turn: 1, right: 1, left: 0, name: 'آخِرُ الْكَلِمَةِ مُتَّصِلًا', tint: 0xf4b32f, deep: 0xd48a14, soft: '#ffe9b4', flower: 0xffc93f},
    {x: -GAP * .866, z: 0, level: 3.25, from: 120, turn: -1, right: 0, left: 0, name: 'آخِرُ الْكَلِمَةِ مُنْفَصِلًا', tint: 0x9a6be0, deep: 0x6f45bd, soft: '#e3d3fb', flower: 0xb890f2},
  ];
  const TOWER = {x: -27.5, z: -28.5, level: 3.9};
  const places = courts.flatMap((c, k) => Array.from({length: 6}, (_, j) => {
    const a = (c.from + 30 + 60 * j * c.turn) * DEG, yaw = a + Math.PI / 2, [mx, mz] = dir(a, MID), [fx, fz] = dir(yaw, SPOT);
    return {court: c, k, j, a, yaw, sx: c.x + mx, sz: c.z + mz, x: c.x + mx - fx, z: c.z + mz - fz};
  }));
  const spots = places.map(({x, z, yaw}) => ({x, z, yaw}));
  function base(x, z) {
    let sum = 0, weight = 0, near = 99; for (const c of [...courts, {...TOWER, off: 6}]) { const d = Math.hypot(x - c.x, z - c.z) + (c.off || 0), w = 1 / (d * d * d + 1); sum += c.level * w; weight += w; near = Math.min(near, d); }
    return sum / weight - .08 + Math.sin(x * .5) * Math.cos(z * .42) * .08 - Math.max(0, near - 19.6 - Math.sin(Math.atan2(x, z) * 7) * .9) * .62;
  }
  const lerpPoint = (a, b, k) => [a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k];
  const lane = (a, b) => ({points: [[...lerpPoint(a, b, .4), a.level], [...lerpPoint(a, b, .6), b.level]], width: 4.4, soft: 2.6});
  const gate = dir(0, 16.8);
  Zones[4] = {
    title: 'حيّ الخطاطين', surface: 'stone', ambient: [['paper', 1, .22], ['brush', 1, .2], ['bird', 2, .25], ['drip', 1, .2]],
    theme: {sky: ['#2f7fe6', '#a6d4fb', '#fff1d8'], fog: ['#fdf0da', 62, 250], sea: ['#86b9f7', '#2f5fcf'], hemi: ['#fbfaff', '#e8d3a6', 1.8], sun: ['#fff0cd', 2.3], sunWay: [-.45, .85, .35], glow: '#ffdba0', mountainTint: '#e8e4f4'},
    start: {x: courts[0].x + dir(0, 15.6)[0], z: courts[0].z + dir(0, 15.6)[1], yaw: Math.PI},
    spots,
    ground: {
      size: 98, seed: 23, level: 1.3, base,
      colors: {grass: '#b9d077', grass2: '#dbe59f', path: '#fdf1d6', edge: '#d8b57c', sand: '#fbe9c0', cliff: '#fff1d2', ink: '#3a63b8'},
      flats: [...courts.map(c => ({x: c.x, z: c.z, r: 12.5, h: c.level, soft: 2.6})), {x: TOWER.x, z: TOWER.z, r: 8.6, h: TOWER.level, soft: 3}],
      paths: [lane(courts[0], courts[1]), lane(courts[1], courts[2]), lane(courts[2], courts[3]), lane(courts[0], courts[2]), lane(courts[1], courts[3]),
        {points: [[courts[0].x, 11, 1.3], [courts[0].x + gate[0], gate[1], 1.3]], width: 4.4, soft: 2.6}, {points: [[courts[3].x, -11, 3.25], [TOWER.x + 2, TOWER.z + 8, 3.9]], width: 4.4, soft: 2.8}],
      // بلاط الساحات: حلقات ونقاط الخط المعيّنة
      paint(c, at, k) {
        const diamond = (x, z, r, color, alpha = 1) => { c.globalAlpha = alpha; c.fillStyle = color; c.beginPath(); c.moveTo(at(x), at(z) - r * k); c.lineTo(at(x) + r * k, at(z)); c.lineTo(at(x), at(z) + r * k); c.lineTo(at(x) - r * k, at(z)); c.closePath(); c.fill(); };
        for (const q of courts) {
          const hex = '#' + q.tint.toString(16).padStart(6, '0'), ring = (r, w, color, alpha) => { c.globalAlpha = alpha; c.strokeStyle = color; c.lineWidth = w * k; c.beginPath(); c.arc(at(q.x), at(q.z), r * k, 0, 7); c.stroke(); };
          ring(3.5, 2.2, q.soft, .85); ring(4.7, .13, hex, .75); ring(2.45, .13, hex, .75); ring(10.9, 1.5, q.soft, .8); ring(10.1, .13, hex, .75); ring(11.75, .16, hex, .85);
          for (let i = 0; i < 48; i++) { const [x, z] = dir(i * TAU / 48, 10.92); diamond(q.x + x, q.z + z, i % 2 ? .36 : .22, i % 2 ? hex : '#ffffff', .85); }
          for (let i = 0; i < 24; i++) { const [x, z] = dir(i * TAU / 24, 3.55); diamond(q.x + x, q.z + z, .3, '#3560c4', .7); }
          c.globalAlpha = .22; c.strokeStyle = '#b98d4a'; c.lineWidth = .05 * k; for (let i = 0; i < 24; i++) { const [x, z] = dir((i + .5) * TAU / 24); c.beginPath(); c.moveTo(at(q.x + x * 4.8), at(q.z + z * 4.8)); c.lineTo(at(q.x + x * 10), at(q.z + z * 10)); c.stroke(); } for (const r of [6.5, 8.3]) ring(r, .05, '#b98d4a', .22);
        }
        for (let i = 0; i < 24; i++) { const [x, z] = dir(i * TAU / 24, 7.2); diamond(TOWER.x + x, TOWER.z + z, .42, '#3560c4', .8); }
        c.globalAlpha = 1;
      },
    },
    build,
  };

  function build(z) {
    const {T, ground, statics: b} = z, V = (x, y, q) => new T.Vector3(x, y, q), CREAM = 0xfff3d9, WHITE = 0xfffaf0, STONE = 0xf2deb4, SHADE = 0xe3c792, INK = 0x2f5fd6, NIGHT = 0x26407f, WOOD = 0xb8743a, GOLD = 0xffcb45;
    const dome = new T.SphereGeometry(1, 14, 5, 0, TAU, 0, Math.PI / 2), lathe = (points, seg = 16) => { const g = new T.LatheGeometry(points.map(p => new T.Vector2(...p)), seg); return g; };
    const slim = {shadow: false}, rnd = z.rand;
    const petals = (() => { const P = [0, .02, 0], N = [0, 1, 0], I = []; for (let k = 0; k < 15; k++) { const a = k / 15 * TAU, r = k % 3 ? 1 : .5; P.push(Math.sin(a) * r, k % 3 ? .3 : .06, Math.cos(a) * r); N.push(0, 1, 0); I.push(0, 1 + k, 1 + (k + 1) % 15); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; })();
    const heart = new T.ConeGeometry(.3, .16, 6, 1, true); heart.translate(0, .14, 0); const puffy = new T.SphereGeometry(1, 8, 4), blob = (m, r, color, o) => m.add(puffy, color, {...o, sx: r, sz: r, sy: r * (o.sy ?? 1)});
    const flower = (m, x, y, q, s, color, o = {}) => { m.add(petals, color, {x, y, z: q, s, ...o}); m.add(heart, GOLD, {x, y, z: q, s, ...o}); };

    // ---------- مادة الحبر الجاري
    const stream = Kit.board(2, .5, (c, w, h) => { c.fillStyle = '#2a68ff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { const x = (i * 71) % w, y = h * (.12 + .76 * ((i * .381) % 1)); c.fillStyle = i % 3 ? 'rgba(134,180,255,.75)' : 'rgba(214,232,255,.9)'; for (const o of [-w, 0, w]) { c.beginPath(); c.ellipse(x + o, y, w * (.05 + (i % 4) * .02), h * .05, 0, 0, 7); c.fill(); } } }, {density: 128, transparent: false}), ink = stream.material;
    ink.map.wrapS = ink.map.wrapT = T.RepeatWrapping; ink.side = T.DoubleSide; stream.visible = false; z.root.add(stream);
    // شرائط متتابعة في هندسة واحدة، تجري بزيادة ما يُرسم منها
    function ribbons(pieces) {
      const P = [], U = [], I = [], ends = [];
      for (const list of pieces) { let u = 0; for (const [a, c, wide] of list) { const n = Math.max(1, Math.round(a.distanceTo(c) / .2)), step = a.distanceTo(c) / n / 1.6; for (let i = 0; i < n; i++) { const k = P.length / 3, p = a.clone().lerp(c, i / n), q = a.clone().lerp(c, (i + 1) / n); for (const [e, uu] of [[p, u + i * step], [q, u + (i + 1) * step]]) for (const s of [-1, 1]) { P.push(e.x + wide.x * s, e.y + wide.y * s, e.z + wide.z * s); U.push(uu, (s + 1) / 2); } I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } u += n * step; } ends.push(I.length); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); const mesh = new T.Mesh(g, ink); mesh.visible = false; z.root.add(mesh);
      return {to(n, k = 0) { const start = n ? ends[n - 1] : 0, count = start + (k ? Math.floor((ends[n] - start) / 6 * k) * 6 : 0); mesh.visible = count > 0; g.setDrawRange(0, count); }};
    }

    // ---------- لوح الحبر الحجري: قالب مفقود بين طرفي المجرى
    const LINE = 1.24, FACE = .37, jar = lathe([[.0, 0], [.3, .02], [.36, .2], [.3, .38], [.17, .46], [.22, .56]], 10);
    const routes = c => { // مسار الحبر على وجه اللوح: [س١، ص١، س٢، ص٢، سماكة]
      const list = c.right ? [[1.95, 2.3, 1.95, LINE, .07], [1.95, LINE, .64, LINE, .15]] : [[0, 2.3, 0, 1.98, .07]];
      return [...list, null, ...(c.left ? [[-.64, LINE, -1.95, LINE, .15], [-1.95, LINE, -1.95, .1, .07]] : [[0, .72, 0, .26, .07], [0, .26, -1.95, .26, .07], [-1.95, .26, -1.95, .1, .07]])]; };
    const frames = places.map(q => { const o = new T.Object3D(); o.position.set(q.sx, q.court.level, q.sz); o.rotation.y = q.yaw + Math.PI; o.updateMatrix(); const local = (x, y, w) => V(x, y, w).applyMatrix4(o.matrix); local.matrix = o.matrix; return local; });
    places.forEach((q, i) => {
      const {court: c} = q; b.push({x: q.sx, y: c.level, z: q.sz, ry: q.yaw + Math.PI});
      b.box(HALF * 2 + .3, .34, 1.15, SHADE, {y: .15, r: .03}).box(HALF * 2 + .24, .2, .98, c.tint, {y: 2.36, r: .06});
      for (const s of [-1, 1]) b.box(HALF - .66, 1.95, .7, CREAM, {x: s * (HALF + .66) / 2, y: 1.3, r: .02});
      b.box(1.34, .4, .7, CREAM, {y: .5, r: 0}).box(1.34, .3, .7, CREAM, {y: 2.13, r: 0}).box(1.34, 1.3, .3, NIGHT, {y: 1.34, z: -.12, r: 0}).box(1.34, 1.32, .06, CREAM, {y: 1.34, z: -.3, r: 0}).box(.62, .62, .04, c.tint, {y: 1.34, z: -.34, rz: Math.PI / 4, r: 0, ...slim}); // ظهر اللوح مسدود
      // طرف مسدود بحجر ملوّن، وطرف متصل مفتوح على خط الكتابة
      for (const [s, open] of [[1, c.right], [-1, c.left]]) if (!open) b.box(.13, 1.34, .82, c.deep, {x: s * .7, y: 1.34, r: .02}); else { b.box(.13, .42, .76, c.tint, {x: s * .7, y: LINE + .4, r: .02}).box(.13, .4, .76, c.tint, {x: s * .7, y: LINE - .37, r: .02}); }
      for (const p of routes(c)) if (p) { const [x0, y0, x1, y1, w] = p, wide = w + .05; b.box(Math.abs(x1 - x0) + wide * 2, Math.abs(y1 - y0) + wide * 2, .02, w > .1 ? 0x7f98c9 : 0xa9b6d3, {x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: FACE - .02, r: 0, ...slim}); }
      b.add(jar, INK, {x: c.right ? 1.95 : 0, y: 2.46, s: .72});
      for (const s of [-1, 1]) if (!(c.right && s > 0)) blob(b, .14, GOLD, {x: s * 1.95, y: 2.56, ...slim});
      // المجرى الأرضي حتى حوض النافورة
      b.box(2.7, .05, .56, 0x8fa5cf, {x: -3.65, y: .035, r: 0, ...slim}); for (const s of [-1, 1]) b.box(2.7, .16, .13, STONE, {x: -3.65, y: .06, z: s * .34, r: .02, ...slim});
      b.pop(); ground.solid({x: q.sx, z: q.sz, hw: HALF + .1, hd: .5, ry: q.yaw + Math.PI, y1: c.level + 2.45, sight: false});
    });
    const flows = courts.map((c, k) => ribbons(places.filter(q => q.k === k).map((q, j) => { const at = frames[k * 6 + j], e = V(0, 0, 0).applyMatrix4(at.matrix), side = V(1, 0, 0).applyMatrix4(at.matrix).sub(e), up = V(0, 1, 0), back = V(0, 0, 1).applyMatrix4(at.matrix).sub(e);
      return [...routes(c).filter(Boolean).map(([x0, y0, x1, y1, w]) => [at(x0, y0, FACE), at(x1, y1, FACE), (y0 === y1 ? up : side).clone().multiplyScalar(w)]), [at(-1.95, .1, FACE), at(-2.4, .09, 0), back.clone().multiplyScalar(.2)], [at(-2.4, .09, 0), at(-5, .09, 0), back.clone().multiplyScalar(.24)]]; })));

    // الحروف المركّبة تبقى نقشًا في مواضعها: لوح واحد لكل ساحة
    const inlays = courts.map((c, k) => {
      const board = Kit.board(6, 1, (x, W, H) => { for (let j = 0; j < 6; j++) {
        const l = Engine.tasks[Engine.firstOf(4) + k * 6 + j].q.text, size = H * .6; x.save(); x.beginPath(); x.rect(j * H, 0, H, H); x.clip(); x.translate(j * H, 0);
        x.fillStyle = '#eaf2ff'; x.fillRect(0, 0, H, H); x.strokeStyle = '#9dbbf0'; x.lineWidth = H * .07; x.strokeRect(0, 0, H, H); x.fillStyle = '#2350cf'; x.font = size + 'px Naskh';
        const long = 'ـــــ', w = x.measureText((c.right ? 'ـ' : '') + l + (c.left ? 'ـ' : '')).width, y = H * .6;
        if (c.right === c.left) x.fillText(c.left ? long + l + long : l, H / 2, y); else if (c.left) { x.textAlign = 'right'; x.fillText(l + long, H / 2 + w / 2, y); } else { x.textAlign = 'left'; x.fillText(long + l, H / 2 - w / 2, y); } x.restore(); } }, {density: 128, transparent: false});
      const P = [], U = [], I = []; for (let j = 0; j < 6; j++) { const at = frames[k * 6 + j]; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(...at(x * .645, 1.34 + y * .645, .3).toArray()); U.push((j + (x + 1) / 2) / 6, (y + 1) / 2); } const n = j * 4; I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); board.geometry = g; z.root.add(board);
      return n => { board.visible = n > 0; g.setDrawRange(0, n * 6); };
    });

    // ---------- النوافير الأربع
    const basin = lathe([[2.1, -.1], [2.15, .12], [1.98, .2], [2.05, .62], [2.16, .72], [2.1, .82], [1.84, .8], [1.78, .3], [0, .28]], 24), bowl = lathe([[.24, .2], [.3, .5], [.2, 1], [.34, 1.4], [1.05, 1.72], [1.16, 1.9], [1.02, 1.9], [.3, 1.66], [0, 1.64]], 18), bud = lathe([[.16, 1.6], [.2, 2.1], [.42, 2.35], [.4, 2.62], [.16, 2.8], [.24, 2.92], [0, 2.92]], 12);
    const fountains = courts.map((c, k) => {
      b.push({x: c.x, y: c.level, z: c.z}).add(basin, WHITE).add(bowl, CREAM).add(bud, c.tint); for (let i = 0; i < 12; i++) { const [x, q] = dir(i * TAU / 12 + .26, 2.06); b.box(.3, .3, .06, i % 2 ? c.tint : INK, {x, y: .4, z: q, ry: i * TAU / 12 + .26, rz: Math.PI / 4, r: 0, ...slim}); } b.pop();
      ground.solid({x: c.x, z: c.z, r: 2.12, y1: c.level + .8, sight: false}); ground.solid({x: c.x, z: c.z, r: 1, y1: c.level + 3, sight: false});
      const pool = new T.Mesh(new T.CircleGeometry(1.86, 22), ink); pool.rotation.x = -Math.PI / 2; pool.position.set(c.x, c.level + .3, c.z); z.root.add(pool);
      const jets = z.group(c.x, c.level, c.z), P = [];
      for (let i = 0; i < 14; i++) { const inner = i >= 8, a = (i % 8) * TAU / (inner ? 6 : 8), arc = Array.from({length: 11}, (_, n) => { const t = n / 10, r = inner ? .12 + t * .75 : .95 + t * .62, y = inner ? 2.9 + Math.sin(t * Math.PI * .8) * 1.5 - t * .6 : 1.9 + Math.sin(t * Math.PI) * 1.1 - t * 1.15, [x, q] = dir(a, r); return V(x, y, q); }); const side = V(...(([x, q]) => [q, 0, -x])(dir(a))).multiplyScalar(inner ? .06 : .1), out = V(dir(a)[0], .4, dir(a)[1]).normalize().multiplyScalar(inner ? .06 : .09); for (const w of [side, out]) P.push(arc.slice(1).map((p, n) => [arc[n], p, w])); }
      const spray = (() => { const g = ribbonGeometry(P); return new T.Mesh(g, ink); })(); jets.add(spray); const cup = new T.Mesh(new T.CircleGeometry(1.03, 16), ink); cup.rotation.x = -Math.PI / 2; cup.position.y = 1.86; jets.add(cup);
      return {c, pool, jets, level(v) { pool.visible = v > 0; pool.position.y = c.level + .3 + v / 6 * .42; }};
    });
    function ribbonGeometry(pieces) { const P = [], U = [], I = []; for (const list of pieces) list.forEach(([a, c, w], i) => { const k = P.length / 3; for (const [e, u] of [[a, i], [c, i + 1]]) for (const s of [-1, 1]) { P.push(e.x + w.x * s, e.y + w.y * s, e.z + w.z * s); U.push(u * .16, (s + 1) / 2); } I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }

    // ---------- أسوار الساحات ومصابيحها، وما يزهر منها بعد اكتمال الساحة
    const vines = courts.map(() => new Kit.Builder()), lights = courts.map(() => new Kit.Builder());
    courts.forEach((c, k) => {
      const m = vines[k], glow = lights[k];
      for (let i = 0; i < 6; i++) {
        const a = (30 + 60 * i) * DEG, [x, q] = dir(a, WALL); b.push({x: c.x + x, y: c.level, z: c.z + q, ry: a}); m.push({x: c.x + x, y: c.level, z: c.z + q, ry: a}); glow.push({x: c.x + x, y: c.level, z: c.z + q, ry: a});
        b.box(8.4, .75, .5, CREAM, {y: .3, r: .02}).box(8.6, .16, .66, c.tint, {y: .74, r: .03}); for (let n = -3; n <= 3; n++) b.box(.26, .26, .03, n % 2 ? INK : c.tint, {x: n * 1.15, y: .36, z: -.26, rz: Math.PI / 4, r: 0, ...slim});
        for (const s of [-1, 1]) { // مصباح في كل طرف
          b.box(.62, 1.15, .72, WHITE, {x: s * 4.25, y: .5, r: .03}).cyl(.07, .1, 1.5, NIGHT, {x: s * 4.25, y: 1.7, seg: 6}).box(.5, .6, .5, 0xd9e4ea, {x: s * 4.25, y: 2.65, r: .02}).cone(.46, .34, c.deep, {x: s * 4.25, y: 3.1, seg: 4, ry: Math.PI / 4}); glow.box(.54, .56, .54, 0xffe08a, {x: s * 4.25, y: 2.65, r: 0}); }
        b.box(3.4, .34, .5, SHADE, {y: .95, r: .03, ...slim}); for (let n = 0; n < 4; n++) blob(b, .42, n % 2 ? 0x7dbb4a : 0x96cc5c, {x: (n - 1.5) * .82, y: 1.16, z: 0, sy: .62, shade: .3, ...slim});
        for (let n = 0; n < 15; n++) { const u = (n - 7) * .54, v = Math.abs(u) < 1.8 ? 1.36 + rnd(0, .16) : .86; flower(m, u, v, rnd(-.28, .12), rnd(.24, .36), n % 3 === 1 ? WHITE : c.flower, {ry: n, rx: -.35}); }
        ground.solid({x: c.x + x, z: c.z + q, hw: 4.3, hd: .34, ry: a, y1: c.level + .8, sight: false}); b.pop(); m.pop(); glow.pop();
      }
      // حلقة أزهار حول الحوض
      for (let n = 0; n < 30; n++) { const [x, q] = dir(n * TAU / 30 + .1, 2.32 + (n % 2) * .14); if (places.some(p => p.k === k && Math.abs(Math.atan2(Math.sin(n * TAU / 30 + .1 - p.a), Math.cos(n * TAU / 30 + .1 - p.a))) < .19)) continue; m.cyl(.025, .025, .5, 0x5aa636, {x: c.x + x, y: c.level + .22, z: c.z + q, seg: 3}); flower(m, c.x + x, c.level + .46 + (n % 3) * .1, c.z + q, .26, n % 2 ? c.flower : WHITE, {ry: n, rx: .2}); }
    });
    const gardens = vines.map((m, k) => { const g = z.group(courts[k].x, courts[k].level, courts[k].z), mesh = m.mesh({shadow: false}), lamp = lights[k].mesh({shine: true}); mesh.position.set(-courts[k].x, -courts[k].level, -courts[k].z); lamp.position.copy(mesh.position); g.add(mesh, lamp); return g; });

    // ---------- الأقواس بين الساحات
    const portal = (() => { const s = new T.Shape(); s.moveTo(-3.1, 0); s.lineTo(-3.1, 6.3); s.quadraticCurveTo(0, 7.5, 3.1, 6.3); s.lineTo(3.1, 0); s.lineTo(2.15, 0); s.lineTo(2.15, 3.1); s.absarc(0, 3.1, 2.15, 0, Math.PI, false); s.lineTo(-2.15, 0); s.closePath(); const g = new T.ExtrudeGeometry(s, {depth: 1.1, bevelEnabled: false, curveSegments: 9}); g.translate(0, 0, -.55); g.setIndex(Array.from({length: g.attributes.position.count}, (_, i) => i)); return g; })();
    const band = new T.TorusGeometry(2.3, .13, 4, 14, Math.PI);
    function arch(x, q, y, ry, tint, sign, title) {
      b.push({x, y: y - .3, z: q, ry}).add(portal, CREAM); for (const s of [-1, 1]) { b.add(band, tint, {y: 3.1, z: s * .56}).box(1.15, .5, 1.3, SHADE, {x: s * 2.63, y: .35, r: .05}).box(1.12, .16, 1.24, tint, {x: s * 2.63, y: 3.1, r: .02}).cyl(.34, .4, .5, WHITE, {x: s * 2.75, y: 6.45, seg: 10}).add(dome, tint, {x: s * 2.75, y: 6.65, s: .5, sy: .62}).sphere(.1, GOLD, {x: s * 2.75, y: 7.32, seg: 6}); for (let n = 0; n < 3; n++) b.box(.3, .3, .04, n % 2 ? tint : INK, {x: (n - 1) * .8, y: 5.75, z: s * .56, rz: Math.PI / 4, r: 0, ...slim}); }
      b.pop(); for (const s of [-1, 1]) ground.solid({x: x + Math.cos(ry) * s * 2.63, z: q - Math.sin(ry) * s * 2.63, hw: .5, hd: .6, ry, y1: y + 6, sight: false});
      const put = (text, w, h, up, size) => { const o = Kit.label(text, w, h, {edge: '#3560c4', paper: '#fffaf0', color: '#21408f', y: .66, size: h * size}); z.add(o, x + Math.sin(ry) * .72, y + up, q + Math.cos(ry) * .72, ry); };
      if (sign) put(sign, 4.4, .95, 5.45, .58); if (title) put(title, 5.2, 1.15, 6.75, .62);
    }
    const between = (a, c, sign) => arch((a.x + c.x) / 2, (a.z + c.z) / 2, (a.level + c.level) / 2, Math.atan2(a.x - c.x, a.z - c.z), c.tint, sign);
    arch(courts[0].x, courts[0].z + 13.5, courts[0].level, 0, courts[0].tint, courts[0].name, 'حَيُّ الْخَطَّاطِينَ');
    for (let k = 0; k < 3; k++) between(courts[k], courts[k + 1], courts[k + 1].name); between(courts[0], courts[2]); between(courts[3], courts[1]);
    arch(courts[3].x, courts[3].z - 13.5, courts[3].level + .1, 0, INK);

    // ---------- بيوت الحي: جدران بلون الورق وقباب ونوافذ مقوّسة
    const windowAt = (x, y, q, w, h, color = NIGHT) => { b.box(w + .22, h + .1, .08, WHITE, {x, y, z: q, r: 0, ...slim}).cyl(w / 2 + .11, w / 2 + .11, .08, WHITE, {x, y: y + h / 2, z: q, rx: Math.PI / 2, seg: 12, ...slim}).box(w, h, .1, color, {x, y, z: q + .03, r: 0, ...slim}).cyl(w / 2, w / 2, .1, color, {x, y: y + h / 2, z: q + .03, rx: Math.PI / 2, seg: 12, ...slim}); };
    function house(x, q, ry, kind, c, y = ground.height(x, q)) {
      const wide = 5.6, tall = [4.6, 3.6, 5.4][kind]; b.push({x, y, z: q, ry});
      b.box(wide, tall + 1, 4.4, [CREAM, WHITE, 0xffeacb][kind], {y: tall / 2 - .5, r: .09}).box(wide + .3, .28, 4.7, c.tint, {y: tall, r: .05}).box(wide + .24, .5, 4.62, SHADE, {y: .05, r: .05});
      windowAt(0, 1, 2.22, 1.25, 1.9, 0x8a4f28); b.sphere(.08, GOLD, {x: .36, y: 1.05, z: 2.34, seg: 5, ...slim}); for (const s of [-1, 1]) windowAt(s * 1.85, tall * .55, 2.22, .72, 1); windowAt(0, tall - 1.35, 2.22, .5, .4, INK);
      if (kind === 0) b.cyl(1.72, 1.8, .7, WHITE, {y: tall + .45, seg: 16}).add(dome, c.tint, {y: tall + .8, s: 1.66, sy: 1.35}).cyl(.1, .16, .4, GOLD, {y: tall + 2.25, seg: 6}).sphere(.2, GOLD, {y: tall + 2.5, seg: 8});
      if (kind === 1) { b.box(3, 2.4, 2.8, CREAM, {x: -1.1, y: tall + 1.3, z: -.6, r: .08}).box(3.3, .24, 3.1, INK, {x: -1.1, y: tall + 2.5, z: -.6, r: .05}); windowAt(-1.1, tall + 1.2, .82, .8, .8); b.add(dome, INK, {x: -1.1, y: tall + 2.6, z: -.6, s: 1, sy: 1}).sphere(.14, GOLD, {x: -1.1, y: tall + 3.7, z: -.6, seg: 6}); for (let n = 0; n < 4; n++) blob(b, .42, n % 2 ? 0x7dbb4a : 0x96cc5c, {x: 1.1 + n * .42, y: tall + .45, z: 1.5 - n * .7, sy: .8, shade: .3}); }
      if (kind === 2) { b.box(2.3, 1.5, .8, WOOD, {y: 3.3, z: 2.4, r: .05}).box(2.6, .16, 1.1, c.deep, {y: 4.12, z: 2.45, r: .03}); for (let n = -2; n <= 2; n++) b.box(.12, 1.1, .06, 0xe8b070, {x: n * .42, y: 3.3, z: 2.82, r: 0, ...slim}); for (const s of [-1, 1]) b.cyl(.85, .9, .5, WHITE, {x: s * 1.4, y: tall + .35, z: -.4, seg: 12}).add(dome, s > 0 ? c.tint : INK, {x: s * 1.4, y: tall + .6, z: -.4, s: .84, sy: 1.1}).sphere(.13, GOLD, {x: s * 1.4, y: tall + 1.75, z: -.4, seg: 6}); }
      b.box(2.4, .1, 1.3, kind % 2 ? INK : c.tint, {y: 2.62, z: 2.8, rx: .32, r: .02}); // مظلة الباب
      b.pop(); ground.solid({x, z: q, hw: 2.85, hd: 2.3, ry, y1: y + tall, sight: true});
    }
    [[60, 120, 180], [0, 60, 300], [120, 180, 240], [0, 240, 300]].forEach((list, k) => list.forEach((deg, n) => { const c = courts[k], a = deg * DEG, [x, q] = dir(a, 17.9); house(c.x + x, c.z + q, a + Math.PI, (n + k) % 3, c, c.level - .1); }));

    // ---------- المعلم: محبرة عملاقة وقلم قصب
    { const y = TOWER.level, R = 3.9, H = 5.5; b.push({x: TOWER.x, y, z: TOWER.z});
      b.cyl(5.4, 5.7, .5, STONE, {y: .15, seg: 24}).add(lathe([[0, .2], [R * .92, .3], [R * 1.08, 1.2], [R * 1.06, 2.9], [R * .8, 4.2], [R * .72, 4.7], [R * .86, 5.2], [R * .84, H], [0, H]], 26), WHITE);
      b.add(new T.TorusGeometry(R * 1.08, .16, 5, 26), INK, {y: 2.1, rx: Math.PI / 2, sz: 5}).add(new T.TorusGeometry(R * .73, .2, 5, 24), GOLD, {y: 4.65, rx: Math.PI / 2}); for (let n = 0; n < 14; n++) { const [x, q] = dir(n * TAU / 14, R * 1.12); b.box(.62, .62, .08, n % 2 ? GOLD : 0x9cc0ff, {x, y: 2.1, z: q, ry: n * TAU / 14, rz: Math.PI / 4, r: 0, ...slim}); }
      b.cyl(R * .72, R * .72, .06, INK, {y: H + .02, seg: 22, ...slim});
      // القلم: ساق قصب بعُقد وسنّ مائل مشقوق
      b.push({y: 3.4, x: -.4, z: -.6, rz: .17, rx: .1}); const long = 21, r = .82; b.cyl(r * .94, r, long, 0xe0a860, {y: long / 2, seg: 12}); for (const h of [6.5, 11.6, 16.4]) b.add(new T.TorusGeometry(r * .98, .12, 5, 14), 0xa86d33, {y: h, rx: Math.PI / 2}); b.cyl(r * 1.06, r * 1.06, 1.1, INK, {y: 14, seg: 12}).cyl(r * 1.08, r * 1.08, .16, GOLD, {y: 14.65, seg: 12}).cyl(r * 1.08, r * 1.08, .16, GOLD, {y: 13.35, seg: 12});
      const nib = new T.CylinderGeometry(r * .94, r * .94, 5, 12, 8), p = nib.attributes.position; for (let n = 0; n < p.count; n++) { const t = (p.getY(n) + 2.5) / 5, k = Math.min(1, t * 1.15), side = 1 - .62 * k; p.setX(n, p.getX(n) * side); p.setZ(n, Math.min(p.getZ(n), r * (.94 - 1.72 * k ** .6))); if (t > .99) p.setY(n, p.getY(n) + p.getX(n) * .9); } nib.computeVertexNormals(); b.add(nib, 0xf0c284, {y: long + 2.5}); b.box(.62, 1.1, .3, INK, {y: long + 4.5, z: -.68, r: .02}).box(.05, 2.4, .1, 0x5a3418, {y: long + 3.4, z: -.5, r: 0, ...slim}); b.pop(); b.pop();
      ground.solid({x: TOWER.x, z: TOWER.z, r: 3.55, y1: y + H, sight: true}); ground.solid({x: TOWER.x, z: TOWER.z, r: 5.4, y1: y + .4, sight: false});
      // درج الكتب إلى حافة المحبرة: مسار قفز اختياري
      for (let n = 0; n < 4; n++) { const a = 1.25 + n * .5, [x, q] = dir(a, 7.1 - n * .3), top = y + 1.3 * (n + 1), px = TOWER.x + x, pz = TOWER.z + q, layers = Math.round((top - y) / .65); for (let m = 0; m < layers; m++) { const h = (top - y + .3) / layers, by = y - .3 + h * (m + .5), tint = [0x19a9a4, 0xf2745c, 0xf4b32f, 0x9a6be0, INK][(m + n) % 5], turn = a + (m % 2 ? .1 : -.08); b.box(2.5, h - .02, 2.1, tint, {x: px, y: by, z: pz, ry: turn, r: .05}).box(2.42, h - .22, 2.14, WHITE, {x: px + Math.cos(turn) * .1, y: by, z: pz - Math.sin(turn) * .1, ry: turn, r: 0, ...slim}); } ground.solid({x: px, z: pz, hw: 1.2, hd: 1, ry: a, y0: y - 1, y1: top, sight: false}); }
      z.quill = {x: TOWER.x + dir(2.9, 2.5)[0], y: y + H, z: TOWER.z + dir(2.9, 2.5)[1]}; }

    // ---------- أشجار وورق معلق وزينة الأزقة
    z.scatter(['tree-5-a', 'tree-7-a', 'tree-1-a'], 22, {from: 18, to: 47, s: [1.2, 1.7], solid: .3, sway: .4, clear: 3.2, avoid: [...courts.map(c => ({...c, r: 15})), {...TOWER, r: 11}, ...courts.flatMap((c, k) => [[60, 120, 180], [0, 60, 300], [120, 180, 240], [0, 240, 300]][k].map(d => ({x: c.x + dir(d * DEG, 18)[0], z: c.z + dir(d * DEG, 18)[1], r: 4.6}))), ...places.map(q => ({x: q.x - dir(q.yaw, 8)[0], z: q.z - dir(q.yaw, 8)[1], r: 7}))]});
    z.scatter(['bush-1-c', 'flower-purple-a', 'flower-yellow-c'], 46, {from: 6, to: 47, s: [1.4, 2.6], clear: .8, avoid: courts.map(c => ({...c, r: 13.4}))});
    z.letters = [{x: places[1].x, z: places[1].z}, {x: (courts[1].x + courts[2].x) / 2, z: 0}, {x: courts[3].x, z: courts[3].z - 15.4}].map((q, i) => i ? {...q, up: i === 2 ? 2.3 : 1} : {x: courts[0].x + dir(-60 * DEG, 13.5)[0], z: courts[0].z + dir(-60 * DEG, 13.5)[1]});

    // ---------- الحالة
    let shown = 0, wideShot = false;
    function restore(n) { shown = n; courts.forEach((c, k) => { const m = Math.max(0, Math.min(6, n - k * 6)); flows[k].to(m); inlays[k](m); fountains[k].level(m); fountains[k].jets.visible = gardens[k].visible = m === 6; fountains[k].jets.scale.setScalar(1); gardens[k].scale.setScalar(1); }); }
    let drops = 0;
    z.update((dt, t) => { ink.map.offset.x = -(t * .85 % 1); courts.forEach((c, k) => gardens[k].visible = shown >= k * 6 + 6 && (wideShot || Math.hypot(z.player.x - c.x, z.player.z - c.z) < 33)); drops += dt; if (drops < .16) return; drops = 0; for (const f of fountains) if (f.jets.visible && Math.hypot(z.player.x - f.c.x, z.player.z - f.c.z) < 26) { const a = Math.random() * TAU; z.fx.puff('ink', f.c.x + Math.sin(a) * 1.55, f.c.level + .85, f.c.z + Math.cos(a) * 1.55, {n: 1, up: [1, 2]}); } });
    // ترتيبات القوالب فوق اللوح: صف، قوس، ارتفاعان، قوس مقلوب
    const plans = [[[2.4, 3.55], [.8, 3.55], [-.8, 3.55], [-2.4, 3.55]], [[2.35, 3.4], [.8, 3.85], [-.8, 3.85], [-2.35, 3.4]], [[2.2, 3.4], [.75, 4.1], [-.75, 3.4], [-2.2, 4.1]], [[2.35, 3.9], [.8, 3.45], [-.8, 3.45], [-2.35, 3.9]], [[2.2, 4.1], [.75, 3.4], [-.75, 4.1], [-2.2, 3.4]]];
    const TILE = 1.42;
    return {
      restore,
      present(i, q, choices) {
        const place = places[i], {court: c, k, j} = place, at = frames[i], {rig} = z.stage, tall = rig.w < rig.h, low = rig.h < 500, group = z.group();
        const plan = tall ? [[1.26, i % 2 ? 4.9 : 3.32], [.42, i % 2 ? 3.32 : 4.9], [-.42, i % 2 ? 4.9 : 3.32], [-1.26, i % 2 ? 3.32 : 4.9]] : low ? plans[i % 5].map(([x, y]) => [x * 1.05, 3.08 + (y - 3.6) * .2]) : plans[i % 5];
        const slots = plan.map(([x, y]) => { const p = at(x, y, .3); return {x: p.x, y: p.y, z: p.z}; }), beam = Math.max(...plan.map(p => p[1])) + 1.05, right = {x: Math.sin(place.a), z: Math.cos(place.a)}; let closed = false;
        const rack = z.build(m => { for (const s of [-1, 1]) m.box(.16, beam - 2.3, .16, WOOD, {x: s * 3, y: (beam + 2.3) / 2 - .05, z: -.2, r: .02}).box(1, .14, .3, WOOD, {x: s * 2.5, y: 2.52, z: -.2, r: .02}); m.box(6.5, .2, .24, WOOD, {y: beam, z: -.2, r: .03}); for (const [x, y] of plan) for (const s of [-1, 1]) m.box(.04, beam - y - TILE / 2 + .1, .04, 0xe9d3a6, {x: x + s * .42, y: (beam + y + TILE / 2) / 2, z: -.02, r: 0}); });
        rack.position.set(place.sx, c.level, place.sz); rack.rotation.y = place.yaw + Math.PI; group.add(rack); z.tween(.35, k => rack.scale.set(1, Math.max(.01, k), 1));
        const tiles = plan.map((_, n) => { const g = z.build(m => m.box(TILE, TILE, .24, 0xb4cbf5, {r: .07}).box(TILE - .22, TILE - .22, .06, 0xf5f9ff, {z: .12, r: .02})); g.position.copy(slots[n]); g.rotation.y = rack.rotation.y; group.add(g); z.pop(g, .3 + n * .07); return g; });
        return {
          slots, size: tall ? 1.55 : 1.45, style: 'ink', yaw: place.yaw - .05, pitch: low ? .22 : .33, near: 6.5, drop: at(0, 1.34, .3),
          stand: low ? z.at(i, 3.6, SPOT - .6) : z.at(i, tall ? 1.6 : 3.1, tall ? 1.6 : 2.4), also: [at(-2.3, .1, .6), ...(tall || low ? [] : [at(-4.3, .4, 0)])],
          miss(n) { const g = tiles[n], x = slots[n].x, w = slots[n].z; z.tween(.5, k => { if (closed) return; const o = Math.sin(k * 19) * .11 * (1 - k); g.position.x = slots[n].x = x + right.x * o; g.position.z = slots[n].z = w + right.z * o; }, 'linear'); },
          async solve(n) {
            await z.wait(.12); if (closed || !z.alive) return;
            const from = {...slots[n]}, to = at(0, 1.34, .3), g = tiles[n]; slots.forEach((p, m) => { if (m !== n) { const d = Math.sign(plan[m][0] - plan[n][0]) * 2.6; p.x += right.x * d; p.z += right.z * d; } });
            z.effect('cloth', {gain: .5});
            await z.tween(.4, k => { if (closed) return; const s = 1 - k * .1; Object.assign(slots[n], {x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, z: from.z + (to.z - from.z) * k}); const lift = Math.sin(k * Math.PI) * .7; g.position.set(slots[n].x - Math.sin(place.yaw) * lift, slots[n].y, slots[n].z - Math.cos(place.yaw) * lift); g.scale.setScalar(s); tiles.forEach((o, m) => { if (m !== n) { o.scale.setScalar(Math.max(.01, 1 - k)); o.visible = k < .97; } }); }, 'in'); if (closed || !z.alive) return;
            g.visible = false; shown = i + 1; inlays[k](j + 1); z.effect('stone'); z.fx.puff('dust', to.x, to.y - .4, to.z, {n: 5});
            z.effect(j % 2 ? 'pour' : 'ink', {gain: .8}); const end = at(-4.9, .5, 0); let puffs = 0;
            await z.tween(.95, v => { if (closed) return; flows[k].to(j, Math.max(.02, v)); if (v > .8 && !puffs++) z.fx.puff('ink', end.x, end.y, end.z, {n: 10}); }, 'inOut'); if (closed || !z.alive) return;
            flows[k].to(j + 1); await z.tween(.3, v => { if (!closed) fountains[k].level(j + v); }); if (closed || !z.alive || j < 5) return;
            // تكتمل الساحة: تنفجر نافورتها وتزهر وتضاء مصابيحها
            const view = rig.goal, [dx, dz] = dir(place.a - Math.PI / 6, 12.2), f = fountains[k]; z.shot([c.x + dx, c.level + (tall ? 9 : 6.6), c.z + dz], [c.x, c.level + (tall ? 2.6 : 2), c.z], {k: 3.2}); z.effect('fountain'); f.jets.visible = gardens[k].visible = true;
            await z.tween(.9, v => { if (closed) return; f.jets.scale.set(.3 + v * .7, Math.max(.01, v), .3 + v * .7); gardens[k].scale.set(1, Math.max(.01, v), 1); }, 'pop'); if (closed || !z.alive) return;
            z.effect('burst', {gain: .7}); z.fx.burst(c.x, c.level + 3.4, c.z, 34, .9); z.fx.puff('ink', c.x, c.level + 3, c.z, {n: 26, spread: .8, v: [2.4, 2.4]});
            await z.wait(1.35); if (closed || !z.alive) return; rig.goal = view;
          },
          close() { closed = true; Kit.dispose(group); if (shown > i) restore(shown); },
        };
      },
      async finish() { wideShot = true; z.shot(z.stage.rig.w < z.stage.rig.h ? [14, 50, 66] : [12, 29, 50], [-4, 3, -4], {k: 1.1}); z.effect('fountain'); for (let n = 0; n < 8 && z.alive; n++) { const c = courts[n % 4]; z.fx.puff('ink', c.x, c.level + 3, c.z, {n: 16, spread: .9, up: [4, 7], size: [.4, .8], v: [2.4, 2.4]}); z.fx.burst(c.x, c.level + 3, c.z, 14); await z.wait(.55); } wideShot = false; },
      exit: {x: TOWER.x + 1.6, z: TOWER.z + 7.6},
    };
  }
}
