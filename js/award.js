// الشهادة مرسومة كلها بالكود. لا صور خارجية فيها، فيبقى حفظ PNG ممكنًا عند الفتح من file://.
async function drawCertificate(canvas, name) {
  const W = canvas.width = 1650, H = canvas.height = 1275, mid = W / 2;
  const c = canvas.getContext('2d');
  try {
    await Promise.all(['60px Baloo', '60px Title', '60px Naskh'].map(font => document.fonts.load(font, 'شهادة')));
  } catch {}
  let seed = 41;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const linear = (x1, y1, x2, y2, ...colors) => {
    const g = c.createLinearGradient(x1, y1, x2, y2);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  };
  function star(x, y, r, inner = .48, tips = 5, turn = 0) {
    c.beginPath();
    for (let i = 0; i < tips * 2; i++) {
      const a = turn + i * Math.PI / tips, d = i % 2 ? r * inner : r;
      c.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d);
    }
    c.closePath();
  }
  function goldStar(x, y, r) {
    c.lineJoin = 'round';
    star(x, y, r); c.strokeStyle = '#d98a12'; c.lineWidth = r * .3; c.stroke();
    c.fillStyle = linear(x, y - r, x, y + r, '#fff3a0', '#ffce2e', '#f39c12'); c.fill();
  }

  // الورق وأليافه
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  c.fillStyle = '#fffaea'; c.fillRect(0, 0, W, H);
  const glow = c.createRadialGradient(mid, 560, 120, mid, 640, 980);
  glow.addColorStop(0, '#ffffffd0'); glow.addColorStop(.6, '#fff4d400'); glow.addColorStop(1, '#eccb8a70');
  c.fillStyle = glow; c.fillRect(0, 0, W, H);
  c.lineCap = 'round';
  for (let i = 0; i < 1500; i++) {
    const x = random() * W, y = random() * H, a = random() * 6.3, d = 4 + random() * 15;
    c.strokeStyle = i % 3 ? '#b88a3a14' : '#ffffff80'; c.lineWidth = .8 + random() * 1.5;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * d, y + Math.sin(a) * d, x + Math.cos(a + .6) * d * 1.7, y + Math.sin(a + .6) * d * 1.7); c.stroke();
  }

  // الإطار: شريط أزرق منقوش بين خطين ذهبيين
  const box = (pad, r) => { c.beginPath(); c.roundRect(pad, pad, W - pad * 2, H - pad * 2, r); };
  const gold = linear(0, 0, W, H, '#f6cf62', '#c98a1d', '#ffe48e', '#c98a1d', '#f6cf62');
  box(61, 26); c.lineWidth = 50; c.strokeStyle = linear(0, 0, W, H, '#1385b8', '#0b5f94', '#1385b8'); c.stroke();
  for (const [pad, r, width] of [[34, 46, 8], [88, 12, 7], [104, 8, 2.5]]) { box(pad, r); c.lineWidth = width; c.strokeStyle = gold; c.stroke(); }
  function motif(x, y) {
    star(x, y, 15, .62, 8); c.fillStyle = '#ffe08a'; c.fill();
    c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fillStyle = '#0d6b9f'; c.fill();
  }
  const dots = (x, y) => { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fillStyle = '#a5dcf3'; c.fill(); };
  const across = 25, down = 19;
  for (let i = 1; i < across; i++) for (const y of [61, H - 61]) (i % 2 ? motif : dots)(61 + (W - 122) * i / across, y);
  for (let i = 1; i < down; i++) for (const x of [61, W - 61]) (i % 2 ? motif : dots)(x, 61 + (H - 122) * i / down);
  for (const [x, y, sx, sy] of [[104, 104, 1, 1], [W - 104, 104, -1, 1], [104, H - 104, 1, -1], [W - 104, H - 104, -1, -1]]) {
    // غصن في الزاوية
    c.save(); c.translate(x, y); c.scale(sx, sy);
    c.strokeStyle = '#5a9f3c'; c.lineWidth = 5;
    for (const flip of [false, true]) {
      c.save(); if (flip) c.transform(0, 1, 1, 0, 0, 0);
      c.beginPath(); c.moveTo(26, 26); c.quadraticCurveTo(110, 22, 172, 44); c.stroke();
      for (const [lx, ly, a] of [[80, 27, -.5], [100, 27, .75], [128, 32, -.35], [146, 36, .85], [172, 44, .25]]) {
        c.save(); c.translate(lx, ly); c.rotate(a);
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(15, -14, 33, 0); c.quadraticCurveTo(15, 14, 0, 0);
        c.fillStyle = '#86c653'; c.fill(); c.restore();
      }
      c.restore();
    }
    for (let i = 0; i < 6; i++) {
      c.beginPath(); c.arc(40 + Math.sin(i * 1.047) * 17, 40 + Math.cos(i * 1.047) * 17, 13, 0, 7); c.fillStyle = i % 2 ? '#ff8a73' : '#ffa48f'; c.fill();
    }
    c.beginPath(); c.arc(40, 40, 11, 0, 7); c.fillStyle = '#ffd84a'; c.fill();
    c.restore();
  }

  // الصفحات التسع: كل صفحة تحمل نجمتها
  for (let i = 0; i < 9; i++) {
    const k = i - 4;
    if (!k) continue; // التاسعة خلف الكأس
    page(mid + k * 122 + Math.sign(k) * 34, 218 + k * k * 4.2, k * .06, 1);
  }
  function page(x, y, turn, size) {
    c.save(); c.translate(x, y); c.rotate(turn); c.scale(size, size);
    c.shadowColor = '#8a5a1a55'; c.shadowBlur = 12; c.shadowOffsetY = 5;
    c.beginPath(); c.moveTo(-34, -46); c.lineTo(20, -46); c.lineTo(34, -32); c.lineTo(34, 46); c.lineTo(-34, 46); c.closePath();
    c.fillStyle = '#fffefa'; c.fill(); c.shadowColor = 'transparent';
    c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = '#e2b65a'; c.stroke();
    c.beginPath(); c.moveTo(20, -46); c.lineTo(20, -32); c.lineTo(34, -32); c.fillStyle = '#f7dfa6'; c.fill(); c.stroke();
    goldStar(0, -4, 21);
    c.strokeStyle = '#bcdcf0'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-20, 31); c.lineTo(20, 31); c.stroke();
    c.restore();
  }
  // الكأس، وأمامه النجمة التاسعة
  c.save(); c.translate(mid, 128);
  for (let i = 0; i < 16; i++) {
    c.save(); c.translate(0, 92); c.rotate(i * Math.PI / 8);
    c.beginPath(); c.moveTo(-9, -88); c.lineTo(9, -88); c.lineTo(4, -108); c.lineTo(-4, -108); c.closePath();
    if (Math.abs(i - 8) > 3) { c.fillStyle = '#ffd96a80'; c.fill(); }
    c.restore();
  }
  c.lineWidth = 15; c.strokeStyle = '#d98f17';
  for (const side of [-1, 1]) { c.beginPath(); c.ellipse(side * 66, 58, 32, 36, 0, 0, 7); c.stroke(); }
  c.beginPath(); c.moveTo(-72, 8); c.lineTo(72, 8); c.bezierCurveTo(74, 100, 44, 128, 12, 138); c.lineTo(12, 164); c.lineTo(-12, 164); c.lineTo(-12, 138); c.bezierCurveTo(-44, 128, -74, 100, -72, 8); c.closePath();
  c.fillStyle = linear(-72, 0, 72, 0, '#e19a1b', '#ffe37a', '#ffc72c', '#d88a10'); c.fill();
  c.beginPath(); c.roundRect(-80, -3, 160, 20, 10); c.fillStyle = '#ffe99a'; c.fill();
  c.beginPath(); c.roundRect(-38, 160, 76, 16, 7); c.fillStyle = '#e8a321'; c.fill();
  c.beginPath(); c.roundRect(-56, 174, 112, 30, 8); c.fillStyle = '#8f4f22'; c.fill();
  goldStar(0, 70, 34);
  c.restore();

  // النص
  const family = 'px Baloo, "Segoe UI", Tahoma, Arial, sans-serif';
  c.textAlign = 'center'; c.direction = 'rtl'; c.textBaseline = 'alphabetic';
  const width = (value, size) => { c.font = size + family; return c.measureText(value).width; };
  function line(value, size, y, color = '#143e67', limit = 1330) {
    while (size > 20 && width(value, size) > limit) size -= 2;
    c.font = size + family; c.fillStyle = color; c.fillText(value, mid, y);
  }
  c.font = '128px Title, Baloo, sans-serif'; c.lineJoin = 'round';
  c.strokeStyle = '#fff'; c.lineWidth = 16; c.strokeText('شهادة تفوّق', mid, 462);
  c.fillStyle = linear(0, 360, 0, 490, '#1599d0', '#075c93'); c.fillText('شهادة تفوّق', mid, 462);
  line('تُمنَح هذه الشهادة إلى', 48, 552);

  const rows = nameRows(String(name || '').trim().replace(/\s+/g, ' '));
  const centre = 678;
  c.font = rows.size + family; c.fillStyle = '#a94f12';
  // توسيط الحبر الفعلي عموديًا، حتى لا يخرج التشكيل عن موضع الاسم.
  const metrics = rows.lines.map(text => c.measureText(text));
  const gap = 10, height = metrics.reduce((n, m) => n + m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, gap * (rows.lines.length - 1));
  let top = centre - height / 2;
  rows.lines.forEach((text, i) => {
    c.fillText(text, mid, top + metrics[i].actualBoundingBoxAscent);
    top += metrics[i].actualBoundingBoxAscent + metrics[i].actualBoundingBoxDescent + gap;
  });
  function nameRows(text) {
    const limit = 1280;
    let size = 116;
    while (size > 84 && width(text, size) > limit) size -= 2;
    if (width(text, size) <= limit) return {lines: [text], size};
    // سطران متقاربان في الطول
    const parts = text.split(' ');
    let best = null;
    for (let i = 1; i < parts.length; i++) {
      const lines = [parts.slice(0, i).join(' '), parts.slice(i).join(' ')], wide = Math.max(...lines.map(l => width(l, 78)));
      if (!best || wide < best.wide) best = {lines, wide};
    }
    const lines = best && best.wide <= limit ? best.lines : [text];
    size = lines.length > 1 ? 80 : size;
    while (size > 26 && Math.max(...lines.map(l => width(l, size))) > limit) size -= 2;
    return {lines, size};
  }
  c.strokeStyle = gold; c.lineWidth = 4;
  for (const side of [-1, 1]) { c.beginPath(); c.moveTo(mid + side * 34, 800); c.lineTo(mid + side * 430, 800); c.stroke(); }
  goldStar(mid, 798, 17);
  line('لإتمام مغامرة لغتي واستعادة الصفحات والنجوم التسع', 52, 880);
  line('وإنجاز ' + number(Engine.total) + ' نشاطًا في القراءة والكتابة', 46, 954);
  line('مدرسة عائشة بنت عثمان', 50, 1038, '#0b6a92');
  line('الصف الأول الابتدائي  •  الفصل الأول', 40, 1100, '#0b6a92', 1150);
  line(new Date().toLocaleDateString('ar-EG'), 32, 1158, '#7a6236', 900);
}

function setupAward({onAgain = () => {}} = {}) {
  $('#save').onclick = () => $('#paper').toBlob(blob => {
    if (!blob) return toast('تعذّر حفظ الشهادة. جرّب زر الطباعة.');
    const link = element('a');
    link.href = URL.createObjectURL(blob); link.download = 'شهادة لغتي.png';
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }, 'image/png');
  $('#print').onclick = () => window.print();
  $('#again').onclick = () => onAgain();
  return {showAward};
}
async function showAward(name) {
  sound.play('finish', 'certificate');
  sound.effect('applause');
  await drawCertificate($('#paper'), name);
  celebrate();
}
