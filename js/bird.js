// الطائر الصغير: شكله، وفيزياء طيرانه، وحلقات السماء.
// يلبس وشاح الدب نفسه، فيعرف الطفل أنه هو.
function createBird({scarf = 0} = {}) {
  const T = window.THREE, sun = 0xffc02e, deep = 0xf2762e, belly = 0xfff3d6, dark = 0x2c1a14, beak = 0xe9542c, gold = 0xe9702c;
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const part = (parent, draw, x = 0, y = 0, z = 0) => { const m = Kit.build(draw); m.position.set(x, y, z); parent.add(m); return m; };
  // الأصل في مركز الجسم، والمنقار نحو +z
  part(body, b => {
    b.sphere(.42, sun, {sx: .92, sy: .88, sz: 1.22, seg: 18}); b.sphere(.36, belly, {y: -.1, z: .1, sx: .86, sy: .8, sz: 1.12, seg: 14});
    b.sphere(.37, sun, {y: .3, z: .36, seg: 18}); b.sphere(.2, belly, {y: .2, z: .57, sx: 1.25, sy: .8, sz: .72, seg: 12});
    b.cone(.1, .27, beak, {y: .27, z: .8, rx: Math.PI / 2, seg: 10});
    for (const s of [-1, 1]) { b.sphere(.078, dark, {x: s * .19, y: .38, z: .65, sy: 1.2, sz: .6}); b.sphere(.028, 0xffffff, {x: s * .19 + .025, y: .42, z: .695}); b.sphere(.07, 0xff9c8c, {x: s * .28, y: .24, z: .58, sz: .5}); }
    for (const [x, h, a] of [[0, .3, -.5], [.05, .23, -.8], [-.05, .23, -.25]]) b.cone(.055, h, deep, {x, y: .7, z: .28, rx: a, seg: 7});
  });
  const tail = part(body, b => { for (const s of [-1, 0, 1]) b.sphere(.13, s ? deep : sun, {x: s * .11, z: -.27, sy: .2, sz: 2.3, ry: s * .3, seg: 10}); }, 0, .04, -.42);
  const legs = part(body, b => { for (const s of [-1, 1]) { b.cyl(.024, .024, .2, gold, {x: s * .14, y: -.1}); b.sphere(.07, gold, {x: s * .14, y: -.2, z: .05, sy: .35, sz: 1.5}); } }, 0, -.32, 0);
  const wings = [-1, 1].map(s => {
    const near = new T.Group(); near.position.set(s * .3, .12, .06); body.add(near);
    // جناح عريض: كتف، ثم ريش مروحي يتدرج إلى الطرف
    part(near, b => { b.sphere(.34, sun, {x: s * .25, sx: 1.1, sy: .24, sz: 1.05, seg: 14}); for (let i = 0; i < 3; i++) b.sphere(.17, i % 2 ? sun : deep, {x: s * (.08 + i * .19), y: -.02, z: -.32, sx: .72, sy: .2, sz: 1.55, seg: 9}); });
    const far = new T.Group(); far.position.set(s * .52, 0, 0); near.add(far);
    part(far, b => { b.sphere(.27, sun, {x: s * .14, z: .02, sx: 1.15, sy: .2, sz: .95, seg: 12}); for (let i = 0; i < 4; i++) b.sphere(.15, i % 2 ? sun : deep, {x: s * (.12 + i * .11), y: -.015, z: -.27 + i * .075, sx: .62, sy: .2, sz: 1.85, ry: -s * (.2 + i * .34), seg: 9}); });
    return {s, near, far};
  });
  let neck = null, ribbon = null, tint;
  function wear({scarf: next = 0} = {}) {
    if (next === tint) return; tint = next; const color = SCARVES[tint] ?? SCARVES[0]; for (const m of [neck, ribbon]) if (m) { m.geometry.dispose(); m.removeFromParent(); }
    neck = part(body, b => { b.torus(.31, .085, color, {y: .12, z: .27, rx: Math.PI / 2 - .62, seg: 18}); });
    ribbon = part(body, b => { b.box(.13, .03, .5, color, {z: -.25, r: .01}); for (const s of [-1, 1]) b.box(.065, .03, .15, color, {x: s * .034, z: -.55, ry: -s * .4, r: .01}); }, 0, .34, .1);
  }
  wear({scarf});
  const shadow = Kit.board(1.5, 1.5, (c, w) => { const g = c.createRadialGradient(w/2, w/2, w * .05, w/2, w/2, w/2); g.addColorStop(0, 'rgba(30,26,40,.6)'); g.addColorStop(.6, 'rgba(30,26,40,.34)'); g.addColorStop(1, 'rgba(30,26,40,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }, {density: 40});
  shadow.rotation.x = -Math.PI / 2; shadow.material.depthWrite = false; shadow.renderOrder = 1; root.add(shadow);
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  let phase = 0, open = 1, power = 1, bank = 0, pitch = 0, twirl = 0;
  return {
    root, body, wear, cheer() { twirl = 1; },
    // state: {speed 0..1.4, climb م/ث, turn راديان/ث, perched, floorY}. تعيد true عند كل خفقة قوية.
    update(dt, t, {speed = 0, climb = 0, turn = 0, perched = false, floorY = 0} = {}) {
      // يخفق عند الصعود والبدء والتحويم، وينزلق بجناحين مفرودين عند السرعة والنزول
      const glide = !perched && climb < .8 && speed > .55 && (climb < -1.2 || Math.sin(t * 1.5) > .05);
      power = damp(power, perched ? 0 : glide ? .1 : climb > 1 ? 1 : .72, 7, dt); open = damp(open, perched ? 0 : 1, 9, dt);
      const before = Math.sin(phase); phase += dt * (perched ? 0 : climb > 1 ? 19 : 14); const beat = Math.sin(phase);
      for (const w of wings) {
        w.near.rotation.z = w.s * (open * (.12 + beat * .95 * power) - (1 - open) * 1.15); w.near.rotation.y = w.s * ((1 - open) * 1.05 + (climb < -3 ? .45 : 0) * open);
        w.far.rotation.z = w.s * (open * (.06 + Math.sin(phase - .9) * .7 * power) - (1 - open) * .25); w.far.rotation.y = w.s * (1 - open) * .75;
      }
      bank = damp(bank, Math.max(-.85, Math.min(.85, -turn * .3)) * Math.min(1, speed * 1.4), 7, dt); pitch = damp(pitch, perched ? -.12 : Math.max(-.6, Math.min(.8, -climb * .075)) + speed * .1, 6, dt);
      twirl = Math.max(0, twirl - dt * 1.5); body.rotation.set(pitch, 0, bank + twirl * twirl * (3 - 2 * twirl) * Math.PI * 2);
      body.position.y = perched ? Math.max(0, Math.sin(t * 3.1)) * .03 : -beat * .07 * power;
      tail.rotation.set(-pitch * .3 + (perched ? .25 : .05) + Math.sin(t * 2.3) * .05, 0, bank * .35); legs.rotation.x = damp(legs.rotation.x, perched ? 0 : 1.35, 8, dt);
      ribbon.rotation.set(.3 - speed * .25 + Math.sin(t * 9) * .1 * (.4 + speed), Math.sin(t * 5.3) * .16 - turn * .1, 0);
      const gap = Math.max(0, root.position.y - floorY); shadow.position.y = .05 - gap; shadow.scale.setScalar(Math.max(.7, 1.15 - gap * .02)); shadow.material.opacity = Math.max(.5, 1 - gap * .03);
      return before < .95 && beat >= .95 && power > .5;
    },
  };
}

/* الطيران. الطائر يتجه دائمًا حيث ينظر: العصا تختار الاتجاه، فينعطف بميلان ويسرع.
   يعلو وحده فوق ما أمامه، ولا يسقط، ولا يعلق. */
function createFlyer(p) {
  const TOP = 11, RADIUS = .5, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const f = {speed: 0, turn: 0, climb: 0, perched: false, floorY: 0, edge: false, near: false};
  let sky = null;
  // سقوف البيوت أعلى من صناديق تصادمها، فتُقرأ من الرسم نفسه: أعلى نقطة في كل نصف متر فوق صندوق كبير.
  function survey(ground, cells) {
    const step = .5, n = Math.ceil(ground.size / step), half = ground.size / 2, base = new Float32Array(n * n).fill(-99), roof = new Float32Array(n * n).fill(-99); let peak = 6;
    const cell = v => Math.floor((v + half) / step);
    for (const o of ground.colliders) {
      const r = o.r ?? Math.hypot(o.hw, o.hd); if (o.y1 < 60) peak = Math.max(peak, o.y1); if ((o.r ?? Math.min(o.hw, o.hd)) < .8 || o.moving) continue;
      for (let j = Math.max(0, cell(o.z - r)); j <= Math.min(n - 1, cell(o.z + r)); j++) for (let i = Math.max(0, cell(o.x - r)); i <= Math.min(n - 1, cell(o.x + r)); i++)
        if (ground.inside(o, (i + .5) * step - half, (j + .5) * step - half, .1)) base[j * n + i] = Math.max(base[j * n + i], o.y1);
    }
    for (const mesh of cells.children) {
      const P = mesh.geometry.attributes.position.array, S = mesh.geometry.attributes.sway.array, I = mesh.geometry.index.array;
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t], b = I[t + 1], c = I[t + 2]; if (S[a] + S[b] + S[c] > 0) continue;
        const ax = P[a*3], ay = P[a*3+1], az = P[a*3+2], ux = P[b*3] - ax, uy = P[b*3+1] - ay, uz = P[b*3+2] - az, vx = P[c*3] - ax, vy = P[c*3+1] - ay, vz = P[c*3+2] - az;
        if (Math.max(ay, ay + uy, ay + vy) < 1) continue; const m = Math.min(16, Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uz), Math.hypot(vx, vz), Math.hypot(ux - vx, uz - vz)) / step)));
        for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m, v = j / m, gx = cell(ax + ux * u + vx * v), gz = cell(az + uz * u + vz * v); if (gx < 0 || gz < 0 || gx >= n || gz >= n) continue;
          const k = gz * n + gx, y = ay + uy * u + vy * v; if (base[k] > -99 && y > base[k] && y < base[k] + 6 && y > roof[k]) roof[k] = y; }
      }
    }
    for (const y of roof) peak = Math.max(peak, y);
    sky = {ceiling: Math.min(44, peak + 9), roofAt(x, z) { const i = cell(x), j = cell(z); return i < 0 || j < 0 || i >= n || j >= n ? -99 : roof[j * n + i]; }, baseAt(x, z) { const i = cell(x), j = cell(z); return i < 0 || j < 0 || i >= n || j >= n ? -99 : base[j * n + i]; }};
  }
  // قمة ما يسد الارتفاع y عند (x, z)، أو الأرض أو الماء.
  function top(ground, x, z, y, pad = RADIUS) {
    let h = Math.max(ground.height(x, z), WATER + .1);
    for (const o of ground.colliders) if (o.on && o.y1 > h && o.y0 < y + .4 && ground.inside(o, x, z, pad)) h = o.y1;
    const roof = sky.roofAt(x, z); if (roof > h && y > sky.baseAt(x, z) - .8) h = roof;
    return h;
  }
  // سطح يقف عليه تحت الارتفاع y
  function under(ground, x, z, y) {
    let h = Math.max(ground.height(x, z), WATER + .1); for (const o of ground.colliders) if (o.on && o.y1 > h && o.y1 <= y + .6 && ground.inside(o, x, z, .1)) h = o.y1;
    const roof = sky.roofAt(x, z); return roof > h && roof <= y + .9 ? roof : h;
  }
  function start(heading) { Object.assign(f, {speed: .3, turn: 0, climb: 5.5, perched: false}); p.heading = heading; p.body = null; p.air = true; }
  // wish: {x, z} طوله 0..1 أو null. lift: 1 صعود، -1 نزول.
  function step(dt, ground, wish, lift) {
    const want = wish ? Math.min(1, Math.hypot(wish.x, wish.z)) : 0, diff = want > .05 ? wrap(Math.atan2(wish.x, wish.z) - p.heading) : 0, quick = 2.9 + 2.6 * Math.max(0, 1 - f.speed);
    f.turn = damp(f.turn, Math.max(-quick, Math.min(quick, diff * 4.5)), 9, dt); p.heading = wrap(p.heading + f.turn * dt);
    // الغطس يزيد السرعة، والصعود ينقصها قليلًا، والانعطاف الحاد يبطئ
    let aim = want * (1 - Math.min(.55, Math.abs(diff) * .28)) * (1 + Math.max(-.2, Math.min(.35, -f.climb * .045)));
    const dx = Math.sin(p.heading), dz = Math.cos(p.heading); let rise = lift > 0 ? 8 : lift < 0 ? -8.5 : 0;
    const here = top(ground, p.x, p.z, p.y, .3), low = under(ground, p.x, p.z, p.y); f.floorY = low; f.near = false;
    if (lift >= 0 && f.speed > .12) { rise = Math.max(rise, (low + 1.15 - p.y) * 5); if (rise > 0 && !lift && p.y > low + 1.1) rise = 0; }
    if (f.speed > .08 || want > .1) for (const d of [.9, 1.9, 3.2, 4.8]) { // يرى العقبة فيعلو قبلها
      const h = top(ground, p.x + dx * d, p.z + dz * d, p.y); if (h < p.y - .55) continue; const need = h + 1 - p.y;
      if (need < 16) { rise = Math.max(rise, Math.min(12, 3.5 + need * 2.4)); aim *= Math.max(.22, Math.min(1, d / (need * .9 + .6))); f.near = true; } break;
    }
    const left = sky.ceiling - p.y; if (rise > 0) rise *= Math.max(0, Math.min(1, left / 3));
    f.speed = damp(f.speed, aim, aim > f.speed ? 2.6 : f.near ? 7 : 1.9, dt); f.climb = damp(f.climb, rise, rise * f.climb < 0 ? 8 : 5, dt);
    let nx = p.x + dx * f.speed * TOP * dt, nz = p.z + dz * f.speed * TOP * dt; p.y += f.climb * dt;
    const clear = (x, z) => top(ground, x, z, p.y) <= p.y + .12 || here > p.y + .12; // إن كان داخل جسم فليخرج
    if (!clear(nx, nz)) { if (clear(nx, p.z)) nz = p.z; else if (clear(p.x, nz)) nx = p.x; else { nx = p.x; nz = p.z; f.speed *= Math.exp(-9 * dt); } }
    p.x = nx; p.z = nz; if (here > p.y + .12) p.y += Math.min(here - p.y, 9 * dt);
    // حافة العالم: يعود برفق
    const far = Math.hypot(p.x, p.z), limit = ground.size / 2 + 9; f.edge = far > limit - 5; if (far > limit) { const k = 1 - Math.exp(-6 * dt), q = 1 + (limit / far - 1) * k; p.x *= q; p.z *= q; }
    const ground2 = under(ground, p.x, p.z, p.y) + (WATER + .1 >= ground.height(p.x, p.z) ? .75 : .5); f.floorY = ground2 - .5;
    if (p.y < ground2) { p.y = damp(p.y, ground2, 20, dt); if (f.climb < 0) f.climb = 0; }
    f.perched = p.y < ground2 + .06 && f.speed < .1 && want < .1 && lift <= 0 && ground.height(p.x, p.z) > WATER;
    p.vx = dx * f.speed * TOP; p.vz = dz * f.speed * TOP; p.vy = 0; p.speed = f.speed; p.floorY = f.floorY;
  }
  return {state: f, survey, step, start, top, get ceiling() { return sky?.ceiling || 20; }, clear() { sky = null; }, get ready() { return !!sky; }};
}

