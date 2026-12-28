// ورشة الحروف: شارع حرفيين يلتفّ صاعدًا حول تلّ تعلوه طاحونة. قطعة الحرف تكمل لافتة المتجر فيُفتح مصراعه.
{
  const A0 = .62, TOP = 9.8, FRONT = 6.2, BENCH = 3.9, TAU = Math.PI * 2;
  const R = [27, 25.4, 23.6, 21.6, 19.6, 17.4, 15.4], H = [1.6, 2.6, 3.7, 4.9, 6.1, 7.3, 8.5], TURN = [.12, .32, -.26, .36, -.3, .26, -.12];
  const A = [A0]; for (let i = 1; i < 7; i++) A[i] = A[i - 1] - 15.6 / ((R[i] + R[i - 1]) / 2);
  const START = A0 + .74, FALL = A0 + .37, polar = (a, r) => ({x: Math.sin(a) * r, z: Math.cos(a) * r});
  const clamp = v => Math.max(0, Math.min(1, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
  // موضع على الشارع: s بين 0 و6 عند المتاجر. الشارع مستوٍ أمام كل متجر ويصعد بينها.
  const street = s => { const i = Math.min(5, Math.floor(s)), k = s - i; return [mix(A[i], A[i + 1], k), mix(R[i], R[i + 1], k), mix(H[i], H[i + 1], smooth(.26, .8, k))]; };
  const road = []; for (let s = 0; s <= 6.001; s += .125) { const [a, r, h] = street(Math.min(6, s)); road.push([Math.sin(a) * r, Math.cos(a) * r, h]); }
  const summit = []; for (let k = .12; k <= 1.001; k += .11) { const a = A[6] - k * 1.12, r = mix(R[6], 6.4, smooth(0, 1, k)); summit.push([Math.sin(a) * r, Math.cos(a) * r, mix(H[6], TOP, smooth(.1, .9, k))]); }
  const spots = A.map((a, i) => ({...polar(a, R[i]), yaw: a + Math.PI + TURN[i]}));
  const shopAt = i => { const q = spots[i]; return {x: q.x + Math.sin(q.yaw) * (FRONT + 1.2), z: q.z + Math.cos(q.yaw) * (FRONT + 1.2)}; };
  const terrace = h => { const s = 1.55, n = Math.floor(h / s), f = h / s - n; return (n + smooth(.35, .95, f)) * s; };
  function base(x, z) {
    const r = Math.hypot(x, z); let d = Math.atan2(x, z) - START; d -= Math.ceil(d / TAU) * TAU; // 0 عند البداية ثم يتناقص مع الصعود
    const at = START - A0 + d, wave = Math.sin(x * .31) * Math.cos(z * .27) * .7;
    let rp, hp, gap = 0;
    if (at > 0) { rp = 27; hp = 1.2; gap = smooth(-.1, .12, at); }
    else { let i = 0; while (i < 5 && A[i + 1] - A0 > at) i++; const k = (A[i] - A0 - at) / (A[i] - A[i + 1]); if (k <= 1) { [, rp, hp] = street(i + Math.max(0, k)); } else { const e = clamp((k - 1) / 1.1); rp = mix(R[6], 27, e); hp = mix(H[6], 1.2, smooth(.0, .9, e)); gap = smooth(.15, .9, e); } }
    const inner = smooth(mix(7.5, 10.4, gap), mix(rp - 8, 14.2, gap), r), shore = 35.5 + Math.sin(at * 5 + 1) * 1.6;
    let h = mix(TOP, hp, inner); if (!gap && r < rp - 6) h = mix(h, terrace(h), .75);
    if (r > rp + 2) { const k = clamp((r - rp - 2) / (shore - rp - 2)), low = hp * (1 - k) ** 1.15; h = mix(Math.min(h, hp), terrace(low + wave * (1 - k) * Math.min(1, k * 4)), smooth(0, .12, k)); if (k >= 1) h = -(r - shore) * (.5 + (r - shore) * .12); }
    // خليج ضيق ينزل إليه الشلال
    let e = at - (FALL - A0); e -= Math.round(e / TAU) * TAU; const side = Math.abs(r * Math.sin(e)); if (Math.cos(e) > 0 && r > 10.4) h = mix(-1.7, h, Math.max(smooth(1.9, 3.7, side + Math.sin(r * .8) * .25), 1 - smooth(10.6, 13.2, r)));
    return h;
  }
  // رسم اللافتة: الكلمة بفراغ منقّط قبل الحل، وكاملة مع الصورة بعده.
  const SIGN = {w: 4.5, h: 1.12, from: .28, to: .96};
  // مواضع القطع الثلاث لكل متجر: [يمين، أمام، ارتفاع السطح]
  const PLACES = spots.map((q, i) => i % 3 === 0 ? [[1.9, BENCH, .82], [0, BENCH, .82], [-1.9, BENCH, .82]] : i % 3 === 1 ? [[1.9, 3.5, .8], [0, 4.15, .8], [-1.9, 3.5, .8]] : (i === 2 ? [0, 1, 2] : [2, 1, 0]).map((n, k) => [(1 - k) * 1.9, BENCH, .5 + n * .36]));
  const parts = text => text.split('…');
  function layout(ctx, W, HH, text) {
    const [a, b] = parts(text), room = W * .9; let size = HH * .66; ctx.font = size + 'px Naskh';
    let wa = ctx.measureText(a).width, wb = ctx.measureText(b).width, wg = size * .98; const total = wa + wb + wg, k = Math.min(1, room * .94 / total);
    size *= k; wa *= k; wb *= k; wg *= k; const right = W / 2 + (wa + wb + wg) / 2;
    return {a, b, size, right, wa, wg, gap: right - wa - wg / 2};
  }
  const SHOPS = [
    {wall: 0xfff0d2, trim: 0x2f7fd0, roof: 0x3f8fe0, kind: 'gable', awning: [0x3f8fe0, 0xffffff], paper: '#fff6dc', edge: '#2f6fb8', shutter: 0x8fc1ee},
    {wall: 0xffe08a, trim: 0xd9782d, roof: 0xf08a3c, kind: 'hip', awning: [0xf08a3c, 0xfff3cf], paper: '#fffbe8', edge: '#c2661f', shutter: 0xf2b27a},
    {wall: 0xd7f3e6, trim: 0x1f9c8c, roof: 0x25b0a0, kind: 'garden', awning: [0x25b0a0, 0xffffff], paper: '#f8fff6', edge: '#177f72', shutter: 0x8fdccd},
    {wall: 0xffd9c9, trim: 0xd9485a, roof: 0xe8586a, kind: 'front', awning: [0xe8586a, 0xffffff], paper: '#fff6ee', edge: '#b8394b', shutter: 0xf2a0a6},
    {wall: 0xeee2ff, trim: 0x7a55c7, roof: 0x8f68dc, kind: 'tower', awning: [0x8f68dc, 0xfff0a8], paper: '#fdf8ff', edge: '#6b48b5', shutter: 0xc4afee},
    {wall: 0xfff6e6, trim: 0xb8693a, roof: 0xe64f4a, kind: 'mushroom', awning: [0xf5c02f, 0xffffff], paper: '#fff8e2', edge: '#94522a', shutter: 0xdcae80},
    {wall: 0xe4f2c0, trim: 0x4e9a34, roof: 0x63b347, kind: 'barrel', awning: [0x63b347, 0xffffff], paper: '#fcffe9', edge: '#3f8229', shutter: 0xaedb92},
  ];

  Zones[1] = {
    title: 'ورشة الحروف', surface: 'stone', ambient: [['bird', 2, .3], ['wind', 1, .22], ['hammer', 2, .12], ['leaves', 2, .2]],
    theme: {sky: ['#4a9be8', '#a5d8f5', '#fff0d0'], glow: '#ffe0a0', sea: ['#7ee6d2', '#38a7cf'], sun: ['#fff0cc', 2.4], hemi: ['#f6fbff', '#e6cfa6', 1.85], fog: ['#fdeed2', 70, 260], sunWay: [.35, .85, .5]},
    start: {...polar(START, 27.4), yaw: START - Math.PI / 2 - .55}, spots,
    ground: {
      seed: 23, level: 1.2, base, colors: {grass: '#8fca4a', grass2: '#bfe05a', path: '#eed0a0', edge: '#b97a4a', cliff: '#f2d9ac', ink: '#8a5630', sand: '#fbe7b6'},
      paths: [
        {points: road, width: 4.8, soft: 3.2}, {points: [road.at(-1), ...summit], width: 3.4, soft: 2.6},
        {points: [[Math.sin(A0 + .19) * 27, Math.cos(A0 + .19) * 27, 1.35], [Math.sin(A0 + .1) * 27, Math.cos(A0 + .1) * 27, 1.45], road[0]], width: 3.8, soft: 2.2},
        {points: [[Math.sin(START) * 27.2, Math.cos(START) * 27.2, 1.3], [Math.sin(A0 + .55) * 27, Math.cos(A0 + .55) * 27, 1.35]], width: 3.8, soft: 2.2},
        {points: [road.at(-1), [...Object.values(polar(A[6], 15.4)), 8.5]], width: 2, soft: 2, hidden: true},
      ],
      flats: [...spots.map((q, i) => ({...shopAt(i), r: 4.3, h: H[i], soft: 2.6, color: '#f6e3bd'})), {...polar(START, 27.2), r: 3.2, h: 1.3, soft: 2.4}, {x: 0, z: 0, r: 5.6, h: TOP, soft: 2.4, color: '#f6e3bd'}],
      paint(c, at, k) { // بلاط الشارع
        c.strokeStyle = '#b97a4a'; c.lineWidth = .07 * k; c.globalAlpha = .34;
        for (let s = 0; s < 6; s += .045) { const [a, r] = street(s); c.beginPath(); c.moveTo(at(Math.sin(a) * (r - 2.3)), at(Math.cos(a) * (r - 2.3))); c.lineTo(at(Math.sin(a) * (r + 2.3)), at(Math.cos(a) * (r + 2.3))); c.stroke(); }
        for (const o of [-1.15, 0, 1.15]) { c.beginPath(); for (let s = 0; s <= 6; s += .05) { const [a, r] = street(s); c[s ? 'lineTo' : 'moveTo'](at(Math.sin(a) * (r + o)), at(Math.cos(a) * (r + o))); } c.stroke(); }
        c.globalAlpha = 1;
      },
    },
    build(z) {
      const {T, ground, statics: b} = z, data = stations[1].tasks, shops = [], images = new Map();
      const local = (i, x, y, zz) => { const q = z.at(i, x, FRONT - zz); return {x: q.x, y: H[i] + y, z: q.z}; };
      const pose = (o, i, x, y, zz) => { const q = local(i, x, y, zz); o.position.set(q.x, q.y, q.z); o.rotation.y = spots[i].yaw + Math.PI; return o; };
      const picture = (id, done) => { if (!images.has(id)) { const img = new Image(); img.src = asset('assets/img/' + id + '.svg'); images.set(id, img); } const img = images.get(id); if (img.complete && img.naturalWidth) return img; img.decode().then(done).catch(() => {}); return null; };

      // ---- المتاجر السبعة
      SHOPS.forEach((k, i) => {
        const q = local(i, 0, 0, 0), ry = spots[i].yaw + Math.PI;
        b.push({x: q.x, y: H[i], z: q.z, ry});
        b.box(5.3, .3, 3.9, 0xd9b98c, {y: .02, z: -1.75, r: 0, shadow: false});
        b.box(5, 4.1, 1.9, k.wall, {y: 2.1, z: -2.5, r: .1});
        for (const s of [-1, 1]) { b.box(1, 4.1, 1.6, k.wall, {x: s * 2, y: 2.1, z: -.8, r: 0}); b.box(.16, 3.9, .12, k.trim, {x: s * 2.44, y: 2.05, z: .02, r: 0}); b.box(.14, 2.1, .14, k.trim, {x: s * 1.55, y: 1.85, z: .02, r: 0});
          b.box(.5, .3, .3, 0x9a5b30, {x: s * 2, y: .72, z: .16, r: 0}); for (let f = 0; f < 3; f++) b.sphere(.14, [0xff8fa8, 0xffd34d, 0xffffff][(f + i) % 3], {x: s * 2 + (f - 1) * .16, y: .95 + (f % 2) * .06, z: .2, seg: 5, shadow: false}); b.box(.62, .09, .38, k.trim, {x: s * 2, y: .88, z: .16, r: 0});
          b.sphere(.15, 0xb9b3a6, {x: s * 2, y: 2.12, z: .3, seg: 7, shadow: false}); b.box(.06, .06, .34, 0x6b4426, {x: s * 2, y: 2.32, z: .16, r: 0}); }
        b.box(3.1, 1.3, 1.6, k.wall, {y: 3.5, z: -.8, r: 0}); b.box(3.1, .86, 1.5, k.wall, {y: .43, z: -.78, r: 0}); b.box(3.3, .12, .5, 0xb8793f, {y: .88, z: 0, r: .03});
        for (let p = -1; p < 2; p++) b.box(.86, .5, .06, k.trim, {x: p, y: .42, z: .0, r: 0, shadow: false});
        b.box(3.05, .06, 1.5, 0x8a5a34, {y: .83, z: -.8, r: 0}); b.box(3, .08, .55, 0x9a6638, {y: 1.7, z: -1.28, r: 0});
        b.box(4.86, 1.4, .1, 0x9a6638, {y: 3.5, z: .06, r: 0});
        for (const s of [-1, 1]) b.box(.08, 1.3, 1.1, 0xfff3d6, {x: s * 2.5, y: 2.3, z: -1.9, r: 0, shadow: false}).box(.12, 1.06, .86, 0x9fdcf0, {x: s * 2.5, y: 2.3, z: -1.9, r: 0, shadow: false}).box(.14, .07, .9, 0xfff3d6, {x: s * 2.5, y: 2.3, z: -1.9, r: 0, shadow: false}).box(.3, .12, 1.3, k.trim, {x: s * 2.56, y: 1.6, z: -1.9, r: 0, shadow: false}).box(.1, .5, 3.4, k.trim, {x: s * 2.5, y: .4, z: -1.75, r: 0, shadow: false}).box(.5, .1, 1.5, k.awning[0], {x: s * 2.68, y: 3.1, z: -1.9, rz: -s * .4, r: 0, shadow: false});
        roof(k, i); b.pop();
        const c = local(i, 0, 0, -1.75); ground.solid({x: c.x, z: c.z, hw: 2.6, hd: 1.85, ry, y0: H[i] - 1, y1: H[i] + 5.2, sight: true});
        // موضع القطع أمام المتجر: طاولة، أو جذوع في قوس، أو صناديق متدرّجة
        PLACES[i].forEach(([side, forward, top], n) => { if (i % 3) { const t = z.at(i, side, forward); b.push({x: t.x, y: H[i], z: t.z, ry: ry + (i % 3 === 1 ? 0 : side * .06)});
          if (i % 3 === 1) b.cyl(.66, .74, top, 0x9a5b30, {y: top / 2, seg: 14}).cyl(.6, .6, .05, 0xf6dfb4, {y: top + .01, seg: 14}).torus(.36, .025, 0xd9a866, {y: top + .035, rx: Math.PI / 2, seg: 14}).cyl(.7, .7, .1, 0xb8793f, {y: top - .06, seg: 14});
          else { b.box(1.36, top, 1, 0xc98a4f, {y: top / 2, r: .05}); for (const s of [-1, 1]) b.box(.14, top - .08, 1.06, 0x9a5b30, {x: s * .56, y: top / 2, r: 0}); b.box(1.4, .1, 1.06, k.trim, {y: top - .12, r: 0}).box(1.24, .04, .9, 0xf6dfb4, {y: top + .01, r: 0}); }
          b.pop(); ground.solid({x: t.x, z: t.z, r: .72, y0: H[i] - 1, y1: H[i] + top, sight: false, surface: 'wood'}); } });
        if (!(i % 3)) { const t = z.at(i, 0, BENCH); b.push({x: t.x, y: H[i], z: t.z, ry});
          b.box(5.6, .16, 1, 0xc98a4f, {y: .74, r: .05}).box(5.4, .22, .8, 0x9a5b30, {y: .56, r: 0}); for (const s of [-1, 1]) for (const d of [-1, 1]) b.box(.18, .7, .18, 0x8a4f28, {x: s * 2.45, y: .3, z: d * .33, r: 0});
          for (let p = -1; p < 2; p++) b.box(1.5, .04, .74, 0xf6dfb4, {x: p * 1.9, y: .83, r: 0});
          b.pop(); ground.solid({x: t.x, z: t.z, hw: 2.8, hd: .5, ry, y0: H[i] - 1, y1: H[i] + .84, sight: false, surface: 'wood'}); }

        // الأجزاء المتغيرة: اللافتة والمظلة والبضاعة والأنوار
        const front = new T.Group(); z.root.add(front); // تُخفى الواجهة حين تكون الكاميرا خلف المتجر
        const sign = Kit.board(SIGN.w, SIGN.h, () => {}, {density: 150}); front.add(pose(sign, i, 0, 3.5, .13));
        const awning = z.build(m => { const n = 9, w = 3.5 / n; for (let s = 0; s < n; s++) { const c = k.awning[s % 2]; m.box(w + .004, .07, 1.12, c, {x: (s - 4) * w, y: -.17, z: .52, rx: .34, r: 0}); m.cyl(w / 2, w / 2, .06, c, {x: (s - 4) * w, y: -.38, z: 1.05, rx: Math.PI / 2, seg: 10}); } m.box(3.6, .1, .1, k.trim, {y: .02, r: 0}); }, {shadow: false});
        front.add(pose(awning, i, 0, 2.86, .06));
        const goods = z.build(m => { m.box(3, 1.95, .04, 0xffe9a8, {y: 1.8, z: -1.52, r: 0}); wares[i](m); }, {shadow: false}); front.add(pose(goods, i, 0, 0, 0));
        const shop = {front, sign, awning, goods, open: 0};
        shop.draw = done => { shop.done = done; const task = data[i]; sign.redraw((ctx, W, HH) => {
          ctx.fillStyle = k.edge; ctx.beginPath(); ctx.roundRect(0, 0, W, HH, HH * .2); ctx.fill(); ctx.fillStyle = k.paper; ctx.beginPath(); ctx.roundRect(HH * .08, HH * .08, W - HH * .16, HH * .84, HH * .14); ctx.fill();
          const img = done && picture(task.image, () => shop.done && z.alive && shop.draw(true)), s = HH * .74;
          if (done) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(HH * .16, HH * .13, s, s, HH * .16); ctx.fill(); } if (img) ctx.drawImage(img, HH * .2, HH * .17, s * .9, s * .9);
          const l = layout(ctx, W, HH, task.text), y = HH * .66;
          if (done) { ctx.save(); ctx.translate(W * SIGN.from, 0); Kit.write(ctx, task.result, W * (SIGN.to - SIGN.from), HH, {size: HH * .62, y: .67, color: '#2b1a10', max: .94}); ctx.restore(); }
          else { ctx.font = l.size + 'px Naskh'; ctx.fillStyle = '#2b1a10'; ctx.textAlign = 'right'; ctx.fillText(l.a, l.right, y); ctx.fillText(l.b, l.right - l.wa - l.wg, y);
            ctx.strokeStyle = '#e2912a'; ctx.fillStyle = '#ffffff'; ctx.lineWidth = HH * .035; ctx.setLineDash([HH * .08, HH * .055]); ctx.beginPath(); ctx.roundRect(l.gap - l.wg * .43, HH * .2, l.wg * .86, HH * .62, HH * .1); ctx.fill(); ctx.stroke(); }
          shop.gap = (l.gap / W - .5) * SIGN.w;
        }); };
        shops.push(shop);
      });
      // أنوار الواجهات ومصاريعها: مجسم واحد مكرر لكل نوع
      const bulbs = new Kit.Builder(); for (const s of [-1, 1]) bulbs.sphere(.2, 0xffdf6b, {x: s * 2, y: 2.12, z: .32, seg: 8}); for (let p = 0; p < 11; p++) bulbs.box(.13, .13, .13, p % 2 ? 0xffffff : 0xffd84d, {x: (p - 5) * .46, y: 4.2, z: .14, rz: .78, r: 0}); bulbs.box(2.9, .07, .07, 0xfff0a8, {y: 2.68, z: -1.3, r: 0});
      const lights = new T.InstancedMesh(bulbs.geometry(), Kit.glow, 7); lights.frustumCulled = false; z.root.add(lights);
      function shine(i, on) { pose(dummy, i, 0, 0, 0); dummy.scale.setScalar(on ? 1 : 0); dummy.updateMatrix(); lights.setMatrixAt(i, dummy.matrix); lights.instanceMatrix.needsUpdate = true; }
      const slats = new Kit.Builder(); for (let s = 0; s < 7; s++) slats.box(3.06, .24, .09, s % 2 ? 0xf4f4f4 : 0xffffff, {y: -.13 - s * .272, r: 0}).box(3.06, .035, .1, 0xb9b9b9, {y: -.265 - s * .272, r: 0}); slats.box(.6, .09, .1, 0x8a6a4a, {y: -1.7, z: .07, r: 0});
      const shutters = new T.InstancedMesh(slats.geometry(), Kit.mat, 7), dummy = new T.Object3D(), tone = new T.Color(); shutters.frustumCulled = false; shutters.castShadow = shutters.receiveShadow = true; z.root.add(shutters);
      SHOPS.forEach((k, i) => shutters.setColorAt(i, tone.set(k.shutter)));
      function roll(i, open) { pose(dummy, i, 0, 2.82, -.06); dummy.scale.set(1, Math.max(.05, 1 - open * .95), 1 + open); dummy.updateMatrix(); shutters.setMatrixAt(i, dummy.matrix); shutters.instanceMatrix.needsUpdate = true; }
      function unfold(i, k) { shops[i].awning.scale.set(1, .5 + k * .5, .12 + k * .88); }
      function setShop(i, done) { const s = shops[i]; s.open = done ? 1 : 0; roll(i, s.open); unfold(i, s.open); s.goods.visible = done; shine(i, done); s.goods.scale.setScalar(1); s.sign.scale.setScalar(1); if (s.done !== done) s.draw(done); }

      function roof(k, i) {
        const y = 4.15, c = k.roof;
        if (k.kind === 'gable') { b.box(5, 2.55, 2.55, k.wall, {y, z: -1.75, rx: Math.PI / 4, r: .04}); for (const s of [-1, 1]) b.box(5.7, .22, 3, c, {y: y + .92, z: -1.75 + s * 1.02, rx: s * Math.PI / 4, r: .08}); b.box(5.8, .2, .3, 0xfff3d6, {y: y + 1.98, z: -1.75, r: .06}); b.box(.7, 1.7, .7, 0xe9a27a, {x: 1.6, y: y + 1.7, z: -2.4, r: .06}).box(.9, .2, .9, 0xfff3d6, {x: 1.6, y: y + 2.55, z: -2.4, r: 0}); }
        if (k.kind === 'hip') { b.box(5.5, .24, 4.1, 0xfff3d6, {y: y + .05, z: -1.75, r: .08}); b.cone(3.7, 2.5, c, {y: y + 1.4, z: -1.75, seg: 4, ry: Math.PI / 4, sz: .76}); b.sphere(.24, 0xffd24a, {y: y + 2.75, z: -1.75, seg: 10}); for (const s of [-1, 1]) b.sphere(.16, 0xffd24a, {x: s * 2.5, y: y + .28, z: .1, seg: 8}); }
        if (k.kind === 'garden') { b.box(5.5, .3, 4, c, {y: y + .05, z: -1.75, r: .1}); for (const [x, zz] of [[-2.3, -.2], [2.3, -.2], [-2.3, -3.3], [2.3, -3.3]]) b.box(.16, 1.9, .16, 0xfff3d6, {x, y: y + 1.1, z: zz, r: 0}); for (let s = 0; s < 6; s++) b.box(.14, .12, 3.7, 0xfff3d6, {x: -2.3 + s * .92, y: y + 2.05, z: -1.75, r: 0}); b.box(5.2, .14, .14, c, {y: y + 1.95, z: -.2, r: 0}).box(5.2, .14, .14, c, {y: y + 1.95, z: -3.3, r: 0});
          b.model('bush-1-c', {x: -1.8, y: y + .15, z: -.5, s: 1.1, sway: .3}).model('bush-1-c', {x: 1.7, y: y + .15, z: -.6, s: 1, sway: .3}).model('bush-3-c', {x: -.2, y: y + 1.95, z: -1.9, s: 1.5}).model('bush-3-a', {x: 1.6, y: y + 2, z: -1.2, s: 2}); for (const [x, n] of [[-.8, 'flower-purple-a'], [0, 'flower-yellow-c'], [.8, 'flower-red-c']]) b.model(n, {x, y: y + .2, z: -.35, s: 3.2, sway: .1, shadow: false}); }
        if (k.kind === 'front') { b.box(5, 1.5, 3.4, k.wall, {y: y + .6, z: -1.8, r: .08}); b.box(3.54, 3.54, 3.4, k.wall, {y: y + 1.3, z: -1.8, rz: Math.PI / 4, r: .04}); for (const s of [-1, 1]) b.box(4.1, .24, 4, c, {x: s * 1.38, y: y + 2.55, z: -1.75, rz: -s * Math.PI / 4, r: .08}); b.cyl(.62, .62, .1, k.trim, {y: y + 2.05, z: -.08, rx: Math.PI / 2, seg: 20}).cyl(.48, .48, .12, 0xaee4f5, {y: y + 2.05, z: -.06, rx: Math.PI / 2, seg: 20}).box(.96, .07, .06, k.trim, {y: y + 2.05, z: .02, r: 0}).box(.07, .96, .06, k.trim, {y: y + 2.05, z: .02, r: 0}); }
        if (k.kind === 'tower') { b.box(5.5, .28, 4, 0xfff3d6, {y: y + .05, z: -1.75, r: .08}); b.cyl(1.35, 1.5, 2.6, k.wall, {x: -1, y: y + 1.4, z: -2, seg: 16}).cone(1.95, 2.5, c, {x: -1, y: y + 3.9, z: -2, seg: 16}).sphere(.18, 0xffd24a, {x: -1, y: y + 5.2, z: -2, seg: 8}).torus(1.42, .1, k.trim, {x: -1, y: y + 2.6, z: -2, rx: Math.PI / 2, seg: 16}).box(.6, .95, .1, 0xffe08a, {x: -1, y: y + 1.6, z: -.56, r: .05}); b.cone(1.5, 1.4, c, {x: 1.5, y: y + .85, z: -1.8, seg: 16}).sphere(.13, 0xffd24a, {x: 1.5, y: y + 1.6, z: -1.8, seg: 8}); }
        if (k.kind === 'mushroom') { b.add(new T.SphereGeometry(3.45, 26, 9, 0, TAU, 0, Math.PI / 2), c, {y: y + .1, z: -1.75, sy: .82, sz: .74}); b.cyl(3.42, 2.9, .3, 0xfff3d6, {y: y - .02, z: -1.75, sz: .74, seg: 26}); for (const [a, e, s] of [[.2, .95, .5], [-.7, .75, .42], [.9, .6, .36], [2, .8, .5], [3.2, .7, .45], [-1.8, .65, .4], [.1, .35, .3], [4.2, .9, .4]]) b.sphere(s, 0xfffaf0, {x: Math.sin(a) * Math.cos(e) * 3.32, y: y + .1 + Math.sin(e) * 3.32 * .82, z: -1.75 + Math.cos(a) * Math.cos(e) * 3.32 * .74, sy: .8, seg: 7, shadow: false}); b.cyl(.28, .34, 1.1, 0xe9a27a, {x: 1.5, y: y + 2.6, z: -2.4, seg: 10}).cyl(.42, .42, .14, 0xfff3d6, {x: 1.5, y: y + 3.15, z: -2.4, seg: 10}); }
        if (k.kind === 'barrel') { b.cyl(1.82, 1.82, 5.6, c, {y: y + .22, z: -1.75, rz: Math.PI / 2, seg: 22}); for (const x of [-2.75, 0, 2.75]) b.cyl(1.9, 1.9, .16, 0xfff3d6, {x, y: y + .22, z: -1.75, rz: Math.PI / 2, seg: 22, shadow: false}); for (const x of [-1.4, 1.4]) { b.box(1, 1.1, .9, k.wall, {x, y: y + 1.35, z: -.55, r: .05}).box(.6, .6, .08, 0xaee4f5, {x, y: y + 1.4, z: -.08, r: 0}).box(1.3, .14, 1.3, c, {x, y: y + 1.98, z: -.5, rx: .16, r: 0}); } }
      }

      // ---- الطاحونة: معلم القمة. تدور أسرع كلما فُتح متجر.
      b.push({y: TOP});
      b.cyl(3, 3.3, .6, 0xd9b98c, {y: .2, seg: 16}); b.cyl(2.5, 2.9, 1.5, 0xe9a27a, {y: 1, seg: 16}); b.cyl(1.75, 2.45, 6.4, 0xfffaf0, {y: 4.9, seg: 16});
      for (const [y, r] of [[1.8, 2.52], [4.6, 2.14], [8, 1.82]]) b.cyl(r + .1, r + .12, .22, 0xe8586a, {y, seg: 16, shadow: false});
      b.cyl(2.3, 2.3, .18, 0xb8693a, {y: 8.15, seg: 16}); for (let i = 0; i < 14; i++) b.box(.1, .6, .1, 0xfff3d6, {x: Math.sin(i / 14 * TAU) * 2.2, y: 8.5, z: Math.cos(i / 14 * TAU) * 2.2, r: 0}); b.torus(2.2, .06, 0xe8586a, {y: 8.8, rx: Math.PI / 2, seg: 20});
      b.cyl(1.5, 1.6, 1.4, 0xfff0d2, {y: 8.9, seg: 16}).cone(2.15, 2.5, 0x3f8fe0, {y: 10.8, seg: 16}).sphere(.24, 0xffd24a, {y: 12.15, seg: 10});
      b.pop();
      const face = START + .1, mill = new T.Group(); mill.position.set(Math.sin(face) * 2.4, TOP + 9.1, Math.cos(face) * 2.4); mill.rotation.y = face; z.root.add(mill);
      b.push({y: TOP, ry: face}); b.box(1.5, 2.3, .3, 0xb8693a, {y: 1.5, z: 2.72, r: .08}).box(1.15, 1.95, .34, 0x8a4f28, {y: 1.4, z: 2.76, r: .06}).sphere(.08, 0xffd24a, {x: .35, y: 1.4, z: 2.96, seg: 8}); for (const [y, zz] of [[4, 2.25], [6.4, 1.98]]) b.box(.8, 1.1, .2, 0xb8693a, {y, z: zz, r: .05}).box(.58, .86, .24, 0xaee4f5, {y, z: zz, r: 0}); b.cyl(.22, .22, 1.6, 0x8a4f28, {y: 9.1, z: 1.7, rx: Math.PI / 2, seg: 8}); b.pop();
      const sails = z.build(m => { m.sphere(.42, 0xffd24a, {seg: 12}); for (let i = 0; i < 4; i++) { const c = [0xe8586a, 0xf5c02f, 0x25b0a0, 0x8f68dc][i]; m.push({rz: i * Math.PI / 2 + .35}); m.box(.2, 5.6, .16, 0x9a5b30, {y: 2.9, r: 0}); m.box(1.35, 4.2, .06, c, {x: .75, y: 3.4, r: 0}); for (let p = 0; p < 5; p++) m.box(1.45, .08, .1, 0xfff3d6, {x: .72, y: 1.4 + p * 1, r: 0}); m.box(.08, 4.2, .1, 0xfff3d6, {x: 1.42, y: 3.4, r: 0}); m.pop(); } }); mill.add(sails);
      ground.solid({x: 0, z: 0, r: 2.95, y0: TOP - 1, y1: TOP + 11, sight: true});

      // ---- حروف خشبية ضخمة منحوتة: طبقات متلاصقة من لوح واحد
      const carved = (() => {
        const list = ['ض', 'ع', 'ك', 'ص'], S = 256, canvas = document.createElement('canvas'); canvas.width = S * 4; canvas.height = S; const c = canvas.getContext('2d'); c.textAlign = 'center'; c.lineJoin = 'round';
        c.textBaseline = 'alphabetic'; c.strokeStyle = c.fillStyle = '#ffffff'; c.lineWidth = S * .06;
        list.forEach((l, i) => { c.font = S + 'px Baloo'; const m = c.measureText(l), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, f = S * .9 / Math.max(w, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent); c.font = S * f + 'px Baloo'; const x = S * (i + .5) + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2 * f, y = S * .955 - m.actualBoundingBoxDescent * f; c.strokeText(l, x, y); c.fillText(l, x, y); });
        const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; const P = [], N = [], U = [], C = [], I = [], v = new T.Vector3(), up = new T.Vector3(0, 1, 0);
        return {add(i, x, y, zz, ry, s, front, side) { const a = Kit.rgb(front), d = Kit.rgb(side), n = 9; for (let k = 0; k < n; k++) for (const dir of k === n - 1 ? [1] : k ? [] : [-1]) push(k, dir); for (let k = 1; k < n - 1; k++) push(k, 1);
          function push(k, dir) { const o = P.length / 3, w = (k / (n - 1) - .5) * s * .2, col = k === n - 1 || dir < 0 ? a : d; for (const [px, py] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(px * s / 2, py * s / 2 + s / 2, w).applyAxisAngle(up, ry); P.push(v.x + x, v.y + y, v.z + zz); v.set(0, .3, dir).normalize().applyAxisAngle(up, ry); N.push(v.x, v.y, v.z); U.push((i + (px + 1) / 2) / 4, (py + 1) / 2); C.push(...col); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } },
          mesh() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new T.Mesh(g, new T.MeshLambertMaterial({map, vertexColors: true, alphaTest: .5, side: T.DoubleSide})); m.castShadow = true; return m; }};
      })();
      const letter = (n, a, r, s, front, side, turn = 0) => { const q = polar(a, r), y = z.y(q.x, q.z); carved.add(n, q.x, y + .2, q.z, a + turn, s, front, side); b.cyl(s * .42, s * .48, .5, 0xd9b98c, {x: q.x, y, z: q.z, seg: 12}); ground.solid({x: q.x, z: q.z, r: s * .42, y0: y - 1, y1: y + s * .8}); };
      letter(0, FALL - .42, 8.9, 3.6, 0xf0a34a, 0x9a5b30, .55); letter(1, A[1] + .34, 14.5, 2.9, 0xe8586a, 0x8e2f3d); letter(2, A[3] + .36, 10.6, 2.9, 0x25b0a0, 0x14665d); letter(3, A[5] + .4, 9.2, 2.6, 0x8f68dc, 0x4b3390);
      z.root.add(carved.mesh());

      // ---- الشلال وجسر البداية
      const streak = document.createElement('canvas'); streak.width = 128; streak.height = 256; { const c = streak.getContext('2d'); c.fillStyle = '#8fe0ee'; c.fillRect(0, 0, 128, 256); for (let i = 0; i < 60; i++) { c.fillStyle = ['#ffffff', '#c9f4ff', '#5cc4e0'][i % 3]; c.globalAlpha = .3 + (i % 5) * .12; const x = i * 47 % 128, y = i * 83 % 256, h = 40 + i * 31 % 90, w = 3 + i % 6; c.fillRect(x, y, w, h); c.fillRect(x, y - 256, w, h); } }
      const flow = new T.CanvasTexture(streak); flow.colorSpace = T.SRGBColorSpace; flow.wrapS = flow.wrapT = T.RepeatWrapping; flow.repeat.set(1, 2);
      const fallGeo = new T.PlaneGeometry(1, 1, 4, 16), fp = fallGeo.attributes.position; { const d = polar(FALL, 1), line = [[6.2, TOP + .1], [9.8, TOP + .12], [10.9, TOP - .1], [11.8, TOP - 1.4], [12.4, TOP - 3.6], [12.9, 3], [13.4, .4], [13.9, -.4]];
        for (let i = 0; i < fp.count; i++) { const u = fp.getX(i), t = (.5 - fp.getY(i)) * (line.length - 1), n = Math.min(line.length - 2, Math.floor(t)), [r0, y0] = line[n], [r1, y1] = line[n + 1], r = mix(r0, r1, t - n), w = (2.6 + t * .16) * u, bulge = (.25 - u * u) * 1.4 * smooth(1, 3, t); fp.setXYZ(i, d.x * (r + bulge) + d.z * w, mix(y0, y1, t - n), d.z * (r + bulge) - d.x * w); } }
      z.root.add(new T.Mesh(fallGeo, new T.MeshBasicMaterial({map: flow, side: T.DoubleSide})));
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const r = 6.4 + i * .9, d = polar(FALL, r), w = s * (1.75 + (i % 2) * .15); b.rock(.42 + (i % 3) * .1, 0xcdbfa8, {x: d.x + Math.cos(FALL) * w, y: TOP - .02, z: d.z - Math.sin(FALL) * w, ry: i, sy: .7}); }
      const bridge = polar(FALL, 27), by = 1.55; b.push({x: bridge.x, y: by, z: bridge.z, ry: FALL});
      for (let i = 0; i < 15; i++) { const x = (i - 7) * .56; b.box(.5, .16, 3.7, i % 2 ? 0xd99a5c : 0xc98a4f, {x, y: -.08, r: 0}); } for (const s of [-1, 1]) { b.box(8.4, .26, .22, 0x9a5b30, {y: -.26, z: s * 1.5, r: 0}); for (let i = 0; i < 5; i++) b.box(.2, 1.15, .2, 0xe8586a, {x: (i - 2) * 1.95, y: .45, z: s * 1.8, r: 0}).sphere(.15, 0xffd24a, {x: (i - 2) * 1.95, y: 1.1, z: s * 1.8, seg: 8}); b.box(7.9, .12, .12, 0xfff3d6, {y: .78, z: s * 1.8, r: 0}); }
      b.pop(); ground.solid({x: bridge.x, z: bridge.z, hw: 4.2, hd: 1.85, ry: FALL, y0: 1.2, y1: by, walk: true, surface: 'wood', sight: false});
      for (const s of [-1, 1]) { const q = polar(FALL, 27 + s * 1.8); ground.solid({x: q.x, z: q.z, hw: 4, hd: .1, ry: FALL, y0: 1.2, y1: by + 1, wall: true, sight: false}); }
      b.model('lily-large', {...polar(FALL + .03, 19), y: .02, s: 4}); b.model('waterlily-a', {...polar(FALL - .04, 22), y: .02, s: 5});

      // ---- درابزين الحافة والمصابيح والأشجار
      for (let s = .02; s < 5.98; s += .1) { const [a, r, h] = street(s), near = Math.abs(s - Math.round(s)) < .16; if (near) continue; const q = polar(a, r + 2.75), n = street(s + .1), p = polar(n[0], n[1] + 2.75); b.box(.16, .85, .16, 0xfff3d6, {x: q.x, y: h + .35, z: q.z, r: 0, shadow: false}); if (Math.abs(s + .1 - Math.round(s + .1)) >= .16) { const dx = p.x - q.x, dz = p.z - q.z, len = Math.hypot(dx, dz); b.box(.09, .1, len, 0xb8693a, {x: (q.x + p.x) / 2, y: (h + n[2]) / 2 + .62, z: (q.z + p.z) / 2, ry: Math.atan2(dx, dz), rx: -Math.atan2(n[2] - h, len), r: 0, shadow: false}); } }
      for (let s = .5; s < 6; s++) { const [a, r, h] = street(s), q = polar(a, r - 2.9); b.cyl(.07, .1, 2.7, 0x5b3a22, {x: q.x, y: h + 1.3, z: q.z, seg: 8}).box(.46, .56, .46, 0xffe08a, {x: q.x, y: h + 2.85, z: q.z, ry: a, r: .06}).cone(.44, .34, 0xe8586a, {x: q.x, y: h + 3.3, z: q.z, seg: 8}); ground.solid({x: q.x, z: q.z, r: .15, y0: h - 1, y1: h + 3, sight: false}); }
      const avoid = []; spots.forEach((q, i) => { avoid.push({...shopAt(i), r: 5.6}); for (const f of [-3.5, -7, -10.5, -14]) avoid.push({x: q.x + Math.sin(q.yaw) * f, z: q.z + Math.cos(q.yaw) * f, r: 4.6}); }); avoid.push({x: bridge.x, z: bridge.z, r: 6}, {...polar(FALL, 9), r: 3.6}, {...polar(FALL, 16), r: 5}, {...polar(START, 24), r: 3.2});
      for (const [a, r, w, h, wall, top] of [[A[0] - .3, 14.6, 3.6, 3, 0xfff0d6, 0xf08a3c], [A[2] + .02, 11.6, 3.4, 2.7, 0xffe0c4, 0x8f68dc], [A[1] - .28, 34, 3.6, 2.8, 0xfff0d6, 0xe8586a], [A[4] - .4, 28, 3.8, 3.2, 0xffe9c4, 0x25b0a0]]) { const q = polar(a, r); house(b, q.x, z.y(q.x, q.z) - .35, q.z, a, w, h, wall, top); ground.solid({x: q.x, z: q.z, hw: w / 2, hd: 1.6, ry: a, y1: z.y(q.x, q.z) + h + 1, sight: true}); avoid.push({x: q.x, z: q.z, r: 3.6}); }
      const props = [['barrel', .38], ['crate-a-big', .42], ['sack', .6], ['barrel', 1.62], ['sack', 1.38], ['wheelbarrow', 2.4], ['crate-a-big', 2.58], ['barrel', 3.4], ['crate-a-big', 3.6], ['sack', 4.38], ['barrel', 4.6], ['barrel', 5.4], ['crate-a-big', 5.6]];
      for (const [n, s] of props) { const [a, r, h] = street(s), q = polar(a, r - 3.5); z.put(n, q.x, q.z, {s: 4.4, ry: a + s * 3, solid: .42, tall: .9, shadow: false}); }
      z.scatter(['tree-1-a', 'tree-5-a', 'tree-5-a'], 15, {from: 9, to: 36, s: [1.1, 1.8], solid: .28, sway: .5, clear: 1.6, avoid});
      z.scatter(['bush-1-c', 'bush-3-a', 'rock-3-e'], 22, {shadow: false, from: 8, to: 36, s: [1.1, 1.9], clear: .7, avoid: avoid.slice(-8)});
      z.scatter(['flower-red-c', 'flower-yellow-c', 'flower-purple-a'], 36, {from: 7, to: 36, s: [2.8, 4.2], clear: .35, sway: .2});

      // ---- درجات القفز بجانب الشلال إلى الريشة
      const steps = [[.3, 21.2, 2.6], [.27, 18.4, 3.8], [.24, 16, 5], [.42, 14.9, 6.1], [.6, 14.2, 7.2]].map(([d, r, y]) => ({...polar(A0 + .37 + (d - .0) * .62, r), y}));
      steps.forEach((q, i) => { const ry = FALL + i * .3; b.box(2.3, .5, 2.3, SHOPS[i].roof, {x: q.x, y: q.y - .31, z: q.z, ry, r: .1}).box(2.12, .16, 2.12, 0xfff3d6, {x: q.x, y: q.y - .08, z: q.z, ry, r: .06, shadow: false}); ground.solid({x: q.x, z: q.z, hw: 1.15, hd: 1.15, ry, y0: q.y - .5, y1: q.y, surface: 'wood'}); const g = Math.max(-1, z.y(q.x, q.z)); b.box(.36, q.y - g, .36, 0x9a5b30, {x: q.x, y: (q.y + g) / 2 - .3, z: q.z, r: 0}); });
      z.quill = {x: steps[4].x, y: steps[4].y + .15, z: steps[4].z};
      { const q = i => { const [a, r] = street(i); return polar(a, r); }; z.letters = [q(.5), q(2.5), {...q(4.45), up: 1.7}]; }

      // ---- الحركة: أشرعة الطاحونة، الماء، دخان المتاجر المفتوحة
      let spin = .1, want = .1, count = 0, puffTimer = 0, foam = 0; const pool = polar(FALL, 13.8), chimneys = [[1.6, 6.9, -2.4], [0, 7, -1.7], null, null, null, [1.5, 7.5, -2.4], null];
      const eye = z.stage.camera.position;
      z.update((dt, t) => {
        for (let i = 0; i < 7; i++) { const s = shops[i], q = s.sign.position, a = s.sign.rotation.y; s.front.visible = (eye.x - q.x) * Math.sin(a) + (eye.z - q.z) * Math.cos(a) > -.4; }
        spin += (want - spin) * Math.min(1, dt); sails.rotation.z -= spin * dt; flow.offset.y = (flow.offset.y + dt * .55) % 1;
        if ((foam += dt) > .22) { foam = 0; if (Math.hypot(z.player.x - pool.x, z.player.z - pool.z) < 32) z.fx.puff('steam', pool.x, .2, pool.z, {n: 1, spread: 1.6, up: [.5, 1.2], a: .55}); }
        if ((puffTimer += dt) > .7) { puffTimer = 0; const i = Math.floor(t / .7) % 7; if (shops[i].open && chimneys[i] && Math.hypot(z.player.x - spots[i].x, z.player.z - spots[i].z) < 30) { const q = local(i, ...chimneys[i]); z.fx.puff('steam', q.x, q.y, q.z, {n: 1, size: [.4, .8]}); } }
      });
      const speed = n => { count = n; want = .12 + n * .13; };
      function restore(n) { shops.forEach((s, i) => setShop(i, i < n)); speed(n); spin = want; }

      return {
        restore,
        // أول وصول: لقطة قصيرة للتل والطاحونة، تنتهي فور تحرّك الطفل
        enter() { if (count || calm() || z.review) return; const e = polar(START + .12, 46); let left = 2.6; z.shot([e.x, 15, e.z], [0, 9.5, 0], {cut: true}); const stop = z.update(dt => { left -= dt; if (left > 0 && z.player.speed < .05) return; stop(); z.release(START + Math.PI / 2 - .55); }); },
        present(i, q, choices) {
          const tall = innerHeight > innerWidth, low = innerHeight < 500 ? 1.1 : 1, side = (i % 2 ? -1 : 1) * 3.8, stand = tall ? z.at(i, 0, 1.1) : z.at(i, side, 3.1), shop = shops[i];
          const slots = PLACES[i].map(([side, forward, top]) => ({...z.at(i, side * low, forward), y: H[i] + top + .86})); slots.forEach((s, n) => { const e = z.at(i, (1 - n) * 1.25, .9); s.stand = tall ? {x: e.x, z: e.z} : {x: stand.x, z: stand.z}; });
          const gap = () => local(i, shop.gap, 3.5, .3); let closed = false, solved = false; const live = () => z.alive && !closed, extra = [];
          const anim = (s, fn, ease) => z.tween(s, k => { if (!closed) fn(k); }, ease);
          return {
            slots, size: 1.55, style: 'plank', yaw: spots[i].yaw, pitch: [.2, .16, .22, .17, .2, .15, .2][i], stand, drop: gap(), near: 7,
            also: [local(i, -2.3, 4.25, .1), local(i, 2.3, 4.25, .1)],
            miss() { anim(.5, k => shop.sign.rotation.z = Math.sin(k * 16) * .05 * (1 - k), 'linear'); },
            async solve(j) {
              solved = true; const from = {...slots[j]}, to = gap(), rest = slots.filter((s, n) => n !== j), y0 = slots[(j + 1) % 3].y;
              // تطير القطعة إلى فراغ اللافتة
              z.effect('flap'); await anim(.75, k => { slots[j].x = mix(from.x, to.x, k); slots[j].z = mix(from.z, to.z, k); slots[j].y = mix(from.y, to.y, k) + Math.sin(k * Math.PI) * .5; rest.forEach(s => s.y = y0 - k * 1.6); }, 'inOut'); if (!live()) return;
              shop.draw(true); document.querySelectorAll('#options .option').forEach(o => o.classList.add('gone')); z.effect('plank');
              // مطرقة تثبّتها
              const hammer = z.build(m => { m.cyl(.06, .07, 1.1, 0xb8793f, {y: -.35, seg: 8}); m.box(.34, .34, .62, 0x6d7a88, {y: .2, r: .05}); m.box(.36, .36, .1, 0xffd24a, {y: .2, z: -.05, r: 0}); }); extra.push(hammer); z.root.add(pose(hammer, i, shop.gap + .1, 3.2, 1.1));
              for (let n = 0; n < 2; n++) { await anim(.17, k => { hammer.rotation.x = .9 - k * 1.2; }, 'in'); if (!live()) return; z.effect('hammer' + (n + 1)); const s = gap(); z.fx.puff('spark', s.x, s.y, s.z, {n: 7}); anim(.2, k => shop.sign.scale.setScalar(1 + Math.sin(k * Math.PI) * .06)); await anim(.17, k => { hammer.rotation.x = -.3 + k * 1.2; }); if (!live()) return; }
              Kit.dispose(hammer); extra.length = 0;
              // يُرفع المصراع وتظهر البضاعة والأنوار
              z.effect('shutter'); speed(i + 1); shop.goods.visible = true; await anim(.75, k => roll(i, k), 'inOut'); if (!live()) return;
              shop.open = 1; shine(i, true); z.effect('shopbell', {gain: .7}); const c = local(i, 0, 2, .8); z.fx.burst(c.x, c.y + 1.6, c.z, 26, .7);
              anim(.5, k => shop.goods.scale.set(1, .6 + k * .4, 1), 'pop'); await anim(.55, k => unfold(i, k), 'pop'); if (!live()) return; z.effect('cloth'); setShop(i, true);
            },
            close() { closed = true; extra.forEach(Kit.dispose); shop.sign.rotation.z = 0; if (solved) { setShop(i, true); speed(i + 1); } },
          };
        },
        async finish() {
          want = 3; const e = polar(START + .15, 47); z.shot([e.x, 25, e.z], [0, 9, 0], {k: 1.3}); z.effect('bell', {gain: .5});
          for (let i = 0; i < 7; i++) { await z.wait(.5); if (!z.alive) return; const q = local(i, 0, 5, 1); z.fx.burst(q.x, q.y, q.z, 14, .9); z.effect('pop', {variants: 3}); } await z.wait(.8); want = 1.6;
        },
        exit: (() => { const q = summit.at(-1); return {x: q[0], z: q[1]}; })(),
      };
    },
  };
  function house(b, x, y, z, ry, w, h, wall, roof) {
    const q = {r: 0, shadow: false}, a = 1.6; b.push({x, y, z, ry}); b.box(w, h, a * 2, wall, {y: h / 2, r: 0}).box(w + .1, .5, a * 2 + .1, 0xb8693a, {y: .3, ...q}).box(w - .1, a * 1.38, a * 1.38, wall, {y: h - .02, rx: Math.PI / 4, r: 0}); for (const s of [-1, 1]) b.box(w + .6, .22, a * 1.68, roof, {y: h + a * .48, z: s * a * .55, rx: s * Math.PI / 4, r: 0}); b.box(.6, 1.3, .6, 0xe9836a, {x: w * .28, y: h + a * .9, z: -.7, r: 0}).box(.76, .16, .76, 0xfff3d6, {x: w * .28, y: h + a * 1.3, z: -.7, r: 0});
    b.box(.95, 1.7, .12, 0x8a4f28, {y: 1.05, z: a + .02, ...q}).box(1.15, .12, .4, roof, {y: 2.02, z: a + .12, ...q}); for (const s of [-1, 1]) b.box(.8, .9, .1, 0xfff3d6, {x: s * w * .34, y: 1.65, z: a + .02, ...q}).box(.6, .7, .14, 0x9fdcf0, {x: s * w * .34, y: 1.65, z: a + .02, ...q}).box(.95, .18, .28, roof, {x: s * w * .34, y: 1.1, z: a + .1, ...q}); b.pop();
  }
  // بضاعة المتاجر: لا علاقة لها بالكلمة. السطح عند .88 والرف عند 1.74.
  const pot = (m, x, y, zz, c, s = 1) => m.sphere(.2 * s, c, {x, y: y + .18 * s, z: zz, seg: 10}).cyl(.13 * s, .1 * s, .14 * s, c, {x, y: y + .38 * s, z: zz, seg: 10}).torus(.12 * s, .03 * s, 0xfff3d6, {x, y: y + .45 * s, z: zz, rx: Math.PI / 2, seg: 10});
  const jar = (m, x, y, zz, c) => m.cyl(.15, .15, .34, c, {x, y: y + .17, z: zz, seg: 10}).cyl(.12, .14, .1, 0xfff3d6, {x, y: y + .39, z: zz, seg: 10});
  const lamp = (m, x, y, zz, c) => m.cyl(.03, .03, .3, 0x8a5a34, {x, y: y + .15, z: zz, seg: 6}).cone(.22, .3, c, {x, y: y + .38, z: zz, seg: 10}).cyl(.12, .14, .05, 0x8a5a34, {x, y: y + .02, z: zz, seg: 8});
  const wares = [
    m => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.box(.95 - i * .06, .13, .62, [0x3f8fe0, 0xffffff, 0xf08a3c, 0xf5c02f, 0xe8586a, 0x25b0a0][(i * 2 + s + 1) % 6], {x: s * .78, y: .95 + i * .135, z: -.65, ry: i * .22 - .3, r: 0}); [0xe8586a, 0xf5c02f, 0x25b0a0, 0x8f68dc, 0xf08a3c].forEach((c, i) => m.cyl(.15, .15, .5, c, {x: -1.1 + i * .55, y: 1.9, z: -1.2, rx: Math.PI / 2, seg: 10})); },
    m => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) m.cyl(.3 - i * .05, .32 - i * .05, .16, [0xf0a34a, 0xd9782d, 0xffd9a0][i], {x: s * .8, y: .96 + i * .15, z: -.6, seg: 14}); for (let i = 0; i < 6; i++) m.sphere(.17, i % 2 ? 0xd9782d : 0xf0b060, {x: -1.15 + i * .46, y: 1.83, z: -1.2, sx: 1.5, seg: 10});  },
    m => { [0xe8586a, 0x3f8fe0, 0xf5c02f, 0x8f68dc].forEach((c, i) => pot(m, -1 + i * .67, .88, -.6, c, 1.15)); [0xf08a3c, 0x25b0a0, 0xe86aa0, 0x63b347, 0x3f8fe0].forEach((c, i) => pot(m, -1.1 + i * .55, 1.72, -1.2, c, .85)); },
    m => { for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) m.box(.13, .42 + (k * 7 + i) % 3 * .05, .3, [0xe8586a, 0x3f8fe0, 0xf5c02f, 0x25b0a0, 0x8f68dc][(i + k * 2) % 5], {x: -1.25 + i * .7 + k * .145, y: 1.96, z: -1.2, r: 0}); for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) m.box(.6, .13, .44, [0xe8586a, 0x3f8fe0, 0xf5c02f, 0x25b0a0, 0x8f68dc][(i * 2 + k) % 5], {x: -.95 + i * .95, y: .95 + k * .14, z: -.6, ry: k * .25 - .2, r: 0}); },
    m => { for (let i = 0; i < 3; i++) m.cone(.3, .5, 0xffc22e, {x: -.95 + i * .95, y: 1.18, z: -.65, seg: 12}).cyl(.33, .33, .07, 0xe29a14, {x: -.95 + i * .95, y: .93, z: -.65, seg: 12}).sphere(.09, 0xffe08a, {x: -.95 + i * .95, y: 1.45, z: -.65, seg: 7}); for (let i = 0; i < 5; i++) m.model(i % 2 ? 'gem-large' : 'gem-medium', {x: -1.1 + i * .55, y: 1.74, z: -1.2, s: 1.1, tint: [0xffffff, 0xffc0d8, 0xc8ffd8][i % 3]}); },
    m => { [0x3f8fe0, 0xe8586a, 0x63b347, 0xf5c02f, 0x8f68dc].forEach((c, i) => { lamp(m, -1.1 + i * .55, .88, -.6, c); jar(m, -1.1 + i * .55, 1.74, -1.2, [0xf5a623, 0xffc94d][i % 2]); }); },
    m => { [0xe8586a, 0xf5c02f, 0x3f8fe0].forEach((c, i) => { m.sphere(.27, c, {x: -.9 + i * .9, y: 1.15, z: -.6, seg: 14}).torus(.27, .04, 0xffffff, {x: -.9 + i * .9, y: 1.15, z: -.6, rx: 1.2, seg: 14}); }); for (let i = 0; i < 6; i++) m.box(.3, .3, .3, [0xf08a3c, 0x25b0a0, 0x8f68dc, 0xe86aa0][i % 4], {x: -1.1 + i * .44, y: 1.9, z: -1.2, ry: i * .5, r: .04}); },
  ];
}
