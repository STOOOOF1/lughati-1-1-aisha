// سوق الإشارة: ساحة مستديرة حولها قناة وأكشاك. لافتة السهم الصحيحة تدور وتشير إلى المعروض، فيعود البائع وتضاء فوانيس كشكه.
{
  const TAU = Math.PI * 2, GROUND = 1.6, TENT = TAU * .6, polar = (a, r) => ({x: Math.sin(a) * r, z: Math.cos(a) * r});
  const clamp = v => Math.max(0, Math.min(1, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
  const FRONT = 6.6, SA = [36, 108, 180, 252, 324].map(d => d * Math.PI / 180), OFF = [-.5, .52, -.42, .5, -.54];
  const spots = SA.map((a, i) => { const s = polar(a, 15.1), yaw = a + OFF[i]; return {x: s.x - Math.sin(yaw) * FRONT, z: s.z - Math.cos(yaw) * FRONT, yaw}; });
  // عمودا السهمين والمعروض في كل كشك
  const PLACE = [{dx: 1.78, y: 1.85, f: 4.8}, {dx: 1.95, y: 1.8, f: 4.5}, {dx: 1.85, y: 1.75, f: 4.7}, {dx: 1.74, y: 1.95, f: 5}, {dx: 2, y: 1.85, f: 4.6}];
  const ITEM = [{x: 0, y: 3.2, s: 1.5}, {x: 0, y: 3.2, s: 1.5}, {x: -1.05, y: 3.15, s: 1.7}, {x: 0, y: 3.2, s: 1.5}, {x: 0, y: 3.2, s: 1.5}];
  const STALLS = [
    {main: 0xe8506a, second: 0xfff6e6, wood: 0xb8693a, kind: 'slope', animal: 'fox', coat: 0xf29a4a, dress: 0x2fa8a0, edge: '#b8344c'},
    {main: 0x2f9fd8, second: 0xfff6e6, wood: 0xc98a4f, kind: 'cone', animal: 'panda', coat: 0xffffff, dress: 0xf5b62f, edge: '#1f74a8'},
    {main: 0xf5b92f, second: 0xe86aa0, wood: 0xb8693a, kind: 'arch', animal: 'rabbit', coat: 0xfff4ea, dress: 0xe86aa0, edge: '#c98412'},
    {main: 0x37b08a, second: 0xfff3b8, wood: 0xa4632f, kind: 'ridge', animal: 'cat', coat: 0xc9b6a6, dress: 0x8f68dc, edge: '#1f7f62'},
    {main: 0x8a5fd8, second: 0xffd45a, wood: 0xc98a4f, kind: 'double', animal: 'bird', coat: 0xffd84d, dress: 0xe8506a, edge: '#6440ad'},
  ];
  const GLOW = [0xffb52e, 0xff6f61, 0x4fd0e0, 0xff8fc0, 0x9be35a];

  Zones[2] = {
    title: 'سوق الإشارة', surface: 'stone', ambient: [['bird', 2, .25], ['shopbell', 1, .12], ['cloth', 1, .2], ['leaves', 2, .18]],
    theme: {sky: ['#4f86e0', '#f7c9b0', '#ffe6c2'], glow: '#ffc890', sea: ['#6fdccb', '#2f8fb8'], sun: ['#ffe3b4', 2.35], hemi: ['#fff3ee', '#e8bf9a', 1.85], fog: ['#ffe0c0', 65, 250], sunWay: [-.5, .72, .62], mountainTint: '#ffd2c4', cloudTint: '#ffe9dd'},
    start: {x: 0, z: 34, yaw: Math.PI}, spots,
    ground: {
      seed: 37, level: GROUND, colors: {grass: '#8bbf4e', grass2: '#b9d65c', path: '#f3c896', edge: '#b0583a', cliff: '#f2c49c', ink: '#8c3f2a', sand: '#ffe3b0'},
      base(x, z) {
        const r = Math.hypot(x, z), a = Math.atan2(x, z), north = smooth(.95, 2.3, Math.abs(a)), wave = Math.sin(x * .24 + 1) * Math.cos(z * .21);
        let h = GROUND + north * (smooth(18.5, 23.5, r) * 2.3 + smooth(27, 31, r) * 1.7) + wave * .55 * smooth(19, 25, r);
        const shore = mix(37.5, 38.5, north) + Math.sin(a * 5) * 1.3; h = mix(h, -4.5, smooth(shore - 4.5, shore + 4.5, r));
        // القناة في النصف الجنوبي، ويفتح طرفاها على البحر
        const arc = Math.abs(a), mid = 23 + smooth(.95, 1.75, arc) * 17, d = Math.abs(r - mid); if (arc < 1.9) h = mix(-1.5, h, smooth(2.1, 3.7, d));
        return h;
      },
      paths: [{points: [[0, 35], [0, 27.6]], width: 4.2, soft: 2.4}, {points: [[0, 18.4], [0, 12]], width: 5, soft: 1.8}, {points: [[Math.sin(TENT) * 15, Math.cos(TENT) * 15, GROUND], [Math.sin(TENT) * 17.4, Math.cos(TENT) * 17.4, GROUND], [Math.sin(TENT) * 22, Math.cos(TENT) * 22, 3.7], [Math.sin(TENT) * 27, Math.cos(TENT) * 27, 3.7]], width: 5, soft: 2.6}],
      flats: [{x: 0, z: 0, r: 18, h: GROUND, soft: 2.2}, {x: 0, z: 34, r: 3.4, h: GROUND, soft: 2.4}, {...polar(TENT, 28), r: 7.6, h: 3.7, soft: 3}],
      paint(c, at, k) { // فسيفساء الساحة
        const o = at(0), ring = (r0, r1, n, colors, skew = 0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; c.fillStyle = colors[i % colors.length]; c.beginPath(); c.arc(o, o, r1 * k, a, b); c.arc(o, o, r0 * k, b + skew, a + skew, true); c.fill(); } };
        c.globalAlpha = 1; ring(16.6, 17.5, 90, ['#e9836a', '#fbe3bd']); c.globalAlpha = .9; ring(10.2, 10.7, 60, ['#4fb3a6', '#fbe3bd']); ring(6.4, 9.6, 20, ['#f9dcae', '#f0b482'], .16); ring(3.2, 6.4, 20, ['#f0b482', '#f9dcae'], -.16); ring(5.9, 6.4, 40, ['#4fb3a6', '#e9836a']); ring(2.6, 3.2, 30, ['#e9836a', '#fff0d2']);
        c.globalAlpha = .28; c.strokeStyle = '#a4573a'; c.lineWidth = .07 * k; for (let r = 11.4; r < 16.6; r += 1.05) { c.beginPath(); c.arc(o, o, r * k, 0, TAU); c.stroke(); const n = Math.round(r * 4); for (let i = 0; i < n; i++) { const a = (i + (Math.round(r) % 2) / 2) / n * TAU; c.beginPath(); c.moveTo(o + Math.sin(a) * r * k, o + Math.cos(a) * r * k); c.lineTo(o + Math.sin(a) * (r + 1.05) * k, o + Math.cos(a) * (r + 1.05) * k); c.stroke(); } }
        c.globalAlpha = 1;
      },
    },
    build(z) {
      const {T, ground, statics: b} = z, data = stations[2].tasks, stalls = [], side = [1, -1, 1, -1, 1], dummyWhite = new T.Color(1, 1, 1);
      const local = (i, x, y, zz) => { const q = z.at(i, x, FRONT - zz); return {x: q.x, y: GROUND + y, z: q.z}; };
      const pose = (o, i, x, y, zz) => { const q = local(i, x, y, zz); o.position.set(q.x, q.y, q.z); o.rotation.y = spots[i].yaw + Math.PI; return o; };
      const wedge = (top, bottom, h, n, colors, o, m) => { for (let i = 0; i < n; i++) m.add(new T.CylinderGeometry(top, bottom, h, 1, 1, true, i / n * TAU, TAU / n), colors[i % colors.length], o); };

      // ---- الأكشاك الخمسة
      STALLS.forEach((k, i) => {
        const ry = spots[i].yaw + Math.PI, q = local(i, 0, 0, 0), p = PLACE[i];
        b.push({x: q.x, y: GROUND, z: q.z, ry});
        b.box(5.2, .16, 3.9, 0xe3b27c, {y: .06, z: -1.5, r: 0});
        b.box(4.5, .9, .8, k.wood, {y: .5, z: -.3, r: .05}).box(4.7, .13, 1, 0xf0cf9a, {y: 1, z: -.3, r: .04});
        for (const s of [-1, 1]) { b.box(.6, .8, 1.9, k.wood, {x: s * 2, y: .45, z: -1.6, r: 0}).box(.7, .12, 2, 0xf0cf9a, {x: s * 2, y: .9, z: -1.6, r: 0}); b.cyl(.09, .11, 3.5, 0x8a4f28, {x: s * 2.35, y: 1.75, z: .02, seg: 6}).cyl(.09, .11, 4, 0x8a4f28, {x: s * 2.35, y: 2, z: -3, seg: 6}); b.box(.12, .12, 3.1, 0x8a4f28, {x: s * 2.35, y: 3.6, z: -1.5, rx: .16, r: 0}); }
        b.box(4.8, .14, .14, 0x8a4f28, {y: 3.42, z: .02, r: 0}).box(4.8, .14, .14, 0x8a4f28, {y: 3.94, z: -3, r: 0}).box(4.4, .1, .5, 0xd9a866, {y: 1.7, z: -2.9, r: 0});
        b.cyl(.2, .2, 4.6, 0xe9d9c0, {y: 3.98, z: -2.85, rz: Math.PI / 2, seg: 8}); for (const x of [-1.6, 0, 1.6]) b.cyl(.215, .215, .08, 0x8a4f28, {x, y: 3.98, z: -2.85, rz: Math.PI / 2, seg: 8});
        // حامل المعروض
        const it = ITEM[i]; for (const s of [-1, 1]) b.box(.05, .5, .05, 0x6b4426, {x: it.x + s * it.s * .3, y: it.y + it.s * .5 + .05, z: .6, r: 0}); b.box(it.s * .9, .12, .8, 0x8a4f28, {x: it.x, y: it.y + it.s * .5 + .26, z: .3, r: 0});
        // عمودا اللافتتين
        for (const s of [-1, 1]) b.cyl(.09, .12, p.y + .75, 0x8a4f28, {x: s * p.dx, y: (p.y + .75) / 2, z: FRONT - p.f - .12, seg: 7}).cyl(.34, .4, .2, 0xd9b98c, {x: s * p.dx, y: .1, z: FRONT - p.f - .12, seg: 10}).sphere(.15, 0xffd24a, {x: s * p.dx, y: p.y + .82, z: FRONT - p.f - .12, seg: 7});
        b.pop();
        for (const s of [-1, 1]) { const o = local(i, s * p.dx, 0, FRONT - p.f - .12); ground.solid({x: o.x, z: o.z, r: .3, y1: 4, sight: false}); }
        { const o = local(i, 0, 0, -1.6); ground.solid({x: o.x, z: o.z, hw: 2.45, hd: 1.75, ry, y1: GROUND + 4.4, sight: true}); }

        // المظلة الملوّنة والبضاعة والبائع واللوح والسهم
        const canopy = z.build(m => { const n = 10, w = 4.9 / n, color = s => s % 2 ? k.second : k.main;
          if (k.kind === 'cone') { wedge(.12, 3.35, 1.7, 16, [k.main, k.second], {y: 1.15, z: -1.5, sz: .6}, m); m.sphere(.2, 0xffd24a, {y: 2.1, z: -1.5, seg: 8}); for (let s = 0; s < 16; s++) { const a = (s + .5) / 16 * TAU; m.cyl(.62, .62, .05, s % 2 ? k.second : k.main, {x: Math.sin(a) * 3.3, y: .3, z: -1.5 + Math.cos(a) * 3.3 * .6, ry: a, rx: Math.PI / 2, seg: 10, sz: .55}); } }
          else for (let s = 0; s < n; s++) { const x = (s - (n - 1) / 2) * w, c = color(s);
            if (k.kind === 'slope') m.box(w + .005, .08, 3.9, c, {x, y: .42, z: -1.4, rx: .17, r: 0});
            if (k.kind === 'arch') for (let t = 0; t < 6; t++) { const a = (t + .5) / 6 * Math.PI, r = 1.85; m.box(w + .005, .08, r * Math.PI / 6 + .06, c, {x, y: .1 + Math.sin(a) * 1.15, z: -1.45 + Math.cos(a) * r, rx: Math.atan2(Math.cos(a) * 1.15, Math.sin(a) * r), r: 0}); }
            if (k.kind === 'ridge') for (const e of [-1, 1]) m.box(w + .005, .08, 2.25, c, {x, y: .72, z: -1.45 + e * .95, rx: e * .55, r: 0});
            if (k.kind === 'double') { m.box(w + .005, .08, 2.6, c, {x, y: .3, z: -.75, rx: .22, r: 0}); m.box(w + .005, .08, 1.9, c, {x, y: 1.25, z: -2.2, rx: .3, r: 0}); }
            m.cyl(w / 2, w / 2, .06, c, {x, y: -.02, z: .52, rx: Math.PI / 2, seg: 10}).box(w + .005, .2, .06, c, {x, y: .08, z: .52, r: 0}); if (k.kind === 'double') m.cyl(w / 2, w / 2, .06, c, {x, y: .95, z: -1.28, rx: Math.PI / 2, seg: 10}); } });
        z.root.add(pose(canopy, i, 0, 3.46, 0));
        const goods = z.build(m => wares[i](m), {shadow: false}); z.root.add(pose(goods, i, 0, 0, 0));
        const seller = vendor(z, k), arm = seller.userData.arm; z.root.add(pose(seller, i, 0, .55, -1.35));
        const item = Kit.picture(data[i].image, it.s, {double: true}); z.root.add(pose(item, i, it.x, it.y, .64));
        const girl = data[i].image === 'girl', text = girl ? Kit.board(2.95, 1.45, () => {}, {density: 150}) : Kit.board(4.3, .84, () => {}, {density: 140}); z.root.add(girl ? pose(text, i, 1.35, 3.2, .66) : pose(text, i, 0, .46, .13));
        const arrow = Kit.board(2.35, 1, () => {}, {density: 130}); z.root.add(arrow);
        const stall = {canopy, goods, seller, arm, item, text, arrow, girl, done: null, wave: 0};
        stall.draw = done => { stall.done = done; const task = data[i]; text.redraw((c, W, H) => {
          let h = H; const pad = H * .07;
          if (girl) { h = H * .78; c.fillStyle = k.edge; c.beginPath(); c.roundRect(0, 0, W, h, h * .34); c.fill(); c.beginPath(); c.moveTo(W * .3, h * .94); c.lineTo(W * .2, H); c.lineTo(W * .5, h * .94); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(pad, pad, W - pad * 2, h - pad * 2, h * .28); c.fill(); c.beginPath(); c.moveTo(W * .335, h * .9); c.lineTo(W * .25, H * .93); c.lineTo(W * .45, h * .9); c.fill(); }
          else { c.fillStyle = k.edge; c.beginPath(); c.roundRect(0, 0, W, H, H * .2); c.fill(); c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(pad, pad, W - pad * 2, H - pad * 2, H * .15); c.fill(); }
          if (done) return Kit.write(c, task.result, W, h, {size: h * (girl ? .5 : .62), y: girl ? .62 : .67, color: '#2b1a10', max: .88});
          const word = task.text.replace('…', '').trim(); let size = h * (girl ? .5 : .62); c.font = size + 'px Naskh'; let w = c.measureText(word).width, g = size * 1.35; const s = Math.min(1, W * .88 / (w + g + size * .25)); size *= s; w *= s; g *= s; c.font = size + 'px Naskh';
          const right = W / 2 + (w + g + size * .25) / 2, y = h * (girl ? .62 : .67); c.fillStyle = '#2b1a10'; c.textAlign = 'right'; c.fillText(word, right - g - size * .25, y);
          c.fillStyle = '#fff'; c.strokeStyle = '#e2912a'; c.lineWidth = h * .035; c.setLineDash([h * .08, h * .055]); c.beginPath(); c.roundRect(right - g, h * .5 - size * .52, g, size * 1.04, h * .1); c.fill(); c.stroke();
        }); };
        stall.point = () => { const s = side[i], dx = Math.abs(s * p.dx - it.x), a = Math.min(.62, Math.atan2(it.y - p.y, dx) * .72); return -s * a; };
        stall.arrowDraw = () => arrow.redraw((c, W, H) => { const s = side[i], X = v => s > 0 ? v * W : W - v * W; // رأس السهم نحو المعروض
          const shape = o => { c.beginPath(); c.moveTo(X(.01 + o), H * .5); c.lineTo(X(.2 + o * .4), H * (.02 + o * 2)); c.lineTo(X(.2 + o * .4), H * (.13 + o)); c.lineTo(X(.985 - o), H * (.13 + o)); c.lineTo(X(.985 - o), H * (.87 - o)); c.lineTo(X(.2 + o * .4), H * (.87 - o)); c.lineTo(X(.2 + o * .4), H * (.98 - o * 2)); c.closePath(); };
          c.lineJoin = 'round'; c.fillStyle = '#8a4f28'; shape(0); c.fill(); c.fillStyle = '#ffe3ad'; shape(.03); c.fill(); c.save(); c.translate((s > 0 ? .15 : -.01) * W, 0); Kit.write(c, data[i].answer, W * .86, H, {size: H * .6, y: .67, color: '#3a2412'}); c.restore(); });
        stalls.push(stall);
      });
      function setStall(i, done) { const s = stalls[i], p = PLACE[i]; s.canopy.visible = s.goods.visible = s.seller.visible = s.arrow.visible = done; s.canopy.scale.setScalar(1); s.goods.scale.setScalar(1); pose(s.seller, i, 0, .55, -1.35); s.item.scale.setScalar(1);
        if (s.done !== done) s.draw(done); if (done) { s.arrowDraw(); pose(s.arrow, i, side[i] * p.dx, p.y, FRONT - p.f + .06); s.arrow.rotation.z = s.point(); } light(i, done ? 9 : 0); }

      // ---- الفوانيس: حبل فوق كل كشك، وكلها مجسم واحد
      const poles = [.17, 72, 144, 227, 288, -.17].map(a => { const v = Math.abs(a) < 1 ? a : a * Math.PI / 180; return polar(v, Math.abs(a) < 1 ? 18.6 : 17); });
      const lanternShape = new Kit.Builder(); lanternShape.sphere(.24, 0xffffff, {sy: 1.15, seg: 8}).cyl(.12, .12, .08, 0x8a5a34, {y: .28, seg: 6}).cyl(.1, .1, .07, 0x8a5a34, {y: -.28, seg: 6}).cone(.05, .2, 0xffffff, {y: -.4, rx: Math.PI, seg: 5});
      const lanterns = new T.InstancedMesh(lanternShape.geometry(), Kit.glow, 45), dummy = new T.Object3D(), tone = new T.Color(), dim = new T.Color(0x8d8479); lanterns.frustumCulled = false; z.root.add(lanterns);
      const haloPos = new Float32Array(135), haloCol = new Float32Array(135);
      const lanternAt = (i, n) => { const t = n / 10, q = poles[i], w = poles[i + 1]; return {x: mix(q.x, w.x, t), y: GROUND + 6.3 - Math.sin(t * Math.PI) * 1.05, z: mix(q.z, w.z, t)}; };
      for (let i = 0; i < 5; i++) { let last = lanternAt(i, 0); for (let n = 1; n <= 10; n++) { const v = lanternAt(i, n), dx = v.x - last.x, dy = v.y - last.y, dz = v.z - last.z, len = Math.hypot(dx, dy, dz); b.box(.04, .04, len + .02, 0x6b4426, {x: (v.x + last.x) / 2, y: (v.y + last.y) / 2, z: (v.z + last.z) / 2, ry: Math.atan2(dx, dz), rx: -Math.asin(dy / len), r: 0, shadow: false}); last = v;
        if (n < 10) { const m = i * 9 + n - 1; dummy.position.set(v.x, v.y - .38, v.z); dummy.scale.setScalar(1.18); dummy.updateMatrix(); lanterns.setMatrixAt(m, dummy.matrix); lanterns.setColorAt(m, dim); haloPos.set([v.x, v.y - .38, v.z], m * 3); } } }
      const soft = document.createElement('canvas'); soft.width = soft.height = 64; { const c = soft.getContext('2d'), g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.35, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
      const haloGeo = new T.BufferGeometry(); haloGeo.setAttribute('position', new T.BufferAttribute(haloPos, 3)); haloGeo.setAttribute('color', new T.BufferAttribute(haloCol, 3));
      const halo = new T.Points(haloGeo, new T.PointsMaterial({map: new T.CanvasTexture(soft), size: 2.1, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false})); halo.frustumCulled = false; halo.renderOrder = 2; z.root.add(halo);
      // أول n فوانيس من حبل الكشك i مضاءة
      function light(i, n) { for (let m = 0; m < 9; m++) { const on = m < n; tone.set(GLOW[(m + i) % 5]); if (!on) tone.lerp(dim, .62).multiplyScalar(.72); else tone.lerp(dummyWhite, .12); lanterns.setColorAt(i * 9 + m, tone); const k = on ? .42 : 0; haloCol.set([tone.r * k, tone.g * k, tone.b * k], (i * 9 + m) * 3); } lanterns.instanceColor.needsUpdate = true; haloGeo.attributes.color.needsUpdate = true; }
      poles.forEach(q => { b.cyl(.13, .2, 6.4, 0x8a4f28, {x: q.x, y: GROUND + 3.1, z: q.z, seg: 7}).cyl(.45, .55, .45, 0xe9836a, {x: q.x, y: GROUND + .2, z: q.z, seg: 10}).sphere(.26, 0xffd24a, {x: q.x, y: GROUND + 6.5, z: q.z, seg: 8}); for (const [y, c] of [[1.4, 0xe8506a], [2, 0xfff6e6], [2.6, 0x37b08a]]) b.cyl(.175, .185, .5, c, {x: q.x, y: GROUND + y, z: q.z, seg: 7}); ground.solid({x: q.x, z: q.z, r: .4, y1: 8, sight: false}); });

      // ---- الخيمة الكبرى: معلم السوق، فوقها فانوس عملاق
      const tent = polar(TENT, 28.4), face = TENT + Math.PI, stripes = [0xe8506a, 0xfff1d6], shift = {ry: TAU / 48}; b.push({x: tent.x, y: 3.7, z: tent.z, ry: face});
      b.cyl(6.6, 6.8, .3, 0xe3b27c, {y: .08, seg: 24}); wedge(6, 6.15, 3.6, 24, stripes, {y: 2, ...shift}, b);
      wedge(3.9, 7, 1.9, 24, stripes, {y: 4.7, ...shift}, b); wedge(1.7, 3.9, 2.1, 24, stripes, {y: 6.7, ...shift}, b); wedge(.55, 1.7, 2.2, 24, stripes, {y: 8.85, ...shift}, b);
      for (let i = 0; i < 24; i++) { const a = (i + 1) / 24 * TAU; b.cyl(.91, .91, .08, [0xf5b92f, 0x2f9fd8][i % 2], {x: Math.sin(a) * 6.98, y: 3.72, z: Math.cos(a) * 6.98, ry: a, rx: Math.PI / 2, seg: 10, sz: .62}); }
      b.cyl(1.8, 1.8, .2, 0xffd24a, {y: 7.76, seg: 20}).cyl(4, 4, .2, 0xffd24a, {y: 5.66, seg: 24});
      b.box(3, 3.1, .5, 0x7a2438, {y: 1.7, z: 5.95, r: .1}).box(2.4, 2.8, .54, 0xffcf7a, {y: 1.55, z: 5.98, r: .1}); for (const s of [-1, 1]) { b.cone(.95, 3.2, 0xf5b92f, {x: s * 1.42, y: 1.75, z: 6.25, seg: 10, sz: .45}); b.cyl(.1, .12, 4.4, 0x8a4f28, {x: s * 2.3, y: 2.1, z: 7.2, seg: 7}).sphere(.2, 0xffd24a, {x: s * 2.3, y: 4.4, z: 7.2, seg: 8}); } b.box(5.2, .14, 2.2, 0x2f9fd8, {y: 4.05, z: 6.6, rx: .2, r: 0}).box(5.2, .3, .08, 0xf5b92f, {y: 3.72, z: 7.66, r: 0});
      b.model('rug-oval-a', {y: .24, z: 8.3, s: 1.1, shadow: false}); for (const s of [-1, 1]) b.model('armchair-pillows', {x: s * 3.4, y: .1, z: 7.6, s: 1, ry: -s * .4, shadow: false}); b.pop();
      ground.solid({x: tent.x, z: tent.z, r: 6.4, y1: 13, sight: true});
      z.add(Kit.label('سُوقُ الإِشَارَةِ', 4.4, .95, {font: 'Baloo', y: .67, edge: '#b8344c'}), tent.x + Math.sin(face) * 7.75, 3.7 + 4.5, tent.z + Math.cos(face) * 7.75, face);
      const crown = z.build(m => { m.sphere(1.35, 0xffffff, {sy: 1.12, seg: 16}); for (let i = 0; i < 3; i++) m.torus(1.36, .05, 0xffd9a0, {ry: i * Math.PI / 3, sy: 1.12, seg: 18}); m.cyl(.62, .75, .3, 0xc98412, {y: 1.5, seg: 10}).cyl(.7, .55, .3, 0xc98412, {y: -1.5, seg: 10}).torus(.3, .07, 0xc98412, {y: 1.9, seg: 10}); }, {shine: true}); crown.material = Kit.glow.clone(); crown.position.set(tent.x, 3.7 + 11.7, tent.z); z.root.add(crown);
      const crownOff = new T.Color(0xa58f86), crownOn = new T.Color(0xffc23a);

      // ---- النافورة في الوسط
      b.push({y: GROUND}); b.cyl(2.35, 2.5, .34, 0xf6dcb4, {y: .12, seg: 10}).cyl(2.05, 2.15, .62, 0x4fb3a6, {y: .45, seg: 18}).cyl(2.18, 2.1, .14, 0xfff0d2, {y: .7, seg: 18}).cyl(1.86, 1.86, .1, 0x7fdcea, {y: .74, seg: 18}).cyl(.3, .42, 1.3, 0xfff0d2, {y: 1.2, seg: 10}).cyl(1.05, .35, .36, 0xe9836a, {y: 1.85, seg: 16}).cyl(.93, .93, .06, 0x9fe8f2, {y: 2.02, seg: 16}).cyl(.12, .18, .5, 0xfff0d2, {y: 2.2, seg: 8}).sphere(.2, 0xffd24a, {y: 2.5, seg: 8}); b.pop();
      ground.solid({x: 0, z: 0, r: 2.45, y1: GROUND + .85, sight: false, surface: 'stone'}); ground.solid({x: 0, z: 0, r: .9, y1: GROUND + 2.2, sight: false});

      // ---- الجسر وبوابة السوق والقناة
      const by = GROUND + .1; b.push({x: 0, y: by, z: 23});
      for (let i = 0; i < 17; i++) b.box(4, .16, .52, i % 2 ? 0xe0a45c : 0xcf8f4c, {y: -.08, z: (i - 8) * .56, r: 0});
      for (const s of [-1, 1]) { b.box(.24, .3, 9.4, 0x9a5b30, {x: s * 1.7, y: -.28, r: 0}); for (let i = 0; i < 5; i++) b.box(.22, 1.1, .22, 0x2f9fd8, {x: s * 1.95, y: .42, z: (i - 2) * 2.1, r: 0}).sphere(.16, 0xffd24a, {x: s * 1.95, y: 1.06, z: (i - 2) * 2.1, seg: 7}); b.box(.12, .12, 8.6, 0xfff3d6, {x: s * 1.95, y: .74, r: 0}); for (const zz of [-1.6, 1.6]) b.cyl(.2, .24, 2.8, 0x9a5b30, {x: s * 1.5, y: -1.7, z: zz, seg: 7}); ground.solid({x: s * 2, z: 23, hw: .1, hd: 4.4, y0: 1, y1: by + 1, wall: true, sight: false}); }
      b.pop(); ground.solid({x: 0, z: 23, hw: 2.05, hd: 4.7, y0: by - .4, y1: by, walk: true, surface: 'wood', sight: false});
      for (const s of [-1, 1]) b.cyl(.2, .24, 3.9, 0xe8506a, {x: s * 2.75, y: GROUND + 1.9, z: 29, seg: 8}).sphere(.28, 0xffd24a, {x: s * 2.75, y: GROUND + 4, z: 29, seg: 8}).cyl(.5, .6, .5, 0xe3b27c, {x: s * 2.75, y: GROUND + .1, z: 29, seg: 10}), ground.solid({x: s * 2.75, z: 29, r: .4, y1: 6, sight: false});
      for (let i = 0; i < 11; i++) { const x = (i - 5) * .5; b.cyl(.25, .25, .06, stripes[i % 2], {x, y: GROUND + 3.42, z: 29, rx: Math.PI / 2, seg: 10}).box(.505, .5, .07, stripes[i % 2], {x, y: GROUND + 3.66, z: 29, r: 0}); }
      const boat = z.build(m => { m.model('boat', {s: 5, ry: 1.2}); crate(m, .1, 0, 0xc98a4f, [0xe8433f, 0xffd84d], .4); }); { const q = polar(.42, 23); boat.position.set(q.x, .02, q.z); } z.root.add(boat);
      for (const [a, r, n, s] of [[.75, 22.2, 'lily-large', 4], [.62, 24, 'waterlily-a', 5], [-1.25, 25, 'lily-large', 4.4], [1.1, 25.4, 'waterlily-a', 5]]) b.model(n, {...polar(a, r), y: .02, s, ry: a * 7, shadow: false});
      // مسار القفز: عوّامات في القناة تصل إلى خيمة الريشة
      [.2, .335, .47, .605, .74].forEach((a, i) => { const q = polar(-a, 23 + (i % 2 ? .7 : -.4)), y = .55 + i * .12; b.box(2.2, .4, 2.2, STALLS[i].main, {x: q.x, y: y - .26, z: q.z, ry: -a, r: .1}).box(2.02, .14, 2.02, 0xfff3d6, {x: q.x, y: y - .07, z: q.z, ry: -a, r: .06, shadow: false}); ground.solid({x: q.x, z: q.z, hw: 1.1, hd: 1.1, ry: -a, y0: y - .5, y1: y, surface: 'wood'}); for (const s of [-1, 1]) b.cyl(.3, .3, 2, 0xcf8f4c, {x: q.x + Math.cos(-a) * s * .7, y: .08, z: q.z - Math.sin(-a) * s * .7, ry: -a, rx: Math.PI / 2, seg: 8}); });
      { const q = polar(-.9, 23.2); z.platform(q.x, 1.2, q.z, 3.2, 3.2, {ry: -.9, color: 0x9a5b30}); b.model('tent', {x: q.x, y: 1.2, z: q.z, s: 3.4, ry: -.9}); b.box(2.6, 1.1, 2.6, 0x9a5b30, {x: q.x, y: .25, z: q.z, ry: -.9, r: .1}); z.quill = {x: q.x, y: 1.25, z: q.z}; }

      // ---- البيوت والأشجار والأحواض
      const avoid = [{x: 0, z: 30, r: 5}, {x: 0, z: 23, r: 6}, {...tent, r: 9.5}, {...polar(TENT, 20), r: 4}]; SA.forEach(a => avoid.push({...polar(a, 16.5), r: 4.6}));
      for (const [d, r, w, h, wall, roof] of [[180, 25, 4.6, 3.6, 0xfff0d6, 0x37b08a], [157, 28.5, 4.4, 4.6, 0xffd9b0, 0xe8506a], [130, 27, 5, 3.8, 0xffe9c4, 0x2f9fd8], [251, 26, 4.8, 4, 0xffd4c0, 0x8a5fd8], [268, 31, 4.2, 5, 0xfff0d6, 0xf5b92f], [100, 31.5, 4.4, 4.2, 0xffcfc0, 0xf5b92f], [186, 32.5, 4.4, 5.4, 0xffe0b8, 0xe8506a]]) { const a = d * Math.PI / 180, q = polar(a, r); house(b, q.x, z.y(q.x, q.z) - .3, q.z, a + Math.PI, w, h, wall, roof); ground.solid({x: q.x, z: q.z, hw: w / 2, hd: 2.1, ry: a + Math.PI, y1: z.y(q.x, q.z) + h + 1.5, sight: true}); avoid.push({x: q.x, z: q.z, r: 4}); }
      for (const [d, s] of [[62, 1], [82, .8], [134, .9], [154, 1], [204, .9], [235, 1], [278, .8], [298, 1]]) { const q = polar(d * Math.PI / 180, 18.4), y = GROUND; b.cyl(.72, .58, .7, 0xe9836a, {x: q.x, y: y + .35, z: q.z, seg: 10}).cyl(.8, .8, .12, 0xfff0d2, {x: q.x, y: y + .68, z: q.z, seg: 10}).model('bush-1-c', {x: q.x, y: y + .62, z: q.z, s: 1.3 * s, sway: .2}); for (let f = 0; f < 5; f++) b.model(['flower-red-c', 'flower-yellow-c', 'flower-purple-a'][f % 3], {x: q.x + Math.sin(f * 1.26) * .52, y: y + .68, z: q.z + Math.cos(f * 1.26) * .52, s: 2.4, ry: f, shadow: false}); ground.solid({x: q.x, z: q.z, r: .7, y1: y + 1.2, sight: false}); }
      z.scatter(['tree-1-a', 'tree-5-a', 'tree-7-a', 'tree-5-a'], 20, {from: 20, to: 36, s: [1.2, 1.9], solid: .28, sway: .5, clear: 1.6, avoid});
      z.scatter(['bush-1-c', 'bush-3-a', 'rock-3-e'], 20, {from: 19, to: 36, s: [1.1, 1.9], clear: .6, avoid: avoid.slice(4), shadow: false});
      z.scatter(['flower-red-c', 'flower-yellow-c', 'flower-purple-a'], 50, {from: 19, to: 36, s: [2.8, 4], clear: .4, sway: .2, shadow: false});
      { const q = polar(TENT + .02, 21.6); z.letters = [{x: 0, z: 23}, {...polar(1.26, 11.5), up: 1}, {x: q.x, z: q.z}]; }

      // ---- الحياة: باعة يلوّحون، نافورة تعلو مع التقدم، قارب يتمايل
      let count = 0, water = 0, cheer = 0, shine = 0;
      const living = (s, i, dt, t) => {
        if (!s.seller.visible) return; const body = s.seller.children[0]; body.position.y = Math.abs(Math.sin(t * 2.4 + i * 1.7)) * .07 + (cheer > 0 ? Math.abs(Math.sin(t * 6 + i)) * .3 : 0); body.rotation.z = Math.sin(t * 1.3 + i) * .05; s.wave = Math.max(0, s.wave - dt);
        const greet = count === 5 || cheer > 0 || s.wave > 0 || Math.hypot(z.player.x - spots[i].x, z.player.z - spots[i].z) < 5.5; s.arm.rotation.z += ((greet ? -.5 + Math.sin(t * 8 + i) * .5 : -2.5) - s.arm.rotation.z) * Math.min(1, dt * 9);
      };
      z.update((dt, t) => {
        cheer = Math.max(0, cheer - dt); boat.position.y = .04 + Math.sin(t * 1.3) * .05; boat.rotation.z = Math.sin(t * 1.1) * .04;
        for (let i = 0; i < 5; i++) living(stalls[i], i, dt, t);
        if ((water += dt) > .1) { water = 0; if (Math.hypot(z.player.x, z.player.z) < 30) z.fx.puff('water', 0, GROUND + 2.5, 0, {n: count ? 3 : 1, size: [.2, .42], up: [1.2 + count * .55, 2 + count * .75], v: [.7 + count * .1, .7 + count * .1]}); }
        const want = count / 5; if (Math.abs(want - shine) > .002) { shine += (want - shine) * Math.min(1, dt * 2); crown.material.color.lerpColors(crownOff, crownOn, .1 + shine * .9); }
      });
      crown.material.color.copy(crownOff);
      function restore(n) { for (let i = 0; i < 5; i++) setStall(i, i < n); count = n; }

      return {
        restore,
        enter() { if (count || calm() || z.review) return; let left = 2.8; z.shot([6, 17, 45], [-4, 4.5, -6], {cut: true}); const stop = z.update(dt => { left -= dt; if (left > 0 && z.player.speed < .05) return; stop(); z.release(0); }); },
        present(i, q, choices) {
          const s = stalls[i], p = PLACE[i], it = ITEM[i], tall = innerHeight > innerWidth, stand = tall ? z.at(i, 0, -.8) : z.at(i, (i % 2 ? 1 : -1) * 3.6, 3.6);
          let closed = false, solved = false; const live = () => z.alive && !closed, anim = (sec, fn, ease) => z.tween(sec, k => { if (!closed) fn(k); }, ease);
          const slots = [1, -1].map(e => ({...z.at(i, e * p.dx, p.f), y: GROUND + p.y, stand: {x: stand.x, z: stand.z}}));
          return {
            slots, size: 1.32, style: 'plank long', yaw: spots[i].yaw, pitch: tall ? .26 : [.17, .2, .15, .21, .17][i], stand, near: 7,
            also: [local(i, -2.2, it.y + it.s * .5 + .2, .3), local(i, 2.2, it.y + it.s * .5 + .2, .3), local(i, p.dx + 1.42, p.y, FRONT - p.f), local(i, -p.dx - 1.42, p.y, FRONT - p.f)],
            miss() { anim(.6, k => s.item.rotation.z = Math.sin(k * 18) * .07 * (1 - k), 'linear'); },
            async solve(j) {
              solved = true; side[i] = j ? -1 : 1; await z.wait(.35); if (!live()) return;
              // اللافتة المختارة تدور وتشير إلى المعروض
              s.arrowDraw(); pose(s.arrow, i, side[i] * p.dx, p.y, FRONT - p.f + .06); s.arrow.visible = true; const to = s.point(), from = -to * 1.9; z.effect('plank'); s.arrow.rotation.z = from;
              await anim(.85, k => { s.arrow.rotation.z = to + (from - to) * Math.cos(k * 7.8) * (1 - k) ** 1.6; }, 'linear'); if (!live()) return;
              const m = local(i, it.x, it.y, .6); z.effect('letter', {gain: .5}); z.fx.puff('spark', m.x, m.y, m.z, {n: 18, spread: .8}); s.draw(true); s.wave = 1.2; anim(.4, k => s.item.scale.setScalar(1 + Math.sin(k * Math.PI) * .14)); await z.wait(.25); if (!live()) return;
              // تنفرد المظلة وتظهر البضاعة ويعود البائع قفزًا
              s.canopy.visible = s.goods.visible = s.seller.visible = true; z.effect('cloth'); anim(.6, k => s.canopy.scale.set(1, .3 + k * .7, .05 + k * .95), 'pop'); anim(.7, k => s.goods.scale.set(1, Math.max(.01, k), 1), 'pop');
              let step = 0; await anim(1, k => { pose(s.seller, i, (1 - k) * 1.1, .55 + Math.abs(Math.sin(k * Math.PI * 3)) * .55, -2.7 + k * 1.35); if (Math.floor(k * 3) > step) { step++; z.effect('pop', {variants: 3, gain: .5}); } }, 'linear'); if (!live()) return; s.wave = 2.5; z.effect('shopbell', {gain: .6}); count = i + 1;
              // تضاء الفوانيس تباعًا
              z.effect('match'); for (let n = 1; n <= 9; n++) { light(i, n); const v = lanternAt(i, n); z.fx.puff('glow', v.x, v.y - .4, v.z, {n: 2}); await z.wait(.09); if (!live()) return; }
              setStall(i, true);
            },
            close() { closed = true; s.item.rotation.z = 0; if (solved) { setStall(i, true); count = i + 1; } },
          };
        },
        async finish() { cheer = 5; z.shot([7, 14, 31], [-5, 4.5, -8], {k: 1.2}); z.effect('applause', {gain: .5}); for (let i = 0; i < 5; i++) { await z.wait(.6); if (!z.alive) return; const v = lanternAt(i, 5); z.fx.burst(v.x, v.y, v.z, 14, .8); z.effect('pop', {variants: 3}); } await z.wait(1); },
        exit: polar(0, 9),
      };
    },
  };
  // بائع بملامح أهل الوادي (createCritter) لكن بمضلعات أقل، وذراع تلوّح.
  function vendor(z, k) {
    const root = new window.THREE.Group(), dark = 0x2c1a14, c = k.coat;
    const body = z.build(m => {
      m.sphere(.4, k.dress, {y: .45, sy: 1.15, seg: 12}).cyl(.27, .3, .1, 0xffe08a, {y: .82, seg: 12}).sphere(.44, c, {y: 1.16, sx: 1.08, seg: 14}).sphere(.2, 0xfff4e4, {y: 1.05, z: .32, sy: .72, sz: .7, seg: 9}).sphere(.06, k.animal === 'bird' ? 0xff9b21 : 0x3a2420, {y: 1.13, z: .47, seg: 7}).sphere(.13, c, {x: -.4, y: .55, z: .1, sy: 1.5, rz: -.5, seg: 8});
      for (const s of [-1, 1]) {
        m.sphere(.065, dark, {x: s * .17, y: 1.25, z: .385, sy: 1.25, seg: 8}).sphere(.022, 0xffffff, {x: s * .17 + .02, y: 1.285, z: .44, seg: 5}).sphere(.07, 0xf9a59a, {x: s * .28, y: 1.1, z: .33, sz: .4, seg: 7});
        if (k.animal === 'rabbit') m.sphere(.12, c, {x: s * .17, y: 1.8, sy: 2.7, sz: .55, rz: -s * .12, seg: 8}).sphere(.07, 0xf9b9b4, {x: s * .17, y: 1.8, z: .05, sy: 2.7, sz: .4, rz: -s * .12, seg: 7});
        if (k.animal === 'cat' || k.animal === 'fox') m.cone(.16, .34, c, {x: s * .26, y: 1.62, rz: -s * .25, seg: 7}).cone(.08, .2, 0xf9b9b4, {x: s * .26, y: 1.6, z: .09, rz: -s * .25, seg: 6});
        if (k.animal === 'panda') m.sphere(.14, dark, {x: s * .32, y: 1.52, seg: 8}).sphere(.12, dark, {x: s * .17, y: 1.24, z: .32, sy: 1.2, sz: .5, seg: 8});
      }
      if (k.animal === 'panda') for (const s of [-1, 1]) m.sphere(.03, 0xffffff, {x: s * .17 + .02, y: 1.27, z: .455, seg: 6});
      if (k.animal === 'bird') m.cone(.12, .26, 0xffb52e, {y: 1.62, rx: -.4, seg: 6});
    });
    const arm = z.build(m => m.sphere(.13, c, {y: .26, sy: 2.1, seg: 8}).sphere(.14, c, {y: .52, seg: 8}), {shadow: false}); arm.position.set(.38, .72, .12); body.add(arm); root.add(body); root.userData.arm = arm; root.scale.setScalar(.95); return root;
  }
  // بيت خلفي خفيف: جدار وسقف مائل ونوافذ مضيئة
  function house(b, x, y, z, ry, w, h, wall, roof) {
    b.push({x, y, z, ry}); b.box(w, h, 4, wall, {y: h / 2, r: .1}).box(w + .1, .4, 4.1, 0xb8693a, {y: .3, r: 0}); b.box(w - .1, 2.76, 2.76, wall, {y: h - .02, rx: Math.PI / 4, r: 0}); for (const s of [-1, 1]) b.box(w + .7, .24, 3.3, roof, {y: h + 1, z: s * 1.1, rx: s * Math.PI / 4, r: .08}); b.box(w + .75, .2, .3, 0xfff3d6, {y: h + 2.13, r: 0}).box(.7, 1.5, .7, 0xe9836a, {x: w * .28, y: h + 1.8, z: -1, r: 0}).box(.9, .18, .9, 0xfff3d6, {x: w * .28, y: h + 2.6, z: -1, r: 0});
    b.box(1.1, 1.9, .12, 0x8a4f28, {y: 1.15, z: 2.02, r: 0}).box(1.3, .14, .5, roof, {y: 2.25, z: 2.15, r: 0}); for (const s of [-1, 1]) for (const yy of h > 4.4 ? [1.7, 3.6] : [1.9]) b.box(.95, 1.05, .1, 0xfff3d6, {x: s * w * .32, y: yy, z: 2.02, r: 0}).box(.72, .82, .14, 0xffdf8a, {x: s * w * .32, y: yy, z: 2.02, r: 0}).box(1.1, .2, .3, 0xe9836a, {x: s * w * .32, y: yy - .62, z: 2.1, r: 0}); b.pop();
  }
  // البضاعة: سطح الكشك عند 1.07 والرف الخلفي عند 1.76. لا علاقة لها بالمعروض.
  const pot = (m, x, y, zz, c, s = 1) => m.sphere(.2 * s, c, {x, y: y + .18 * s, z: zz, seg: 9}).cyl(.13 * s, .1 * s, .14 * s, c, {x, y: y + .38 * s, z: zz, seg: 8}).cyl(.16 * s, .15 * s, .05 * s, 0xfff3d6, {x, y: y + .45 * s, z: zz, seg: 8});
  const crate = (m, x, zz, c, fruit, ry = 0) => { m.push({x, y: .14, z: zz, ry}).box(1, .55, .75, c, {y: .3, r: .02}).box(.86, .1, .62, 0x7a4a26, {y: .56, r: 0}); for (let i = 0; i < 8; i++) m.sphere(.15, fruit[i % fruit.length], {x: -.3 + (i % 4) * .2, y: .68 + (i % 3) * .03, z: i < 4 ? -.15 : .15, seg: 7}); m.pop(); };
  const tray = (m, x, colors, y = 1.1, zz = -.32) => { m.box(.95, .1, .62, 0xa4632f, {x, y, z: zz, r: 0}); for (let i = 0; i < 6; i++) m.sphere(.13, colors[i % colors.length], {x: x - .28 + (i % 3) * .28, y: y + .14, z: zz + (i < 3 ? -.13 : .12), seg: 7}); };
  const roll = (m, x, y, zz, c) => m.cyl(.2, .2, .62, c, {x, y, z: zz, rx: Math.PI / 2, seg: 9}).cyl(.07, .07, .64, 0xfff3d6, {x, y, z: zz, rx: Math.PI / 2, seg: 6});
  const wares = [
    m => { tray(m, -1.6, [0xe8433f, 0xff6a4d]); tray(m, 1.6, [0xff9f2e, 0xffb84d]); [-1.4, 0, 1.4].forEach((x, i) => tray(m, x, [[0x8fd64a], [0xffd84d], [0xb06be0]][i], 1.8, -2.85)); crate(m, -3.1, -.6, 0xc98a4f, [0x8fd64a, 0x63b347], .3); crate(m, 3.1, -1, 0xb8793f, [0xffd84d, 0xffc22e], -.3); },
    m => { [-1.9, -1.3, 1.3, 1.9].forEach((x, i) => pot(m, x, 1.07, -.3, [0xe8506a, 0xf5b92f, 0x37b08a, 0x8a5fd8][i], 1.25)); [-1.6, -.8, 0, .8, 1.6].forEach((x, i) => pot(m, x, 1.76, -2.85, [0x2f9fd8, 0xff8f5a, 0xe86aa0, 0x63b347, 0xf5b92f][i], 1.1)); pot(m, -3, .14, -.7, 0xe9836a, 2.1); pot(m, 3, .14, -.9, 0x4fb3a6, 2.3); },
    m => { for (const s of [-1, 1]) [0xe8506a, 0x37b08a, 0xf5b92f, 0x2f9fd8].forEach((c, i) => m.box(.9 - i * .06, .13, .6, c, {x: s * 1.6, y: 1.14 + i * .135, z: -.3, ry: i * .2 - .3, r: 0})); [0xe8506a, 0xf5b92f, 0x37b08a, 0x8a5fd8, 0x2f9fd8, 0xff8f5a].forEach((c, i) => roll(m, -1.7 + i * .68, 1.96, -2.85, c)); crate(m, 3.1, -.9, 0xc98a4f, [0xffffff, 0xffc0d8], -.25); },
    m => { [-1.8, -1.2, 1.2, 1.8].forEach((x, i) => m.cone(.24, .42, 0xffc22e, {x, y: 1.3, z: -.3, seg: 10}).cyl(.26, .26, .06, 0xe29a14, {x, y: 1.1, z: -.3, seg: 10}).sphere(.08, 0xffe08a, {x, y: 1.54, z: -.3, seg: 7})); [-1.5, -.75, 0, .75, 1.5].forEach((x, i) => m.model(i % 2 ? 'gem-large' : 'gem-medium', {x, y: 1.76, z: -2.85, s: 1.3, tint: [0xffffff, 0xffc0d8, 0xc8ffd8][i % 3]})); crate(m, -3.1, -.7, 0xb8793f, [0xe86aa0, 0x8a5fd8], .25); },
    m => { [-1.9, -1.4, 1.4, 1.9].forEach((x, i) => m.cyl(.19, .19, .42, [0xf5a623, 0xffc94d][i % 2], {x, y: 1.28, z: -.3, seg: 10}).cyl(.15, .18, .12, 0xfff3d6, {x, y: 1.54, z: -.3, seg: 10})); [-1.6, -.8, 0, .8, 1.6].forEach((x, i) => m.cyl(.03, .03, .35, 0x8a5a34, {x, y: 1.92, z: -2.85, seg: 5}).cone(.26, .34, [0xe8506a, 0x2f9fd8, 0x63b347, 0xf5b92f, 0xe86aa0][i], {x, y: 2.2, z: -2.85, seg: 9})); crate(m, 3.1, -.8, 0xc98a4f, [0xff9f2e, 0xffd84d], -.2); crate(m, -3.1, -1, 0xb8793f, [0xe8433f, 0x8fd64a], .2); },
  ];
}
