// الوضع الخفيف ثنائي الأبعاد: المنهج كاملًا بالمحرك والحفظ نفسيهما، بلا WebGL.
function createLight({onSolved = () => {}, onFinish = () => {}, onStage = () => {}, onDeep = () => {}} = {}) {
  const root = $('#light');
  const trailWords = ['شمس','بيت','توت','جمل','ورد','نمر','باب','صقر','رمل'];
  const pageStar = '<svg class="lt-leaf" viewBox="0 0 48 60" aria-hidden="true"><path d="M4 3h28l12 12v42H4Z" fill="#fffefa" stroke="#e2b65a"/><path d="M32 3v12h12" fill="#f7dfa6" stroke="#e2b65a"/><path d="m24 18 4.4 8.9 9.8 1.4-7.1 6.9 1.7 9.8-8.8-4.6-8.8 4.6 1.7-9.8-7.1-6.9 9.8-1.4Z" fill="#ffce2e" stroke="#e09a17"/></svg>';
  const listenIcon = icon('volume'), arrow = icon('arrow');
  root.innerHTML =
    '<canvas class="lt-view" aria-hidden="true"></canvas>' +
    '<div class="lt-hud"><button class="lt-go"><img src="' + asset('assets/img/star.svg') + '" alt="" draggable="false"><span></span></button>' +
      '<div class="lt-slots" aria-hidden="true"></div><button class="lt-deep">' + icon('expand') + 'الوادي المجسّم</button>' +
      '<div class="lt-score">' + pageStar + '<span></span></div>' +
      '<div class="lt-pads"><button class="circle" data-way="1" aria-label="إلى الأمام">' + arrow + '</button><button class="circle lt-back" data-way="-1" aria-label="إلى الخلف">' + arrow + '</button></div>' +
      '<button class="circle lt-jump" aria-label="اقفز">' + arrow + '</button></div>' +
    '<div class="lt-cover" hidden><div class="panel lt-card"></div></div>';
  const find = selector => root.querySelector(selector);
  const canvas = find('.lt-view'), hud = find('.lt-hud'), cover = find('.lt-cover'), card = find('.lt-card');

  let running = false, stage = 0, trace = null, lockUntil = 0, replay = [];
  const lock = ms => lockUntil = performance.now() + ms;
  const open = () => performance.now() >= lockUntil;
  function say(...clips) { replay = clips; sound.play(...clips); }
  // زر «استمع» يعمل حتى مع الكتم.
  function listenAgain() {
    if (!sound.levels.voice) sound.setLevel('voice', 95);
    if (sound.muted) sound.mute(false);
    save.write({muted: false, voiceLevel: sound.levels.voice});
    window.updateSound?.();
    sound.play(...replay);
  }
  function mode(name) {
    trace?.destroy(); trace = null;
    root.dataset.mode = name;
    root.classList.toggle('lt-calm', calm());
    hud.hidden = name !== 'trail'; cover.hidden = name === 'trail';
    cover.scrollTop = 0;
  }

  // ───── الطريق ─────
  const trail = createTrail();
  function openTrail() {
    mode('trail');
    onStage(stage);
    find('.lt-go span').textContent = number(stage + 1) + ' • ' + stations[stage].name;
    find('.lt-score span').textContent = number(stage) + ' من ' + number(stations.length);
    trail.start(stage);
    say(stage ? (stage % 2 ? 'next' : 'next2') : 'go');
    const first = Engine.tasks[save.data.done]?.q;
    if (first) sound.preload(...first.audio);
  }

  // ───── بطاقة النشاط ─────
  function openCard() {
    const task = Engine.tasks[save.data.done];
    if (!task) return finish();
    const {q} = task, station = stations[task.stage], size = station.tasks.length;
    const attempt = Engine.attempt(task);
    if (task.stage !== stage) stage = task.stage;
    mode('card'); lock(350);
    trail.still(stage);
    card.className = 'panel lt-card' + (q.trace ? ' lt-writing' : '');
    card.innerHTML =
      '<div class="lt-head"><b>' + station.name + ' <span>' + number(task.index + 1) + ' من ' + number(size) + '</span></b><button class="lt-listen">' + listenIcon + 'استمع</button></div>' +
      '<div class="lt-steps" aria-hidden="true">' + station.tasks.map((_, i) => '<i class="' + (i < task.index ? 'on' : i === task.index ? 'now' : '') + '"></i>').join('') + '</div>' +
      '<h2 tabindex="-1">' + q.prompt + '</h2>' +
      (q.trace ? '' :
        '<div class="lt-word">' + (q.image ? image(q.image) : '') + '<span>' + q.text + '</span></div>' +
        (q.sequence ? '<div class="lt-parts">' + q.answer.map(() => '<span></span>').join('') + '</div>' : '') +
        '<div class="lt-answers' + (q.pictures ? ' lt-pictures' : '') + (attempt.choices.some(c => c.replace(/[ً-ْ]/g, '').length > 4) ? ' lt-long' : '') + '">' +
          attempt.choices.map(c => '<button>' + (q.pictures ? image(c) : c) + '</button>').join('') + '</div>') +
      '<div class="lt-foot"><div class="lt-note" role="status"></div><div class="lt-row"><button class="green lt-next" hidden><span>' + (task.index + 1 < size ? 'التالي' : 'خذ الصفحة') + '</span>' + arrow + '</button></div></div>';
    const note = card.querySelector('.lt-note'), next = card.querySelector('.lt-next'), word = card.querySelector('.lt-word');
    card.querySelector('.lt-listen').onclick = listenAgain;
    card.querySelector('h2').focus({preventScroll: true});
    say(...q.audio);
    sound.preload(...(q.reply || []), ...(q.retry || []), ...(q.sequence || []), ...(Engine.tasks[task.n + 1]?.q.audio || []));

    function solved(answer) {
      save.complete(task); // يُحفظ قبل «التالي»، فلا يضيع النشاط بإغلاق الصفحة.
      lock(450);
      card.querySelector('.lt-steps .now').className = 'on new';
      sound.effect('match', {gain: .6});
      say(...answer.audio);
      if (q.sequence || q.reply) replay = q.reply;
      note.className = 'lt-note lt-win';
      note.innerHTML = 'أحسنت! <strong>' + answer.result + '</strong>';
      if ([1, 2].includes(task.stage)) word.lastElementChild.textContent = q.result;
      card.classList.add('lt-solved');
      next.hidden = false; next.focus({preventScroll: true});
      celebrate(16);
      onSolved(task);
      if ([3, 4, 6].includes(task.stage)) {
        const practice = element('button', 'lt-practice', 'أكتبها');
        practice.onclick = () => { if (open()) writeAgain(practice); };
        next.before(practice);
      }
    }
    // تدريب اختياري لا يمسّ التقدّم.
    function writeAgain(practice) {
      practice.remove(); word.remove();
      card.querySelector('.lt-answers').remove(); card.querySelector('.lt-parts')?.remove();
      card.classList.add('lt-writing'); card.classList.remove('lt-solved');
      card.querySelector('h2').textContent = 'تتبّع الخطّ بإصبعك أو بالفأرة';
      next.classList.remove('green');
      say(...(q.practice || ['write']));
      writing(q.sequence ? q.text : q.answer, () => {
        lock(450);
        sound.effect('match', {gain: .6}); celebrate(12);
        next.classList.add('green'); next.focus({preventScroll: true});
        note.className = 'lt-note lt-win'; note.textContent = 'أحسنت!';
      });
    }
    function writing(text, done) {
      const board = element('canvas', 'lt-board'), erase = element('button', 'lt-erase', 'امسح'), ready = element('button', 'green lt-done', 'تمّت الكتابة');
      card.querySelector('.lt-foot').before(board); next.before(erase, ready);
      ready.disabled = true; note.className = 'lt-note';
      const progress = fraction => {
        ready.disabled = fraction < Engine.threshold;
        note.className = 'lt-note' + (ready.disabled ? '' : ' lt-win');
        note.textContent = !fraction ? 'مرّر القلم فوق الخط الرمادي' : ready.disabled ? 'أكمل • ' + number(Math.round(fraction * 100)) + '٪' : 'جميل! اضغط «تمّت الكتابة»';
      };
      trace?.destroy();
      trace = createTrace(board, text, {onProgress: progress, onReady: () => sound.effect('letter')});
      progress(0);
      erase.onclick = () => trace.reset();
      ready.onclick = () => {
        if (!open() || trace.locked || !trace.ready) return;
        trace.locked = true; erase.remove(); ready.remove();
        done(trace.fraction);
      };
    }
    if (q.trace) writing(q.text, fraction => solved(attempt.submitTrace(fraction)));
    card.querySelectorAll('.lt-answers button').forEach((button, i) => button.onclick = () => {
      if (!open() || attempt.solved) return;
      const answer = attempt.submit(attempt.choices[i]);
      if (answer.status === 'wrong') {
        button.classList.add('lt-wrong'); setTimeout(() => button.classList.remove('lt-wrong'), 650);
        note.className = 'lt-note'; note.textContent = answer.hint;
        sound.effect('wrong', {gain: .5}); say(...answer.audio);
        replay = q.audio;
        return;
      }
      if (answer.status === 'locked') return;
      button.classList.add('lt-right'); button.disabled = true;
      const slot = q.sequence && card.querySelector('.lt-parts span:not(.full)');
      if (slot) { slot.textContent = attempt.choices[i]; slot.className = 'full'; }
      if (answer.status === 'part') {
        note.textContent = ''; sound.effect('pop1'); say(...answer.audio);
        replay = q.audio;
        card.querySelector('.lt-answers button:not(:disabled)').focus({preventScroll: true});
        return;
      }
      card.querySelectorAll('.lt-answers button').forEach(b => b.disabled = true);
      solved(answer);
    });
    next.onclick = () => {
      if (!open() || !attempt.solved) return;
      sound.effect('tap');
      if (task.index + 1 < size) openCard(); else openPage();
    };
  }

  // ───── صفحة مستعادة ─────
  function openPage() {
    const count = stage + 1, last = count === stations.length;
    mode('page'); lock(500);
    sound.stop(); replay = [];
    card.className = 'panel lt-card lt-restored';
    card.innerHTML = '<div class="lt-found">' + pageStar + '</div><h2 tabindex="-1">صفحة مستعادة</h2>' +
      '<div class="lt-pages" aria-hidden="true">' + stations.map((_, i) => '<span class="' + (i < count ? 'on' : '') + (i === stage ? ' new' : '') + '">' + pageStar + '</span>').join('') + '</div>' +
      '<p>' + number(count) + ' من ' + number(stations.length) + '</p>' +
      '<button class="green lt-next"><span>' + (last ? 'استلم الشهادة' : 'هيّا') + '</span>' + arrow + '</button>';
    sound.effect('page', {variants: 3}); sound.effect('quill');
    celebrate(30);
    const next = card.querySelector('.lt-next');
    next.focus({preventScroll: true});
    next.onclick = () => {
      if (!open()) return;
      sound.effect('tap');
      if (last) return finish();
      stage++; openTrail();
    };
  }
  function finish() { if (!running) return; stop(); onFinish(); }

  function start() {
    running = true;
    const place = Engine.locate(save.data.done);
    if (place.stage >= stations.length) return finish();
    stage = place.stage;
    if (place.index) { onStage(stage); openCard(); } else openTrail();
  }
  function stop() {
    running = false;
    trail.stop(); trace?.destroy(); trace = null;
    sound.stop(); replay = [];
  }
  return {start, stop, resize: () => trail.resize(), get replay() { return replay; }};

  // ───── رسم الطريق وحركته: يمشي الدب من اليمين إلى اليسار كاتجاه القراءة ─────
  function createTrail() {
    const ctx = canvas.getContext('2d');
    const goal = 18, speed = 4.3;
    const themes = [
      {sky: ['#4fb9f5', '#d8f3ff'], far: '#9ccfe6', mid: '#8fd07a', near: '#6fbf4d', grass: '#8fd646', dirt: '#f6cd86', end: 'train', small: ['rose'], tree: '#5fae3a'},
      {sky: ['#62bff0', '#fff1d0'], far: '#b9cfe0', mid: '#a7d77b', near: '#83c757', grass: '#a2da55', dirt: '#eec28c', end: 'house', small: ['rose', 'book'], tree: '#7cb83d'},
      {sky: ['#54b4ee', '#ffe8c2'], far: '#e2c09a', mid: '#d6d27a', near: '#a9c950', grass: '#b7d656', dirt: '#f3c27c', end: 'bag', small: ['fruit', 'banana'], tree: '#8ab43a'},
      {sky: ['#58c4f3', '#e6fbe0'], far: '#a5dcc4', mid: '#79ca72', near: '#58b454', grass: '#7dd35a', dirt: '#f1cf92', end: 'giraffe', small: ['rose', 'berry'], tree: '#3f9f4b'},
      {sky: ['#5aaeea', '#ffe3d6'], far: '#b6b9e0', mid: '#9ccd8c', near: '#72bb66', grass: '#8ed465', dirt: '#f4d5a2', end: 'city', small: ['rose'], tree: '#58a857'},
      {sky: ['#5b6cc9', '#d9c9ff'], far: '#8f8fd0', mid: '#7aa7b8', near: '#5c9a8e', grass: '#79bf8a', dirt: '#dcc0d8', end: 'camel', small: ['crystal'], tree: '#3f8f86'},
      {sky: ['#38b0ec', '#d3f7ff'], far: '#7cc6dd', mid: '#4db7dc', near: '#e9cf8f', grass: '#f3dc9c', dirt: '#fbe9bd', end: 'fish', small: ['crystal'], tree: 'palm'},
      {sky: ['#6cbcf2', '#ffe6ef'], far: '#d3b9df', mid: '#a9d68b', near: '#83c668', grass: '#a0dc6b', dirt: '#f7d3a0', end: 'pencil', small: ['rose', 'book'], tree: '#e38bb0'},
      {sky: ['#5f8fe0', '#ffd9a3'], far: '#a59ad2', mid: '#93bd7b', near: '#70a758', grass: '#93cb58', dirt: '#f2c98c', end: 'book', small: ['rose'], tree: '#d99a35'},
    ];
    const images = new Map(), sprites = new Map();
    let w = 0, h = 0, u = 1, ground = 0, theme = themes[0];
    let active = false, frame = 0, previous = 0, t = 0, index = 0;
    let s = 0, y = 0, vy = 0, face = 1, walk = 0, stepAt = 0, auto = null, idle = 0, squash = 0;
    let coins = [], sparks = [];
    const keys = new Set(), pads = new Set();
    for (const id of ['bear', 'bag', 'star', 'sun', 'palm', 'rose', ...themes.flatMap(v => [v.end, ...v.small])])
      if (!images.has(id) && id !== 'crystal') {
        const img = new Image();
        img.onload = () => { if (!active && running) draw(); };
        img.src = asset('assets/img/' + id + '.svg'); images.set(id, img);
      }

    // تُرسم كل صورة مرة واحدة بمقاسها ثم تُنسخ، فيبقى الطريق سلسًا على الأجهزة الضعيفة.
    function sprite(key, wide, high, paint) {
      const id = key + '|' + Math.round(wide);
      let made = sprites.get(id);
      if (!made) {
        made = document.createElement('canvas');
        made.width = Math.ceil(wide * u); made.height = Math.ceil(high * u);
        const c = made.getContext('2d'); c.scale(u, u); paint(c);
        sprites.set(id, made);
      }
      return made;
    }
    function put(id, x, base, size) {
      const img = images.get(id);
      if (!img?.naturalWidth || x < -size * u || x > w + size * u) return;
      const made = sprite(id + size, size, size, c => c.drawImage(img, 0, 0, size, size));
      ctx.drawImage(made, x - size * u / 2, base - size * u * .965, size * u, size * u);
    }
    function tree(x, base, size) {
      if (theme.tree === 'palm') return put('palm', x, base, size * 1.15);
      if (x < -size * u || x > w + size * u) return;
      const made = sprite('tree' + index + size, size, size * 1.25, c => {
        c.scale(size, size);
        c.fillStyle = '#9a6136'; c.beginPath(); c.moveTo(.43, 1.25); c.lineTo(.46, .7); c.lineTo(.55, .7); c.lineTo(.59, 1.25); c.fill();
        for (const [dx, dy, r, light] of [[.3, .55, .26, 0], [.7, .55, .26, 0], [.5, .34, .31, 0], [.5, .62, .27, 0], [.42, .27, .17, 1], [.25, .5, .11, 1], [.66, .48, .12, 1]]) {
          c.fillStyle = light ? '#ffffff38' : theme.tree; c.beginPath(); c.arc(dx, dy, r, 0, 7); c.fill();
        }
      });
      ctx.drawImage(made, x - size * u / 2, base - size * 1.25 * u, size * u, size * 1.25 * u);
    }
    function crystal(x, base) {
      for (const [dx, tall, color] of [[-.16, .42, '#8fd8f5'], [.02, .66, '#b6a5f7'], [.2, .36, '#f2b2e2']]) {
        ctx.fillStyle = color; ctx.beginPath();
        ctx.moveTo(x + (dx - .11) * u, base); ctx.lineTo(x + (dx - .11) * u, base - tall * .7 * u); ctx.lineTo(x + dx * u, base - tall * u);
        ctx.lineTo(x + (dx + .11) * u, base - tall * .7 * u); ctx.lineTo(x + (dx + .11) * u, base); ctx.fill();
        ctx.fillStyle = '#ffffff70'; ctx.fillRect(x + (dx - .06) * u, base - tall * .66 * u, .05 * u, tall * .5 * u);
      }
    }
    function coin(letter) {
      return sprite('coin' + letter, 1.06, 1.06, c => {
        c.scale(1.06 / 192, 1.06 / 192);
        const g = c.createLinearGradient(0, 0, 0, 192);
        g.addColorStop(0, '#fffbc1'); g.addColorStop(.5, '#ffdc24'); g.addColorStop(1, '#ff9a12');
        c.beginPath(); c.arc(96, 96, 86, 0, 7); c.fillStyle = g; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 9; c.stroke();
        c.fillStyle = '#673408'; c.font = '112px Baloo'; c.textAlign = 'center';
        const box = c.measureText(letter);
        c.fillText(letter, 96, 96 + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
      });
    }
    function resize() {
      const wide = canvas.clientWidth, high = canvas.clientHeight;
      if (!wide || !high) return;
      const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1800000 / (wide * high)));
      canvas.width = w = Math.round(wide * scale); canvas.height = h = Math.round(high * scale);
      u = Math.min(h / 7.2, w / 6.2); ground = h * (h > w ? .66 : .75);
      sprites.clear();
      if (!active) draw();
    }
    new ResizeObserver(resize).observe(canvas);
    document.fonts.load('60px Baloo', 'ش').then(() => { sprites.clear(); if (!active && running) draw(); }).catch(() => {});

    const wave = (x, seed, tall) => (Math.sin(x * .9 + seed) * .55 + Math.sin(x * .37 + seed * 2.3) * .45) * tall;
    function hills(color, move, base, tall, seed) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h);
      const step = Math.max(8, w / 70);
      for (let x = 0; x <= w + step; x += step) ctx.lineTo(x, base - wave((x - move * u) / u, seed, tall) * u);
      ctx.lineTo(w, h); ctx.fill();
    }
    // عناصر متكررة على امتداد الطريق، ترتيبها ثابت لكل محطة.
    function along(gap, move, paint) {
      const from = Math.floor((-w * .1 / u - move) / gap), to = Math.ceil((w * 1.1 / u - move) / gap);
      for (let i = from; i <= to; i++) {
        const r = Math.abs(Math.sin(i * 12.9898 + index * 4.1) * 43758.5453) % 1;
        paint((i * gap + move + r * gap * .55) * u, r, i);
      }
    }
    function draw() {
      if (!w) return;
      const still = calm(), anchor = w * .7 / u, X = at => (anchor + s - at) * u;
      const sky = ctx.createLinearGradient(0, 0, 0, ground);
      sky.addColorStop(0, theme.sky[0]); sky.addColorStop(1, theme.sky[1]);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      const sunX = w * .84, sunY = ground * .3, glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, u * 2.6);
      glow.addColorStop(0, '#fff6c8cc'); glow.addColorStop(1, '#fff6c800');
      ctx.fillStyle = glow; ctx.fillRect(sunX - u * 3, sunY - u * 3, u * 6, u * 6);
      put('sun', sunX, sunY + u * .62, 1.3);
      along(4.4, s * .1 + (still ? 0 : t * .06), (x, r) => {
        const base = ground * (.2 + r * .32), k = u * (.55 + r * .4);
        ctx.fillStyle = '#ffffffd9'; ctx.beginPath();
        for (const [dx, dy, rad] of [[-.85, 0, .36], [-.3, -.24, .5], [.35, -.12, .44], [.85, .04, .3]]) { ctx.moveTo(x + dx * k, base); ctx.arc(x + dx * k, base + dy * k, rad * k, 0, 7); }
        ctx.fill();
      });
      hills(theme.far, s * .14, ground - u * 1.55, .75, index + 1);
      hills(theme.mid, s * .32, ground - u * .85, .42, index * 1.7 + 3);
      if (theme.tree !== 'palm') along(2.6, s * .32, (x, r) => tree(x, ground - u * .62, r > .5 ? 1.5 : 1.1));
      hills(theme.near, s * .58, ground - u * .22, .2, index * 2.9 + 5);
      along(3.7, s * .8, (x, r) => tree(x, ground + u * .06, r > .5 ? 2.7 : 2.1));

      ctx.fillStyle = theme.grass; ctx.fillRect(0, ground, w, h);
      ctx.fillStyle = '#ffffff40'; ctx.fillRect(0, ground, w, u * .07);
      const path = ground + u * .16, thick = u * .86;
      ctx.fillStyle = '#00000012'; ctx.fillRect(0, path + thick, w, u * .1);
      ctx.fillStyle = theme.dirt; ctx.fillRect(0, path, w, thick);
      ctx.fillStyle = '#ffffff55'; ctx.fillRect(0, path, w, u * .06);
      along(.9, s, (x, r) => { ctx.fillStyle = '#7a4a1a1c'; ctx.beginPath(); ctx.ellipse(x, path + thick * (.25 + r * .6), u * .09, u * .035, 0, 0, 7); ctx.fill(); });
      put(theme.end, X(goal + 2.7), ground + u * .3, theme.end === 'giraffe' || theme.end === 'city' ? 3.4 : 2.7);
      along(3.1, s, (x, r, i) => {
        if (i % 2) theme.small[0] === 'crystal' ? crystal(x, ground + u * .15) : put(theme.small[Math.abs(i >> 1) % theme.small.length], x, ground + u * .16, .7);
      });

      // آثار مضيئة تقود إلى الصفحة
      for (let at = Math.ceil(s + 1); at < goal - .4; at++) {
        const pulse = still ? .6 : .35 + .4 * Math.max(0, Math.sin(t * 3 - at * .8)), px = X(at), py = path + thick * (at % 2 ? .4 : .66);
        if (px < -u) break;
        ctx.fillStyle = 'rgba(255,250,205,' + pulse + ')'; ctx.beginPath(); ctx.ellipse(px, py, u * .15, u * .085, 0, 0, 7);
        for (const k of [-1, 0, 1]) { ctx.moveTo(px - u * .2, py + k * u * .08); ctx.arc(px - u * .2, py + k * u * .08, u * .042, 0, 7); }
        ctx.fill();
      }
      target(X(goal), ground - u * (1.35 + (still ? 0 : Math.sin(t * 2.4) * .12)), still);
      for (const c of coins) if (!c.got) {
        const cy = ground - u * ((c.high ? 2.75 : .95) + (still ? 0 : Math.sin(t * 3 + c.at) * .07)), size = u * 1.06;
        ctx.drawImage(coin(c.letter), X(c.at) - size / 2, cy - size / 2, size, size);
      }
      bear(X(s), still);
      for (const k of sparks) {
        ctx.globalAlpha = Math.max(0, 1 - k.age / .7); ctx.fillStyle = k.color;
        ctx.beginPath(); ctx.arc(X(k.at) + k.dx * k.age * u, ground - (k.y + k.dy * k.age - 3 * k.age * k.age) * u, u * .07, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // مقدمة المشهد
      along(h > w ? 1.15 : 2.2, s * 1.25, (x, r) => {
        const base = path + thick + u * (.55 + r * (h - path - thick) / u * .55);
        ctx.strokeStyle = '#3e8a2f55'; ctx.lineWidth = u * .055; ctx.lineCap = 'round'; ctx.beginPath();
        for (const k of [-2, -1, 0, 1, 2]) { ctx.moveTo(x + k * u * .05, base); ctx.quadraticCurveTo(x + k * u * .07, base - u * .16, x + k * u * .12, base - u * (.3 - Math.abs(k) * .05)); }
        ctx.stroke();
        if (r > .35) for (const [dx, color] of [[.38, '#fff'], [-.4, '#ffd3e2']]) {
          ctx.fillStyle = color;
          for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + dx * u + Math.sin(k * 1.257) * u * .075, base - u * .1 + Math.cos(k * 1.257) * u * .075, u * .055, 0, 7); ctx.fill(); }
          ctx.fillStyle = '#ffb91f'; ctx.beginPath(); ctx.arc(x + dx * u, base - u * .1, u * .045, 0, 7); ctx.fill();
        }
      });
    }
    function target(x, base, still) {
      if (x < -u * 2 || x > w + u * 2) return;
      ctx.save(); ctx.translate(x, base);
      const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, u * 1.7);
      halo.addColorStop(0, '#fff7b0e0'); halo.addColorStop(1, '#fff7b000');
      ctx.fillStyle = halo; ctx.fillRect(-u * 2, -u * 2, u * 4, u * 4);
      ctx.save(); if (!still) ctx.rotate(t * .4); ctx.fillStyle = '#fff3a470';
      for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.beginPath(); ctx.moveTo(-u * .09, -u * .7); ctx.lineTo(u * .09, -u * .7); ctx.lineTo(0, -u * 1.45); ctx.fill(); }
      ctx.restore();
      ctx.rotate(still ? -.06 : Math.sin(t * 1.7) * .08);
      ctx.fillStyle = '#fffefa'; ctx.strokeStyle = '#e2b65a'; ctx.lineWidth = u * .05; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-u * .55, -u * .72); ctx.lineTo(u * .33, -u * .72); ctx.lineTo(u * .55, -u * .5); ctx.lineTo(u * .55, u * .72); ctx.lineTo(-u * .55, u * .72); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#bcdcf0'; ctx.beginPath(); ctx.moveTo(-u * .33, u * .5); ctx.lineTo(u * .33, u * .5); ctx.stroke();
      put('star', 0, u * .4, 1);
      ctx.restore();
    }
    function bear(x, still) {
      const swing = Math.sin(walk), up = y * u, breath = still || walk ? 0 : Math.sin(t * 2.4) * .015;
      ctx.fillStyle = '#5a3a1633'; ctx.beginPath(); ctx.ellipse(x, ground + u * .42, u * Math.max(.25, .55 - y * .16), u * .1, 0, 0, 7); ctx.fill();
      ctx.save();
      ctx.translate(x, ground + u * .42 - up - (walk ? Math.abs(swing) * .06 * u : 0));
      const flat = still ? 0 : squash * .16;
      ctx.scale(u * face * (1 + flat), u * (1 - flat)); // الوحدة هنا ثابتة: طول الدب نحو 2
      const oval = (color, cx, cy, rx, ry, a = 0) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, a, 0, 7); ctx.fill(); };
      const fur = '#8a5f52', dark = '#764e42';
      const bag = images.get('bag'); if (bag?.naturalWidth) { ctx.save(); ctx.translate(.38, -.72 + breath); ctx.rotate(.1 + swing * .05); ctx.drawImage(bag, -.36, -.4, .78, .78); ctx.restore(); }
      oval(dark, .05 - swing * .2, -.13 - Math.max(0, -swing) * .12 - (y ? .06 : 0), .21, .15);
      oval(dark, .3 + swing * .16, -.66, .13, .25, -.5 - swing * .5);
      oval(fur, 0, -.6 + breath, .43, .46);
      oval('#e8b98c', -.1, -.55 + breath, .28, .33);
      oval(fur, -.12 + swing * .24, -.12 - Math.max(0, swing) * .12 - (y ? .02 : 0), .23, .15);
      oval(fur, -.33 - swing * .12, y ? -.86 : -.64, .13, .25, y ? 2.2 : .5 + swing * .55);
      // وشاح كعلامة الكتاب
      const flow = still ? 0 : Math.sin(t * 7) * (walk ? .07 : .025), back = walk || y ? .16 : 0;
      ctx.fillStyle = '#12a5cf'; ctx.beginPath(); ctx.moveTo(.2, -.99); ctx.quadraticCurveTo(.48 + back, -1.02 + flow, .66 + back, -.8 + flow - back * .8);
      ctx.lineTo(.6 + back, -.68 + flow - back * .8); ctx.lineTo(.5 + back, -.62 + flow - back * .8); ctx.quadraticCurveTo(.4, -.8, .14, -.84); ctx.fill();
      const head = images.get('bear'), nod = -1.45 + breath * 2 + (walk ? Math.abs(swing) * .03 : 0);
      if (head?.naturalWidth) { ctx.save(); ctx.translate(-.04, nod); if (face < 0) ctx.scale(-1, 1); ctx.rotate(swing * .035); ctx.drawImage(head, -.62, -.6, 1.24, 1.24); ctx.restore(); }
      ctx.fillStyle = '#1cb9e4'; ctx.beginPath(); ctx.roundRect(-.36, -.98 + breath, .68, .17, .08); ctx.fill();
      ctx.restore();
    }

    function burst(at, high, count = 9) {
      if (calm()) return;
      for (let i = 0; i < count; i++) { const a = i / count * 6.28; sparks.push({at, y: high, dx: Math.cos(a) * 2, dy: Math.sin(a) * 2 + 1, age: 0, color: ['#fff3a0', '#ffce2e', '#fff'][i % 3]}); }
    }
    function slots() {
      const full = coins.every(c => c.got), box = find('.lt-slots');
      box.classList.toggle('lt-full', full);
      box.innerHTML = full ? '<b>' + trailWords[index] + '</b>' : coins.map(c => '<i class="' + (c.got ? 'on' : '') + '">' + (c.got ? c.letter : '') + '</i>').join('');
    }
    function collect(c) {
      c.got = true; burst(c.at, c.high ? 2.75 : .95);
      sound.effect('letter'); slots();
      if (!coins.every(k => k.got)) return;
      sound.effect('crystal3', {gain: .8});
      if (!save.data.words.includes(index)) save.write({words: [...save.data.words, index]});
    }
    function leap() {
      if (!active || y > 0 || vy > 0) return;
      vy = 7.8; squash = -1; sound.effect('jump', {gain: .6});
    }
    function tick(now) {
      if (!active) return;
      frame = requestAnimationFrame(tick);
      const dt = Math.min((now - previous) / 1000, .05); previous = now;
      if (document.querySelector('dialog[open]')) { clear(); return; }
      t += dt;
      let way = (keys.has('ArrowLeft') || keys.has('KeyA') || pads.has(1) ? 1 : 0) - (keys.has('ArrowRight') || keys.has('KeyD') || pads.has(-1) ? 1 : 0);
      if (auto !== null) {
        if (Math.abs(auto - s) < .12) auto = null;
        else {
          way = Math.sign(auto - s);
          if (coins.some(c => c.high && !c.got && (c.at - s) * way > 0 && (c.at - s) * way < 1.75)) leap();
        }
      }
      if (way) {
        face = way; walk += dt * 11; idle = 0;
        s = Math.max(0, Math.min(goal, s + way * speed * dt));
        if (!y && t - stepAt > .28) { stepAt = t; sound.step(index === 6 || index === 5 ? 'stone' : 'grass'); }
      } else { walk = 0; idle += dt; }
      const flying = y > 0 || vy > 0;
      if (flying) {
        y += vy * dt; vy -= 19 * dt;
        if (y <= 0) { y = vy = 0; squash = 1; sound.effect('land', {gain: .4}); }
      }
      squash *= Math.max(0, 1 - dt * 9);
      for (const k of sparks) k.age += dt;
      sparks = sparks.filter(k => k.age < .7);
      for (const c of coins) if (!c.got && Math.abs(c.at - s) < .75 && (!c.high || y > .55)) collect(c);
      hud.classList.toggle('lt-idle', idle > 5);
      if (s > goal - 1) { stop(); draw(); sound.effect('page', {variants: 3}); openCard(); return; }
      draw();
    }
    function clear() { keys.clear(); pads.clear(); auto = null; }
    function stop() { active = false; cancelAnimationFrame(frame); clear(); hud.classList.remove('lt-idle'); }
    function set(i) { index = i; theme = themes[i]; sparks = []; walk = y = vy = squash = 0; face = 1; }

    find('.lt-go').onclick = () => { auto = goal; };
    find('.lt-deep').onclick = onDeep;
    canvas.onpointerdown = e => {
      if (!active) return;
      const at = s - (e.offsetX / canvas.clientWidth * w - w * .7) / u;
      auto = at < s - .9 ? Math.max(0, at) : goal; // نقرة خلف الدب تعيده لحرف فاته
    };
    const jump = find('.lt-jump');
    jump.onpointerdown = e => { e.preventDefault(); leap(); };
    jump.onclick = e => { if (!e.detail) leap(); };
    find('.lt-pads').querySelectorAll('button').forEach(button => {
      const way = +button.dataset.way, up = () => pads.delete(way);
      button.onpointerdown = e => { auto = null; pads.add(way); try { button.setPointerCapture(e.pointerId); } catch {} };
      button.onpointerup = button.onpointercancel = button.onlostpointercapture = up;
      button.onclick = e => { if (!e.detail) auto = way > 0 ? goal : Math.max(0, s - 3); };
      button.oncontextmenu = e => e.preventDefault();
    });
    addEventListener('keydown', e => {
      if (!active || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      if (e.target.closest?.('button') && !root.contains(e.target) && e.code === 'Space') return;
      if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); if (!e.repeat) leap(); }
      else if (/^(Arrow(Left|Right|Down)|Key[ADS])$/.test(e.code)) { e.preventDefault(); auto = null; keys.add(e.code); }
    });
    addEventListener('keyup', e => keys.delete(e.code));
    addEventListener('blur', clear);

    return {
      stop, resize,
      start(i) {
        stop(); set(i); s = 0; t = stepAt = idle = 0;
        coins = [...trailWords[i]].map((letter, k) => ({letter, at: [4.5, 9, 13.5][k], high: k === 1, got: false}));
        slots(); resize();
        active = true; previous = performance.now(); frame = requestAnimationFrame(tick);
      },
      // لقطة ساكنة خلف البطاقة
      still(i) { stop(); if (i !== index || !s) { set(i); s = goal - 1; } coins = []; resize(); draw(); },
    };
  }
}
