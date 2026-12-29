/* المغامرة ثلاثية الأبعاد: الحلقة، والتحكم، وعرض الأنشطة داخل العالم، والتنقل بين المناطق.
   كل منطقة ملف في js/zones وتسجّل نفسها في Zones[رقم]؛ عقد المنطقة موصوف في js/zones/README.md */
const Zones = [];
const TRAIL_WORDS = ['شمس','بيت','توت','جمل','ورد','نمر','باب','صقر','رمل'];
function createPlay({quality, onAward, onHome}) {
  const host = $('#scene'), stage = createStage(host, quality), {T, rig} = stage;
  const walker = createWalker(), p = walker.p, bear = createBear(save.data.wear);
  stage.scene.add(bear.root);
  const bird = createBird(save.data.wear), flyer = createFlyer(p), lift = {up: false, down: false, tap: 0}; bird.root.visible = false; stage.scene.add(bird.root);
  let rings = null, pilot = null, beatAt = 0, gustAt = 0;
  const hud = {goal: $('#goal'), panel: $('#task'), options: $('#options'), actions: $('#actions'), act: $('#act'), letters: $('#letters'), pages: $('#pages'), stick: $('#stick'), jump: $('#jump'), fade: $('#fade'), leave: $('#leave'), skip: $('#skip')};
  let zone = null, z = null, now = 0, running = false, handle = 0, last = 0, mode = 'free', active = null, disposed = false;
  let auto = null, idle = 0, mount = null, review = -1, token = 0, footprints, marker, near = null, frameMs = 16;
  const keys = new Set(), stick = {x: 0, y: 0};
  const lerpAngle = a => Math.atan2(Math.sin(a), Math.cos(a)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const currentTask = () => Engine.tasks[review >= 0 ? review : save.data.done];

  // ---------- سياق المنطقة: كل ما تحتاجه المنطقة لتبني عالمها
  function context(index, spec) {
    const ground = createGround(spec.ground, quality), root = new T.Group(), statics = new Kit.Builder(), updates = new Set(), tweens = new Set(), spots = spec.spots || [];
    root.add(ground.mesh); let seed = index * 97 + 31, alive = true;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const c = {
      T, index, ground, root, statics, spots, quality, random, bear, player: p, stage, sound, interactions: [], letters: [], quill: null,
      get alive() { return alive; }, get review() { return review >= 0; }, get now() { return now; },
      y: (x, zz) => ground.height(x, zz),
      rand: (a, b) => a + random() * (b - a),
      solid: ground.solid,
      update(fn) { updates.add(fn); return () => updates.delete(fn); },
      add(object, x = 0, y = 0, zz = 0, ry = 0) { object.position.set(x, y, zz); object.rotation.y = ry; root.add(object); return object; },
      group(x = 0, y = 0, zz = 0, ry = 0) { return c.add(new T.Group(), x, y, zz, ry); },
      build: (draw, options) => Kit.build(draw, options),
      // نموذج ثابت على الأرض. solid: نصف قطر أسطوانة تصادم.
      put(name, x, zz, o = {}) {
        const y = o.y ?? ground.height(x, zz) + (o.dy || 0);
        statics.model(name, {...o, x, y, z: zz});
        if (o.solid) ground.solid({x, z: zz, r: o.solid, y0: y - 1, y1: y + (o.tall || 3), sight: o.sight ?? false});
      },
      /* ينثر نماذج خارج الطرق. names: قائمة، count، {s:[min,max], from, to (نصف القطر), solid, sway, clear: أبعد عن الطريق} */
      scatter(names, count, {s = [1, 1.5], from = 0, to = ground.size / 2 - 4, solid = 0, tall = 4, sway = 0, clear = 1.6, low = .55, avoid = [], ...o} = {}) {
        if (quality < 2) count = Math.ceil(count * .8);
        for (let i = 0, tries = 0; i < count && tries < count * 14; tries++) {
          const a = random() * 6.283, r = from + (to - from) * Math.sqrt(random()), x = Math.sin(a) * r, zz = Math.cos(a) * r, y = ground.height(x, zz);
          if (y < low || ground.slope(x, zz) > .8 || onPath(x, zz) < clear || [...spots, ...avoid].some(q => Math.hypot(q.x - x, q.z - zz) < (q.r || 3.6))) continue;
          if (solid && ground.colliders.some(k => Math.hypot(k.x - x, k.z - zz) < (k.r ?? Math.max(k.hw, k.hd)) + solid + .9)) continue;
          const size = s[0] + random() * (s[1] - s[0]);
          c.put(names[i % names.length], x, zz, {shadow: !/flower|mushroom|water/.test(names[i % names.length]), ...o, s: size, ry: random() * 6.283, sway: sway / size, solid: solid ? solid * size : 0, tall, dy: -.05}); i++;
        }
      },
      // منصة قفز يمكن الوقوف عليها. y = ارتفاع سطحها.
      platform(x, y, zz, w = 2.4, d = 2.4, {color = 0xe0a45c, top = 0xfff3d6, ry = 0, thick = .5, surface = 'wood'} = {}) {
        statics.box(w, thick, d, color, {x, y: y - thick / 2 - .06, z: zz, ry, r: .12}); statics.box(w - .16, .16, d - .16, top, {x, y: y - .08, z: zz, ry, r: .07});
        return ground.solid({x, z: zz, hw: w / 2, hd: d / 2, ry, y0: y - thick, y1: y, surface});
      },
      /* إحداثيات بالنسبة لبقعة النشاط: side موجب يمين الشاشة، forward إلى الأمام نحو الخيارات، up فوق الأرض (أو y مطلق مع abs) */
      at(i, side = 0, forward = 0, up = 0) {
        const q = typeof i === 'number' ? spots[i] : i, sx = Math.sin(q.yaw), sz = Math.cos(q.yaw), x = q.x + sx * forward - sz * side, zz = q.z + sz * forward + sx * side;
        return {x, y: ground.floor(x, zz, 50).y + up, z: zz, yaw: q.yaw};
      },
      // صف من n خيارات، الأول من اليمين. يعيد مواضع مع موقف للدب أمام كل خيار.
      row(i, n, {gap = 1.8, forward = 3.4, up = 1.2, stand = 1.5, arc = 0} = {}) {
        return Array.from({length: n}, (_, k) => { const side = ((n - 1) / 2 - k) * gap, f = forward - Math.abs(side) * arc, q = c.at(i, side, f, up), s = c.at(i, side, f - stand); return {...q, stand: {x: s.x, z: s.z}}; });
      },
      // حركة زمنية: fn تأخذ 0..1 بعد التنعيم. تعيد وعدًا، وتكتمل فورًا إن غادر اللاعب.
      tween(seconds, fn, ease = 'out') {
        if (calm()) seconds *= .5;
        return new Promise(resolve => { const tw = {t: 0, end: Math.max(.01, seconds), fn, ease, resolve}; tweens.add(tw); fn(ease === 'pop' ? 0 : 0); });
      },
      wait: seconds => c.tween(seconds, () => {}),
      // ظهور جسم بقفزة لطيفة من حجم صفر إلى حجمه.
      pop(object, seconds = .6, scale = 1) { object.visible = true; return c.tween(seconds, k => object.scale.setScalar(Math.max(.001, k * scale)), 'pop'); },
      fx: {puff: stage.puff, burst: stage.burst},
      effect: (name, o) => sound.effect(name, o),
      interact(o) { c.interactions.push(o); return o; },   // {x,z,r,label,run, when()}
      // يحمل الدب على جسم متحرك (قطار، سفينة) حتى تُستدعى drop.
      carry(object, offset = {x: 0, y: 0, z: 0}, {sit = true} = {}) { mount = {object, offset, sit}; auto = null; mode = 'carried'; },
      drop(x, zz) { mount = null; if (mode === 'carried') mode = 'free'; walker.place(x, ground.floor(x, zz, 50).y, zz); },
      shot: (pos, look, o) => { stage.shot(pos, look, o); }, release: yaw => { if (!active) stage.release(yaw); },
      runUpdates(dt) {
        for (const tw of [...tweens]) { tw.t += dt; const k = Math.min(1, tw.t / tw.end); tw.fn(eases[tw.ease](k)); if (k >= 1) { tweens.delete(tw); tw.resolve(); } }
        for (const fn of updates) fn(dt, now);
      },
      end() { alive = false; for (const tw of tweens) { tw.fn(1); tw.resolve(); } tweens.clear(); updates.clear(); Kit.dispose(root); },
    };
    const paths = spec.ground.paths || [], flats = spec.ground.flats || [];
    function onPath(x, zz) {
      let best = 99;
      for (const f of flats) best = Math.min(best, Math.hypot(x - f.x, zz - f.z) - f.r);
      for (const path of paths) for (let i = 1; i < path.points.length; i++) { const [ax, az] = path.points[i - 1], [bx, bz] = path.points[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (zz - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - ax - dx * t, zz - az - dz * t) - (path.width || 3) / 2); }
      return best;
    }
    c.onPath = onPath;
    return c;
  }
  const eases = {linear: k => k, out: k => 1 - (1 - k) ** 3, in: k => k * k, inOut: k => k * k * (3 - 2 * k), pop: k => k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2, bounce: k => { const n = 7.56; if (k < 1 / 2.75) return n * k * k; if (k < 2 / 2.75) return n * (k -= 1.5 / 2.75) * k + .75; if (k < 2.5 / 2.75) return n * (k -= 2.25 / 2.75) * k + .9375; return n * (k -= 2.625 / 2.75) * k + .984; }};

  // ---------- الدخول إلى منطقة أو إلى الساحة (HUB)
  const HUB = 9;
  async function enter(index, {arrive = false, fade = true, form} = {}) {
    const mine = ++token; const spec = Zones[index];
    if (fade) await curtain(true, spec.title);
    if (mine !== token || disposed) return;
    const flying = form === undefined ? mode === 'bird' : form === 'bird';
    leaveTask(); shape(false); pilot = rings = null; flyer.clear(); z?.end(); hud.letters.hidden = true; review = -1; mount = null; auto = null; near = null; mode = 'free';
    Kit.time.value = now; z = context(index, spec); zone = spec.build(z) || {}; zone.spec = spec;
    const cells = z.statics.cells(); cells.name = 'statics'; z.root.add(cells); stage.scene.add(z.root); stage.theme(spec.theme || {}, z.ground);
    const start = zone.start || spec.start || {x: 0, z: 0, yaw: 0};
    const solved = index === HUB ? save.data.done : Math.max(0, Math.min(Engine.firstOf(index + 1), save.data.done) - Engine.firstOf(index));
    zone.restore?.(solved);
    const next = index !== HUB && !finished() ? z.spots[solved] : null;
    // عند الاستئناف منتصف المنطقة يبدأ الدب قرب مهمته.
    const from = next && solved > 0 ? {...z.at(solved, 0, -2.6), yaw: next.yaw} : start;
    const sy = z.ground.floor(from.x, from.z, 60).y;
    walker.place(from.x, sy, from.z, from.yaw); bear.root.position.set(from.x, sy, from.z);
    rig.yaw = from.yaw + Math.PI; rig.pitch = .36; rig.cut = true; rig.near = 8; stage.release(rig.yaw); rig.offX = rig.offY = 0;
    makeMarker(); makeTreasures(index); if (flying) { p.y += 5; toBird(true); } refresh();
    if (!running) run();
    preloadNext(); idle = arrive ? 9 : 0;
    try { stage.renderer.compile(stage.scene, stage.camera); } catch {}
    if (fade) await curtain(false);
    if (mode !== 'bird') zone.enter?.();
  }
  const finished = () => z && z.index !== HUB && save.data.done >= Engine.firstOf(z.index + 1);
  async function curtain(on, title = '') {
    if (on) { hud.fade.innerHTML = '<div class="leafs"><i></i><i></i><i></i></div><b></b>'; hud.fade.querySelector('b').textContent = title; hud.fade.hidden = false; void hud.fade.offsetWidth; hud.fade.className = 'on'; sound.effect('page1'); await pause(620); }
    else { hud.fade.className = 'off'; await pause(520); hud.fade.hidden = true; }
  }
  const pause = ms => new Promise(r => setTimeout(r, calm() ? ms / 2 : ms));

  // ---------- علامة المهمة وآثار الأقدام
  function makeMarker() {
    marker = z.group(); const star = Kit.build(b => b.star(.42, 0xffcf2e, {depth: .16}), {shine: false}); star.name = 'star';
    const page = Kit.build(b => { b.box(.95, 1.2, .05, 0xfffaf0, {r: .02}); for (let i = 0; i < 3; i++) b.box(.6, .05, .06, 0xd9c9a8, {y: -.28 - i * .13, r: 0}); }); page.name = 'page'; page.position.z = -.12;
    const spin = new T.Group(); spin.name = 'spin'; spin.add(star, page); star.position.set(0, .18, .06); marker.add(spin);
    const ring = Kit.board(2.6, 2.6, (c, w) => { const g = c.createRadialGradient(w/2, w/2, w * .2, w/2, w/2, w/2); g.addColorStop(0, 'rgba(255,240,160,0)'); g.addColorStop(.72, 'rgba(255,226,110,.85)'); g.addColorStop(.86, 'rgba(255,255,240,.9)'); g.addColorStop(1, 'rgba(255,220,90,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }, {density: 50});
    ring.rotation.x = -Math.PI / 2; ring.position.y = .07; ring.name = 'ring'; ring.material.depthWrite = false; marker.add(ring);
    footprints = []; const print = side => Kit.board(.34, .5, (c, w, h) => { c.fillStyle = '#fff2a6'; c.strokeStyle = '#f0a516'; c.lineWidth = 3; c.beginPath(); c.ellipse(w * .5, h * .64, w * .3, h * .26, 0, 0, 7); c.fill(); c.stroke(); for (let i = -1; i < 2; i++) { c.beginPath(); c.arc(w * (.5 + i * .27), h * (.26 - (i ? 0 : .06)), w * .12, 0, 7); c.fill(); c.stroke(); } }, {density: 90});
    for (let i = 0; i < 16; i++) { const m = print(i % 2); m.visible = false; m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.material.depthWrite = false; z.root.add(m); footprints.push(m); }
    placeMarker();
  }
  function goal() {
    if (!z) return null;
    if (z.index === HUB) return zone.goal?.() || null;
    if (review >= 0) return z.spots[Engine.tasks[review].index];
    if (finished()) return zone.exit || null;
    return z.spots[save.data.done - Engine.firstOf(z.index)] || null;
  }
  function placeMarker() { const g = goal(); marker.visible = !!g && roaming(); if (g) marker.position.set(g.x, z.ground.floor(g.x, g.z, 60).y, g.z); footprints.forEach(f => f.visible = false); trail.points = null; }
  const trail = {points: null, t: 0};
  function showTrail() {
    const g = goal(); if (!g || calm() && trail.points) return;
    const path = z.ground.route(p.x, p.z, g.x, g.z); if (!path) return;
    const pts = []; let a = {x: p.x, z: p.z}, carry = 1.1;
    for (const b of path) { const d = Math.hypot(b.x - a.x, b.z - a.z), dir = Math.atan2(b.x - a.x, b.z - a.z); for (let s = carry; s < d && pts.length < 16; s += .85) pts.push({x: a.x + (b.x - a.x) * s / d, z: a.z + (b.z - a.z) * s / d, dir}); carry = .4; a = b; }
    trail.points = pts; trail.t = 0;
    footprints.forEach((f, i) => { const q = pts[i]; f.visible = !!q; if (!q) return; const s = i % 2 ? .17 : -.17, x = q.x + Math.cos(q.dir) * s, zz = q.z - Math.sin(q.dir) * s; f.position.set(x, z.ground.floor(x, zz, p.y + 3).y + .06, zz); f.rotation.y = q.dir + Math.PI; });
  }

  // ---------- الحروف الذهبية والريشة المخفية
  let treasures = [];
  function makeTreasures(index) {
    treasures = []; const word = TRAIL_WORDS[index];
    if (word) (zone.letters || z.letters).slice(0, 3).forEach((q, i) => {
      const l = [...word][i], done = save.data.words.includes(index) || (save.data.letters[index] || [])[i];
      if (done) return;
      const o = z.group(q.x, (q.y ?? z.ground.floor(q.x, q.z, 60).y) + (q.up ?? 1), q.z); o.add(Kit.build(b => { b.cyl(.5, .5, .14, 0xffc22e, {rx: Math.PI / 2, seg: 24}); b.torus(.5, .06, 0xfff0a8); }));
      for (const s of [1, -1]) { const f = Kit.board(.86, .86, (c, w, h) => Kit.write(c, l, w, h, {font: 'Baloo', size: h * .8, color: '#7a3d08', y: .72})); f.position.z = s * .085; f.rotation.y = s > 0 ? 0 : Math.PI; o.add(f); }
      treasures.push({o, x: q.x, z: q.z, y: o.position.y, i, letter: true});
    });
    const q = zone.quill || z.quill;
    if (q && index !== HUB && !save.data.quills.includes(index)) {
      const o = z.group(q.x, (q.y ?? z.ground.floor(q.x, q.z, 60).y) + 1, q.z);
      o.add(Kit.build(b => { b.push({rz: -.5}); for (let i = 0; i < 9; i++) b.sphere(.17 - Math.abs(i - 5) * .018, i > 6 ? 0xffd45a : 0x4fc3e8, {y: i * .13 - .2, sx: 1.25, sz: .22, seg: 10}); b.cyl(.025, .012, 1.5, 0xfff6e0, {y: .1}); b.cone(.04, .16, 0x3a2a1c, {y: -.7, rx: Math.PI}); b.pop(); }));
      treasures.push({o, x: q.x, z: q.z, y: o.position.y, quill: true});
    }
  }
  function collect(item) {
    treasures.splice(treasures.indexOf(item), 1); stage.puff('spark', item.x, item.y, item.z, {n: 22}); Kit.dispose(item.o);
    if (item.quill) { save.write({quills: [...save.data.quills, z.index]}); sound.effect('quill'); stage.burst(item.x, item.y, item.z, 26); bear.cheer(1.2); bird.cheer(); banner('وجدتَ الريشة المخفية! 🪶'.replace(' 🪶', '')); return; }
    sound.effect('letter'); const got = {...save.data.letters}, list = [...(got[z.index] || [])]; list[item.i] = true; got[z.index] = list; save.write({letters: got});
    const word = TRAIL_WORDS[z.index], full = [0, 1, 2].every(i => list[i]);
    hud.letters.textContent = full ? word : [...word].map((l, i) => list[i] ? l : 'ـ').join(' '); hud.letters.hidden = false; clearTimeout(collect.timer); collect.timer = setTimeout(() => hud.letters.hidden = true, 5200);
    if (full && !save.data.words.includes(z.index)) { save.write({words: [...save.data.words, z.index]}); const i = save.data.words.length, scarf = i % 2; sound.effect('burst'); bear.cheer(1.4); const wear = {...save.data.wear, ...(scarf ? {scarf: Math.min(SCARVES.length - 1, (i + 1) / 2)} : {sticker: Math.min(STICKERS.length - 1, i / 2)})}; save.write({wear}); bear.wear(wear); bird.wear(wear); banner(scarf ? 'لون جديد للوشاح!' : 'ملصق جديد للحقيبة!'); }
  }
  let bannerTimer; function banner(text) { const el = $('#banner'); el.textContent = text; el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; clearTimeout(bannerTimer); bannerTimer = setTimeout(() => el.hidden = true, 3400); }

  // ---------- الأنشطة داخل العالم
  const clips = q => [...q.audio, ...(q.retry || []), ...(q.reply || []), ...(q.sequence || [])];
  function preloadNext() { const t = currentTask(); if (t) sound.preload(...clips(t.q)); const u = Engine.tasks[(t?.n ?? 73) + 1]; if (u) sound.preload(...u.q.audio); }
  function begin() {
    const task = currentTask(); if (!task || task.stage !== z.index || active) return;
    if (review >= 0) zone.restore?.(task.index);
    const attempt = Engine.attempt(task), q = task.q, view = zone.present(task.index, q, attempt.choices);
    auto = null; mode = 'task'; marker.visible = false; footprints.forEach(f => f.visible = false); near = null;
    active = {task, attempt, view, wasReview: review >= 0, sel: -1, stand: view.stand, buttons: [], solved: false, busy: false, trace: null};
    drawPanel(q, task); hud.options.replaceChildren(); hud.actions.replaceChildren(); hud.actions.hidden = true;
    if (q.trace) startTrace(q.text, view.board, fraction => settle(attempt.submitTrace(fraction), 0));
    else attempt.choices.forEach((choice, j) => {
      const b = element('button', 'option ' + (view.style || ''), (q.pictures ? image(choice) : '<span>' + choice + '</span>')); b.dataset.choice = choice; b.type = 'button';
      b.onclick = () => { if (!b.dragged) pick(j); }; b.onfocus = () => { if (b.matches(':focus-visible')) select(j, false); };
      if (view.drop) draggable(b, j); hud.options.append(b); active.buttons.push(b);
    });
    document.body.classList.add('in-task'); refresh(); frameTask(); sound.play(...q.audio); active.replay = q.audio; preloadNext();
  }
  function drawPanel(q, task) {
    const text = q.trace ? '' : q.text.includes('…') ? q.text.split('…').map(s => '<span>' + s + '</span>').join('<i class="blank">؟</i>') : q.sequence ? '<span class="word">' + q.text + '</span><span class="slots">' + q.answer.map(() => '<i class="blank"></i>').join('') + '</span>' : q.text;
    hud.panel.innerHTML = '<div class="head"><button id="listen" type="button" aria-label="استمع">' + icon('volume') + '<span>استمع</span></button><h2>' + q.prompt + '</h2><span class="count">' + number(task.index + 1) + ' / ' + number(stations[task.stage].tasks.length) + '</span></div>' +
      (text || q.image ? '<div class="word">' + (q.image ? image(q.image) : '') + (text ? '<span class="text">' + text + '</span>' : '') + '</div>' : '') + '<div id="note" role="status"></div>';
    hud.panel.hidden = false; $('#listen').onclick = () => listen(...active.replay);
  }
  function listen(...names) { if (!sound.levels.voice) sound.setLevel('voice', 95); if (sound.muted) sound.mute(false); window.updateSound?.(); sound.play(...names); }
  function region() {
    const top = hud.panel.getBoundingClientRect().bottom + 14, low = rig.h < 500, side = rig.w < 700 ? 8 : Math.max(30, rig.w * .1);
    return {top, bottom: rig.h - (active?.q?.trace || active?.trace ? 92 : low ? 66 : rig.w < 700 ? 150 : 104), left: side, right: rig.w - side};
  }
  function frameTask() {
    const v = active.view, r = region(), pts = [];
    if (active.trace && v.board) { pts.push(...v.board.corners); }
    else { for (const s of v.slots || []) { const h = v.size || 1.3, half = h * (/long/.test(v.style) ? 1.02 : /wide/.test(v.style) ? .74 : .62), side = {x: -Math.cos(v.yaw) * half, z: Math.sin(v.yaw) * half}; for (const k of [-1, 1]) pts.push({x: s.x + side.x * k, y: s.y + h * .6 * k, z: s.z + side.z * k}); } pts.push(...(v.also || [])); const st = v.stand; if (st) pts.push({x: st.x, y: z.ground.floor(st.x, st.z, 60).y + .1, z: st.z}); }
    stage.frame({points: pts, yaw: v.yaw, pitch: v.pitch ?? .24, region: r, min: v.near ?? 5.5, max: v.far ?? 40});
  }
  function select(j, focus = true) { if (!active || active.solved) return; const n = active.buttons.length; if (!n) return; active.sel = (j + n) % n; active.buttons.forEach((b, i) => b.classList.toggle('sel', i === active.sel)); if (focus) active.buttons[active.sel].focus({preventScroll: true}); const s = active.view.slots[active.sel]; if (s?.stand) active.stand = s.stand; }
  function pick(j) {
    if (!active || active.solved || active.busy) return; const b = active.buttons[j]; if (!b || b.disabled) return;
    const s = active.view.slots[j]; if (s?.stand) active.stand = s.stand;
    settle(active.attempt.submit(active.attempt.choices[j]), j);
  }
  async function settle(result, j) {
    const me = active, b = me.buttons[j], q = me.task.q;
    if (result.status === 'locked' || result.status === 'short') return;
    if (result.status === 'wrong') {
      b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 700);
      $('#note').className = ''; $('#note').textContent = result.hint; frameLater(); bear.wrong(); sound.effect('wrong'); me.view.miss?.(j); sound.play(...result.audio); return;
    }
    if (q.sequence) { const slot = hud.panel.querySelectorAll('.slots .blank')[result.part - 1]; if (slot) { slot.textContent = q.answer[result.part - 1]; slot.classList.add('full'); } }
    if (b) { b.classList.add('correct'); b.disabled = true; }
    if (result.status === 'part') { sound.play(...result.audio); sound.effect('plank'); $('#note').textContent = ''; me.view.part?.(j, result.part); return; }
    me.solved = true; me.replay = result.audio;
    if (review < 0) save.complete(me.task);
    sound.play(...result.audio); bear.cheer(1.7); me.buttons.forEach((o, i) => { o.disabled = true; if (i !== j && !q.sequence) o.classList.add('gone'); });
    const blank = hud.panel.querySelector('.text > .blank'); if (blank) { const t = hud.panel.querySelector('.text'); t.innerHTML = '<span class="full">' + q.result + '</span>'; }
    const note = $('#note'); note.className = 'win'; note.innerHTML = 'أحسنت! <strong>' + q.result + '</strong>'; refresh(); frameLater();
    if (me.trace) { me.trace.locked = true; $('#pen').classList.add('done'); }
    showNext(me); const place = me.view.slots?.[j] || me.view.board?.corners[0]; if (place) stage.puff('spark', place.x, place.y, place.z, {n: 20});
    try { await me.view.solve?.(j); } catch (e) { console.error(e); }
  }
  const frameLater = () => requestAnimationFrame(() => active && frameTask());
  function showNext(me) {
    const {task} = me, last = task.index + 1 === stations[task.stage].tasks.length, next = element('button', 'green', '<span>' + (me.view.next?.label || (last ? 'استعد الصفحة' : 'التالي')) + '</span>' + icon('arrow')); next.id = 'next';
    next.onclick = () => advance(me); hud.actions.replaceChildren();
    if ([3, 4, 6].includes(task.stage)) { const w = element('button', '', 'أكتبها'); w.id = 'practice'; w.onclick = () => practice(me); hud.actions.append(w); }
    hud.actions.append(next); hud.actions.hidden = false; next.focus({preventScroll: true});
  }
  async function advance(me) {
    if (me !== active || me.leaving) return; me.leaving = true; const {task, view} = me, last = task.index + 1 === stations[task.stage].tasks.length;
    stopTrace(); hud.actions.hidden = true; hud.panel.hidden = true; hud.options.replaceChildren(); sound.effect('tap');
    const run = view.next?.run; leaveTask(); if (review >= 0) { review = last ? -1 : review + 1; if (review < 0) zone.restore?.(stations[task.stage].tasks.length); }
    placeMarker(); refresh(); preloadNext();
    if (last && save.data.done === Engine.firstOf(z.index + 1) && review < 0 && !me.wasReview) return finale();
    if (run) { await run(); if (z?.alive && mode === 'free') { stage.release(); goTo(); } } else goTo();
  }
  function leaveTask() {
    if (!active) return; const v = active.view; stopTrace(); active = null; v.close?.(); hud.options.replaceChildren(); hud.panel.hidden = true; hud.actions.hidden = true;
    document.body.classList.remove('in-task'); mode = 'free'; stage.release((v.yaw ?? p.heading) + Math.PI); away = 1.6;
  }
  let away = 0;
  function quit() { if (!active) return; const wasReview = review >= 0; sound.stop(); const solved = active.solved; leaveTask(); if (wasReview) { review = -1; zone.restore?.(stations[z.index].tasks.length); } else if (solved && finished()) return finale(); away = 4; placeMarker(); refresh(); }

  // ---------- الكتابة والتتبّع
  function startTrace(text, board, done, {practice = false} = {}) {
    const wrapEl = element('div'); wrapEl.id = 'pen'; const c = element('canvas'); c.width = 960; c.height = 330; c.setAttribute('aria-label', 'لوحة كتابة: ' + text); wrapEl.append(c); hud.options.append(wrapEl);
    const erase = element('button', '', 'امسح'), ok = element('button', 'green', 'تمّت الكتابة'); erase.id = 'erase'; ok.id = 'done'; ok.disabled = true;
    const trace = createTrace(c, text, {onProgress(f) { ok.disabled = f < Engine.threshold; const n = $('#note'); if (n && !trace?.locked) { n.className = ''; n.textContent = f < .01 ? 'مرّر القلم فوق الخط الرمادي' : f < Engine.threshold ? 'أكمل التتبّع • ' + number(Math.round(f * 100)) + '٪' : 'جميل! اضغط «تمّت الكتابة»'; } }});
    erase.onclick = () => { trace.reset(); ok.disabled = true; sound.effect('paper'); }; ok.onclick = () => done(trace.fraction);
    hud.actions.replaceChildren(erase, ok); hud.actions.hidden = false; active.trace = trace; active.practice = practice; $('#note').textContent = 'مرّر القلم فوق الخط الرمادي';
  }
  function stopTrace() { if (active?.trace) { active.trace.destroy?.(); active.trace = null; $('#pen')?.remove(); } }
  function practice(me) {
    const q = me.task.q, text = q.sequence ? q.text : q.answer; if (me !== active) return; me.replay = q.practice || ['write'];
    hud.panel.querySelector('h2').textContent = 'تتبّع الخطّ بإصبعك أو بالفأرة'; hud.panel.querySelector('div.word')?.remove(); hud.options.replaceChildren(); me.buttons = []; $('#note').className = '';
    sound.play(...me.replay); startTrace(text, null, f => { if (f < Engine.threshold || !me.trace) return; me.trace.locked = true; $('#pen').classList.add('done'); $('#note').className = 'win'; $('#note').textContent = 'أحسنت!'; sound.effect('letter'); bear.cheer(1.2); showNext(me); $('#practice')?.remove(); }, {practice: true});
  }
  function layoutOptions() {
    if (!active) return; const v = active.view;
    if ($('#pen')) { const el = $('#pen'); let w, x, y; if (active.practice || !v.board) { w = Math.min(rig.w - 20, 860, (rig.h - region().top - 90) * 2.8); x = rig.w / 2; y = (region().top + rig.h - 88) / 2; } else { const q = v.board.corners.map(c => stage.project(c.x, c.y, c.z)), xs = q.map(a => a.x), ys = q.map(a => a.y); w = Math.max(...xs) - Math.min(...xs); x = (Math.max(...xs) + Math.min(...xs)) / 2; y = (Math.max(...ys) + Math.min(...ys)) / 2; } el.style.width = w + 'px'; el.style.left = x + 'px'; el.style.top = y + 'px'; return; }
    if (!active.buttons.length || !v.slots) return;
    const q = v.slots.map(s => stage.project(s.x, s.y, s.z)), up = stage.project(v.slots[0].x, v.slots[0].y + (v.size || 1.3), v.slots[0].z); let size = Math.abs(up.y - q[0].y); let gap = 999;
    q.forEach((a, i) => q.forEach((b, k) => { if (k > i) gap = Math.min(gap, Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))); }));
    const wide = /long/.test(v.style) ? 1.9 : /wide/.test(v.style) ? 1.35 : 1; let across = 999; if (wide > 1) q.forEach((a, i) => q.forEach((b, k) => { if (k > i && Math.abs(a.y - b.y) < size) across = Math.min(across, (Math.abs(a.x - b.x) - 8) / wide); }));
    size = Math.max(56 / Math.min(wide, 1.15), Math.min(size, gap - 8, across, rig.h * .3, 190));
    active.buttons.forEach((b, i) => { b.style.visibility = q[i].front ? '' : 'hidden'; if (b.dragging) return; b.style.setProperty('--size', size + 'px'); b.style.transform = `translate(${q[i].x}px,${q[i].y}px) translate(-50%,-50%)`; });
  }
  function draggable(b, j) {
    let start = null;
    b.onpointerdown = e => { b.dragged = false; if (active?.solved) return; start = {x: e.clientX, y: e.clientY}; b.setPointerCapture(e.pointerId); };
    b.onpointermove = e => { if (!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y; if (!b.dragging && Math.hypot(dx, dy) < 12) return; b.dragging = b.dragged = true; b.classList.add('drag'); b.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%)`; };
    const end = e => { if (!start) return; start = null; if (!b.dragging) return; b.dragging = false; b.classList.remove('drag'); setTimeout(() => b.dragged = false, 60); if (!active || e.type !== 'pointerup') return;
      const d = active.view.drop, t = d && stage.project(d.x, d.y, d.z), blank = hud.panel.querySelector('.blank:not(.full)')?.getBoundingClientRect(), hit = (x, y, r) => Math.hypot(e.clientX - x, e.clientY - y) < r;
      if (t && hit(t.x, t.y, Math.max(90, rig.w * .1)) || blank && hit(blank.x + blank.width / 2, blank.y + blank.height / 2, 80)) pick(j); };
    b.onpointerup = end; b.onpointercancel = end;
  }

  // ---------- إتمام المنطقة: تعود الصفحة إلى الكتاب
  async function finale() {
    const index = z.index, mine = token; mode = 'scene'; marker.visible = false; refresh();
    await zone.finish?.(); if (mine !== token) return;
    const y = p.y + 2.6; stage.burst(p.x, y, p.z, 60, 1.2); sound.effect('burst'); sound.effect('page3'); bear.cheer(2.4);
    const box = $('#page-back'); $('#page-back .page').innerHTML = '<img src="' + asset('assets/img/star.svg') + '" alt=""><b>' + stations[index].name + '</b><small>' + number(index + 1) + ' من ' + number(stations.length) + '</small>';
    box.hidden = false; const go = $('#page-go'), stay = $('#page-stay'); go.querySelector('span').textContent = 'إلى المكتبة'; go.focus({preventScroll: true}); sound.play(index % 2 ? 'excellent' : 'great');
    go.onclick = async () => { box.hidden = true; await enter(HUB); zone.receive?.(index); };
    stay.onclick = () => { box.hidden = true; mode = 'free'; stage.release(); placeMarker(); refresh(); };
  }

  // ---------- الواجهة
  function refresh() {
    hud.pages.querySelector('span').textContent = number(Engine.locate(save.data.done).stage) + ' / ' + number(stations.length);
    const flying = mode === 'bird', free = roaming() || mode === 'carried', g = goal(), guest = visiting(); hud.goal.hidden = !roaming() || !g && !guest; hud.leave.hidden = mode !== 'task';
    document.body.classList.toggle('roaming', roaming()); document.body.classList.toggle('flying', flying); $('#map').hidden = !flying;
    $('#bird').innerHTML = flying ? image('bear') : icon('wings'); $('#bird').setAttribute('aria-label', flying ? 'عد دبًا' : 'تحوّل إلى طائر'); $('#bird').classList.toggle('fresh', !save.data.flew); hud.jump.setAttribute('aria-label', flying ? 'اصعد' : 'اقفز');
    if (z) { const done = finished(); $('#goal span').textContent = guest ? 'العب: ' + stations[Engine.locate(save.data.done).stage].name : z.index === HUB ? zone.goalLabel?.() || '' : review >= 0 ? 'مراجعة' : done ? 'إلى المكتبة' : z.spec?.title || stations[z.index].name; $('#review').hidden = !(done && mode === 'free' && review < 0); $('#hub').hidden = z.index === HUB || !free; }
    if (!free) hud.act.hidden = true;
  }
  $('#review').onclick = () => { review = Engine.firstOf(z.index); placeMarker(); refresh(); goTo(); };
  $('#hub').onclick = () => enter(HUB);
  hud.goal.onclick = () => visiting() ? enter(Engine.locate(save.data.done).stage, {form: 'bear', arrive: true}) : goTo();
  $('#bird').onclick = () => mode === 'bird' ? land() : toBird(); $('#map').onclick = openMap;
  hud.leave.onclick = quit;
  hud.act.onclick = () => near?.run();
  function goTo(target, then) {
    if (!target) { target = goal(); then ??= zone.goalRun; away = 0; } // زر النجمة في الساحة يعبر البوابة مباشرة
    if (target && mode === 'bird') return land(target, then); if (!target || mode !== 'free') return; const path = z.ground.route(p.x, p.z, target.x, target.z);
    auto = {path: path || [], end: target, stuck: 0, px: p.x, pz: p.z, then}; footprints.forEach(f => f.visible = false); trail.points = null;
    if (!path) hop(target);
  }
  // إن تعذّر الطريق ينقل الدب بنفخة ورق حتى لا يعلق الطفل أبدًا.
  function hop(target) { stage.burst(p.x, p.y + 1, p.z, 16, .6); const y = z.ground.floor(target.x, target.z, 60).y; walker.place(target.x, y, target.z); stage.burst(target.x, y + 1, target.z, 16, .6); sound.effect('page2'); auto = null; away = 0; }

  // ---------- الطائر الصغير: تحوّل وطيران وهبوط
  const roaming = () => mode === 'free' || mode === 'bird';
  // جزيرة لم تُفتح بعد: يزورها الطائر للفرجة فقط
  const visiting = () => !!z && z.index !== HUB && Engine.firstOf(z.index) > save.data.done;
  function shape(flying) { bird.root.visible = flying; bear.root.visible = !flying; if (!flying) thin(false); lift.up = lift.down = false; lift.tap = 0; }
  const feathers = (y = p.y) => { stage.puff('leaf', p.x, y, p.z, {n: 18, color: ['#6fc6f5', '#ffffff', '#ffe27a'], g: 1.2}); stage.puff('steam', p.x, y, p.z, {n: 5, spread: .6, up: [.2, 1]}); };
  function toBird(quiet = false) {
    if (mode !== 'free') return; auto = null; near = null; trail.points = null; footprints.forEach(f => f.visible = false); hud.act.hidden = true;
    if (!flyer.ready) flyer.survey(z.ground, z.root.getObjectByName('statics'));
    if (!rings) rings = createRings(z, flyer); else if (!rings.left) rings.reset(); rings.mesh.visible = true;
    mode = 'bird'; if (!quiet) p.y += .9; shape(true); flyer.start(p.heading); bird.root.position.set(p.x, p.y, p.z); bird.root.rotation.y = p.heading;
    if (!quiet) { feathers(); sound.effect('pop3'); sound.effect('flap'); sound.effect('bird1', {gain: .5}); if (!save.data.flew) { save.write({flew: true}); banner('اصعد وانزل بالسهمين'); } }
    refresh(); placeMarker();
  }
  function toBear(at, then) {
    if (mode !== 'bird') return; feathers(); pilot = null; mode = 'free'; shape(false); if (rings) rings.mesh.visible = false;
    const y = z.ground.floor(at.x, at.z, 60).y; walker.place(at.x, y, at.z, p.heading); p.y = y + .7; p.air = true; bear.root.rotation.y = p.heading; sound.effect('pop3'); sound.effect('cloth'); idle = 0; away = 0; refresh(); placeMarker(); then?.();
  }
  // أقرب مكان يقف عليه الدب ويصل منه إلى مهمته
  function footing(x, zz) {
    const g = goal(), ground = z.ground; let first = null, tries = 0;
    for (let r = 0; r < ground.size * .8; r += 1.1) for (let k = 0, n = r ? Math.min(20, Math.ceil(r * 4)) : 1; k < n; k++) {
      const a = k / n * 6.283 + r, px = x + Math.sin(a) * r, pz = zz + Math.cos(a) * r; if (Math.max(Math.abs(px), Math.abs(pz)) > ground.size / 2 - 3) continue;
      const f = ground.floor(px, pz, 60); if (f.body && !f.body.walk || f.y < WATER + .15 || !f.body && ground.slope(px, pz) > .8) continue;
      const q = ground.push(px, pz, f.y); if (Math.hypot(q.x - px, q.z - pz) > .05) continue;
      first ??= {x: px, z: pz}; if (!g || ++tries > 5 || ground.route(px, pz, g.x, g.z)) return tries > 5 ? first : {x: px, z: pz};
    }
    return first || z.ground && {x: 0, z: 0};
  }
  // يطير إلى الهدف ثم يعود دبًا
  function land(target, then) {
    if (visiting()) { sound.effect('wrong'); banner('هذه الجزيرة للفرجة الآن'); return; }
    pilot = {...(target ? {x: target.x, z: target.z} : footing(p.x, p.z)), land: true, then, t: 0}; pilot.limit = 5 + Math.hypot(pilot.x - p.x, pilot.z - p.z) / 6;
  }
  // من العلو يظهر أكثر الجزيرة دفعة واحدة؛ فتُخفى دقائق الأشياء البعيدة التي لا تكاد تُرى
  function thin(on) { for (const m of z?.root.getObjectByName('statics')?.children || []) if (m.userData.small) { const c = m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere); m.visible = !on || Math.hypot(c.center.x - p.x, c.center.z - p.z) < c.radius + (save.data.quality === 2 ? 34 : 17); } }
  function autopilot(dt) {
    const a = pilot, dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz), y = z.ground.floor(a.x, a.z, 60).y; a.t += dt;
    if (a.land ? d < 1.1 && p.y < y + 2.2 || a.t > a.limit : d < 1.5 || a.t > a.limit) { const {then} = a; pilot = null; if (a.land) toBear(a, then); return null; }
    const k = Math.min(1, d / 7 + .1), way = {x: dx / (d || 1) * k, z: dz / (d || 1) * k, lift: 0}; if (a.land) way.lift = d < 5 + (p.y - y) * .8 ? (p.y > y + 1.6 ? -1 : 0) : p.y < y + 3.5 ? 1 : 0; return way;
  }
  function openMap() {
    const now = Engine.locate(save.data.done).stage;
    dialog('<h2>إلى أين نطير؟</h2><div class="isles">' + [...stations.map((s, i) => [i, Zones[i].title, i < now ? image('star') : i > now ? '<small>للفرجة</small>' : '<small>مهمتك هنا</small>']), [HUB, Zones[HUB].title, image('book')]].map(([i, title, mark]) => `<button data-isle="${i}"${i === z.index ? ' class="selected" aria-current="true"' : ''}>${i === HUB ? '' : '<b>' + number(i + 1) + '</b>'}<span>${title}</span>${mark}</button>`).join('') + '</div>');
    $('#content').querySelectorAll('[data-isle]').forEach(b => b.onclick = () => { $('#modal').close(); if (+b.dataset.isle !== z.index) enter(+b.dataset.isle, {form: 'bird', arrive: true}); });
  }
  function soar(dt) {
    let w = wish(), up = lift.up || keys.has('Space') || lift.tap > 0, down = lift.down || keys.has('ShiftLeft') || keys.has('KeyC'), want = Number(up) - Number(down); lift.tap = Math.max(0, lift.tap - dt);
    if (w || want) pilot = null; else if (pilot) { w = autopilot(dt); if (mode !== 'bird') return; want = w?.lift || 0; }
    flyer.step(dt, z.ground, w, want); const f = flyer.state;
    near = f.edge ? {label: 'إلى أين نطير؟', run: openMap} : null; hud.act.hidden = !near; if (near) hud.act.querySelector('span').textContent = near.label;
    for (const item of treasures) if (Math.hypot(p.x - item.x, p.y - item.y, p.z - item.z) < 1.5) { collect(item); break; }
    const ring = rings?.pass(p.x, p.y, p.z); if (ring) { const got = rings.total - rings.left; sound.effect('letter'); stage.puff('spark', ring.x, ring.y, ring.z, {n: 24, spread: 1.4}); hud.letters.textContent = number(got) + ' / ' + number(rings.total); hud.letters.hidden = false; clearTimeout(collect.timer); collect.timer = setTimeout(() => hud.letters.hidden = true, 2600);
      if (!rings.left) { bird.cheer(); stage.burst(p.x, p.y, p.z, 40); sound.effect('burst'); banner('طيّار ماهر! عبرتَ كل الحلقات'); } }
    const water = z.ground.height(p.x, p.z) < WATER - .1; if (water && p.y < 1.5 && f.speed > .4 && Math.random() < dt * 22) stage.puff('splash', p.x, .1, p.z, {n: 2, up: [.8, 2]});
    if (f.speed > 1.02 && (gustAt -= dt) < 0) { gustAt = 2.4; sound.effect('wind', {gain: .3}); }
  }

  // ---------- الإدخال
  const off = []; const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); off.push(() => el.removeEventListener(type, fn, o)); };
  // زر نُقر بالفأرة لا يبقى مركَّزًا، وإلا ضغطته المسافة بدل القفز أو الصعود
  on($('#world'), 'click', e => { if (e.detail && roaming()) document.activeElement?.blur(); });
  on(window, 'keydown', e => {
    if (!running || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey) return; const code = e.code, typing = e.target instanceof HTMLButtonElement;
    if (mode === 'task') { const left = /^(ArrowLeft|KeyA)$/.test(code), right = /^(ArrowRight|KeyD)$/.test(code);
      if ((left || right) && active.buttons.length && !active.solved) { e.preventDefault(); select(active.sel < 0 ? (right ? 0 : active.buttons.length - 1) : active.sel + (left ? 1 : -1)); }
      else if ((code === 'KeyE' || !typing && (code === 'Space' || code === 'Enter')) && active.sel >= 0 && !active.solved) { e.preventDefault(); pick(active.sel); }
      else if (code === 'KeyE' && active.solved) $('#next')?.click(); else if (/^Digit[1-4]$/.test(code) && !active.solved) pick(+code[5] - 1); else if (code === 'Escape') quit(); return; }
    if (code === 'KeyF' && !e.repeat && roaming()) { $('#bird').click(); return; }
    if (mode === 'bird' && (code === 'Space' && !typing || code === 'ShiftLeft' || code === 'KeyC')) { e.preventDefault(); keys.add(code); return; }
    if (code === 'Space' && !typing) { e.preventDefault(); if (!e.repeat) { auto = null; walker.press(); } }
    if (/^(Arrow|Key[WASD]$)/.test(code)) { keys.add(code); auto = null; e.preventDefault(); if (typing) e.target.blur(); }
    if ((code === 'KeyE' || code === 'Enter' && !typing) && !e.repeat) { if (near) near.run(); else if (goal()) goTo(); }
  });
  on(window, 'keyup', e => { keys.delete(e.code); if (e.code === 'Space') walker.release(); });
  const clear = () => { keys.clear(); lift.up = lift.down = false; stick.x = stick.y = 0; hud.stick.firstElementChild.style.transform = ''; walker.release(); };
  on(window, 'blur', clear); on(window, 'resize', () => { stage.resize(); if (active) frameTask(); });
  on(hud.jump, 'pointerdown', e => { e.preventDefault(); hud.jump.setPointerCapture(e.pointerId); auto = null; if (mode === 'bird') lift.up = true; else walker.press(); }); for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) on(hud.jump, type, () => { lift.up = false; walker.release(); }); on(hud.jump, 'click', e => { if (e.detail) return; if (mode === 'bird') lift.tap = .5; else walker.press(); });
  const dive = $('#down'); on(dive, 'pointerdown', e => { e.preventDefault(); dive.setPointerCapture(e.pointerId); lift.down = true; }); for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) on(dive, type, () => lift.down = false);
  const drive = e => { const b = hud.stick.getBoundingClientRect(), r = b.width * .36; let x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2; const d = Math.hypot(x, y), k = d > r ? r / d : 1; x *= k; y *= k; stick.x = x / r; stick.y = y / r; hud.stick.firstElementChild.style.transform = `translate(${x}px,${y}px)`; auto = null; };
  on(hud.stick, 'pointerdown', e => { hud.stick.setPointerCapture(e.pointerId); drive(e); }); on(hud.stick, 'pointermove', e => { if (hud.stick.hasPointerCapture(e.pointerId)) drive(e); }); on(hud.stick, 'lostpointercapture', () => { stick.x = stick.y = 0; hud.stick.firstElementChild.style.transform = ''; });
  let grab = null;
  on(host, 'pointerdown', e => { if (grab || mode === 'task') return; grab = {id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, t: performance.now()}; host.setPointerCapture(e.pointerId); });
  on(host, 'pointermove', e => { if (grab?.id !== e.pointerId) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.x = e.clientX; grab.y = e.clientY; if (!grab.moved && Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) < 10) return; grab.moved = true; rig.yaw -= dx * .006; rig.pitch = Math.max(.08, Math.min(1.15, rig.pitch + dy * .004)); rig.idle = 0; });
  on(host, 'pointerup', e => { if (grab?.id !== e.pointerId) return; const tap = !grab.moved && performance.now() - grab.t < 600; grab = null; if (tap && roaming()) tapped(e.clientX, e.clientY); }); on(host, 'pointercancel', () => grab = null);
  on(host, 'wheel', e => { rig.dist = Math.max(5, Math.min(13, rig.dist + Math.sign(e.deltaY) * .6)); }, {passive: true});
  $('#recenter').onclick = () => { rig.yaw = p.heading + Math.PI; rig.pitch = .36; rig.idle = 0; };
  function tapped(x, y) {
    const g = goal(); if (g) { const m = stage.project(marker.position.x, marker.position.y + 1.4, marker.position.z); if (m.front && Math.hypot(m.x - x, m.y - y) < 70) return goTo(); }
    if (mode === 'free') for (const i of z.interactions) { if (i.when && !i.when()) continue; const q = stage.project(i.x, (i.y ?? z.ground.floor(i.x, i.z, 60).y) + (i.up ?? 1.4), i.z); if (q.front && Math.hypot(q.x - x, q.y - y) < 60) return goTo(i, i.run); }
    const ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(x / rig.w * 2 - 1, 1 - y / rig.h * 2), stage.camera); const o = ray.ray.origin, d = ray.ray.direction;
    if (mode === 'bird') { const s = d.y < -.05 ? Math.min(60, (p.y - 1 - o.y) / d.y) : 30; if (s > 0) { pilot = {x: o.x + d.x * s, z: o.z + d.z * s, t: 0, limit: 7}; stage.puff('glow', pilot.x, p.y, pilot.z, {n: 5}); } return; }
    for (let s = 1; s < 70; s += .35) { const px = o.x + d.x * s, py = o.y + d.y * s, pz = o.z + d.z * s; if (py < z.ground.height(px, pz)) { if (z.ground.height(px, pz) > WATER) { goTo({x: px, z: pz}); stage.puff('glow', px, py + .2, pz, {n: 5}); } return; } }
  }

  // ---------- الحلقة
  function wish() {
    const down = (a, b) => Number(keys.has('Arrow' + a) || keys.has('Key' + b)); let x = stick.x + down('Right', 'D') - down('Left', 'A'), y = stick.y + down('Down', 'S') - down('Up', 'W');
    const d = Math.hypot(x, y); if (d < .12) return null; if (d > 1) { x /= d; y /= d; }
    const s = Math.sin(rig.yaw), c = Math.cos(rig.yaw); return {x: x * c + y * s, z: -x * s + y * c};
  }
  function run() { running = true; last = performance.now(); handle = requestAnimationFrame(tick); }
  function tick(time) {
    if (!running) return; handle = requestAnimationFrame(tick); const real = (time - last) / 1000; last = time; frameMs = damp(frameMs, real * 1000, 2, .1);
    if (document.querySelector('dialog[open]')) { clear(); return; }
    const dt = Math.min(.1, Math.max(.001, real)); now += dt; simulate(dt); if (!running) return; z.runUpdates(dt); if (running) draw(dt); // قد يُغلق المشهد أثناء الخطوة
  }
  function simulate(dt) {
    let w = null; away = Math.max(0, away - dt);
    if (mode === 'free') {
      w = wish(); if (w) { auto = null; idle = 0; }
      else if (auto) w = steer(dt);
      if (!w) idle += dt; walker.step(dt, z.ground, w?.x || 0, w?.z || 0);
      const g = goal(); if (g && z.index !== HUB && (review >= 0 || !finished()) && !away && !p.air && Math.hypot(p.x - g.x, p.z - g.z) < 1.5 && Math.abs(p.y - marker.position.y) < 1.4) return begin();
      if (g && away && Math.hypot(p.x - g.x, p.z - g.z) > 3) away = 0; else if (away && !w && g && Math.hypot(p.x - g.x, p.z - g.z) < 3) away = Math.max(away, .2);
      near = null; for (const i of z.interactions) if ((!i.when || i.when()) && Math.hypot(p.x - i.x, p.z - i.z) < (i.r || 2.4)) near = i;
      if (g && !near && z.index !== HUB && review < 0 && finished() && zone.exit && Math.hypot(p.x - g.x, p.z - g.z) < 2) near = {label: 'إلى المكتبة', run: () => enter(HUB)};
      hud.act.hidden = !near; if (near) hud.act.querySelector('span').textContent = near.label;
      for (const item of treasures) if (Math.hypot(p.x - item.x, p.z - item.z) < 1.05 && Math.abs(p.y + .9 - item.y) < 1.5) { collect(item); break; }
      if (idle > 7 && !trail.points && g) showTrail(); if (w && trail.points && !auto && idle === 0 && trail.t > 6) { trail.points = null; footprints.forEach(f => f.visible = false); }
    } else if (mode === 'bird') soar(dt);
    else if (mode === 'task') {
      const s = active.stand, dx = s ? s.x - p.x : 0, dz = s ? s.z - p.z : 0, d = Math.hypot(dx, dz);
      if (d > .18 && !bear.cheering) { const k = Math.min(1, d * 1.4); walker.step(dt, z.ground, dx / d * k, dz / d * k); active.push = (active.push || 0) + dt; if (active.push > 2.5) { walker.place(s.x, z.ground.floor(s.x, s.z, p.y + 2).y, s.z, p.heading); active.push = 0; } }
      else { active.push = 0; walker.step(dt, z.ground, 0, 0); const look = active.solved ? active.view.yaw + Math.PI : active.view.yaw; p.heading += lerpAngle(look - p.heading) * Math.min(1, dt * 7); }
    } else if (mode === 'carried' && mount) { near = z.dismount ? {label: 'انزل', run: z.dismount} : null; hud.act.hidden = !near; if (near) hud.act.querySelector('span').textContent = near.label; const v = new T.Vector3(mount.offset.x, mount.offset.y, mount.offset.z).applyMatrix4(mount.object.matrixWorld); const e = new T.Euler().setFromQuaternion(mount.object.getWorldQuaternion(new T.Quaternion()), 'YXZ'); Object.assign(p, {x: v.x, y: v.y, z: v.z, vx: 0, vz: 0, vy: 0, air: false, speed: 0, heading: e.y + (mount.offset.ry || 0), floorY: v.y}); }
    else walker.step(dt, z.ground, 0, 0);
  }
  function steer(dt) {
    const a = auto; let t = a.path[0] || a.end; let dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
    while (a.path.length > 1 && d < .7) { a.path.shift(); t = a.path[0]; dx = t.x - p.x; dz = t.z - p.z; d = Math.hypot(dx, dz); }
    const left = Math.hypot(a.end.x - p.x, a.end.z - p.z); if (left < (a.then ? 1.6 : .35) || d < .3 && a.path.length <= 1) { const f = a.then; auto = null; f?.(); return null; }
    a.stuck += dt; if (a.stuck > 1.3) { if (Math.hypot(p.x - a.px, p.z - a.pz) < .7) { hop(a.end); return null; } a.stuck = 0; a.px = p.x; a.pz = p.z; }
    const k = left < 1.2 ? Math.max(.35, left / 1.2) : 1; return {x: dx / d * k, z: dz / d * k};
  }
  walker.events.jump = () => { sound.effect('jump'); stage.puff('dust', p.x, p.y + .1, p.z, {n: 4}); };
  walker.events.land = f => { bear.landed(f); sound.effect('land', {gain: .3 + f * .7}); if (f > .3) stage.puff('dust', p.x, p.y + .15, p.z, {n: 7}); };
  walker.events.splash = (x, zz) => { sound.effect('splash'); stage.puff('splash', x, .1, zz, {n: 26}); bear.landed(1); };
  walker.events.step = surface => { sound.step(surface || zone.spec.surface || 'grass'); if (p.speed > .8) stage.puff('dust', p.x, p.y + .08, p.z, {n: 1}); };
  function draw(dt) {
    const flying = mode === 'bird', f = flying ? bird.root : bear.root, air = flyer.state; f.position.set(p.x, p.y, p.z); f.rotation.y += lerpAngle(p.heading - f.rotation.y) * Math.min(1, dt * 16);
    if (flying) { rings.update(dt, now); thin(true); if (bird.update(dt, now, {speed: air.speed, climb: air.climb, turn: air.turn, perched: air.perched, floorY: air.floorY}) && now > beatAt) { beatAt = now + .42; sound.effect('flap', {gain: air.climb > 2 ? .34 : .16}); } }
    else bear.update(dt, now, {speed: p.speed, air: p.air, vy: p.vy, floorY: p.floorY, sit: mode === 'carried' && mount?.sit});
    if (marker.visible = !!goal() && roaming()) { const s = marker.getObjectByName('spin'); s.rotation.y = now * 1.5; s.position.y = 1.75 + Math.sin(now * 2.6) * .16; marker.getObjectByName('ring').scale.setScalar(1 + Math.sin(now * 3) * .07); if (Math.random() < dt * 5) stage.puff('glow', marker.position.x, marker.position.y + 1, marker.position.z, {spread: .9, n: 1}); }
    if (trail.points) { trail.t += dt; footprints.forEach((m, i) => m.material.opacity = .35 + .65 * Math.max(0, Math.sin(trail.t * 3.2 - i * .55))); }
    for (const q of treasures) { q.o.rotation.y = now * 1.8 + (q.i || 0); q.o.position.y = q.y + Math.sin(now * 2.4 + (q.i || 0)) * .12; }
    if (rig.goal && rig.mode === 'frame') stage.hold(dt); else if (flying) stage.follow(dt, z.ground, p, air.speed > .15 ? p.heading : null, rig.w < rig.h, air); else stage.follow(dt, z.ground, p, p.speed > .3 && mode === 'free' ? p.heading : mode === 'carried' ? p.heading : null, rig.w < rig.h);
    ambience(dt); stage.render(dt, now, flying ? {x: p.x, y: p.y - .8, z: p.z, floor: air.floorY} : p); layoutOptions();
  }
  let nextCall = 3; function ambience(dt) { nextCall -= dt; if (nextCall > 0) return; const list = zone.spec.ambient || [['bird', 2, .35], ['bird', 2, .3]], [name, variants, gain] = list[Math.floor(Math.random() * list.length)]; nextCall = 4 + Math.random() * 7; if (!sound.speaking) sound.effect(name, {variants, gain, pan: Math.random() * 1.6 - .8}); }

  // ---------- واجهة الاستدعاء من game.js
  const api = {
    enter, HUB, goTo, toBird, land, footing, openMap, get rings() { return rings; }, get flyer() { return flyer; }, banner, curtain, refresh, get z() { return z; }, get zone() { return zone; }, get bear() { return bear; }, stage, pause,
    scene(on) { mode = on ? 'scene' : 'free'; refresh(); placeMarker(); },
    hint: () => showTrail(),
    award: () => onAward(), home: () => onHome(),
    // حالة للقراءة فقط تستعملها الاختبارات.
    state: () => ({zone: z?.index, mode, done: save.data.done, review, x: p.x, y: p.y, z: p.z, air: p.air, goal: goal() && {x: goal().x, z: goal().z}, task: active?.task.id || null, solved: active?.solved || false, near: near?.label || null, auto: !!auto, ms: frameMs, scale: stage.scale, calls: stage.renderer.info.render.calls, triangles: stage.renderer.info.render.triangles, geometries: stage.renderer.info.memory.geometries, textures: stage.renderer.info.memory.textures, treasures: treasures.length, camera: [stage.camera.position.x, stage.camera.position.y, stage.camera.position.z]}),
    replay() { if (active) listen(...active.replay); else listen(z?.index === HUB || !zone ? 'go' : 'next'); },
    stop() { running = false; cancelAnimationFrame(handle); clear(); sound.stop(); leaveTask(); token++; },
    dispose() { api.stop(); disposed = true; off.forEach(f => f()); z?.end(); Kit.dispose(bear.root); Kit.dispose(bird.root); stage.dispose(); document.body.classList.remove('roaming', 'in-task', 'flying'); },
  };
  return api;
}