// ست حلقات ذهبية حول الجزيرة يعبرها الطائر. للمتعة فقط، ولا تُحفظ.
function createRings(z, flyer) {
  const T = window.THREE, n = 6, radius = z.ground.size * .3, spots = [], one = new T.Object3D(), shape = new T.TorusGeometry(1.5, .13, 7, 28);
  const mesh = new T.InstancedMesh(shape, new T.MeshBasicMaterial({color: 0xffd23c}), n); mesh.frustumCulled = false; mesh.userData.own = true; z.root.add(mesh);
  for (let i = 0; i < n; i++) {
    const a = (i + .5) / n * Math.PI * 2, x = Math.sin(a) * radius, zz = Math.cos(a) * radius; let h = 0;
    for (let k = 0; k < 9; k++) h = Math.max(h, flyer.top(z.ground, x + (k % 3 - 1) * 1.8, zz + (Math.floor(k / 3) - 1) * 1.8, 40)); spots.push({x, y: h + 3 + (i % 3) * 1.3, z: zz, a: a + Math.PI / 2, got: 0});
  }
  return {
    mesh, spots, total: n, get left() { return spots.filter(s => !s.got).length; },
    update(dt, t) { spots.forEach((s, i) => { if (s.got) s.got += dt; one.position.set(s.x, s.y + Math.sin(t * 1.4 + i) * .18, s.z); one.rotation.set(0, s.a, 0); one.scale.setScalar(s.got ? Math.max(.001, s.got < .4 ? 1 + s.got * 2 : 0) : 1 + Math.sin(t * 3 + i) * .04); one.updateMatrix(); mesh.setMatrixAt(i, one.matrix); }); mesh.instanceMatrix.needsUpdate = true; },
    pass(x, y, zz) { const s = spots.find(s => !s.got && Math.hypot(s.x - x, s.y - y, s.z - zz) < 1.9); if (s) s.got = .001; return s; },
    reset() { spots.forEach(s => s.got = 0); },
  };
}
