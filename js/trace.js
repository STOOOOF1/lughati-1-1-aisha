// لوحة تتبّع الخط: نموذج رمادي يمرّ القلم فوقه. تقيس التغطية فقط، ولا تحكم على جمال الخط ولا ترتيب الضربات.
function createTrace(canvas, text, {onProgress = () => {}, onReady = () => {}} = {}) {
  const w = canvas.width = 960, h = canvas.height = 330, baseline = 218;
  const ctx = canvas.getContext('2d');
  const layer = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const paper = layer(), ink = layer();
  const events = new AbortController(), listen = {signal: events.signal};
  let points = [], cover = null, stroke = [], pointer = null, frame = 0;
  let announced = false, locked = false, dead = false, lastBrush = -Infinity;
  const font = (text.length > 12 ? 145 : 182) + 'px Naskh';
  canvas.classList.add('trace-canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'لوحة الكتابة: ' + text);

  function write(c, color) {
    c.font = font; c.textAlign = 'center'; c.direction = 'rtl'; c.fillStyle = color;
    c.fillText(text, w / 2, baseline);
  }
  function build() {
    const mask = layer().getContext('2d', {willReadFrequently: true});
    write(mask, '#000');
    const data = mask.getImageData(0, 0, w, h).data;
    for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6)
      if (data[(y * w + x) * 4 + 3] > 100) points.push({x, y});
    const p = paper.getContext('2d');
    p.fillStyle = '#fffef9'; p.fillRect(0, 0, w, h);
    p.fillStyle = '#e4f1fb'; p.fillRect(0, baseline - 118, w, 2);
    p.fillStyle = '#b9dbf5'; p.fillRect(0, baseline, w, 3);
    write(p, '#c3d3df');
    cover = Engine.coverage(points, reach());
    draw();
  }
  // هامش القلم: ٢٥ وحدة، ولا يقل عن ١٤ بكسلًا على الشاشة حتى يناسب إصبع الطفل على الجوال.
  const reach = () => Math.min(42, Math.max(25, 14 * w / (canvas.clientWidth || w)));
  // خط ناعم يمرّ بمنتصفات العيّنات، مع لمعة خفيفة كالحبر الرطب.
  function ribbon(c, list) {
    if (!list.length) return;
    c.lineCap = c.lineJoin = 'round';
    for (const [color, width, shift] of [['#1160a6', 19, 0], ['#1f86d8', 13, -1], ['#7cc4f5', 3.5, -4]]) {
      c.strokeStyle = color; c.lineWidth = width;
      c.beginPath(); c.moveTo(list[0].x + shift, list[0].y + shift);
      for (let i = 1; i < list.length - 1; i++)
        c.quadraticCurveTo(list[i].x + shift, list[i].y + shift, (list[i].x + list[i + 1].x) / 2 + shift, (list[i].y + list[i + 1].y) / 2 + shift);
      const end = list.at(-1);
      c.lineTo(end.x + shift + .01, end.y + shift); c.stroke();
    }
  }
  function draw() {
    frame = 0;
    if (dead) return;
    ctx.drawImage(paper, 0, 0); ctx.drawImage(ink, 0, 0);
    ribbon(ctx, stroke);
  }
  function redraw() { frame ||= requestAnimationFrame(draw); }
  function lift() {
    if (pointer === null) return;
    pointer = null;
    cover?.lift();
    ribbon(ink.getContext('2d'), stroke); stroke = [];
    redraw();
  }
  function mark(e) {
    // تُقرأ أبعاد اللوحة مع كل حدث، فلا يختلّ القلم إن تغيّر حجم الشاشة أثناء الكتابة.
    const box = canvas.getBoundingClientRect();
    if (!cover || !box.width) return;
    const samples = e.getCoalescedEvents?.() || [];
    const before = cover.fraction;
    for (const s of samples.length ? samples : [e]) {
      const x = (s.clientX - box.left) * w / box.width, y = (s.clientY - box.top) * h / box.height;
      stroke.push({x, y}); cover.mark(x, y);
    }
    if (performance.now() - lastBrush > 1200) { lastBrush = performance.now(); sound.effect('brush', {gain: .5}); }
    redraw();
    const fraction = cover.fraction;
    if (fraction !== before) onProgress(fraction);
    if (!announced && fraction >= Engine.threshold) { announced = true; onReady(); }
  }
  canvas.addEventListener('pointerdown', e => {
    if (locked || !cover || pointer !== null || e.button > 0) return;
    e.preventDefault();
    pointer = e.pointerId;
    try { canvas.setPointerCapture(pointer); } catch {}
    mark(e);
  }, listen);
  canvas.addEventListener('pointermove', e => { if (e.pointerId === pointer && !locked) mark(e); }, listen);
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(name, e => { if (e.pointerId === pointer) lift(); }, listen);
  function reset() {
    if (locked) return;
    lift(); announced = false;
    ink.getContext('2d').clearRect(0, 0, w, h);
    if (cover) { cover = Engine.coverage(points, reach()); draw(); }
    onProgress(0);
  }
  Promise.resolve(document.fonts?.load(font, text)).catch(() => {}).then(() => { if (!dead) build(); });
  return {
    reset,
    get fraction() { return cover ? cover.fraction : 0; },
    get ready() { return !!cover && cover.fraction >= Engine.threshold; },
    get locked() { return locked; },
    set locked(value) { locked = !!value; if (locked) lift(); },
    destroy() { dead = true; events.abort(); cancelAnimationFrame(frame); },
  };
}
