// تضاريس المنطقة وتصادمها وطريق الوصول التلقائي.
// spec: {size, base(x,z), paths:[{points:[[x,z,h?]...], width, soft, hidden, stone}], flats:[{x,z,r,h,soft,stone}], colors:{grass,grass2,path,edge,sand,cliff}}
const WATER = 0;
function createGround(spec, quality) {
  const T = window.THREE, size = spec.size || 84, half = size / 2, res = 112, cell = size / res;
  const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  const colors = {grass: '#86c440', grass2: '#a8d84e', path: '#f3d9a4', edge: '#c9964f', sand: '#f7e2ae', cliff: '#e9cf9f', ink: '#7a4a21', ...spec.colors};
  const segments = [];
  for (const path of spec.paths || []) for (let i = 1; i < path.points.length; i++) {
    const [ax, az, ah] = path.points[i - 1], [bx, bz, bh] = path.points[i];
    segments.push({ax, az, bx, bz, ah: ah ?? spec.level ?? 1, bh: bh ?? spec.level ?? 1, w: (path.width || 3) / 2, soft: path.soft || 4});
  }
  function shapeAt(x, z) {
    const natural = spec.base(x, z);
    let sum = 0, weight = 0, most = 0;
    const blend = (w, h) => { if (w > 0) { const k = w * w * w + 1e-6; sum += h * k; weight += k; most = Math.max(most, w); } };
    for (const s of segments) {
      const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
      blend(1 - smooth(s.w + .3, s.w + s.soft, Math.hypot(x - s.ax - dx * t, z - s.az - dz * t)), s.ah + (s.bh - s.ah) * t);
    }
    for (const f of spec.flats || []) blend(1 - smooth(f.r, f.r + (f.soft || 4), Math.hypot(x - f.x, z - f.z)), f.h ?? spec.level ?? 1);
    return weight ? natural + (sum / weight - natural) * most : natural;
  }
  const heights = new Float32Array((res + 1) ** 2);
  for (let j = 0; j <= res; j++) for (let i = 0; i <= res; i++) heights[j * (res + 1) + i] = shapeAt(i * cell - half, j * cell - half);
  function height(x, z) {
    const u = Math.max(0, Math.min(res - .001, (x + half) / cell)), v = Math.max(0, Math.min(res - .001, (z + half) / cell));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * (res + 1) + i;
    const h00 = heights[k], h10 = heights[k + 1], h01 = heights[k + res + 1], h11 = heights[k + res + 2];
    return a + b <= 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
  }

  // ---- الشبكة وخامة الورق المرسومة
  const geo = new T.BufferGeometry(), n = (res + 1) ** 2, P = new Float32Array(n * 3), UV = new Float32Array(n * 2), tiles = Array.from({length: 9}, () => []);
  for (let j = 0, k = 0; j <= res; j++) for (let i = 0; i <= res; i++, k++) {
    P[k*3] = i * cell - half; P[k*3+1] = heights[k]; P[k*3+2] = j * cell - half; UV[k*2] = i / res; UV[k*2+1] = 1 - j / res;
  }
  const all = [];
  for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
    const a = j * (res + 1) + i, b = a + 1, c = a + res + 1, d = c + 1;
    all.push(a, c, b, b, c, d);
    // القاع العميق لا يُرى، وتسع قطع حتى يُستبعد ما خلف الكاميرا
    if (Math.max(heights[a], heights[b], heights[c], heights[d]) > -3) tiles[Math.floor(j / res * 3) * 3 + Math.floor(i / res * 3)].push(a, c, b, b, c, d);
  }
  geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('uv', new T.BufferAttribute(UV, 2)); geo.setIndex(all);
  geo.computeVertexNormals();
  const px = quality === 2 ? 2048 : 1024, canvas = document.createElement('canvas'), c = canvas.getContext('2d'), k = px / size;
  canvas.width = canvas.height = px;
  let seed = spec.seed || 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  c.fillStyle = colors.grass; c.fillRect(0, 0, px, px);
  for (let i = 0; i < 900; i++) { // بقع لونية كفرشاة مائية
    c.globalAlpha = .05 + random() * .1; c.fillStyle = [colors.grass2, '#ffffff', '#3f8f2f', colors.grass2][i % 4 === 1 && i % 8 ? 0 : i % 4];
    c.beginPath(); c.ellipse(random() * px, random() * px, (1 + random() * 4) * k, (.6 + random() * 2.4) * k, random() * 3, 0, 7); c.fill();
  }
  c.globalAlpha = .1; c.fillStyle = '#2c6a1d'; c.textAlign = 'center';
  for (let i = 0; i < 46; i++) { // حروف باهتة في العشب
    c.font = (1.6 + random() * 1.8) * k + 'px Naskh'; c.save(); c.translate(random() * px, random() * px); c.rotate((random() - .5) * 1.2);
    c.fillText('ابتثجحخدذرزسشصضطظعغفقكلمنهوي'[Math.floor(random() * 28)], 0, 0); c.restore();
  }
  c.globalAlpha = 1; c.lineCap = c.lineJoin = 'round';
  const at = v => (v + half) * k;
  function strokePath(path, extra, color) {
    c.strokeStyle = color; c.lineWidth = ((path.width || 3) + extra) * k; c.beginPath();
    path.points.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](at(x), at(z))); if (path.points.length === 1) c.lineTo(at(path.points[0][0]) + .1, at(path.points[0][1]));
    c.stroke();
  }
  const shown = (spec.paths || []).filter(p => !p.hidden), flats = (spec.flats || []).filter(f => !f.hidden);
  const disc = (f, extra, color) => { c.fillStyle = color; c.beginPath(); c.arc(at(f.x), at(f.z), Math.max(0, f.r + extra) * k, 0, 7); c.fill(); };
  for (const [extra, color] of [[1.1, colors.grass2], [.55, colors.edge], [0, colors.path]]) {
    shown.forEach(p => strokePath(p, extra, p.color && !extra ? p.color : color)); flats.forEach(f => disc(f, extra / 2, f.color && !extra ? f.color : color));
  }
  c.save(); c.beginPath();
  for (let i = 0; i < 1500; i++) { // حصى وخطوط حبر على الطريق
    const x = random() * size - half, z = random() * size - half;
    const near = shown.some(p => p.points.some((q, j) => j && distance(x, z, p.points[j - 1], q) < (p.width || 3) / 2 - .25)) || flats.some(f => Math.hypot(x - f.x, z - f.z) < f.r - .3);
    if (!near) continue;
    c.globalAlpha = .16 + random() * .22; c.fillStyle = random() < .5 ? '#fff6dd' : colors.edge;
    c.beginPath(); c.ellipse(at(x), at(z), (.1 + random() * .22) * k, (.07 + random() * .14) * k, random() * 3, 0, 7); c.fill();
  }
  c.restore(); c.globalAlpha = 1;
  spec.paint?.(c, at, k);
  function distance(x, z, a, b) {
    const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
  }
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const material = new T.MeshLambertMaterial({map});
  material.onBeforeCompile = shader => {
    shader.uniforms.uSand = {value: new T.Color(colors.sand)}; shader.uniforms.uCliff = {value: new T.Color(colors.cliff)}; shader.uniforms.uInk = {value: new T.Color(colors.ink)};
    shader.vertexShader = 'varying vec3 vPlace; varying vec3 vUp;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position; vUp = normal;');
    shader.fragmentShader = 'varying vec3 vPlace; varying vec3 vUp; uniform vec3 uSand, uCliff, uInk;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float wob = sin(vPlace.x * .9 + vPlace.z * 1.3) * .12;
      diffuseColor.rgb = mix(uSand, diffuseColor.rgb, smoothstep(.28, .52, vPlace.y + wob));
      float cliff = smoothstep(.76, .66, normalize(vUp).y) * smoothstep(-.6, .1, vPlace.y);
      // المنحدرات الحادة تبدو كأوراق كتاب مكدّسة
      float leaf = fract(vPlace.y * 3.2 + wob * .8);
      vec3 pages = mix(uInk, uCliff, .55 + .45 * smoothstep(.0, .22, leaf)) * (.9 + .1 * sin(floor(vPlace.y * 3.2) * 2.1));
      diffuseColor.rgb = mix(diffuseColor.rgb, pages, cliff);`);
  };
  const mesh = new T.Group();
  for (const list of tiles) if (list.length) {
    const part = new T.BufferGeometry(), box = new T.Box3(), v = new T.Vector3(); for (const name in geo.attributes) part.setAttribute(name, geo.attributes[name]);
    for (const i of list) box.expandByPoint(v.fromArray(P, i * 3)); part.setIndex(list); part.boundingBox = box; part.boundingSphere = box.getBoundingSphere(new T.Sphere());
    const tile = new T.Mesh(part, material); tile.receiveShadow = true; mesh.add(tile);
  }

  // ---- التصادم. box: مركز x,z وقاع y0 وقمة y1 وأنصاف أبعاد hw,hd ودوران ry. cyl: نصف قطر r.
  const colliders = [];
  function solid(o) { const item = {y0: -5, ry: 0, walk: false, on: true, ...o}; item.cos = Math.cos(item.ry); item.sin = Math.sin(item.ry); colliders.push(item); grid = null; return item; }
  function inside(o, x, z, pad) {
    const dx = x - o.x, dz = z - o.z;
    if (o.r !== undefined) return Math.hypot(dx, dz) < o.r + pad;
    const u = dx * o.cos - dz * o.sin, v = dx * o.sin + dz * o.cos;
    return Math.abs(u) < o.hw + pad && Math.abs(v) < o.hd + pad;
  }
  // أعلى سطح تحت القدمين. step: أعلى درجة تُصعد مشيًا.
  function floor(x, z, y, step = .45) {
    let top = height(x, z), body = null;
    for (const o of colliders) if (o.on && !o.wall && o.y1 > top && o.y1 <= y + step && inside(o, x, z, .12)) { top = o.y1; body = o; }
    return {y: top, body};
  }
  // يدفع الجسم خارج الجدران؛ يعيد الموضع المصحح.
  function push(x, z, y, radius = .42, tall = 1.5, step = .45) {
    for (let pass = 0; pass < 2; pass++) for (const o of colliders) {
      if (!o.on || o.y1 <= y + step || o.y0 >= y + tall) continue;
      const dx = x - o.x, dz = z - o.z;
      if (o.r !== undefined) {
        const d = Math.hypot(dx, dz), need = o.r + radius;
        if (d < need) { const q = d > .001 ? need / d : 0; x = q ? o.x + dx * q : o.x + need; z = q ? o.z + dz * q : o.z; }
      } else {
        let u = dx * o.cos - dz * o.sin, v = dx * o.sin + dz * o.cos;
        const a = o.hw + radius - Math.abs(u), b = o.hd + radius - Math.abs(v);
        if (a > 0 && b > 0) {
          if (a < b) u = Math.sign(u || 1) * (o.hw + radius); else v = Math.sign(v || 1) * (o.hd + radius);
          x = o.x + u * o.cos + v * o.sin; z = o.z - u * o.sin + v * o.cos;
        }
      }
    }
    return {x, z};
  }
  const edge = half - 2;
  // هل يستطيع المشي من نقطة إلى أخرى مجاورة؟
  function open(x, z, y) {
    if (Math.abs(x) > edge || Math.abs(z) > edge) return false;
    const f = floor(x, z, y);
    return f.y > WATER - .35 && f.y - y < .62;
  }
  function slope(x, z) { const e = .4; return Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e); }

  // ---- البحث عن طريق (A*) على شبكة بخطوة متر
  let grid = null;
  const N = Math.floor(size), index = (i, j) => j * N + i, where = i => (i + .5) * size / N - half, cellOf = v => Math.max(0, Math.min(N - 1, Math.floor((v + half) * N / size)));
  function prepare() {
    grid = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = where(i), z = where(j); let y = height(x, z), walkway = false;
      for (const o of colliders) if (o.on && o.walk && o.y1 > y && inside(o, x, z, -.1)) { y = o.y1; walkway = true; }
      let ok = Math.abs(x) < edge && Math.abs(z) < edge && (walkway || (y > WATER + .02 && slope(x, z) < .95));
      if (ok) for (const o of colliders) if (o.on && o.y1 > y + .45 && o.y0 < y + 1.4 && inside(o, x, z, .55)) { ok = false; break; }
      grid[index(i, j)] = ok ? y : NaN;
    }
  }
  function nearest(i, j) {
    for (let r = 0; r < 9; r++) { let best = -1, far = 1e9;
      for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
        const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= N || q >= N || Number.isNaN(grid[index(p, q)])) continue;
        const d = a * a + b * b; if (d < far) { far = d; best = index(p, q); }
      }
      if (best >= 0) return best; }
    return -1;
  }
  function route(fx, fz, tx, tz) {
    if (!grid) prepare();
    const start = nearest(cellOf(fx), cellOf(fz)), goal = nearest(cellOf(tx), cellOf(tz));
    if (start < 0 || goal < 0) return null;
    const cost = new Float32Array(N * N).fill(Infinity), from = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N), heap = [];
    const gi = goal % N, gj = goal / N | 0, guess = k => Math.hypot(k % N - gi, (k / N | 0) - gj);
    const add = (k, f) => { let i = heap.push([f, k]) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= f) break; heap[i] = heap[p]; i = p; } heap[i] = [f, k]; };
    const take = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; for (;;) { let m = 2 * i + 1; if (m >= heap.length) break; if (m + 1 < heap.length && heap[m + 1][0] < heap[m][0]) m++; if (heap[m][0] >= last[0]) break; heap[i] = heap[m]; i = m; } heap[i] = last; } return top[1]; };
    cost[start] = 0; add(start, guess(start));
    while (heap.length) {
      const at = take(); if (done[at]) continue; done[at] = 1; if (at === goal) break;
      const i = at % N, j = at / N | 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        if (!a && !b) continue;
        const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= N || q >= N) continue;
        const next = index(p, q), h = grid[next];
        if (done[next] || Number.isNaN(h) || Math.abs(h - grid[at]) > (a && b ? 1.05 : .8)) continue;
        if (a && b && (Number.isNaN(grid[index(p, j)]) || Number.isNaN(grid[index(i, q)]))) continue;
        const g = cost[at] + Math.hypot(a, b) + Math.abs(h - grid[at]);
        if (g < cost[next]) { cost[next] = g; from[next] = at; add(next, g + guess(next)); }
      }
    }
    if (!done[goal]) return null;
    const cells = []; for (let k = goal; k >= 0; k = from[k]) cells.unshift(k);
    const points = cells.map(k => ({x: where(k % N), z: where(k / N | 0)}));
    if (cellOf(tx) + cellOf(tz) * N === goal) points[points.length - 1] = {x: tx, z: tz};
    // شدّ الخيط: يحذف النقاط الزائدة حين يكون الخط بينها سالكًا
    const clear = (a, b) => {
      const d = Math.hypot(b.x - a.x, b.z - a.z), steps = Math.ceil(d / .4); let last = null;
      for (let s = 0; s <= steps; s++) { const x = a.x + (b.x - a.x) * s / steps, z = a.z + (b.z - a.z) * s / steps, h = grid[index(cellOf(x), cellOf(z))];
        if (Number.isNaN(h) || last !== null && Math.abs(h - last) > .7) return false; last = h; }
      return true;
    };
    const out = [points[0]]; let i = 0;
    while (i < points.length - 1) { let j = Math.min(points.length - 1, i + 14); while (j > i + 1 && !clear(points[i], points[j])) j--; out.push(points[j]); i = j; }
    return out.slice(points.length > 1 ? 1 : 0);
  }
  // خريطة عمق للماء (رغوة الشاطئ)
  function depthTexture() {
    const m = 128, data = new Uint8Array(m * m * 4);
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) data.fill(Math.max(0, Math.min(255, (height((i + .5) / m * size - half, (j + .5) / m * size - half) + 4) * 40)), (j * m + i) * 4, (j * m + i) * 4 + 4);
    const t = new T.DataTexture(data, m, m); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
  }
  return {mesh, size, height, floor, push, open, slope, solid, inside, colliders, route, depthTexture, shapeAt, refresh() { grid = null; }};
}
