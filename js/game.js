// سير اللعبة: الاسم، والإعدادات، والانتقال بين الشاشات واختيار الوضع المناسب للجهاز.
const input = $('#player'), modal = $('#modal');
let player = '', screen = 'start', play = null, light = null, pending = false;
input.value = save.data.name;
function updateSound() {
  $('#sound use').setAttribute('href', sound.muted ? '#mute' : '#volume');
  $('#sound').setAttribute('aria-pressed', String(!sound.muted));
  save.write({muted: sound.muted, voiceLevel: sound.levels.voice, natureLevel: sound.levels.nature, effectsLevel: sound.levels.effects});
}
window.updateSound = updateSound;
$('#sound').onclick = () => { sound.mute(!sound.muted); updateSound(); if (!sound.muted) { if (screen === 'world') play?.replay(); else if (screen === 'light') sound.play(...(light?.replay || [])); else if (screen === 'start') sound.play('welcome'); } };
const noFull = !document.fullscreenEnabled || matchMedia('(display-mode:fullscreen)').matches; // التطبيق المثبّت يملأ الشاشة أصلًا
$('#full').hidden = noFull;
$('#full').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch {} };
function dialog(html) { $('#content').innerHTML = html; if (!modal.open) modal.showModal(); }
$('#close').onclick = () => modal.close();
$('#help').onclick = () => {
  dialog('<h2>كيف ألعب؟</h2><ol class="how"><li>' + image('star') + 'اتبع النجمة، أو اضغط زرّها ليمشي الدب إليها.</li><li>' + icon('volume') + 'استمع إلى السؤال.</li><li>' + icon('hand') + 'اضغط الإجابة، وشاهد ما يتغيّر في الوادي!</li><li>' + icon('library') + 'أعد الصفحات التسع إلى الكتاب لتأخذ شهادتك.</li><li>' + icon('wings') + 'تحوّل إلى طائر صغير وتجوّل في الوادي كله.</li></ol><p class="keys">على الحاسوب: الأسهم أو WASD للمشي، والمسافة للقفز، وE للتفاعل، وF للطائر. وفي الطيران: المسافة للصعود، وShift للنزول.</p><button class="green" id="understood">فهمت</button>');
  $('#understood').onclick = () => modal.close(); sound.play('welcome', 'name', 'go', 'guide', 'goal');
};
modal.onclose = () => { if (screen === 'start') sound.stop(); };
function confirmReset(text, yes) {
  dialog('<h2>انتبه!</h2><p>' + text + '</p><div class="row"><button id="no">رجوع</button><button class="green" id="yes">نعم، ابدأ من جديد</button></div>');
  $('#no').onclick = () => modal.close(); $('#yes').onclick = () => { modal.close(); yes(); };
}
$('#prefs').onclick = () => {
  const levels = [['voice', 'صوت المعلّمة'], ['nature', 'الطيور وخرير الماء'], ['effects', 'مؤثرات اللعب']].map(([id, label]) =>
    `<label class="level">${label}<output>${number(sound.levels[id])}٪</output><input type="range" min="0" max="100" value="${sound.levels[id]}" data-channel="${id}" aria-label="${label}" dir="ltr"></label>`).join('');
  dialog('<h2>الإعدادات</h2>' + levels + '<button id="sample">' + icon('volume') + 'جرّب الصوت</button><hr><p>جودة الرسوم</p><div class="row">' + ['خفيفة', 'متوسطة', 'عالية'].map((s, i) => '<button data-q="' + i + '" class="' + (save.data.quality === i ? 'selected' : '') + '">' + s + '</button>').join('') +
    '</div><p>«خفيفة» رسوم مسطّحة للأجهزة البطيئة.</p><label class="check"><input type="checkbox" id="calm"' + (calm() ? ' checked' : '') + '> تقليل الحركة</label><hr><p>لغتي • الصف الأول الابتدائي • الفصل الأول<br>مدرسة عائشة بنت عثمان</p><p>يُحفظ تقدّم آخر لاعب على هذا الجهاز فقط.</p><button id="credits">المصادر والتراخيص</button>');
  $('#content').querySelectorAll('[data-channel]').forEach(slider => slider.oninput = () => { sound.setLevel(slider.dataset.channel, slider.valueAsNumber); slider.previousElementSibling.textContent = number(slider.valueAsNumber) + '٪'; updateSound(); });
  $('#sample').onclick = () => { sound.mute(false); updateSound(); sound.play('welcome'); sound.effect('letter'); };
  $('#calm').onchange = e => save.write({calm: e.target.checked});
  $('#content').querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const quality = +b.dataset.q; if (quality === save.data.quality && (screen === 'light') === (quality === 0)) { modal.close(); return; } save.write({quality}); modal.close(); if (screen === 'world' || screen === 'light') { play?.dispose(); play = null; open(); } });
  $('#credits').onclick = async () => { let text = $('#licenses')?.textContent; try { text ||= await (await fetch('assets/licenses/credits.txt')).text(); } catch {} dialog('<h2>المصادر والتراخيص</h2><pre dir="ltr"></pre>'); $('#content pre').textContent = text || 'assets/licenses/credits.txt'; };
};
function show(id) {
  screen = id; for (const el of document.querySelectorAll('.screen')) { el.hidden = el.id !== id; el.scrollTop = 0; }
  document.body.dataset.screen = id; $('#back').hidden = id === 'start'; $('#full').hidden = noFull; if (id !== 'world') $('#hub').hidden = true;
}
function closeWorlds() { play?.dispose(); play = null; light?.stop(); }
function home() { closeWorlds(); sound.stop(); show('start'); updateEntry(); }
$('#back').onclick = home;
function updateEntry() {
  const name = input.value.trim(), same = name && name === save.data.name;
  $('#play span').textContent = same && save.data.done >= Engine.total ? 'عرض الشهادة' : same && save.data.done ? 'أكمل المغامرة' : 'ابدأ المغامرة';
}
input.oninput = () => { input.setCustomValidity(''); updateEntry(); }; updateEntry();
// ملفات العالم ثلاثي الأبعاد. تُعاد المحاولة مرتين بعنوان جديد قبل إعلان الفشل.
let loading;
const script = src => new Promise(done => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = done; document.head.append(s); });
async function load(name, file) {
  for (let i = 0; i < 3 && !window[name]; i++) { if (i) await new Promise(r => setTimeout(r, 500 * i)); await script(asset(file) + (i && !window.embeddedAssets ? '?r=' + Date.now() : '')); }
  return !!window[name];
}
const loadThree = () => loading ??= Promise.all([load('THREE', 'assets/three.min.js'), load('lughatiModels', 'assets/models.js')]).then(ok => { loading = null; return ok.every(Boolean); });
const webgl = () => { try { const gl = document.createElement('canvas').getContext('webgl2'); const ok = !!gl; gl?.getExtension('WEBGL_lose_context')?.loseContext(); return ok; } catch { return false; } };
$('#entry').onsubmit = e => {
  e.preventDefault(); if (pending) return; player = input.value.trim();
  if (!/\p{L}/u.test(player)) { input.setCustomValidity('اكتب اسمك بالحروف'); input.reportValidity(); return; }
  if (player !== save.data.name) { if (save.data.name && save.data.done) { confirmReset('سيُمسح تقدّم «<bdi></bdi>» ويبدأ لاعب جديد.', () => { save.reset(player); open(); }); $('#content bdi').textContent = save.data.name; return; } save.reset(player); }
  if (save.data.done >= Engine.total) return award(); open();
};
async function open() {
  if (pending) return; pending = true; input.blur(); const fresh = !save.data.intro;
  try {
    if (save.data.quality === 0) return openLight();
    if (!webgl()) return trouble('graphics');
    if (fresh) sound.play('go'); $('#play').classList.add('busy'); const loaded = await loadThree(); $('#play').classList.remove('busy');
    if (!loaded) return trouble('files');
    light?.stop(); show('world'); play = createPlay({quality: save.data.quality, onAward: award, onHome: home}); window.lughati = play;
    const {stage} = Engine.locate(save.data.done); if (stage >= stations.length) await play.enter(play.HUB); else await play.enter(stage, {fade: !fresh, arrive: true}); if (fresh) await playIntro(play); else sound.play(stage % 2 ? 'next' : 'next2');
  } catch (error) { console.error(error); try { play?.dispose(); } catch {} play = null; trouble('error', error); }
  finally { pending = false; }
}
// لا ينتقل اللعب إلى الرسوم المسطّحة بصمت: يُذكر السبب، ويختار اللاعب.
function trouble(why, error) {
  if (screen === 'world') home();
  dialog('<h2>لم يُفتح الوادي</h2><p>' + {
    files: 'لم يكتمل تنزيل رسوم الوادي. تأكّد من الإنترنت ثم أعد المحاولة.',
    graphics: 'المتصفح لا يشغّل الرسوم ثلاثية الأبعاد الآن. أغلق النوافذ الأخرى أو حدّث المتصفح، ثم أعد المحاولة.',
    error: 'حدث خطأ أثناء رسم الوادي. أعد المحاولة.'}[why] + '</p><div class="row"><button id="again3d" class="green">أعد المحاولة</button><button id="flat">العب برسوم بسيطة</button></div>' + (error ? '<pre dir="ltr" class="why"></pre>' : ''));
  if (error) $('#content .why').textContent = String(error.message || error).slice(0, 160);
  $('#again3d').onclick = () => { modal.close(); open(); };
  $('#flat').onclick = () => { modal.close(); if (why !== 'files') save.write({quality: 0}); openLight(); }; // انقطاع الإنترنت عابر، فلا يُحفظ
}
const deep = () => { save.write({quality: save.data.quality || 1}); open(); };
function openLight() { closeWorlds(); show('light'); light ??= createLight({onFinish: award, onDeep: deep}); light.start(); }
function award() { closeWorlds(); show('award'); showAward(save.data.name); }
$('#tour').onclick = deep;
setupAward({onAgain() { confirmReset('ستبدأ لعبة جديدة ويُمسح التقدّم الحالي.', () => { save.reset(''); input.value = ''; home(); }); }});
updateSound(); document.fonts.load('50px Naskh', 'س'); document.fonts.load('50px Baloo', 'س');
