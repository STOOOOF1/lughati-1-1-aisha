/* كهوف الصدى: وادٍ من البلورات مفتوح على سماء الغروب وبحيرة كالمرآة.
   أجزاء الكلمة محفورة على بلورات بترتيبها الثابت من اليمين. الجزء الصحيح يضيء ويرجع صداه ضوءًا،
   فتصعد من البحيرة قطعة من جسر البلور. ثماني قطع توصل إلى البلورة العملاقة. */
(() => {
  const RAD = Math.PI / 180, RING = 21, ANGLES = [30, 72, 112, 152, 208, 248, 288, 330], LEAN = [.12, -.5, .5, -.42, .42, -.55, .5, -.15];
  const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  const rise = a => 1.35 + .95 * (1 - Math.cos(a)) + .22 * Math.sin(a * 3);
  const on = (deg, r = RING) => ({x: Math.sin(deg * RAD) * r, z: Math.cos(deg * RAD) * r});
  const LEDGE = on(188, 31.6);
  const PINK = '#ff9ee6', TEAL = '#58f0e0', VIOLET = '#a78bff', BLUE = '#6fb8ff', GOLD = '#ffd98a';

  // بلورة سداسية مسطّحة الأوجه: نصف قطرها 1 وارتفاعها 1.
  function crystal(T, tip = .22) {
    const P = [], C = [], ring = (k, r, y) => [Math.sin(k * Math.PI / 3) * r, y, Math.cos(k * Math.PI / 3) * r], apex = [tip, 1, -tip * .6];
    const shoulder = k => .6 + [.1, 0, .14, .04, .12, .02][k % 6], tri = (a, b, c, s) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) C.push(s, s, s); };
    for (let k = 0; k < 6; k++) {
      const s = [1, .8, .92, .7, .86, .76][k], a = ring(k, .74, 0), b = ring(k + 1, .74, 0), c = ring(k, 1, .2), d = ring(k + 1, 1, .2), e = ring(k, .84, shoulder(k)), f = ring(k + 1, .84, shoulder(k + 1));
      tri(a, b, d, s * .7); tri(a, d, c, s * .7); tri(c, d, f, s); tri(c, f, e, s); tri(e, f, apex, s * 1.18);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    g.setIndex(Array.from({length: P.length / 3}, (_, i) => i)); return g;
  }
  // خامة البلور: خافتة عند 0 ومضيئة من الداخل عند 1. مع التكرار تؤخذ القوة من صفة lit لكل بلورة.
  const gem = (T, power = 1, tint = '#fff') => new T.ShaderMaterial({vertexColors: true, uniforms: {power: {value: power}, time: Kit.time, tint: {value: new T.Color(tint)}},
    vertexShader: `varying vec3 vN, vP, vC; varying float vL; uniform float power;
      #ifdef USE_INSTANCING
      attribute float lit;
      #endif
      void main(){ vec4 p = vec4(position, 1.); vec3 n = normal; vC = color; vL = power;
        #ifdef USE_INSTANCING
        p = instanceMatrix * p; mat3 m = mat3(instanceMatrix); n /= vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])); n = m * n; vL = lit;
        #endif
        #ifdef USE_INSTANCING_COLOR
        vC *= instanceColor;
        #endif
        p = modelMatrix * p; vP = p.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 vN, vP, vC; varying float vL; uniform float time; uniform vec3 tint;
      void main(){ float near = distance(cameraPosition, vP); if (near < 6. && fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(.0671, .00584)))) > (near - 2.5) / 3.5) discard;
        vec3 vC = vC * tint, n = normalize(vN), v = normalize(cameraPosition - vP); float l = .5 + .5 * dot(n, normalize(vec3(-.45, .8, .5))), rim = pow(1. - abs(dot(n, v)), 2.2);
        float grey = dot(vC, vec3(.3, .5, .2)); vec3 dim = mix(vec3(grey) * vec3(.82, .76, 1.05), vC, .66) * (.36 + .62 * l) + rim * .12;
        float band = smoothstep(.82, 1., sin(dot(vP, vec3(.55, .9, .35)) * 1.5 - time * 1.4)) * .22;
        vec3 lit = mix(vC * (.72 + .5 * l), vec3(1.), .12 + .5 * rim + band);
        gl_FragColor = vec4(mix(dim, lit, clamp(vL, 0., 1.2)), 1.);
        #include <colorspace_fragment>
      }`});
  // هالة ضوء تجمع على ما خلفها. face: تواجه الكاميرا دائمًا.
  const halo = (T, color, face = true) => new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {color: {value: new T.Color(color)}, power: {value: 0}},
    vertexShader: `varying vec2 q; varying float vL; varying vec3 vC; uniform float power; uniform vec3 color;
      #ifdef USE_INSTANCING
      attribute float lit;
      #endif
      void main(){ q = uv * 2. - 1.; vL = power; vC = color; vec4 p = vec4(position, 1.);
        #ifdef USE_INSTANCING
        p = instanceMatrix * p; vL = lit;
        #endif
        #ifdef USE_INSTANCING_COLOR
        vC = instanceColor;
        #endif
        ${face ? 'vec4 c = modelViewMatrix * vec4(0., 0., 0., 1.); c.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * c;' : 'gl_Position = projectionMatrix * modelViewMatrix * p;'} }`,
    fragmentShader: `varying vec2 q; varying float vL; varying vec3 vC; void main(){ float d = 1. - clamp(length(q), 0., 1.); gl_FragColor = vec4(vC * vL * d * d, 1.); }`});

  // حلقة صدى ناعمة الحافتين
  const wave = T => new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: {color: {value: new T.Color()}, power: {value: 0}},
    vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 q; uniform vec3 color; uniform float power; void main(){ float d = length(q), a = smoothstep(.62, .93, d) * smoothstep(1., .95, d) + .12 * smoothstep(1., .2, d); gl_FragColor = vec4(mix(color, vec3(1.), .25) * a * power, 1.); }'});

  Zones[5] = {
    title: 'كهوف الصدى', surface: 'stone', ambient: [['drip', 0, .5], ['drip', 0, .35], ['crystal', 3, .14], ['owl', 0, .16], ['wind', 0, .2]],
    theme: {sky: ['#3b3aa6', '#8f74e6', '#ffc3e4'], fog: ['#c9aef2', 60, 240], hemi: ['#f3ecff', '#b7a0ee', 1.95], sun: ['#ffe2f0', 1.75], sunWay: [-.45, .8, .5], sea: ['#7be6ea', '#6a62d8'], glow: '#ff9fd8', stars: 1, mountains: false, cloudTint: '#ffcdf0'},
    start: {x: 0, z: 30.5, yaw: Math.PI},
    spots: ANGLES.map((d, i) => ({...on(d), yaw: d * RAD + Math.PI + LEAN[i]})),
    ground: {
      size: 96, seed: 23, level: 1.35,
      colors: {grass: '#5aa9b5', grass2: '#7fd6c8', path: '#eadffb', edge: '#a48fe0', sand: '#d9cdf7', cliff: '#b9a2f0', ink: '#6a50b8'},
      base(x, z) {
        const r = Math.hypot(x, z), a = Math.atan2(x, z), n = Math.sin(a * 5 + 1) * 1.1 + Math.sin(a * 11) * .7;
        if (r < 19) return -2.9 + (rise(a) + 2.9) * smooth(14.4, 18.4, r + Math.sin(a * 7) * .35);
        const gorge = z > 0 ? 1 - smooth(14, 22, z) * (1 - smooth(4.6, 9.5, Math.abs(x) + n * .3)) * (1 - smooth(37, 42, z)) : 1;
        let wall = smooth(25.8 + n * .7, 37 + n, r) * (10.8 + n) * (1 - .55 * smooth(.3, .05, Math.abs(Math.abs(a) - 2.2) / 1.2)) * gorge; const step = 3.6;
        // تجويف خلف كل بقعة حتى لا يحجب الجدار الدب عن كاميرا الجوال الطولية
        for (const [i, d] of ANGLES.entries()) { const q = on(d), w = d * RAD + LEAN[i], dx = x - q.x, dz = z - q.z, back = dx * Math.sin(w) + dz * Math.cos(w), side = Math.abs(dx * Math.cos(w) - dz * Math.sin(w)); if (back > 0) wall = Math.min(wall, .16 * Math.max(0, back - 3) + smooth(3.6, 8, side) * 16 + smooth(15.5, 19, back) * 16); }
        const f = wall / step % 1;
        return rise(a) + (Math.floor(wall / step) + (wall < 2 ? f : smooth(.1, .42, f))) * step - smooth(42, 48, r) * 19;
      },
      paths: [
        {points: Array.from({length: 49}, (_, i) => { const a = i * Math.PI / 24; return [Math.sin(a) * RING, Math.cos(a) * RING, rise(a)]; }), width: 5.2, soft: 3},
        {points: [[0, 37], [0, 18.2]], width: 5, soft: 2.6},
      ],
      flats: [...ANGLES.map(d => ({...on(d), r: 3.9, h: rise(d * RAD), soft: 2.6})), {x: 0, z: 0, r: 5.2, h: 1.5, soft: 1.7}, {...LEDGE, r: 2, h: 9, soft: 2.6, hidden: true}],
      paint(c, at, k) { // برك ضوء ملوّنة تحت الفطر والبلور
        let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
        c.globalCompositeOperation = 'screen';
        for (let i = 0; i < 70; i++) { const a = rnd() * 6.283, r = 17 + rnd() * 22, x = at(Math.sin(a) * r), y = at(Math.cos(a) * r), R = (1.4 + rnd() * 2.6) * k, g = c.createRadialGradient(x, y, 0, x, y, R), t = [PINK, TEAL, VIOLET][i % 3]; g.addColorStop(0, t + '88'); g.addColorStop(1, t + '00'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); }
        c.globalCompositeOperation = 'source-over'; c.fillStyle = '#ffffff';
        for (let i = 0; i < 420; i++) { c.globalAlpha = .25 + rnd() * .5; c.beginPath(); c.arc(at(rnd() * 90 - 45), at(rnd() * 90 - 45), (.03 + rnd() * .06) * k, 0, 7); c.fill(); }
        c.globalAlpha = 1;
      },
    },
    build(z) {
      const {T, ground, statics: b} = z, V = (x, y, zz) => new T.Vector3(x, y, zz), glow = new Kit.Builder(), geo = crystal(T), many = geo.clone(), m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(0, 0, 0, 'YXZ'), p3 = V(0, 0, 0), s3 = V(1, 1, 1), tone = new T.Color();
      const matrix = (x, y, zz, sx, sy, sz, rx = 0, ry = 0, rz = 0) => m4.compose(p3.set(x, y, zz), q4.setFromEuler(e3.set(rx, ry, rz)), s3.set(sx, sy, sz));

      // ---- كل البلور المتناثر في نداء رسم واحد. spot: يضيء مع إجابة هذه البقعة.
      const gems = [], tints = [TEAL, PINK, VIOLET, BLUE];
      function cluster(x, zz, size, {spot = -1, lit = .5, color, n = 5, y} = {}) {
        const y0 = (y ?? ground.height(x, zz)) - .25, base = z.random() * 6;
        for (let i = 0; i < n; i++) { const a = base + i * 2.4, d = i ? size * (.24 + z.random() * .16) : 0, h = size * (i ? .5 + z.random() * .45 : 1.35);
          gems.push({x: x + Math.sin(a) * d, y: y0, z: zz + Math.cos(a) * d, r: size * (i ? .15 : .24), h, rx: i ? Math.cos(a) * .42 : .04, rz: i ? -Math.sin(a) * .42 : .05, ry: a, spot, lit, color: color || tints[(i + gems.length) % 4], far: Math.hypot(d, 0)}); }
      }
      const spotGems = z.spots.map((s, i) => {
        const main = [TEAL, PINK, BLUE, VIOLET, PINK, TEAL, VIOLET, BLUE][i];
        for (const [side, f, size] of [[5.6, 3.4, 2.5], [-5.6, 3.6, 2.7], [7.4, 1, 1.7], [-7.4, .8, 1.6], [3.4, 6.6, 1.5], [-3.2, 6.8, 1.6]]) {
          let {x, z: zz} = z.at(i, side, f), guard = 0; while (z.onPath(x, zz) < .5 && guard++ < 14) { const r = Math.hypot(x, zz), k = r > RING ? 1.03 : .97; x *= k; zz *= k; }
          if (ground.height(x, zz) > -1.6 && !behind({x, z: zz})) cluster(x, zz, size, {spot: i, lit: .08, color: main, n: 5});
        }
        return main;
      });
      // بلور الجدران والممر
      for (let i = 0; i < 32; i++) { const a = i * 11.25 + z.rand(-3, 3), r = z.rand(26, 38), q = on(a, r); if (z.onPath(q.x, q.z) < 1.2 || Math.hypot(q.x - LEDGE.x, q.z - LEDGE.z) < 3.4 || behind(q)) continue; cluster(q.x, q.z, z.rand(1.4, 3.4), {n: 4, lit: .62}); }
      for (const [x, zz, s] of [[5.6, 33.4, 2.2], [-5.4, 30, 2.6], [5.2, 26, 1.6], [-5.8, 24.6, 1.5], [6.6, 29, 3]]) cluster(x, zz, s, {n: 5, lit: .8});
      // هل تقف كاميرا نشاط هنا؟
      function behind(q) { return z.spots.some(s => { const dx = q.x - s.x, dz = q.z - s.z, back = -(dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw)), side = Math.abs(dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)); return back > -.5 && back < 21 && side < 3.4 + back * .16; }); }
      const shardFrom = gems.length; for (let i = 0; i < 12; i++) gems.push({x: 0, y: 6, z: 0, r: .14 + i % 3 * .05, h: .7 + i % 3 * .2, spot: 8, lit: 0, color: tints[i % 4], rx: 0, ry: i, rz: .3});
      { const keep = new T.Mesh(geo, Kit.mat); keep.visible = false; z.root.add(keep); } // يحرّر هندسة البلورة مع المنطقة
      const cloud = new T.InstancedMesh(many, gem(T), gems.length), lit = new Float32Array(gems.length);
      gems.forEach((g, i) => { cloud.setMatrixAt(i, matrix(g.x, g.y, g.z, g.r, g.h, g.r, g.rx, g.ry, g.rz)); cloud.setColorAt(i, tone.set(g.color)); lit[i] = g.lit; });
      many.setAttribute('lit', new T.InstancedBufferAttribute(lit, 1)); cloud.castShadow = z.quality === 2; cloud.frustumCulled = false; z.root.add(cloud);
      function light(i, k) { // k من 0 إلى 1: موجة الصدى تنتشر من البلورة إلى ما حولها
        const s = z.spots[i]; gems.forEach((g, n) => { if (g.spot === i) lit[n] = .08 + .92 * Math.max(0, Math.min(1, k * 2.2 - Math.hypot(g.x - s.x, g.z - s.z) / 8)); }); many.attributes.lit.needsUpdate = true; pools.set(i, k);
      }
      // ---- بركة ضوء على الأرض عند كل بقعة
      const plate = new T.PlaneGeometry(1, 1); plate.rotateX(-Math.PI / 2); const poolLit = new Float32Array(8), pool = new T.InstancedMesh(plate, halo(T, '#fff', false), 8);
      z.spots.forEach((s, i) => { pool.setMatrixAt(i, matrix(s.x, ground.height(s.x, s.z) + .06, s.z, 9.5, 1, 9.5)); pool.setColorAt(i, tone.set(spotGems[i])); });
      plate.setAttribute('lit', new T.InstancedBufferAttribute(poolLit, 1)); pool.frustumCulled = false; z.root.add(pool); const pools = {set(i, k) { poolLit[i] = .17 * k; plate.attributes.lit.needsUpdate = true; }};

      // ---- البحيرة: مرآة تعكس السماء والجدران والبلورة العملاقة، وتتموّج مع الصدى
      let lake; const ripples = [V(0, 0, -9), V(0, 0, -9), V(0, 0, -9)]; let ripple = 0;
      { const R = 17, A = 60, P = [], H = [], I = []; for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2, r = j / R * 19.4, x = Math.sin(a) * r, zz = Math.cos(a) * r; P.push(x, .03, zz); H.push(ground.height(x, zz)); if (j && i) { const k = j * (A + 1) + i, u = k - A - 1; I.push(u - 1, k - 1, k, u - 1, k, u); } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('bed', new T.Float32BufferAttribute(H, 1)); g.setIndex(I);
        const c = v => ({value: new T.Color(v)});
        lake = new T.Mesh(g, new T.ShaderMaterial({uniforms: {time: Kit.time, power: {value: 0}, top: c('#3b3aa6'), mid: c('#8f74e6'), low: c('#ffc3e4'), rock: c('#8d75d6'), deep: c('#3f4fb0'), gemA: c(TEAL), gemB: c('#b48cff'), shore: c('#9ffcf2'), rings: {value: ripples}},
          vertexShader: 'attribute float bed; varying vec3 w; varying float h; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; h = bed; gl_Position = projectionMatrix * viewMatrix * p; }',
          fragmentShader: `varying vec3 w; varying float h; uniform float time, power; uniform vec3 top, mid, low, rock, deep, gemA, gemB, shore, rings[3];
            void main(){ vec3 v = normalize(w - cameraPosition); vec2 n = vec2(sin(w.x * 1.7 + time * .8 + sin(w.z * 1.1)), sin(w.z * 1.9 - time * .7 + sin(w.x * 1.3))) * .012; float wave = 0.;
              for (int i = 0; i < 3; i++) { float age = time - rings[i].z, d = distance(w.xz, rings[i].xy), k = exp(-pow((d - age * 5.) * 1.3, 2.)) * smoothstep(4., .2, age) * step(0., age); wave += k; n += normalize(w.xz - rings[i].xy + .001) * k * .1 * sin((d - age * 5.) * 5.); }
              vec3 r = normalize(reflect(v, normalize(vec3(n.x, 1., n.y)))); float y = max(r.y, .001);
              vec3 c = mix(low, mid, smoothstep(-.02, .16, y)); c = mix(c, top, smoothstep(.14, .62, y));
              vec3 g = floor(r * 90.); float s = fract(sin(dot(g, vec3(12.9, 78.2, 37.7))) * 43758.5); c += step(.985, s) * smoothstep(.35, .05, length(fract(r * 90.) - .5)) * smoothstep(.1, .3, y);
              vec2 f = r.xz; float a = dot(f, f), bb = dot(w.xz, f), t = (-bb + sqrt(max(0., bb * bb - a * (dot(w.xz, w.xz) - 1050.)))) / a, up = r.y * t; vec2 hit = w.xz + f * t; float an = atan(hit.x, hit.y);
              float tall = 12.5 + sin(an * 5. + 1.) * 1.6 + sin(an * 11.) * 1.2 + sin(an * 31.) * .5; tall *= .8 * mix(1., .25, smoothstep(6., 3., abs(hit.x)) * step(0., hit.y));
              c = mix(c, rock * (.78 + .3 * smoothstep(0., 1., fract(up / 3.6))), smoothstep(tall + .3, tall - .3, up));
              for (int i = 0; i < 3; i++) { vec2 ax = i == 0 ? vec2(0., -.6) : i == 1 ? vec2(-2., .2) : vec2(1.9, -.9); float size = i == 0 ? 1. : .52; vec2 e = ax - w.xz; float tt = dot(e, f) / a; if (tt < 0.) continue; float dd = length(w.xz + f * tt - ax), yy = r.y * tt - 1.2, top1 = 12.4 * size, wide = 2.05 * size * (1. - smoothstep(top1 * .62, top1, yy)); float in1 = smoothstep(wide, wide * .8, dd) * step(yy, top1) * step(.05, wide);
                c = mix(c, mix(mix(gemB, gemA, clamp(yy / top1, 0., 1.)) * .75, mix(gemB, vec3(1.), .55), power), in1 * .9); c += gemA * power * .3 * exp(-dd * .35) * smoothstep(18., 4., yy); }
              float facing = 1. - abs(v.y); c = mix(deep, c, .62 + .36 * facing); c += shore * (smoothstep(-.55, -.02, h) * .5 + smoothstep(.1, .0, abs(h + .5 + .1 * sin(time + w.x + w.z))) * .3) + shore * wave * .3;
              gl_FragColor = vec4(c, 1.);
              #include <colorspace_fragment>
            }`}));
        lake.frustumCulled = false; z.root.add(lake); }
      const rippleAt = (x, zz) => { ripples[ripple++ % 3].set(x, zz, Kit.time.value); };

      // ---- الجزيرة والبلورة العملاقة
      const heart = gem(T, .1), giant = new T.Mesh(new Kit.Builder()
        .add(geo, null, {x: 0, y: .8, z: -.6, sx: 2, sy: 12.4, sz: 2, ry: .3, tint: '#8fd8ff'}).add(geo, null, {x: -1.9, y: .8, z: .2, sx: 1.1, sy: 7.2, sz: 1.1, rz: .22, ry: 1, tint: '#c79bff'})
        .add(geo, null, {x: 1.8, y: .8, z: -.9, sx: 1.05, sy: 6.6, sz: 1.05, rz: -.25, rx: -.05, ry: 2, tint: '#7ff2e4'}).add(geo, null, {x: -.7, y: .8, z: -2.3, sx: .9, sy: 5, sz: .9, rx: -.32, ry: .5, tint: '#ff9ee6'}).add(geo, null, {x: .9, y: .8, z: .9, sx: .7, sy: 3.4, sz: .7, rx: .26, rz: -.12, ry: 2.2, tint: '#ffb3ea'})
        .add(geo, null, {x: -1.1, y: .8, z: 1.1, sx: .55, sy: 2.4, sz: .55, rx: .3, rz: .2, ry: 1.2, tint: '#9fe8ff'}).geometry(), heart); giant.castShadow = true; z.root.add(giant);
      ground.solid({x: 0, z: -.7, r: 2.7, y1: 12, surface: 'stone', sight: false});
      const aura = new T.Mesh(new T.PlaneGeometry(1, 1), halo(T, '#bfa6ff')); aura.position.set(0, 7.5, -.6); aura.renderOrder = 2; z.root.add(aura);
      const rays = new T.Mesh((() => { const g = new T.BufferGeometry(), P = [], U = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, w = .1 + i % 3 * .05, h = 15 + i % 4 * 3, f = (x, y, t, u) => { P.push(Math.sin(x) * y, t, Math.cos(x) * y); U.push(u, t / h); }; f(a, 1, 0, 0); f(a + w, 7.5, h, 1); f(a - w, 7.5, h, -1); } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return g; })(),
        new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: {power: {value: 0}}, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; uniform float power; void main(){ gl_FragColor = vec4(vec3(.62, .8, 1.) * power * (1. - q.y) * smoothstep(0., .12, q.y) * .42, 1.); }'}));
      rays.position.set(0, 5.5, -.6); rays.renderOrder = 2; rays.visible = false; z.root.add(rays);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 360 + 12, q = on(a, 5.5 + i % 2 * .4); if (Math.abs(q.x) < 2 && q.z > 0) continue; b.rock(.55 + i % 3 * .22, 0x9a86dc, {x: q.x, y: ground.height(q.x, q.z), z: q.z, ry: i, sy: .8}); }

      // ---- الجسر: ثماني قطع بلور تصعد من البحيرة
      const LEN = 1.5, deck = j => ({z: 17.2 - LEN * (j + .5), y: 1.42 + Math.sin((j + .5) / 8 * Math.PI) * .95});
      const piece = new Kit.Builder().box(3, .42, LEN - .1, 0xe9e2ff, {y: -.24, r: .1}).box(2.3, .1, LEN - .4, 0xffffff, {y: -.03, r: .04});
      for (const s of [-1, 1]) piece.add(geo, null, {x: s * 1.36, y: -.1, sx: .16, sy: .95, sz: .16, ry: s, tint: '#ffffff'}).add(geo, null, {x: s * .7, y: -.35, sx: .3, sy: 1.5, sz: .3, rx: Math.PI, tint: '#cfd8ff'});
      const bridgeGeo = piece.geometry();
      const bridgeLit = new Float32Array(8).fill(.8), bridge = new T.InstancedMesh(bridgeGeo, gem(T), 8), walk = Array.from({length: 8}, (_, j) => ground.solid({x: 0, z: deck(j).z, hw: 1.5, hd: LEN / 2 + .06, y0: deck(j).y - .5, y1: deck(j).y, walk: true, on: false, surface: 'stone', sight: false}));
      bridgeGeo.setAttribute('lit', new T.InstancedBufferAttribute(bridgeLit, 1)); bridge.frustumCulled = false; z.root.add(bridge);
      ['#46e8d2', '#4fdcf0', '#62bdff', '#86a4ff', '#a98fff', '#cb86ff', '#ee86ef', '#ff8fcf'].forEach((c, j) => bridge.setColorAt(j, tone.set(c)));
      function raise(j, k, tilt = 0) { const d = deck(j); bridge.setMatrixAt(j, matrix(0, d.y - (1 - k) * 4.6, d.z, k > .001 ? 1 : 0, 1, 1, tilt, 0, tilt * .6)); bridge.instanceMatrix.needsUpdate = true; }
      // مواضع القطع الناقصة: أحجار خافتة تحت سطح الماء
      for (let j = 0; j < 8; j++) for (const s of [-1, 1]) b.rock(.3, 0xb9a6f2, {x: s * 1.15, y: .02, z: deck(j).z, ry: j + s, sy: .5});
      for (const s of [-1, 1]) { b.cyl(.32, .42, 1.9, 0x9c86e2, {x: s * 2.1, y: rise(0) + .7, z: 18.2, seg: 6}); cluster0(s); }
      function cluster0(s) { glow.sphere(.3, 0xc8fff6, {x: s * 2.1, y: rise(0) + 1.9, z: 18.2, seg: 10}); }

      // ---- الفطر المضيء
      function mushroom(x, zz, s, color, y = ground.height(x, zz)) {
        const c = tone.set(color).clone(), dark = c.clone().multiplyScalar(.72), rim = c.clone().lerp(new T.Color('#fff'), .65), seg = s > 1.2 ? 14 : 8, lean = z.rand(-.08, .08);
        b.push({x, y: y - .08, z: zz, s, rz: lean}); b.cyl(.15, .24, 1.1, 0xf6eaff, {y: .5, seg: s > 1.2 ? 9 : 6, shade: .3, shadow: s > .7}).sphere(.72, dark.getHex(), {y: 1, sy: .62, seg, shadow: s > .7}); b.pop();
        glow.push({x, y: y - .08, z: zz, s, rz: lean}); glow.cyl(.66, .3, .16, rim.getHex(), {y: .93, seg: seg - 1}); if (s > .55) for (let i = 0; i < 6; i++) { const a = i * 1.05 + s, u = i % 2 ? .5 : .85; glow.push({y: 1, sy: .62, ry: a}).push({rx: u}).cyl(.05 + i % 2 * .03, .1 + i % 2 * .04, .05, rim.getHex(), {y: .725, seg: 6}).pop().pop(); } glow.pop();
      }
      const caps = ['#ff7fd0', '#37d8cf', '#9a78ff', '#57a8ff'];
      for (let i = 0, t = 0; i < 60 && t < 900; t++) { const q = on(z.rand(0, 360), z.rand(16.6, 38)); if (z.onPath(q.x, q.z) < .55 || ground.height(q.x, q.z) < .3 || ground.slope(q.x, q.z) > .75 || behind(q)) continue; const big = i % 9 === 0 && z.onPath(q.x, q.z) > 2.2; mushroom(q.x, q.z, big ? z.rand(1.8, 3) : z.rand(.3, .85), caps[i % 4]); if (big) ground.solid({x: q.x, z: q.z, r: .6, y1: 12, sight: false}); i++; }
      // مسار القفز: فطر عملاق يصعد إلى حافة عالية فيها الريشة
      [[167, 25.4, 4.5], [173, 27.8, 5.7], [180, 26.6, 6.9], [185.4, 29, 8.1]].forEach(([d, r, top], i) => { const q = on(d, r), c = tone.set(caps[i]).clone(), y = ground.height(q.x, q.z);
        b.cyl(.34, .55, top - y + .4, 0xf6eaff, {x: q.x, y: (top + y) / 2 - .4, z: q.z, seg: 12}).sphere(1.6, c.getHex(), {x: q.x, y: top - .52, z: q.z, sy: .36, seg: 18}).cyl(1.12, 1.4, .2, c.lerp(new T.Color('#fff'), .55).getHex(), {x: q.x, y: top - .1, z: q.z, seg: 20});
        glow.cyl(1.5, .7, .2, c.getHex(), {x: q.x, y: top - .74, z: q.z, seg: 18}); ground.solid({x: q.x, z: q.z, r: 1.45, y0: top - .8, y1: top, surface: 'wood', sight: false}); });
      b.model('chest-gold', {x: LEDGE.x * 1.045, y: 9, z: LEDGE.z * 1.045, s: 1, ry: 8 * RAD});
      z.quill = {x: LEDGE.x, y: 9, z: LEDGE.z};
      z.letters = [{...on(14, 21)}, {...on(180, 20.6)}, {...on(309, 20.5), up: 1.4}];

      // ---- الشلال وبوابة الوادي والأعمدة
      const fall = on(90, 28.6), fy = ground.height(on(90, 26).x, 0), water = new T.Mesh(new T.PlaneGeometry(3.4, 11, 1, 1), new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {time: Kit.time}, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `varying vec2 q; uniform float time; void main(){ float x = q.x * 9., s = sin(x * 2.1) * .5 + sin(x * 5.3) * .3, a = fract(q.y * 2.2 + time * .9 + s), b = fract(q.y * 3.4 + time * 1.3 + s * 1.7 + floor(x) * .37); vec3 c = mix(vec3(.36, .72, .93), vec3(.93, 1., 1.), smoothstep(.55, 1., a) * .6 + smoothstep(.7, 1., b) * .5 + smoothstep(.12, 0., q.y)); gl_FragColor = vec4(c, .94 * smoothstep(0., .08, q.x) * smoothstep(1., .92, q.x));
          #include <colorspace_fragment>
        }`}));
      water.position.set(fall.x - .4, fy + 5.1, 0); water.rotation.set(0, -Math.PI / 2, 0); z.root.add(water);
      b.cyl(2.7, 2.9, .7, 0x9a86dc, {x: fall.x - 1.9, y: fy + .2, z: 0, seg: 12}); glow.cyl(2.3, 2.3, .1, 0x8fe6f2, {x: fall.x - 1.9, y: fy + .53, z: 0, seg: 18}); ground.solid({x: fall.x - 1.9, z: 0, r: 2.8, y1: fy + 3, sight: false});
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.rock(.62 + i % 3 * .16, [0x9a86dc, 0xb6a3ec, 0x8874cf][i % 3], {x: fall.x - 1.9 + Math.sin(a) * 2.7, y: fy + .4, z: Math.cos(a) * 2.7, ry: i}); }
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.rock(1.9 - i * .15, [0x9a86dc, 0xb6a3ec][i % 2], {x: fall.x + .5, y: fy + 1 + i * 2.7, z: s * (2.7 + i % 2 * .3), ry: i * 1.3 + s, sy: 1.1}); b.rock(2.2, 0xb6a3ec, {x: fall.x + 1.2, y: fy + 11.2, z: 0, sz: 1.6, sy: .7});
      // قوس من الصخر عند المدخل يؤطر البلورة
      for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI, x = Math.cos(a) * 8.2, y = Math.sin(a) * 8.6; b.rock(1.75 - Math.sin(a) * .35 + i % 2 * .2, [0xa793e6, 0x9380d8, 0xbba8f0][i % 3], {x, y: y + 1, z: 25.4 + i % 3 * .3, ry: i * 1.7, rz: i, sz: .95}); if (i > 2 && i < 10 && i !== 6) glow.add(geo, tone.set(tints[i % 4]).clone().lerp(new T.Color('#fff'), .3).getHex(), {x: x * .84, y: y + .1, z: 25.4, sx: .16, sz: .16, sy: .9 + i % 3 * .4, rx: Math.PI}); }
      b.cyl(.13, .16, 3.4, 0x7a62c4, {x: -5.6, y: 2.7, z: 25.6, seg: 8}).cyl(.13, .16, 3.4, 0x7a62c4, {x: -3.1, y: 2.7, z: 25.1, seg: 8}); z.add(Kit.label('كُهُوفُ الصَّدَى', 3.5, .95, {font: 'Baloo', y: .66, paper: '#f3ecff', edge: '#6a50b8', color: '#4a3496'}), -4.32, 3.75, 25.52, .2); ground.solid({x: -4.35, z: 25.35, hw: 1.5, hd: .2, ry: .2, y1: 4.4, sight: false});
      // أعمدة بازلت عند سفح الجدران
      for (let i = 0; i < 46; i++) { const a = i * 7.83, q = on(a, 27.4 + z.rand(0, 3)); if (z.onPath(q.x, q.z) < 1.4 || behind(q) || Math.hypot(q.x - fall.x + 1, q.z) < 5 || Math.hypot(q.x - LEDGE.x, q.z - LEDGE.z) < 4.2 || Math.abs(q.x) < 9.5 && q.z > 0 || a > 162 && a < 190) continue;
        const y = ground.height(q.x, q.z), n = 3 + i % 3; for (let j = 0; j < n; j++) { const t = j * 2.2 + i, h = 1.6 + (i * 7 + j * 5) % 9 * .42; b.cyl(.62, .66, h + 1, [0xa895e8, 0x9382da, 0xc0aff4, 0x8673cc][(i + j) % 4], {x: q.x + Math.sin(t) * .85, y: y + h / 2 - .5, z: q.z + Math.cos(t) * .85, seg: 6, shade: .25, shadow: false}); } }
      // زنابق ونبات على حافة البحيرة
      for (let i = 0; i < 16; i++) { const q = on(i * 22.5 + 9, z.rand(9, 14.2)); if (Math.abs(q.x) < 2.8 && q.z > 0) continue; b.cyl(.62 + i % 3 * .2, .5 + i % 3 * .2, .07, i % 2 ? 0x3fc9a8 : 0x54d8c0, {x: q.x, y: .08, z: q.z, seg: 9}); if (i % 3 === 0) { for (let k = 0; k < 5; k++) b.cone(.13, .42, 0xffb8ec, {x: q.x + Math.sin(k * 1.26) * .16, y: .3, z: q.z + Math.cos(k * 1.26) * .16, rx: Math.cos(k * 1.26) * .5, rz: -Math.sin(k * 1.26) * .5, seg: 6}); glow.sphere(.11, 0xfff0b0, {x: q.x, y: .32, z: q.z, seg: 6}); } }
      for (let i = 0, t = 0; i < 34 && t < 300; t++) { const q = on(z.rand(0, 360), z.rand(16.4, 38)), y = ground.height(q.x, q.z), s = z.rand(.7, 1.35); if (z.onPath(q.x, q.z) < .9 || y < .4 || ground.slope(q.x, q.z) > .7 || behind(q)) continue; b.add(Kit.model(i % 2 ? 'bush-1-c' : 'bush-3-c'), [0x2fa79c, 0x7a6be0, 0x43c0a4, 0xc27be0][i % 4], {x: q.x, y: y - .05, z: q.z, s, ry: t, shade: .35, sway: .2 / s, shadow: false}); i++; }
      z.scatter(['flower-purple-a', 'waterplant-c'], 44, {from: 16.5, to: 37, s: [2.6, 3.8], clear: .3, sway: .2, tint: '#dfe6ff'});
      const shining = glow.mesh({shine: true}); z.root.add(shining);

      // ---- حلقات الصدى، وشرارة تحمل الصوت إلى الجسر
      const echo = Array.from({length: 4}, () => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), wave(T)); m.visible = false; m.renderOrder = 3; z.root.add(m); return m; });
      const spark = new T.Mesh(new T.PlaneGeometry(1, 1), halo(T, '#fff6d8')); spark.visible = false; spark.scale.setScalar(2.4); spark.renderOrder = 3; z.root.add(spark);

      let shown = 0, power = .1, wish = .1, live = 0;
      const level = n => n >= 8 ? 1 : .1 + n * .065;
      z.update((dt, t) => {
        power += (wish - power) * Math.min(1, dt * 1.6); heart.uniforms.power.value = power; lake.material.uniforms.power.value = power * .85;
        aura.material.uniforms.power.value = Math.max(0, power - .12) * (.62 + Math.sin(t * 1.3) * .06); aura.scale.setScalar(18 + power * 12);
        const full = wish >= 1 ? 1 : 0; rays.visible = power > .7; rays.material.uniforms.power.value = Math.max(0, (power - .7) / .3); rays.rotation.y = t * .1;
        live += (full - live) * Math.min(1, dt); if (live > .02 || full) { for (let i = 0; i < 12; i++) { const a = t * .5 + i * .5236, r = 4.1 + Math.sin(i * 2.1) * .7, g = gems[shardFrom + i]; cloud.setMatrixAt(shardFrom + i, matrix(Math.sin(a) * r, 5.4 + i % 4 * 1.7 + Math.sin(t + i) * .3, Math.cos(a) * r - .6, g.r * live, g.h * live, g.r * live, 0, a * 2, .2)); lit[shardFrom + i] = 1; } cloud.instanceMatrix.needsUpdate = true; many.attributes.lit.needsUpdate = true; }
        if (Math.random() < dt * 5) { const a = Math.random() * 6.283, r = 15 + Math.random() * 11; z.fx.puff('glow', Math.sin(a) * r, 2.5 + Math.random() * 3, Math.cos(a) * r, {n: 1, color: sprites, life: [1.6, 2.8], up: [.1, .5]}); }
        if (Math.random() < dt * 6) z.fx.puff('steam', fall.x - 1.9, fy + .6, Math.random() * 2 - 1, {n: 1, size: [.4, .8], a: .4, up: [.4, .9]});
      });
      const sprites = ['#b8fff4', '#ffd2f4', '#fff3b8'];

      function restore(n) {
        shown = n; for (let i = 0; i < 8; i++) { light(i, i < n ? 1 : 0); raise(i, i < n ? 1 : 0); walk[i].on = i < n; bridgeLit[i] = n >= 8 ? 1 : .82; }
        bridgeGeo.attributes.lit.needsUpdate = true; ground.refresh(); wish = power = level(n); for (let i = 0; i < 12; i++) if (n < 8) { cloud.setMatrixAt(shardFrom + i, matrix(0, -9, 0, .01, .01, .01)); } live = n >= 8 ? 1 : 0; cloud.instanceMatrix.needsUpdate = true;
        echo.forEach(m => m.visible = false); spark.visible = false;
      }
      return {
        restore,
        present(i, q, choices) {
          const n = choices.length, s = z.spots[i], gap = n === 2 ? 3 : n === 3 ? 2.7 : 2.25, size = n === 2 ? 1.9 : n === 3 ? 1.75 : 1.55, y0 = ground.height(s.x, s.z);
          // صفّ، ثم قوس إلى الداخل، ثم قوس إلى الخارج، ثم درج خفيف
          const row = z.row(i, n, {gap, forward: 4.5, stand: 2.2, arc: [0, .1, -.1, 0, .22, -.16, .1, .2][i]}), high = [0, .25, 0, .3, .28, 0, .34, .2][i];
          const slots = row.map((p, k) => ({...p, y: y0 + 1.95 + (i % 2 ? Math.abs(k - (n - 1) / 2) * high : (1 - Math.abs(k - (n - 1) / 2) / (n / 2)) * high)}));
          const run = {on: true, done: false}, main = spotGems[i];
          const stones = slots.map((p, k) => { const m = new T.Mesh(geo, gem(T, .5, ['#a9d8ff', '#d9b8ff', '#9ff0ea', '#ffc0ea'][i % 4])); const g = new T.Group(); g.add(m); m.scale.set(size * .78, 4.1 + (p.y - y0 - 1.95), size * .62); m.rotation.y = s.yaw + Math.PI / 6 * 3; g.position.set(p.x + Math.sin(s.yaw) * .55, y0 - .55, p.z + Math.cos(s.yaw) * .55); m.castShadow = true; z.root.add(g); z.pop(g, .45 + k * .1); return m; });
          z.effect('crystal', {variants: 3, gain: .5}); slots.forEach(p => z.fx.puff('dust', p.x, y0 + .2, p.z, {n: 4, color: ['#d9ccff', '#ffffff']}));
          const glowTo = (m, to, sec) => { const u = m.material.uniforms.power, from = u.value; return z.tween(sec, k => { if (run.on) u.value = from + (to - from) * k; }); };
          return {
            slots, size, style: 'crystal', yaw: s.yaw, pitch: [.2, .26, .22, .3, .2, .28, .22, .24][i], stand: z.at(i, 0, -.6), also: [{...z.at(i, 0, 4.5), y: y0 + 3.3}],
            async miss(j) { const m = stones[j], g = m.parent, x = g.position.x, zz = g.position.z; z.effect('stone', {gain: .55}); m.material.uniforms.power.value = .02; z.tween(.45, k => { const o = Math.sin(k * 17) * .07 * (1 - k); g.position.set(x - Math.cos(s.yaw) * o, g.position.y, zz + Math.sin(s.yaw) * o); }, 'linear'); await z.wait(.8); if (run.on && !run.done) glowTo(m, .5, .5); },
            async solve(j) {
              run.done = true; const p = slots[j], d = deck(i); stones.forEach((m, k) => glowTo(m, k === j ? 1.15 : .66, .35));
              // الصدى: الصوت نفسه يعود أخفض مرة بعد مرة، ومعه حلقة ضوء
              z.effect('crystal3', {gain: .9});
              echo.forEach((m, k) => { const wait = k * .24; m.material.uniforms.color.value.set(k % 2 ? '#ffffff' : main); if (k === 3) { m.position.set(s.x, y0 + .12, s.z); m.rotation.set(-Math.PI / 2, 0, 0); } else { m.position.set(p.x, p.y, p.z); m.rotation.set(0, s.yaw, 0); }
                z.tween(1.5 + wait, a => { if (!run.on) return; const u = Math.max(0, (a * (1.5 + wait) - wait) / 1.5); m.visible = u > 0 && u < 1; m.scale.setScalar(.6 + u * (k === 3 ? 11 : 6.5)); m.material.uniforms.power.value = (1 - u) * (1 - u) * (k === 3 ? .45 : 1.1); }, 'linear'); });
              for (const [t, gain] of [[.3, .45], [.62, .22]]) z.wait(t).then(() => run.on && z.alive && z.effect('crystal' + (gain > .3 ? 1 : 2), {gain}));
              await z.tween(1.25, k => { if (run.on) light(i, k); }, 'linear'); if (!run.on || !z.alive) return;
              // ينتقل الصوت شرارةً إلى البحيرة
              document.querySelectorAll('#options .option').forEach(o => o.classList.add('gone')); z.shot([(i === 0 || i > 3 && i < 7 ? -1 : 1) * 13.5, 7.6, 18.5], [0, 1.5, 9], {k: 2.6});
              spark.visible = true; spark.material.uniforms.power.value = 1;
              await z.tween(.95, k => { if (!run.on) return; const x = p.x * (1 - k), y = p.y + (.1 - p.y) * k + Math.sin(k * Math.PI) * 3.2, zz = p.z + (d.z - p.z) * k; spark.position.set(x, y, zz); if (Math.random() < .8) z.fx.puff('glow', x, y, zz, {n: 1, color: sprites}); }, 'inOut'); if (!run.on || !z.alive) return;
              spark.visible = false; rippleAt(0, d.z); z.effect('splash', {gain: .5}); z.effect('grow', {gain: .55}); z.fx.puff('splash', 0, .2, d.z, {n: 22, color: ['#dffcff', '#ffd9f6', '#a9f5ee']}); wish = level(i + 1);
              await z.tween(1, k => { if (run.on) raise(i, k, Math.sin(k * 9) * .1 * (1 - k)); }, 'pop'); if (!run.on || !z.alive) return;
              z.effect('crystal', {variants: 3, gain: .8}); z.fx.puff('spark', 0, d.y + .3, d.z, {n: 14, color: sprites}); rippleAt(0, d.z); restore(i + 1);
              if (i === 7) { power = .5; z.effect('bell', {gain: .5}); }
            },
            next: null,
            close() { const early = run.done && shown < i + 1; run.on = false; echo.forEach(m => m.visible = false); spark.visible = false; stones.forEach(m => { const g = m.parent; m.material.dispose(); g.removeFromParent(); }); if (early) restore(i + 1); },
          };
        },
        async finish() {
          restore(8); power = .55; z.shot([9.5, 6.6, 26], [0, 4.6, 2], {k: 1.3}); z.effect('grow', {gain: .7}); await z.wait(.9); if (!z.alive) return;
          for (let j = 0; j < 8; j++) { const d = deck(j); z.wait(j * .13).then(() => { if (!z.alive) return; z.fx.puff('spark', 0, d.y + .3, d.z, {n: 8, color: sprites}); z.effect('crystal' + (1 + j % 3), {gain: .4}); if (j % 3 === 0) rippleAt(0, d.z); }); }
          await z.wait(1.3); if (!z.alive) return; z.effect('burst', {gain: .5}); z.fx.puff('spark', 0, 9, 0, {n: 40, color: sprites, v: [5, 5], up: [1, 7]}); z.shot([5, 4.6, 20], [0, 6.2, 0], {k: .9}); await z.wait(2.4);
        },
        exit: {x: 0, z: 3.3},
      };
    },
  };
})();
