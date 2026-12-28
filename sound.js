// Use a shared clock for voice, the seamless outdoor loop and recorded effects.
// A plain media element also supports opening the unpacked folder via file://.
function createSound(settings, urlFor) {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  const localFiles = location.protocol === 'file:' && !window.embeddedAssets;
  const cache = new Map();
  const levels = {voice: settings.voiceLevel ?? 95, nature: settings.natureLevel ?? 52, effects: settings.effectsLevel ?? 70};
  const sprite = window.lughatiEffects || {};
  let effects, effectBus, spriteBuffer, lastStep = 0, stepSide = 0;
  const mediaVoice = new Audio();
  const mediaNature = new Audio();
  let ctx, speech, background, loop, current, playing = false;
  let muted = !!settings.muted, unlocked = false, turn = 0, timer;
  const url = name => urlFor('assets/audio/' + name + '.mp3');

  function load(name) {
    if (!cache.has(name)) {
      if (cache.size >= 24) cache.delete(cache.keys().next().value);
      const promise = fetch(url(name))
        .then(response => {
          if (!response.ok) throw new Error('Missing audio ' + name);
          return response.arrayBuffer();
        })
        .then(data => ctx.decodeAudioData(data))
        .catch(() => { cache.delete(name); return null; });
      cache.set(name, promise);
    }
    return cache.get(name);
  }
  function volume(node, level, seconds) {
    node.gain.setTargetAtTime(level, ctx.currentTime, seconds);
  }
  function mix() {
    const quiet = muted || document.hidden;
    const teacher = quiet ? 0 : levels.voice / 100;
    const forest = quiet ? 0 : levels.nature / 100 * (playing ? .26 : 1);
    if (ctx) {
      volume(speech, teacher, .012);
      volume(effectBus, quiet ? 0 : levels.effects / 100 * (playing ? .55 : 1), .03);
      volume(background, forest, quiet || playing ? .032 : .34);
    }
    if (mediaVoice.src) mediaVoice.volume = teacher;
    if (mediaNature.src) {
      mediaNature.volume = forest;
      if (!forest) mediaNature.pause();
      else if (mediaNature.paused) mediaNature.play().catch(() => {});
    }
  }
  async function startNature() {
    if (loop || muted || !levels.nature) return;
    loop = true;
    const decoded = ctx && !localFiles && await load('valley');
    if (decoded) {
      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.loop = true;
      source.connect(background);
      source.start();
      cache.delete('valley');
    } else {
      mediaNature.loop = true;
      mediaNature.src = url('valley');
      mix();
    }
  }
  function unlock() {
    if (muted) return;
    if (!unlocked) {
      unlocked = true;
      if (AudioEngine) {
        try { ctx = new AudioEngine(); } catch { ctx = null; }
        if (ctx) {
          speech = ctx.createGain();
          effectBus = ctx.createGain();
          effectBus.connect(ctx.destination);
          if (!localFiles) spriteBuffer ??= fetch(urlFor('assets/sfx.mp3')).then(r => r.arrayBuffer())
            .then(data => ctx.decodeAudioData(data)).then(buffer => effects = buffer).catch(() => {});
          background = ctx.createGain();
          background.gain.value = 0;
          speech.connect(ctx.destination);
          background.connect(ctx.destination);
        }
      }
    }
    if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
    startNature();
    mix();
  }
  function stop() {
    turn++;
    clearTimeout(timer);
    if (current) {
      current.source.onended = null;
      volume(current.fade, 0, .006);
      current.source.stop(ctx.currentTime + .035);
      current = null;
    }
    mediaVoice.onended = mediaVoice.onerror = null;
    mediaVoice.pause();
    playing = false;
    mix();
  }
  function play(...names) {
    stop();
    log.push('voice:' + names.join('+'));
    if (muted || !levels.voice || !names.length) return;
    unlock();
    const id = turn;
    playing = true;
    mix();
    const clips = names.map(name => ctx && !localFiles ? load(name) : null);
    async function next(i) {
      if (id !== turn) return;
      if (i === names.length) {
        playing = false;
        current = null;
        mix();
        return;
      }
      const done = () => {
        if (id === turn) timer = setTimeout(() => next(i + 1), 115);
      };
      const decoded = clips[i] && await clips[i];
      if (id !== turn) return;
      if (decoded) {
        const source = ctx.createBufferSource(), fade = ctx.createGain();
        source.buffer = decoded;
        source.connect(fade).connect(speech);
        source.onended = done;
        current = {source, fade};
        source.start(ctx.currentTime + .035);
      } else {
        mediaVoice.src = url(names[i]);
        mediaVoice.onended = mediaVoice.onerror = done;
        mix();
        mediaVoice.play().catch(done);
      }
    }
    next(0);
  }
  // مؤثر قصير من الملف المجمّع. variants: عدد النسخ المرقّمة مثل grass1..grass4.
  const log = [];
  function effect(name, {gain = 1, rate = 1, pan = 0, variants = 0} = {}) {
    if (variants) name += 1 + Math.floor(Math.random() * variants);
    log.push(name); if (log.length > 60) log.shift();
    const piece = sprite[name];
    if (!piece || !effects || !ctx || muted || !levels.effects || document.hidden) return;
    const source = ctx.createBufferSource(), level = ctx.createGain(), t = ctx.currentTime;
    source.buffer = effects;
    source.playbackRate.value = rate * (.96 + Math.random() * .08);
    level.gain.value = gain;
    source.connect(level);
    if (pan && ctx.createStereoPanner) {
      const side = ctx.createStereoPanner(); side.pan.value = Math.max(-1, Math.min(1, pan));
      level.connect(side).connect(effectBus);
    } else level.connect(effectBus);
    source.start(t, piece[0], piece[1]);
  }
  function step(surface = 'grass') {
    const now = performance.now();
    if (now - lastStep < 110) return;
    lastStep = now; stepSide = stepSide % 4 + 1;
    effect(surface + stepSide, {gain: .55});
  }
  const ping = () => effect('letter');
  // يجهّز مقاطع النشاط القادم في الخلفية حتى لا يتأخر النطق.
  function preload(...names) {
    if (ctx && !localFiles && !muted) for (const name of names) load(name);
  }
  document.addEventListener('visibilitychange', () => {
    if (!unlocked) return;
    if (document.hidden) {
      if (ctx) ctx.suspend().catch(() => {});
      mediaVoice.pause();
    } else if (!muted) {
      unlock();
      if (playing && !current && mediaVoice.src && !mediaVoice.ended) mediaVoice.play().catch(() => {});
    }
    mix();
  });
  // Mobile browsers may only unlock audio on touchend, click or keydown.
  for (const event of ['click','keydown','touchend']) {
    document.addEventListener(event, () => {
      if (!unlocked || ctx?.state === 'suspended' || ctx?.state === 'interrupted') unlock();
    }, {capture:true, passive:true});
  }
  return {
    play, ping, effect, step, preload, stop, levels, log,
    get speaking() { return playing; },
    get muted() { return muted; },
    mute(value) {
      muted = value;
      if (muted) stop();
      else unlock();
    },
    setLevel(channel, value) {
      levels[channel] = value;
      if (!levels.voice) stop();
      if (value) muted = false;
      unlock();
    }
  };
}
