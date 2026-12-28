// المسرح: الرسام والسماء والبحر والإضاءة والجسيمات والكاميرا.
function createStage(host, quality) {
  const T = window.THREE; Kit.init();
  const canvas = document.createElement('canvas');
  let gl = canvas.getContext('webgl2', {antialias: quality === 2 || devicePixelRatio < 1.5, alpha: false, powerPreference: 'high-performance'});
  if (!gl) gl = canvas.getContext('webgl2'); // بعض الأجهزة ترفض الخيارات الإضافية
  if (!gl) throw new Error('WebGL 2 unavailable');
  const renderer = new T.WebGLRenderer({canvas, context: gl});
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.NoToneMapping; renderer.info.autoReset = false;
  host.replaceChildren(canvas);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(48, 1, .2, 420);
  scene.fog = new T.Fog(0xcfeaf5, 60, 210);
  const hemi = new T.HemisphereLight(0xffffff, 0xd6c79a, 1.7), sun = new T.DirectionalLight(0xfff0d0, 2.3);
  const span = quality === 2 ? 30 : 18;
  sun.castShadow = true; sun.shadow.mapSize.setScalar(quality === 2 ? 2048 : 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
  Object.assign(sun.shadow.camera, {left: -span, right: span, top: span, bottom: -span, near: 1, far: 110});
  scene.add(hemi, sun, sun.target);
  const sunWay = new T.Vector3(-.5, .8, .45).normalize();

  // ---- السماء
  const skyMat = new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {top: {value: new T.Color()}, mid: {value: new T.Color()}, low: {value: new T.Color()}, glow: {value: new T.Color()}, way: {value: sunWay}, stars: {value: 0}},
    vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 v; uniform vec3 top, mid, low, glow, way; uniform float stars;
      void main(){ vec3 d = normalize(v); float h = d.y; vec3 c = mix(low, mid, smoothstep(-.02,.16,h)); c = mix(c, top, smoothstep(.14,.62,h));
        float s = max(0., dot(d, normalize(way))); c += glow * (pow(s, 5.) * .22 + pow(s, 48.) * .35); c = mix(c, vec3(1.,.97,.85), smoothstep(.9975,.9984,s) * (1.-stars));
        vec3 g = floor(d * 90.); float r = fract(sin(dot(g, vec3(12.9,78.2,37.7))) * 43758.5); vec3 q = fract(d*90.) - .5;
        c += stars * step(.985, r) * smoothstep(.3,.05,length(q)) * smoothstep(.05,.3,h);
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`});
  const sky = new T.Mesh(new T.SphereGeometry(330, 24, 16), skyMat); sky.frustumCulled = false; sky.renderOrder = -2; scene.add(sky);
  // ---- البحر
  const seaMat = new T.ShaderMaterial({fog: true, transparent: true,
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {near1: {value: new T.Color()}, deep: {value: new T.Color()}, foam: {value: new T.Color(0xffffff)}, uTime: {value: 0}, depth: {value: null}, size: {value: 84}}]),
    vertexShader: `varying vec3 w;
      #include <fog_pars_vertex>
      void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; vec4 mvPosition = viewMatrix * p; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 w; uniform vec3 near1, deep, foam; uniform float uTime, size; uniform sampler2D depth;
      #include <fog_pars_fragment>
      void main(){ vec2 uv = w.xz / size + .5; float inside = step(abs(uv.x-.5),.5) * step(abs(uv.y-.5),.5);
        float h = inside > .5 ? texture2D(depth, uv).r * 6.375 - 4. : -4.;
        float d = clamp(-h / 3.2, 0., 1.);
        float a = sin(w.x*.9 + uTime*1.1 + sin(w.z*.7 + uTime*.6)*1.4), b = sin(w.z*1.1 - uTime*.9 + sin(w.x*.6)*1.7);
        vec3 c = mix(near1, deep, smoothstep(.05,.9,d));
        c += vec3(.055) * smoothstep(1.35,1.9,a+b) ;
        float edge = -h + .12 * sin(uTime*1.3 + w.x*.5 + w.z*.4) + .06*a;
        float f = smoothstep(.30,.18,edge) + .55*smoothstep(.09,.0,abs(edge-.62-.12*sin(uTime*.7)));
        c = mix(c, foam, clamp(f,0.,1.) * .85);
        gl_FragColor = vec4(c, mix(.86, 1., smoothstep(.1,.6,d)));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`});
  const sea = new T.Mesh(new T.PlaneGeometry(700, 700), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.y = -.02; scene.add(sea);
  let backdrop = null;
  function theme(o, ground) {
    const c = v => new T.Color(v), u = skyMat.uniforms;
    u.top.value = c(o.sky[0]); u.mid.value = c(o.sky[1]); u.low.value = c(o.sky[2]); u.glow.value = c(o.glow || '#ffd890'); u.stars.value = o.stars || 0;
    scene.fog.color = c(o.fog?.[0] || o.sky[2]); scene.fog.near = o.fog?.[1] ?? 55; scene.fog.far = o.fog?.[2] ?? 230;
    renderer.setClearColor(scene.fog.color);
    hemi.color = c(o.hemi?.[0] || '#f4fbff'); hemi.groundColor = c(o.hemi?.[1] || '#d9c79b'); hemi.intensity = o.hemi?.[2] ?? 1.75;
    sun.color = c(o.sun?.[0] || '#fff0cf'); sun.intensity = o.sun?.[1] ?? 2.35;
    if (o.sunWay) sunWay.set(...o.sunWay).normalize(); else sunWay.set(-.5, .8, .45).normalize();
    seaMat.uniforms.near1.value = c(o.sea?.[0] || '#5fd6d3'); seaMat.uniforms.deep.value = c(o.sea?.[1] || '#2f9fd0');
    seaMat.uniforms.depth.value?.dispose(); seaMat.uniforms.depth.value = ground.depthTexture(); seaMat.uniforms.size.value = ground.size;
    if (backdrop) Kit.dispose(backdrop);
    backdrop = new T.Group();
    // الجبال والغيوم في أربع جهات ليُستبعد ما خلف الكاميرا
    const names = ['mountain-a-grass-trees', 'mountain-b-grass', 'mountain-c-grass-trees', 'mountain-b'], quarters = Array.from({length: 4}, () => [new Kit.Builder(), new Kit.Builder()]), quarter = a => quarters[Math.floor(a / Math.PI * 2) % 4];
    if (o.mountains !== false) for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + .3, r = 120 + (i * 37 % 40), s = 13 + (i * 53 % 11); quarter(a)[0].model(names[i % 4], {x: Math.sin(a) * r, z: Math.cos(a) * r, y: -2.5, s, sy: s * (.55 + (i * 29 % 7) * .06), ry: i * 1.7, tint: o.mountainTint}); }
    if (o.clouds !== false) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = 88 + (i * 41 % 60), s = 6 + (i * 17 % 6); quarter(a)[1].model(i % 2 ? 'cloud-big' : 'cloud-small', {x: Math.sin(a) * r, z: Math.cos(a) * r, y: 34 + (i * 23 % 24), s, sy: s * .7, ry: i, tint: o.cloudTint}); }
    const clouds = new T.Group(); clouds.name = 'clouds'; backdrop.add(clouds);
    for (const [hills, puffs] of quarters) for (const [b, to] of [[hills, backdrop], [puffs, clouds]]) if (b.parts.length) { const m = b.mesh({shadow: false}); m.receiveShadow = false; to.add(m); }
    scene.add(backdrop);
  }

  // ---- جسيمات: نقاط ناعمة (بخار، ضوء، ماء، غبار) وقصاصات ورق
  const max = quality === 2 ? 420 : 240, soft = [], P = new Float32Array(max * 3), C = new Float32Array(max * 4), S = new Float32Array(max);
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(P, 3)); pg.setAttribute('color', new T.BufferAttribute(C, 4)); pg.setAttribute('size', new T.BufferAttribute(S, 1));
  const points = new T.Points(pg, new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {px: {value: 600}},
    vertexShader: 'attribute vec4 color; attribute float size; varying vec4 c; uniform float px; void main(){ c = color; vec4 p = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * p; gl_PointSize = min(180., size * px / max(.5,-p.z)); }',
    fragmentShader: 'varying vec4 c; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = c.a * smoothstep(1., .35, d); if (a < .01) discard; gl_FragColor = vec4(c.rgb, a);\n#include <colorspace_fragment>\n }'}));
  points.frustumCulled = false; points.renderOrder = 3; scene.add(points);
  const bits = [], bitMax = 110, paper = new T.InstancedMesh(new T.PlaneGeometry(.2, .27), new T.MeshLambertMaterial({side: T.DoubleSide}), bitMax);
  paper.frustumCulled = false; paper.count = 0; scene.add(paper);
  const dummy = new T.Object3D(), tone = new T.Color(), rand = (a, b) => a + Math.random() * (b - a);
  const kinds = {
    dust: {n: 5, color: ['#f3e2bd', '#e6cf9f'], size: [.35, .7], v: [.9, .7], up: [.3, 1], life: [.35, .6], g: 0, a: .55},
    steam: {n: 3, color: ['#ffffff', '#eef4f6'], size: [.7, 1.6], v: [.35, .35], up: [1.4, 2.4], life: [.9, 1.6], g: -.3, a: .7, grow: 1.3},
    spark: {n: 16, color: ['#ffe27a', '#fff6cf', '#ffc93c'], size: [.14, .34], v: [2.6, 2.6], up: [1, 4.4], life: [.5, 1.1], g: 5, a: 1},
    splash: {n: 20, color: ['#d8f7ff', '#8fe2ee', '#ffffff'], size: [.16, .4], v: [2.4, 2.4], up: [2.4, 5.4], life: [.5, .9], g: 12, a: .95},
    water: {n: 3, color: ['#c9f4ff', '#7fd8ea', '#ffffff'], size: [.14, .3], v: [.8, .8], up: [3, 4.4], life: [.8, 1.1], g: 9, a: .9},
    ink: {n: 3, color: ['#2d5bd7', '#5b8bff', '#9ec0ff'], size: [.16, .36], v: [.8, .8], up: [2.6, 4.2], life: [.8, 1.1], g: 9, a: .95},
    leaf: {n: 12, color: ['#8fd64a', '#5fb53a', '#ffd1dc'], size: [.2, .4], v: [1.8, 1.8], up: [.6, 2.4], life: [.9, 1.6], g: 2, a: .95},
    glow: {n: 2, color: ['#fff0a8', '#ffe27a'], size: [.12, .3], v: [.25, .25], up: [.4, 1], life: [.9, 1.7], g: -.1, a: .9},
  };
  function puff(kind, x, y, z, o = {}) {
    const k = {...kinds[kind], ...o};
    for (let i = 0; i < (calm() ? Math.ceil(k.n / 3) : k.n); i++) {
      if (soft.length >= max) soft.shift();
      const a = Math.random() * 6.3, r = Math.random(), c = Kit.rgb(k.color[Math.random() * k.color.length | 0]);
      soft.push({x: x + Math.sin(a) * r * (k.spread || .2), y, z: z + Math.cos(a) * r * (k.spread || .2), vx: Math.sin(a) * r * k.v[0], vz: Math.cos(a) * r * k.v[1], vy: rand(...k.up), g: k.g, life: 0, end: rand(...k.life), size: rand(...k.size), grow: k.grow || 0, a: k.a, c});
    }
  }
  const sheets = ['#fff8e0', '#ffffff', '#ffe49a', '#a7e3ee', '#ffc2b0', '#cfe9a2'];
  function burst(x, y, z, n = 36, power = 1) {
    if (calm()) n = Math.ceil(n / 4);
    for (let i = 0; i < n; i++) { if (bits.length >= bitMax) bits.shift(); const a = Math.random() * 6.3, r = rand(.8, 4.2) * power;
      bits.push({x, y, z, vx: Math.sin(a) * r, vz: Math.cos(a) * r, vy: rand(3.4, 8.4) * power, rx: rand(0, 6), ry: rand(0, 6), sx: rand(-8, 8), sy: rand(-8, 8), life: 0, end: rand(1.4, 2.6), s: rand(.7, 1.35), c: sheets[i % sheets.length]}); }
  }
  function drift(dt) {
    for (let i = soft.length; i--;) { const p = soft[i]; p.life += dt; if (p.life > p.end) { soft.splice(i, 1); continue; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
    soft.forEach((p, i) => { const q = p.life / p.end; P[i*3] = p.x; P[i*3+1] = p.y; P[i*3+2] = p.z; C[i*4] = p.c[0]; C[i*4+1] = p.c[1]; C[i*4+2] = p.c[2]; C[i*4+3] = p.a * Math.min(1, q * 8) * (1 - q * q); S[i] = p.size * (1 + p.grow * q); });
    pg.setDrawRange(0, soft.length); for (const k in pg.attributes) pg.attributes[k].needsUpdate = true;
    for (let i = bits.length; i--;) { const p = bits[i]; p.life += dt; if (p.life > p.end) { bits.splice(i, 1); continue; } p.vy = Math.max(-1.7, p.vy - 13 * dt); p.vx *= 1 - 1.6 * dt; p.vz *= 1 - 1.6 * dt; p.x += (p.vx + Math.sin(p.life * 5 + p.rx) * .8) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.sx * dt; p.ry += p.sy * dt; }
    bits.forEach((p, i) => { dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.rx, p.ry, 0); dummy.scale.setScalar(p.s * Math.min(1, (p.end - p.life) * 3)); dummy.updateMatrix(); paper.setMatrixAt(i, dummy.matrix); paper.setColorAt(i, tone.set(p.c)); });
    paper.count = bits.length; paper.instanceMatrix.needsUpdate = true; if (paper.instanceColor) paper.instanceColor.needsUpdate = true;
  }

  // ---- الكاميرا
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const rig = {yaw: 0, pitch: .36, dist: 8.4, near: 8.4, mode: 'follow', pos: V(0, 6, 10), look: V(), offX: 0, offY: 0, goal: null, idle: 9, w: 1, h: 1};
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  function blocked(ground, x, y, z) {
    if (ground.height(x, z) + .35 > y) return true;
    for (const o of ground.colliders) if (o.on && o.sight !== false && y < o.y1 + .2 && y > o.y0 - .2 && ground.inside(o, x, z, .3)) return true;
    return false;
  }
  // focus: موضع الدب. heading: اتجاه حركته أو null.
  // air: حالة الطيران؛ تنخفض النظرة عند النزول، وتبتعد الكاميرا ويتسع المشهد مع السرعة.
  function follow(dt, ground, focus, heading, portrait, air = null) {
    rig.idle += dt; rig.tilt = damp(rig.tilt || 0, air ? Math.max(-.22, Math.min(.34, -air.climb * .035)) : 0, 2.6, dt); rig.rush = damp(rig.rush || 0, air ? air.speed : 0, 2, dt);
    const fov = (camera.aspect < 1 ? 56 : 48) + (calm() ? 0 : rig.rush * 7); if (Math.abs(fov - camera.fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); }
    if (heading !== null && rig.idle > (air ? .8 : 1.4)) { const d = wrap(heading + Math.PI - rig.yaw); if (Math.abs(d) < 2.6) rig.yaw += Math.max(-1.5, Math.min(1.5, d * (air ? 1.35 : 1.15))) * dt; }
    const pitch = Math.max(.05, Math.min(1.2, rig.pitch + rig.tilt)), want = rig.dist * (portrait ? 1.22 : 1) * (air ? .84 : 1) + rig.rush * 1.3, fx = focus.x, fy = focus.y + (air ? .3 : 1.35), fz = focus.z, cp = Math.cos(pitch);
    const dx = Math.sin(rig.yaw) * cp, dy = Math.sin(pitch), dz = Math.cos(rig.yaw) * cp;
    let free = want;
    for (let i = 3; i <= 16; i++) { const d = want * i / 16; if (blocked(ground, fx + dx * d, fy + dy * d, fz + dz * d)) { free = Math.max(2.2, want * (i - 1) / 16 - .2); break; } }
    rig.near = free < rig.near ? damp(rig.near, free, 18, dt) : damp(rig.near, free, 2.6, dt);
    const lift = Math.max(0, 1 - rig.near / 5) * 1.1;
    target.set(fx + dx * rig.near, fy + dy * rig.near + lift, fz + dz * rig.near); aim.set(fx, fy + .25, fz);
    const g = ground.height(target.x, target.z) + .5; if (target.y < g) target.y = g;
    move(dt, 9); rig.offX = damp(rig.offX, 0, 6, dt); rig.offY = damp(rig.offY, 0, 6, dt);
  }
  const target = V(), aim = V(), a1 = V(), a2 = V(), a3 = V();
  function move(dt, k) {
    if (rig.cut) { rig.pos.copy(target); rig.look.copy(aim); rig.cut = false; return; }
    const e = 1 - Math.exp(-k * dt); rig.pos.lerp(target, e); rig.look.lerp(aim, e);
  }
  /* يضبط الكاميرا حتى تقع كل النقاط داخل المستطيل region (بكسل). yaw: اتجاه النظر. */
  function frame({points, yaw, pitch = .3, region, min = 6, max: far = 44}) {
    const f = V(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), r = V().crossVectors(f, V(0, 1, 0)).normalize(), u = V().crossVectors(r, f);
    const c = points.reduce((s, p) => s.add(a1.set(p.x, p.y, p.z)), V()).multiplyScalar(1 / points.length), th = Math.tan(camera.fov * Math.PI / 360), tw = th * camera.aspect;
    const rel = points.map(p => { a1.set(p.x, p.y, p.z).sub(c); return [a1.dot(r), a1.dot(u), a1.dot(f)]; });
    const W = (region.right - region.left) / rig.w * 2, H = (region.bottom - region.top) / rig.h * 2;
    const box = D => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y, z] of rel) { const q = Math.max(.5, D + z), nx = x / q / tw, ny = y / q / th; x0 = Math.min(x0, nx); x1 = Math.max(x1, nx); y0 = Math.min(y0, ny); y1 = Math.max(y1, ny); } return [x0, x1, y0, y1]; };
    let lo = min, hi = far;
    for (let i = 0; i < 24; i++) { const D = (lo + hi) / 2, [x0, x1, y0, y1] = box(D); if (x1 - x0 <= W && y1 - y0 <= H) hi = D; else lo = D; }
    const [x0, x1, y0, y1] = box(hi);
    rig.goal = {pos: c.clone().addScaledVector(f, -hi), look: c,
      offX: (region.left + region.right) / rig.w - 1 - (x0 + x1) / 2, offY: 1 - (region.top + region.bottom) / rig.h - (y0 + y1) / 2};
    rig.mode = 'frame';
  }
  function hold(dt) { target.copy(rig.goal.pos); aim.copy(rig.goal.look); move(dt, rig.goal.k || 4.2); rig.offX = damp(rig.offX, rig.goal.offX || 0, 4.2, dt); rig.offY = damp(rig.offY, rig.goal.offY || 0, 4.2, dt); }
  // لقطة سينمائية ثابتة تنتقل إليها الكاميرا بنعومة.
  function shot(pos, look, {cut = false, k = 1.6} = {}) { rig.goal = {pos: V(...pos), look: V(...look), k}; rig.mode = 'frame'; rig.cut = cut; }
  function release(yaw) { rig.mode = 'follow'; rig.goal = null; if (yaw !== undefined) rig.yaw = yaw; rig.idle = 0; }
  const out = V();
  function project(x, y, z) { out.set(x, y, z).project(camera); return {x: (out.x + 1) / 2 * rig.w, y: (1 - out.y) / 2 * rig.h, front: out.z < 1}; }
  function resize() {
    rig.w = host.clientWidth || innerWidth; rig.h = host.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, quality === 2 ? 2 : 1.5, Math.sqrt((quality === 2 ? 3200000 : 1150000) / (rig.w * rig.h))) * scale);
    renderer.setSize(rig.w, rig.h, false); canvas.style.width = canvas.style.height = '100%';
    camera.aspect = rig.w / rig.h; camera.fov = camera.aspect < 1 ? 56 : 48; camera.updateProjectionMatrix();
    points.material.uniforms.px.value = renderer.domElement.height * .9;
  }
  // يخفض دقة العرض تلقائيًا إذا بطؤ الجهاز.
  let scale = 1, slow = 0, frames = 0;
  function pace(dt) {
    if (++frames < 90 || document.hidden) return;
    slow = damp(slow, dt, .8, dt);
    if (slow > 1 / 26 && scale > .55) { scale = Math.max(.55, scale - .15); slow = 1 / 40; frames = 30; resize(); if (scale < .7) sun.shadow.autoUpdate = true; }
  }
  function render(dt, t, focus) {
    pace(dt); // قبل الرسم: تغيير الدقة يمسح اللوحة
    Kit.time.value = t; seaMat.uniforms.uTime.value = t; drift(dt);
    camera.position.copy(rig.pos); camera.lookAt(rig.look);
    if (Math.abs(rig.offX) + Math.abs(rig.offY) > .002) camera.setViewOffset(rig.w, rig.h, -rig.offX * rig.w / 2, rig.offY * rig.h / 2, rig.w, rig.h); else if (camera.view?.enabled) camera.clearViewOffset();
    camera.updateMatrixWorld();
    sky.position.copy(camera.position); const clouds = backdrop?.getObjectByName('clouds'); if (clouds) clouds.rotation.y = t * .004;
    { const buffer = renderer.domElement, q = out.set(focus.x, focus.y + .95, focus.z).project(camera), depth = a2.set(focus.x, focus.y + .95, focus.z).distanceTo(camera.position);
      Kit.focus.value.set((q.x + 1) / 2 * buffer.width, (q.y + 1) / 2 * buffer.height, depth - 1.1, rig.mode === 'follow' ? buffer.height * 1.5 / depth : 0); }
    // تثبيت الظل على شبكة البكسل حتى لا يرتجف
    const step = span * 2 / sun.shadow.mapSize.x, fx = Math.round(focus.x / step) * step, fz = Math.round(focus.z / step) * step;
    const fy = focus.floor ?? focus.y; sun.target.position.set(fx, fy, fz); sun.position.set(fx + sunWay.x * 50, fy + sunWay.y * 50, fz + sunWay.z * 50);
    renderer.info.reset(); renderer.render(scene, camera);
  }
  function dispose() { if (backdrop) Kit.dispose(backdrop); seaMat.uniforms.depth.value?.dispose(); Kit.dispose(scene); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); }
  resize();
  return {T, scene, camera, renderer, canvas, rig, theme, puff, burst, follow, frame, hold, shot, release, project, resize, render, dispose, get scale() { return scale; }};
}
// حركة الدب: تسارع وكبح، سماح بعد الحافة، وتخزين ضغطة القفز.
function createWalker() {
  const p = {x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, heading: 0, air: false, speed: 0, floorY: 0, body: null};
  const SPEED = 6.6, COYOTE = .12, BUFFER = .15, JUMP = 9.9;
  let sinceGround = 0, sinceJump = 9, safe = {x: 0, y: 0, z: 0}, held = false, safeTimer = 0;
  const events = {jump() {}, land() {}, splash() {}, step() {}};
  let stride = 0;
  function place(x, y, z, heading) { Object.assign(p, {x, y, z, vx: 0, vy: 0, vz: 0, air: false, speed: 0, floorY: y, body: null}); if (heading !== undefined) p.heading = heading; safe = {x, y, z}; sinceGround = 0; sinceJump = 9; }
  function press() { sinceJump = 0; held = true; }
  function step(dt, ground, wx, wz) {
    const wish = Math.min(1, Math.hypot(wx, wz)), rate = (p.air ? 24 : wish > .05 ? 46 : 58) * dt;
    const dvx = wx * SPEED - p.vx, dvz = wz * SPEED - p.vz, d = Math.hypot(dvx, dvz), k = d > rate ? rate / d : 1;
    p.vx += dvx * k; p.vz += dvz * k;
    sinceGround += dt; sinceJump += dt; if (!p.air) sinceGround = 0;
    if (sinceJump < BUFFER && sinceGround < COYOTE) { p.vy = JUMP; p.air = true; sinceJump = 9; sinceGround = 9; events.jump(); }
    // الجدران والمنحدرات الحادة وحافة الماء
    const feet = p.y; let nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
    ({x: nx, z: nz} = ground.push(nx, nz, feet));
    const can = (x, z) => {
      const f = ground.floor(x, z, feet);
      if (f.y > feet + .5) return false;
      if (Math.abs(x) > ground.size / 2 - 2 || Math.abs(z) > ground.size / 2 - 2) return false;
      if (p.air || p.body || f.body) return true;
      if (f.y < WATER - .3 && ground.height(p.x, p.z) >= f.y) return false;
      const len = Math.hypot(x - p.x, z - p.z); if (len < 1e-5) return true;
      return (ground.height(p.x + (x - p.x) / len * .35, p.z + (z - p.z) / len * .35) - ground.height(p.x, p.z)) / .35 < 1.25;
    };
    if (can(nx, nz)) { p.x = nx; p.z = nz; }
    else if (can(nx, p.z)) { p.x = nx; p.vz *= .5; }
    else if (can(p.x, nz)) { p.z = nz; p.vx *= .5; }
    else { p.vx *= .3; p.vz *= .3; }
    const f = ground.floor(p.x, p.z, p.air && p.vy > 0 ? p.y - .3 : p.y);
    p.floorY = f.y;
    if (p.air) {
      p.vy -= (p.vy > 0 && held ? 23 : 34) * dt; p.y += p.vy * dt;
      if (p.vy <= 0 && p.y <= f.y) { const force = Math.min(1, -p.vy / 14); p.y = f.y; p.air = false; p.vy = 0; p.body = f.body; events.land(force); }
    } else if (p.y - f.y > .55) { p.air = true; p.vy = 0; p.body = null; }
    else { p.y = f.y; p.body = f.body; }
    if (p.y < WATER - .55 && !p.body) { events.splash(p.x, p.z); const s = safe; place(s.x, s.y, s.z); p.y += .9; p.air = true; return true; }
    p.speed = Math.hypot(p.vx, p.vz) / SPEED;
    if (wish > .05) p.heading += Math.atan2(Math.sin(Math.atan2(wx, wz) - p.heading), Math.cos(Math.atan2(wx, wz) - p.heading)) * Math.min(1, dt * 13);
    if (!p.air) { stride += p.speed * SPEED * dt; if (stride > 1.55) { stride = 0; events.step(p.body?.surface); }
      safeTimer += dt; if (safeTimer > .25 && p.y > WATER + .15 && !p.body?.moving) { const q = ground.floor(p.x + p.vx * .08, p.z + p.vz * .08, p.y); if (Math.abs(q.y - p.y) < .5) { safe = {x: p.x, y: p.y, z: p.z}; safeTimer = 0; } } }
    return false;
  }
  return {p, events, place, press, release() { held = false; }, step(dt, ground, wx, wz) { const n = Math.max(1, Math.ceil(dt / (1 / 60))); for (let i = 0; i < n; i++) if (step(dt / n, ground, wx, wz)) break; }, get safe() { return safe; }};
}
