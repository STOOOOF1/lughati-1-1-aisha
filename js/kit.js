// مجسمات CC0 المجمّعة + أشكال بسيطة ناعمة، كلها بألوان على الرؤوس وخامة واحدة لتقليل نداءات الرسم.
const Kit = (() => {
  let T, bytes, mat, glow, sprites = new Map();
  const shapes = new Map(), models = new Map(), time = {value: 0}, focus = {value: null};
  const srgb = new Map();
  function rgb(hex) {
    if (!srgb.has(hex)) { const c = new T.Color(hex); srgb.set(hex, [c.r, c.g, c.b]); }
    return srgb.get(hex);
  }
  function init() {
    if (T) return;
    T = window.THREE; focus.value = new T.Vector4();
    if (window.lughatiModels.ready) bytes = window.lughatiModels.ready; else {
    const text = atob(window.lughatiModels.data);
    bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);}
    window.lughatiModels.ready = bytes;
    mat = new T.MeshLambertMaterial({vertexColors: true});
    // تمايل الأشجار والعشب مع الريح بحسب صفة sway، وحافة ضوء دافئة خفيفة.
    mat.onBeforeCompile = shader => {
      shader.uniforms.uTime = time; shader.uniforms.uFocus = focus;
      // ما يقف بين الكاميرا والدب يصير شفافًا بنقاط حتى لا يحجبه.
      shader.fragmentShader = 'uniform vec4 uFocus;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        if (uFocus.w > 0. && vViewPosition.z < uFocus.z) { float d = length(gl_FragCoord.xy - uFocus.xy) / uFocus.w;
          if (d < 1. && fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(.0671, .00584)))) > smoothstep(.55, 1., d) + .06) discard; }`);
      shader.vertexShader = 'attribute float sway;\nuniform float uTime;\n' + shader.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
        if (sway > 0.) { vec4 w = modelMatrix * vec4(position, 1.);
          float a = sin(uTime * 1.6 + w.x * .35 + w.z * .27) + .5 * sin(uTime * 3.1 + w.x * .8);
          transformed.x += a * sway * .045; transformed.z += a * sway * .03; }`);
    };
    glow = new T.MeshBasicMaterial({vertexColors: true, toneMapped: false});
  }
  // هندسة نموذج من الحزمة. accent يبدّل الأزرق (أسقف KayKit ورايته) بلون آخر.
  function model(name, accent) {
    const key = name + (accent ?? '');
    if (models.has(key)) return models.get(key);
    const row = window.lughatiModels.index[name];
    if (!row) throw new Error('No model ' + name);
    const [offset, n, faces, scale] = row;
    const pos = new Int16Array(bytes.slice(offset, offset + n * 6).buffer);
    const nor = new Int8Array(bytes.buffer, offset + n * 6, n * 3), col = bytes.subarray(offset + n * 9, offset + n * 12);
    const index = new Uint16Array(bytes.slice(offset + n * 12, offset + n * 12 + faces * 6).buffer);
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
    const linear = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
    const target = accent !== undefined && rgb(accent), peak = target && Math.max(...target);
    for (let i = 0; i < n; i++) {
      let r = col[i*3], g = col[i*3+1], b = col[i*3+2];
      const blue = target && b > r * 1.5 && b > g * 1.1 && b > 60;
      for (let k = 0; k < 3; k++) {
        P[i*3+k] = pos[i*3+k] * scale; N[i*3+k] = nor[i*3+k] / 127;
        C[i*3+k] = blue ? target[k] * Math.min(1.25, linear(b) / .62 + .1) / Math.max(.35, peak) * peak : linear([r, g, b][k]);
      }
    }
    const geo = raw(P, N, C, index);
    geo.userData.box = row.slice(4);
    models.set(key, geo);
    return geo;
  }
  function raw(P, N, C, index) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(P, 3));
    geo.setAttribute('normal', new T.BufferAttribute(N, 3));
    if (C) geo.setAttribute('color', new T.BufferAttribute(C, 3));
    geo.setIndex(new T.BufferAttribute(index, 1));
    return geo;
  }
  const make = {
    box(w, h, d, r = .06) {
      // التدوير بقدر ما تراه العين: القطع الصغيرة بحواف حادة أو شطفة واحدة
      r = Math.min(r, w / 2, h / 2, d / 2); if (r <= .035) r = 0; const s = r > .1 ? 2 : 1;
      const seg = r > .001 ? s * 2 + 1 : 1, geo = new T.BoxGeometry(1, 1, 1, seg, seg, seg);
      const p = geo.attributes.position, n = geo.attributes.normal, size = [w, h, d];
      if (r <= .001) { geo.scale(w, h, d); return geo; }
      const v = new T.Vector3(), core = new T.Vector3(), half = seg / 2;
      for (let i = 0; i < p.count; i++) {
        const c = [p.getX(i), p.getY(i), p.getZ(i)].map((a, k) => {
          const step = Math.round((a + .5) * seg), side = step > half ? 1 : -1, t = side > 0 ? (step - s - 1) / s : (s - step) / s;
          return [side * (size[k] / 2 - r), side * Math.max(0, t)];
        });
        // زاوية مستديرة: اتجاه من مركز الركن
        core.set(c[0][0], c[1][0], c[2][0]);
        const face = [n.getX(i), n.getY(i), n.getZ(i)];
        v.set(...c.map((a, k) => Math.abs(face[k]) > .5 ? Math.sign(face[k]) : Math.tan(a[1] * Math.PI / 4)));
        v.normalize();
        p.setXYZ(i, core.x + v.x * r, core.y + v.y * r, core.z + v.z * r); n.setXYZ(i, v.x, v.y, v.z);
      }
      return geo;
    },
    sphere: (r, seg = 16) => new T.SphereGeometry(r, seg, Math.max(6, seg * .7 | 0)),
    cyl: (top, bottom, h, seg = 14) => new T.CylinderGeometry(top, bottom, h, seg),
    cone: (r, h, seg = 14) => new T.ConeGeometry(r, h, seg),
    torus: (r, tube, arc = Math.PI * 2, seg = 24) => new T.TorusGeometry(r, tube, tube < .12 ? 5 : 8, seg, arc),
    rock: r => new T.DodecahedronGeometry(r, 0),
    plane: (w, h) => new T.PlaneGeometry(w, h),
    star(r = 1, depth = .3) {
      const s = new T.Shape();
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = r * (i % 2 ? .52 : 1); s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); }
      s.closePath();
      const g = new T.ExtrudeGeometry(s, {depth, bevelThickness: r * .12, bevelSize: r * .12, bevelSegments: 3});
      g.translate(0, 0, -depth / 2);
      return g;
    },
  };
  function shape(kind, args) {
    const key = kind + args.join();
    if (!shapes.has(key)) {
      const g = make[kind](...args);
      if (!g.index) g.setIndex(Array.from({length: g.attributes.position.count}, (_, i) => i));
      shapes.set(key, g);
    }
    return shapes.get(key);
  }
  /* Builder يجمع قطعًا كثيرة في هندسة واحدة.
     options: {x,y,z, rx,ry,rz, s | sx,sy,sz, sway, tint, shade}
     sway: شدة التمايل في أعلى القطعة. tint: يضرب لون القطعة. shade: تعتيم أسفل القطعة (0..1). */
  // عدد الأضلاع بقدر حجم القطعة
  const round = (r, most) => r < .1 ? 7 : r < .22 ? 9 : r < .5 ? 12 : most;
  class Builder {
    constructor() { this.parts = []; this.stack = []; }
    push(o) { const m = matrix(o); if (this.stack.length) m.premultiply(this.stack.at(-1)); this.stack.push(m); return this; }
    pop() { this.stack.pop(); return this; }
    add(geo, color, o = {}) {
      const m = matrix(o);
      if (this.stack.length) m.premultiply(this.stack.at(-1));
      this.parts.push({geo, color: color === undefined || color === null ? null : rgb(color), m, small: o.shadow === false, sway: o.sway || 0, shade: o.shade || 0, tint: o.tint === undefined ? null : rgb(o.tint)});
      return this;
    }
    model(name, o = {}) { return this.add(model(name, o.accent), null, o); }
    box(w, h, d, color, o = {}) { return this.add(shape('box', [w, h, d, o.r ?? .06]), color, o); }
    sphere(r, color, o = {}) { return this.add(shape('sphere', [r, o.seg ?? round(r * (o.s || 1), 16)]), color, o); }
    cyl(top, bottom, h, color, o = {}) { return this.add(shape('cyl', [top, bottom, h, o.seg ?? round(Math.max(top, bottom) * (o.s || 1), 14)]), color, o); }
    cone(r, h, color, o = {}) { return this.add(shape('cone', [r, h, o.seg ?? 14]), color, o); }
    torus(r, tube, color, o = {}) { return this.add(shape('torus', [r, tube, o.arc ?? Math.PI * 2, o.seg ?? 24]), color, o); }
    rock(r, color, o = {}) { return this.add(shape('rock', [r]), color, o); }
    star(r, color, o = {}) { return this.add(shape('star', [r, o.depth ?? r * .3]), color, o); }
    geometry(parts = this.parts) {
      let n = 0, f = 0;
      for (const {geo} of parts) { n += geo.attributes.position.count; f += geo.index.count; }
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), S = new Float32Array(n);
      const I = n > 65535 ? new Uint32Array(f) : new Uint16Array(f);
      const v = new T.Vector3(), nm = new T.Matrix3();
      let vo = 0, fo = 0;
      for (const {geo, color, m, sway, tint, shade} of parts) {
        const p = geo.attributes.position, q = geo.attributes.normal, c = geo.attributes.color, flip = m.determinant() < 0;
        nm.getNormalMatrix(m);
        let low = Infinity, high = -Infinity;
        if (sway || shade) for (let i = 0; i < p.count; i++) { low = Math.min(low, p.getY(i)); high = Math.max(high, p.getY(i)); }
        for (let i = 0; i < p.count; i++) {
          const k = vo + i, up = sway || shade ? (p.getY(i) - low) / (high - low || 1) : 0;
          v.fromBufferAttribute(p, i).applyMatrix4(m); P[k*3] = v.x; P[k*3+1] = v.y; P[k*3+2] = v.z;
          v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); N[k*3] = v.x; N[k*3+1] = v.y; N[k*3+2] = v.z;
          const dark = 1 - shade * (1 - up);
          for (let a = 0; a < 3; a++) C[k*3+a] = (color ? color[a] : c ? c.getComponent(i, a) : 1) * (tint ? tint[a] : 1) * dark;
          S[k] = sway * up * up;
        }
        const idx = geo.index.array;
        for (let i = 0; i < idx.length; i += 3) {
          I[fo++] = vo + idx[i]; I[fo++] = vo + idx[i + (flip ? 2 : 1)]; I[fo++] = vo + idx[i + (flip ? 1 : 2)];
        }
        vo += p.count;
      }
      const out = raw(P, N, C, I);
      out.setAttribute('sway', new T.BufferAttribute(S, 1));
      return out;
    }
    mesh({shine = false, shadow = true} = {}) {
      const mesh = new T.Mesh(this.geometry(), shine ? glow : mat);
      mesh.castShadow = shadow && !shine; mesh.receiveShadow = !shine;
      return mesh;
    }
    // قطع ثابتة كثيرة: تُقسم إلى خلايا حتى تُستبعد الخلايا خارج الكاميرا.
    cells(size = 21) {
      // ما قطره دون نصف متر لا يُرى ظله
      const tiny = p => { p.geo.boundingSphere || p.geo.computeBoundingSphere(); return p.geo.boundingSphere.radius * p.m.getMaxScaleOnAxis() < .26; };
      const map = new Map(), group = new T.Group();
      for (const part of this.parts) {
        const e = part.m.elements, key = Math.floor(e[12] / size) + ',' + Math.floor(e[14] / size) + (part.small || tiny(part) ? 's' : '');
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(part);
      }
      for (const [key, parts] of map) {
        const mesh = new T.Mesh(this.geometry(parts), mat);
        mesh.castShadow = !key.endsWith('s'); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.userData.small = key.endsWith('s');
        group.add(mesh);
      }
      return group;
    }
  }
  function matrix({x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s}) {
    return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(sx, sy, sz));
  }
  const build = (draw, options) => { const b = new Builder(); draw(b); return b.mesh(options); };
  // لوح مرسوم على Canvas: للنقوش واللافتات الدائمة والصور. draw(ctx, w, h)
  function board(w, h, draw, {density = 110, shine = true, double = false, transparent = true} = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * density); canvas.height = Math.round(h * density);
    const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
    const material = new (shine ? T.MeshBasicMaterial : T.MeshLambertMaterial)({map, transparent, alphaTest: transparent ? .02 : 0, side: double ? T.DoubleSide : T.FrontSide});
    const mesh = new T.Mesh(shape('plane', [w, h]), material);
    mesh.userData.own = true;
    mesh.redraw = next => {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.save(); (next || draw)(ctx, canvas.width, canvas.height); ctx.restore(); map.needsUpdate = true;
    };
    mesh.redraw();
    return mesh;
  }
  // نص مشكول في وسط اللوح، يصغر حتى يتسع.
  function write(ctx, text, w, h, {font = 'Naskh', size = h * .56, color = '#3a2a1c', y = .64, max = .9} = {}) {
    ctx.font = size + 'px ' + font;
    const width = ctx.measureText(text).width;
    if (width > w * max) ctx.font = size * w * max / width + 'px ' + font;
    ctx.fillStyle = color; ctx.fillText(text, w / 2, h * y);
  }
  // لافتة خشب/ورق فيها كلمة.
  const label = (text, w, h, {paper = '#fff6dc', edge = '#a4632f', ...options} = {}) => board(w, h, (ctx, W, H) => {
    ctx.fillStyle = edge; ctx.beginPath(); ctx.roundRect(0, 0, W, H, H * .2); ctx.fill();
    ctx.fillStyle = paper; ctx.beginPath(); ctx.roundRect(H * .08, H * .08, W - H * .16, H * .84, H * .14); ctx.fill();
    write(ctx, text, W, H, options);
  }, options);
  // صورة SVG من assets/img على لوح.
  function picture(id, size = 1, {frame = true, ...options} = {}) {
    const paint = img => (ctx, W, H) => {
      if (frame) { ctx.fillStyle = '#a4632f'; ctx.beginPath(); ctx.roundRect(0, 0, W, H, W * .14); ctx.fill();
        ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.roundRect(W * .06, H * .06, W * .88, H * .88, W * .1); ctx.fill(); }
      if (img) ctx.drawImage(img, W * .14, H * .14, W * .72, H * .72);
    };
    const mesh = board(size, size, paint(null), {density: 150 / size, ...options});
    const img = sprites.get(id) || new Image();
    if (!sprites.has(id)) { img.src = asset('assets/img/' + id + '.svg'); sprites.set(id, img); }
    img.decode().then(() => mesh.redraw(paint(img))).catch(() => {});
    return mesh;
  }
  function dispose(root) {
    root.traverse(o => {
      if (!o.isMesh && !o.isPoints) return;
      if (![...shapes.values()].includes(o.geometry) && ![...models.values()].includes(o.geometry)) o.geometry.dispose();
      const list = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of list) if (m !== mat && m !== glow) { m.map?.dispose(); m.dispose(); }
      if (o.isInstancedMesh) o.dispose();
    });
    root.removeFromParent();
  }
  return {init, model, shape, Builder, build, board, label, picture, write, dispose, rgb, time, focus, get mat() { return mat; }, get glow() { return glow; }};
})();
