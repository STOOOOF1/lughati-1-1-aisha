// أدوات صغيرة مشتركة بين الواجهات.
function asset(path) { return window.embeddedAssets?.[path] || path; }
const $ = selector => document.querySelector(selector);
const number = n => n.toLocaleString('ar-EG');
const image = id => '<img src="' + asset('assets/img/' + id + '.svg') + '" alt="' + (words[id] || '') + '" draggable="false">';
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
function element(tag, className = '', html = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (html) el.innerHTML = html;
  return el;
}
const save = createSave(() => localStorage, () => toast('تعذّر حفظ التقدّم في هذا المتصفح. تستطيع إكمال اللعب، لكن لا تغلق الصفحة.'));
// يحترم إعداد الجهاز ما لم يختر اللاعب غيره.
const calm = () => save.data.calm ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
let toastTimer;
function toast(text, seconds = 6) {
  let el = $('#toast');
  if (!el) { el = element('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = text; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.hidden = true, seconds * 1000);
}
function celebrate(count = 24) {
  if (calm()) return;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    p.style.cssText = 'position:fixed;z-index:60;pointer-events:none;left:50%;top:50%;width:12px;height:16px;border-radius:3px;background:' + ['#ffcd09','#58c91f','#ff7042','#21c4ef','#fff8e0'][i % 5];
    document.body.append(p);
    p.animate([{transform: 'scale(0)'}, {transform: 'translate(' + (Math.random() - .5) * 84 + 'vw,' + (Math.random() - .67) * 85 + 'vh) rotate(510deg)', opacity: 0}],
      {duration: 1000, easing: 'ease-out'}).onfinish = () => p.remove();
  }
}
const sound = createSound(save.data, asset);
