// تحميل اللعبة على الجهاز وتثبيتها أيقونةً. لا يعمل في الملف الواحد ولا من file://، فهما بلا إنترنت أصلًا.
(() => {
  const size = 4.9, fileSize = 6.3; // ميجابايت، يحدّثهما bundle.py
  const device = navigator.serviceWorker, local = /^(localhost|127\.)/.test(location.hostname) && !location.search.includes('app'); // الخادم المحلي: ?app للتجربة
  if (window.embeddedAssets || location.protocol === 'file:' || !device || !window.isSecureContext || local) return;
  const installed = () => navigator.standalone || ['fullscreen', 'standalone'].some(m => matchMedia(`(display-mode:${m})`).matches) && !document.fullscreenElement;
  const mega = n => n.toLocaleString('ar-SA-u-nu-arab', {maximumFractionDigits: 1}) + ' ميجابايت';
  const button = $('#get'); let prompt, state = '', percent = 0, updating = false;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;

  // داخل التطبيق المثبّت يظهر الزر حتى يكتمل التحميل فقط، وعليه النسبة
  const label = button.lastChild;
  const set = (s, p = percent) => {
    state = s; percent = p; label.textContent = s === 'loading' ? ` التحميل ${number(p)}٪` : ' حمّل اللعبة';
    if (installed()) button.hidden = s === 'ready'; draw();
  };
  device.addEventListener('message', e => { if (e.data?.total && state === 'loading') set('loading', Math.floor(e.data.done / e.data.total * 100)); });
  // نسخة أحدث نزلت: تُطبَّق في الشاشة الأولى فقط، فلا ينقطع لعب ولا كتابة اسم
  const refresh = worker => { if (screen === 'start' && !pending && !modal.open && input.value === save.data.name) { updating = true; worker.postMessage('update'); } };
  device.addEventListener('controllerchange', () => { if (updating) location.reload(); });
  async function fetchAll() {
    if (state === 'loading') return; if (state !== 'ready') set('loading', 0);
    try {
      const reg = await device.register('sw.js', {updateViaCache: 'none'});
      if (reg.waiting && reg.active) refresh(reg.waiting);
      if (reg.active) set('ready');
      const follow = worker => worker?.addEventListener('statechange', () => {
        if (worker.state === 'activated') set('ready'); else if (worker.state === 'installed' && reg.active) refresh(worker); else if (worker.state === 'redundant' && !reg.active) set('failed');
      });
      follow(reg.installing); reg.addEventListener('updatefound', () => follow(reg.installing));
    } catch { if (state !== 'ready') set('failed'); }
  }
  const steps = () => ios ? '<p>لتظهر أيقونة على الشاشة، من متصفح Safari:</p><ol><li>اضغط زر المشاركة.</li><li>اختر «إضافة إلى الشاشة الرئيسية».</li></ol><p>ثبّتها قبل بدء اللعب، فالتقدّم في المتصفح لا ينتقل إلى الأيقونة. وافتحها مرة وأنت متصل بالإنترنت.</p>'
    : '<p>لتظهر أيقونة على الشاشة: افتح قائمة المتصفح، ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». إن لم تجدها فافتح الرابط في Chrome.</p>';
  function draw() {
    const box = $('#getting'); if (!box) return;
    box.innerHTML = state === 'failed' ? '<p>انقطع التحميل. تأكّد من الإنترنت ثم أعد المحاولة.</p><button id="retry" class="green">أعد المحاولة</button>'
      : state !== 'ready' ? `<p role="status">جارٍ التحميل… ${number(percent)}٪</p><progress max="100" value="${percent}" aria-label="التحميل"></progress>`
      : '<p class="done" role="status">تمّ! اللعبة تعمل الآن بلا إنترنت.</p>' + (installed() ? '' : prompt ? '<button id="install" class="green">ثبّتها على الشاشة</button>' : steps());
    if ($('#retry')) $('#retry').onclick = fetchAll;
    if ($('#install')) $('#install').onclick = async () => { const p = prompt; prompt = null; p.prompt(); const {outcome} = await p.userChoice; if (outcome === 'accepted') modal.close(); else draw(); };
  }
  button.onclick = () => {
    dialog(`<h2>حمّل اللعبة</h2><p>الحجم ${mega(size)}، مرة واحدة.</p><div id="getting"></div>` + (matchMedia('(hover:hover) and (pointer:fine)').matches ? `<hr><p>للحاسوب أو ذاكرة USB: <a href="Lughati.html" download>اللعبة في ملف واحد</a> (${mega(fileSize)})</p>` : ''));
    draw(); fetchAll();
  };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; draw(); });
  addEventListener('appinstalled', () => { prompt = null; fetchAll().then(() => { button.hidden = true; }); });
  button.hidden = false;
  if (installed()) { navigator.storage?.persist?.(); fetchAll(); } // ثُبّتت من قائمة المتصفح دون الزر
  else device.getRegistration().then(reg => { if (reg) fetchAll(); });
})();
