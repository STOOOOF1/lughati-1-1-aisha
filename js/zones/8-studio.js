// مرسم الوادي: حديقة ورقية باهتة. كل كلمة تُكتب تصير جدارية باقية، وتنسكب ألوانها فتلوّن ما حولها.
Zones[7] = (() => {
  const RED = 0xf2503f, BLUE = 0x2f9be8, GOLD = 0xffb71f, VIOLET = 0x9360e0, GREEN = 0x3fb862, TINTS = [RED, GOLD, BLUE, VIOLET, GREEN];
  const W = 9, H = 4.3, AHEAD = 5, UP = 2.5, PEN = 6.4;   // قياس الجدارية ومكانها أمام البقعة
  const way = (x, z) => Math.atan2(x, z);
  const spots = [
    {x: -8, z: 17, h: 1.2, yaw: way(-1, -.28)}, {x: 9, z: 6, h: 1.6, yaw: way(1, -.3)}, {x: -9, z: -5, h: 2.7, yaw: way(-.75, -.66)},
    {x: 10, z: -15, h: 3.7, yaw: way(.94, -.34)}, {x: -5, z: -26.4, h: 4.8, yaw: way(-.12, -1)},
  ];
  const wallAt = s => ({x: s.x + Math.sin(s.yaw) * AHEAD, z: s.z + Math.cos(s.yaw) * AHEAD});
  // منحنى ناعم يمر بالنقاط، مع ارتفاعها
  function spline(list, n = 7) {
    const out = [];
    for (let i = 0; i < list.length - 1; i++) { const p = [list[Math.max(0, i - 1)], list[i], list[i + 1], list[Math.min(list.length - 1, i + 2)]];
      for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1, 2].map(a => .5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t * t + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t ** 3))); } }
    out.push(list.at(-1)); return out;
  }
  const road = spline([[2, 32, 1.2], [1, 24, 1.2], [-8, 17, 1.2], [-3, 9.5, 1.3], [9, 6, 1.6], [4, -1, 2.1], [-9, -5, 2.7], [-2, -11.5, 3.2], [10, -15, 3.7], [5, -22, 4.4], [-5, -26.4, 4.8]]);
  const EXIT = {x: 5.4, z: -25};

  // ---------- الرسم على الجدران: لوحة منطقية 900×430
  const PAINT = [
    {word: ['#d8283a', '#ff8a2b'], edge: '#7a1428'}, {word: ['#0f7f86', '#34b36a'], edge: '#08474f'}, {word: ['#23449c', '#2b9be0'], edge: '#142a63'},
    {word: ['#6a2fb8', '#d8478f'], edge: '#35155f'}, {word: ['#c22f74', '#ff7a4d'], edge: '#6b1440'},
  ];
  function scenery(c, i) {
    let seed = i * 131 + 17; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a);
    const sky = (...stops) => { const g = c.createLinearGradient(0, 0, 0, 430); stops.forEach((s, k) => g.addColorStop(k / (stops.length - 1), s)); c.fillStyle = g; c.fillRect(0, 0, 900, 430); };
    const dab = (n, x0, x1, y0, y1, colors, len = 60, size = 9, a = .22) => { c.lineCap = 'round'; for (let k = 0; k < n; k++) { const x = R(x0, x1), y = R(y0, y1); c.globalAlpha = R(a * .5, a); c.strokeStyle = colors[k % colors.length]; c.lineWidth = R(size * .5, size * 1.4); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + len * .5, y + R(-9, 9), x + R(len * .5, len), y + R(-5, 5)); c.stroke(); } c.globalAlpha = 1; };
    const disc = (x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
    const oval = (x, y, a, b, color, turn = 0) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, a, b, turn, 0, 7); c.fill(); };
    const hill = (y, amp, phase, color, light) => { const g = c.createLinearGradient(0, y - amp, 0, y + amp * 2 + 60); g.addColorStop(0, light); g.addColorStop(1, color); c.fillStyle = g; c.beginPath(); c.moveTo(0, 430); for (let x = 0; x <= 900; x += 20) c.lineTo(x, y + Math.sin(x * .0075 + phase) * amp + Math.sin(x * .017 + phase * 2) * amp * .3); c.lineTo(900, 430); c.fill(); };
    const sun = (x, y, r, a = '#fff3b8', b = '#ffc93a') => { c.strokeStyle = b; c.lineCap = 'round'; c.lineWidth = r * .15; for (let k = 0; k < 14; k++) { const q = k * Math.PI / 7, e = k % 2 ? 1.5 : 1.75; c.globalAlpha = .75; c.beginPath(); c.moveTo(x + Math.cos(q) * r * 1.22, y + Math.sin(q) * r * 1.22); c.lineTo(x + Math.cos(q) * r * e, y + Math.sin(q) * r * e); c.stroke(); } c.globalAlpha = 1; disc(x, y, r, b); disc(x - r * .1, y - r * .1, r * .8, a); };
    const cloud = (x, y, s, color = '#ffffff') => { c.globalAlpha = .9; for (const [a, b, r] of [[-34, 4, 18], [-12, -8, 25], [16, -4, 22], [38, 5, 15]]) disc(x + a * s, y + b * s, r * s, color); c.fillStyle = color; c.fillRect(x - 36 * s, y + 4 * s, 76 * s, 17 * s); c.globalAlpha = 1; };
    const flower = (x, y, s, color, eye = '#ffe27a') => { c.strokeStyle = '#3f9a45'; c.lineWidth = 3.4 * s; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 5 * s, y + 18 * s, x, y + 38 * s); c.stroke(); oval(x + 9 * s, y + 24 * s, 9 * s, 4 * s, '#58b84e', -.6); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; oval(x + Math.cos(a) * 9 * s, y + Math.sin(a) * 9 * s, 8.5 * s, 6 * s, color, a); } disc(x, y, 5.5 * s, eye); };
    const palm = (x, y, s, lean = 0) => { c.strokeStyle = '#a9652f'; c.lineCap = 'round'; c.lineWidth = 13 * s; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * .2, y - 70 * s, x + lean, y - 130 * s); c.stroke(); c.strokeStyle = '#7d4519'; c.lineWidth = 2 * s; for (let k = 1; k < 8; k++) { const q = k / 8, px = x + lean * q * q, py = y - 130 * s * q; c.beginPath(); c.moveTo(px - 6 * s, py); c.lineTo(px + 6 * s, py - 3 * s); c.stroke(); }
      for (let k = 0; k < 9; k++) { const a = -Math.PI * (k / 8) , ex = Math.cos(a) * 68 * s, ey = Math.sin(a) * 42 * s + 22 * s; c.strokeStyle = k % 2 ? '#2f9e4f' : '#57bf4c'; c.lineWidth = 11 * s; c.beginPath(); c.moveTo(x + lean, y - 130 * s); c.quadraticCurveTo(x + lean + ex * .6, y - 130 * s + Math.sin(a) * 58 * s, x + lean + ex, y - 130 * s + ey); c.stroke(); } disc(x + lean - 6 * s, y - 120 * s, 6 * s, '#c9571d'); disc(x + lean + 7 * s, y - 118 * s, 6 * s, '#e0792a'); };
    const tree = (x, y, s, a, b) => { c.fillStyle = '#8c5427'; c.beginPath(); c.moveTo(x - 9 * s, y); c.quadraticCurveTo(x - 3 * s, y - 40 * s, x - 7 * s, y - 78 * s); c.lineTo(x + 7 * s, y - 78 * s); c.quadraticCurveTo(x + 4 * s, y - 40 * s, x + 11 * s, y); c.fill(); for (const [dx, dy, r] of [[-30, -84, 29], [28, -86, 30], [0, -112, 37], [-2, -80, 30]]) disc(x + dx * s, y + dy * s, r * s, a); for (const [dx, dy, r] of [[-34, -94, 15], [22, -98, 15], [-8, -124, 19]]) disc(x + dx * s, y + dy * s, r * s, b); };
    const butterfly = (x, y, s, color) => { for (const k of [-1, 1]) { oval(x + k * 10 * s, y - 6 * s, 11 * s, 8 * s, color, k * -.7); oval(x + k * 8 * s, y + 7 * s, 7 * s, 6 * s, '#fff0b0', k * .6); } c.fillStyle = '#4a2a1c'; c.fillRect(x - 1.5 * s, y - 10 * s, 3 * s, 22 * s); };
    const heart = (x, y, s, color) => { c.fillStyle = color; c.beginPath(); c.moveTo(x, y + 15 * s); c.bezierCurveTo(x - 26 * s, y - 5 * s, x - 13 * s, y - 24 * s, x, y - 9 * s); c.bezierCurveTo(x + 13 * s, y - 24 * s, x + 26 * s, y - 5 * s, x, y + 15 * s); c.fill(); };
    const meadow = (y, colors, n = 17) => { for (let k = 0; k < n; k++) { const x = 22 + k * 860 / (n - 1) + R(-14, 14), far = Math.abs(x - 450) / 450; flower(x, y + R(0, 24) - far * 14, R(.62, .95) + far * .3, colors[k % colors.length]); } };
    if (i === 0) { // الوطن: وادٍ وبيوت ونخيل وبحر
      sky('#47aef0', '#a6def5', '#fff1cf', '#fff1cf'); dab(46, -40, 860, 10, 200, ['#ffffff', '#7fcaf2', '#ffe9c4'], 90, 13, .2); sun(790, 74, 40); cloud(120, 62, 1.15); cloud(330, 40, .8); cloud(590, 60, .95);
      c.fillStyle = '#9db7e6'; c.beginPath(); c.moveTo(0, 250); [[70, 150], [130, 205], [215, 118], [300, 215], [420, 160], [520, 220], [640, 126], [730, 200], [820, 150], [900, 230]].forEach(q => c.lineTo(...q)); c.lineTo(900, 300); c.lineTo(0, 300); c.fill();
      c.fillStyle = '#ffffff'; for (const [x, y] of [[215, 118], [640, 126], [70, 150]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 22, y + 24); c.lineTo(x - 6, y + 18); c.lineTo(x + 6, y + 28); c.lineTo(x + 20, y + 22); c.fill(); }
      hill(255, 18, .4, '#4fae57', '#9ddc6a'); hill(305, 16, 2.6, '#3d9f4e', '#7fd05c'); dab(40, 0, 860, 270, 400, ['#c9f08a', '#2f8f46'], 50, 7, .28);
      for (const [x, y, roof] of [[92, 276, '#f0603f'], [150, 290, '#ff9f2e'], [752, 284, '#e8543f'], [818, 272, '#3e86d8']]) { c.fillStyle = '#fff4dc'; c.fillRect(x - 22, y - 30, 44, 34); c.fillStyle = roof; c.beginPath(); c.moveTo(x - 30, y - 28); c.lineTo(x, y - 58); c.lineTo(x + 30, y - 28); c.fill(); c.fillStyle = '#8a4f28'; c.fillRect(x - 6, y - 14, 12, 18); disc(x + 13, y - 18, 5, '#8fd4f2'); disc(x - 13, y - 18, 5, '#8fd4f2'); }
      palm(40, 372, 1.05, 14); palm(862, 376, 1.1, -18); heart(250, 72, .95, '#f2506a'); heart(690, 46, .7, '#ff8fa3'); heart(200, 40, .55, '#ff9f8a'); meadow(364, ['#f2503f', '#ffd23f', '#ff8fb0', '#ffffff', '#8f63e0']);
    } else if (i === 1) { // فُتِحَ: بابان مفتوحان يخرج منهما النور
      sky('#ffc78f', '#ffe3a8', '#fff6d6', '#e9f7cf'); dab(50, -40, 860, 0, 230, ['#ffffff', '#ffb27a', '#ffe08a'], 90, 14, .2); cloud(300, 46, .9, '#fff8ec'); cloud(640, 60, 1, '#fff8ec');
      hill(268, 20, 1.2, '#58b36a', '#b2e27c'); hill(318, 14, 4, '#3fa25a', '#86d066'); dab(36, 0, 860, 290, 400, ['#d9f59a', '#2c8a4a'], 50, 7, .26);
      for (const x of [98, 802]) { const g = c.createRadialGradient(x, 210, 10, x, 210, 190); g.addColorStop(0, 'rgba(255,248,190,.95)'); g.addColorStop(1, 'rgba(255,240,150,0)'); c.fillStyle = g; c.fillRect(x - 190, 20, 380, 380);
        c.fillStyle = '#c98a4b'; c.beginPath(); c.arc(x, 150, 66, Math.PI, 0); c.lineTo(x + 66, 356); c.lineTo(x - 66, 356); c.fill(); c.fillStyle = '#fff6c4'; c.beginPath(); c.arc(x, 152, 50, Math.PI, 0); c.lineTo(x + 50, 356); c.lineTo(x - 50, 356); c.fill(); sun(x, 190, 22, '#fffbe0', '#ffc93a'); c.fillStyle = '#9adf7a'; c.beginPath(); c.ellipse(x, 356, 50, 60, 0, Math.PI, 0); c.fill();
        for (const k of [-1, 1]) { c.fillStyle = k < 0 ? '#189aa0' : '#22b3b0'; c.beginPath(); c.moveTo(x + k * 50, 152); c.quadraticCurveTo(x + k * 66, 118, x + k * 88, 132); c.lineTo(x + k * 88, 384); c.lineTo(x + k * 50, 356); c.fill(); c.strokeStyle = '#0c6f78'; c.lineWidth = 4; c.stroke(); disc(x + k * 78, 262, 6, '#ffd24a'); } }
      butterfly(238, 92, 1.15, '#ff7a5c'); butterfly(668, 104, 1, '#8f63e0'); butterfly(430, 44, .8, '#2f9be8'); meadow(368, ['#ff8fb0', '#ffffff', '#ffb71f', '#f2503f'], 13);
    } else if (i === 2) { // الصقر: جناحان فوق الكثبان
      sky('#1f8fd0', '#6cc7e6', '#ffe2a8', '#ffc27a'); dab(48, -40, 860, 0, 230, ['#ffffff', '#3aa3dc', '#ffe9b8'], 100, 14, .2); sun(150, 92, 46, '#fff6cc', '#ffb938'); cloud(760, 56, 1.15); cloud(560, 34, .7);
      c.fillStyle = '#d9835a'; c.beginPath(); c.moveTo(560, 290); [[610, 190], [660, 190], [680, 226], [740, 160], [800, 160], [830, 240], [900, 220]].forEach(q => c.lineTo(...q)); c.lineTo(900, 300); c.fill(); dab(20, 580, 860, 190, 270, ['#f2ab7a', '#b8623f'], 40, 6, .4);
      hill(278, 22, 3.4, '#e79a4a', '#ffd48a'); hill(326, 20, .6, '#d97f36', '#ffbf6a'); dab(44, 0, 860, 290, 420, ['#fff0c0', '#c96a2c'], 80, 5, .3); palm(60, 366, .95, 16); palm(108, 380, .7, -12); palm(846, 370, .9, -16);
      falcon(c, 450, 66, 1.32);
      for (let k = 0; k < 9; k++) { const x = R(180, 780), y = R(392, 418); oval(x, y, R(8, 16), 5, '#a9562a'); }
    } else if (i === 3) { // حَسَبٌ: شجرتان عريقتان وسماء مرصعة
      sky('#2a2f86', '#5a4fc0', '#c77fd0', '#ffc99a'); dab(50, -40, 860, 0, 230, ['#7a6ce0', '#2f3aa0', '#f0a0c8'], 100, 14, .22); for (let k = 0; k < 40; k++) disc(R(10, 890), R(8, 190), R(1.2, 3), '#fff6cf');
      disc(452, 62, 38, '#fff2c0'); disc(468, 54, 33, '#4a45ae'); hill(282, 16, 2, '#3b7f86', '#7ec4a0'); hill(330, 13, 5, '#2f6d6c', '#5fae7f'); dab(36, 0, 860, 300, 420, ['#a5e0a0', '#25565c'], 50, 7, .28);
      for (const [x, k] of [[104, 1], [796, -1]]) { c.strokeStyle = '#6b3d2a'; c.lineCap = 'round'; const limb = (a, b, cx, cy, d, e, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(cx, cy, d, e); c.stroke(); }; limb(x, 384, x - 8 * k, 300, x, 220, 28); limb(x, 270, x - 40 * k, 220, x - 62 * k, 160, 13); limb(x, 250, x + 40 * k, 210, x + 74 * k, 170, 13); limb(x, 230, x + 6 * k, 170, x - 6 * k, 110, 14);
        for (const [dx, dy, r] of [[-66, 142, 44], [70, 152, 42], [-6, 92, 52], [-30, 170, 38], [34, 128, 42]]) { disc(x + dx * k, dy, r, '#2f9d63'); disc(x + dx * k - 7, dy - 9, r * .72, '#56c06a'); } for (const [dx, dy] of [[-70, 150], [-40, 108], [0, 78], [24, 140], [62, 128], [82, 170], [-20, 168], [-6, 120]]) { disc(x + dx * k, dy, 9.5, '#ff9d2b'); disc(x + dx * k - 3, dy - 3, 3.5, '#ffe08a'); } }
      meadow(376, ['#ffd23f', '#ff9ec4', '#ffffff', '#b99bff'], 13);
    } else { // تَقِفُ: طائر يقف على ساق واحدة في البحيرة
      sky('#5cc4ee', '#b8ecf0', '#fff0d0', '#fff0d0'); dab(46, -40, 860, 0, 200, ['#ffffff', '#8ad8f0', '#ffd9c0'], 100, 14, .22); sun(110, 70, 36); cloud(280, 52, .9); cloud(560, 38, 1.1); cloud(840, 60, .8);
      hill(214, 24, 1.6, '#57b07c', '#a6e08e'); c.fillStyle = '#35b7cf'; c.fillRect(0, 262, 900, 168); const g = c.createLinearGradient(0, 262, 0, 430); g.addColorStop(0, '#8fe4e4'); g.addColorStop(1, '#2a9fc4'); c.fillStyle = g; c.fillRect(0, 262, 900, 168); dab(64, -20, 860, 275, 425, ['#d8fbf8', '#1f8db4', '#a8f0ea'], 90, 5, .5);
      flamingo(c, 98, 356, 1.25, 1); flamingo(c, 806, 346, 1.1, -1);
      for (const [x, s] of [[24, 1], [186, .8], [886, 1.1], [742, .7]]) for (let k = -2; k < 3; k++) { c.strokeStyle = k % 2 ? '#3f9a45' : '#5fbf52'; c.lineWidth = 6 * s; c.beginPath(); c.moveTo(x, 420); c.quadraticCurveTo(x + k * 4, 370, x + k * 13 * s, 420 - 95 * s + Math.abs(k) * 14); c.stroke(); if (!(k % 2)) oval(x + k * 13 * s, 414 - 100 * s + Math.abs(k) * 14, 5.5 * s, 15 * s, '#a0572a'); }
      for (const [x, y, s] of [[270, 398, 1], [390, 412, .8], [520, 400, 1.05], [640, 414, .85]]) { oval(x, y, 34 * s, 10 * s, '#3fa758'); for (let k = -2; k < 3; k++) oval(x + k * 7 * s, y - 10 * s - (2 - Math.abs(k)) * 3, 5 * s, 11 * s, k % 2 ? '#ff9ec4' : '#ffd0e2', k * .35); }
    }
  }
  function falcon(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    for (const k of [-1, 1]) {
      c.fillStyle = '#6d4326'; c.beginPath(); c.moveTo(0, -4); c.bezierCurveTo(k * 40, -44, k * 100, -50, k * 178, -20); c.lineTo(k * 160, -8); c.lineTo(k * 166, 4); c.lineTo(k * 140, 4); c.lineTo(k * 142, 17); c.lineTo(k * 112, 13); c.lineTo(k * 108, 26); c.lineTo(k * 78, 18); c.lineTo(k * 66, 30); c.quadraticCurveTo(k * 30, 26, 0, 20); c.fill();
      c.fillStyle = '#a86f3c'; c.beginPath(); c.moveTo(0, -2); c.bezierCurveTo(k * 40, -36, k * 90, -42, k * 150, -22); c.quadraticCurveTo(k * 90, -14, 0, 14); c.fill();
      c.strokeStyle = '#f0d2a0'; c.lineWidth = 2.4; for (let n = 0; n < 6; n++) { c.beginPath(); c.moveTo(k * (36 + n * 20), -14 - n * 2); c.lineTo(k * (44 + n * 21), 8 - n * 1.5); c.stroke(); }
      c.fillStyle = '#7d4f2c'; c.beginPath(); c.moveTo(0, 30); c.lineTo(k * 26, 66); c.lineTo(k * 8, 62); c.lineTo(0, 68); c.fill();
    }
    c.fillStyle = '#fbe6bf'; c.beginPath(); c.ellipse(0, 12, 17, 33, 0, 0, 7); c.fill(); c.strokeStyle = '#8c5a30'; c.lineWidth = 2.6; for (let n = 0; n < 4; n++) { c.beginPath(); c.arc(0, 2 + n * 9, 9, .5, 2.64); c.stroke(); }
    c.fillStyle = '#6d4326'; c.beginPath(); c.arc(0, -24, 16, 0, 7); c.fill(); c.fillStyle = '#fff4dc'; c.beginPath(); c.ellipse(0, -17, 11, 9, 0, 0, 7); c.fill();
    c.fillStyle = '#ffb71f'; c.beginPath(); c.moveTo(-5, -20); c.quadraticCurveTo(0, -25, 5, -20); c.quadraticCurveTo(3, -12, 0, -8); c.quadraticCurveTo(-3, -12, -5, -20); c.fill();
    for (const k of [-1, 1]) { c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(k * 7.5, -27, 4.6, 0, 7); c.fill(); c.fillStyle = '#20130c'; c.beginPath(); c.arc(k * 7, -27, 2.8, 0, 7); c.fill(); }
    c.restore();
  }
  function flamingo(c, x, y, s, k) {
    c.save(); c.translate(x, y); c.scale(s * k, s); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#e8607f'; c.lineWidth = 5; c.beginPath(); c.moveTo(2, -80); c.lineTo(4, 26); c.moveTo(-8, -82); c.lineTo(-20, -48); c.lineTo(2, -42); c.stroke();
    c.fillStyle = '#ff8fae'; c.beginPath(); c.ellipse(-4, -102, 42, 27, -.18, 0, 7); c.fill(); c.fillStyle = '#ff6f95'; c.beginPath(); c.moveTo(-60, -104); c.quadraticCurveTo(-22, -128, 18, -108); c.quadraticCurveTo(-14, -78, -60, -104); c.fill(); c.strokeStyle = '#ffd0de'; c.lineWidth = 3; for (let n = 0; n < 3; n++) { c.beginPath(); c.moveTo(-42 + n * 12, -106); c.quadraticCurveTo(-26 + n * 12, -98, -12 + n * 10, -106); c.stroke(); }
    c.strokeStyle = '#ff8fae'; c.lineWidth = 13; c.beginPath(); c.moveTo(30, -112); c.bezierCurveTo(72, -130, 12, -168, 44, -194); c.stroke(); c.fillStyle = '#ff8fae'; c.beginPath(); c.ellipse(49, -196, 15, 12, .3, 0, 7); c.fill();
    c.fillStyle = '#fff0dc'; c.beginPath(); c.moveTo(60, -201); c.quadraticCurveTo(80, -194, 76, -174); c.quadraticCurveTo(68, -184, 58, -187); c.fill(); c.fillStyle = '#3a2420'; c.beginPath(); c.moveTo(77, -187); c.quadraticCurveTo(80, -180, 76, -173); c.lineTo(70, -181); c.fill(); c.beginPath(); c.arc(50, -199, 2.8, 0, 7); c.fill();
    c.restore();
  }
  function mural(i, text) { return (c, w, h) => {
    c.scale(w / 900, h / 430); scenery(c, i);
    // ضربة فرشاة فاتحة خلف الكلمة ثم الكلمة نفسها
    const long = text.length > 12, half = long ? 318 : 236; c.lineCap = 'round';
    for (const [y, a, l, r, t] of [[190, .5, 1, .96, 74], [236, .62, .94, 1, 84], [280, .5, 1.02, .9, 62], [214, .5, .9, 1.05, 60]]) { c.strokeStyle = 'rgba(255,253,243,' + a + ')'; c.lineWidth = t; c.beginPath(); c.moveTo(450 + half * r, y - 5); c.quadraticCurveTo(450, y + 9, 450 - half * l, y); c.stroke(); }
    let size = long ? 150 : 205; const {word, edge} = PAINT[i]; c.font = size + 'px Naskh'; let m = c.measureText(text); const fit = Math.min(1, (long ? 660 : 520) / m.width, 224 / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)); size *= fit; c.font = size + 'px Naskh'; m = c.measureText(text);
    const y = 233 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; c.lineJoin = 'round';
    c.save(); c.shadowColor = 'rgba(50,20,10,.5)'; c.shadowBlur = 10 * w / 900; c.shadowOffsetY = 7 * w / 900; c.strokeStyle = '#fffdf4'; c.lineWidth = 19; c.strokeText(text, 450, y); c.restore();
    c.strokeStyle = edge; c.lineWidth = 7; c.strokeText(text, 450, y); const g = c.createLinearGradient(0, y - m.actualBoundingBoxAscent, 0, y + m.actualBoundingBoxDescent); g.addColorStop(0, word[1]); g.addColorStop(.85, word[0]); c.fillStyle = g; c.fillText(text, 450, y);
  }; }
  // قبل الحل: خطوط باهتة تنتظر الألوان
  const pencil = i => (c, w, h) => { c.save(); c.scale(w / 900, h / 430); scenery(c, i); c.restore(); c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(250,246,234,.74)'; c.fillRect(0, 0, w, h); };

  // ---------- بقع اللون على الأرض
  function splat(c, x, y, r, color, seed, alpha = .9) {
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; c.globalAlpha = alpha; c.fillStyle = color; c.beginPath(); c.arc(x, y, r * .62, 0, 7); c.fill();
    for (let k = 0; k < 11; k++) { const a = k * .571 + rnd() * .4, d = r * (.5 + rnd() * .42), q = r * (.12 + rnd() * .2); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, q, 0, 7); c.fill(); if (k % 2) { c.beginPath(); c.arc(x + Math.cos(a) * r * (1.15 + rnd() * .5), y + Math.sin(a) * r * (1.15 + rnd() * .5), q * .4, 0, 7); c.fill(); } }
    c.globalAlpha = alpha * .4; c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x - r * .2, y - r * .25, r * .2, r * .1, -.5, 0, 7); c.fill(); c.globalAlpha = 1;
  }
  const css = v => '#' + v.toString(16).padStart(6, '0');

  return {
    title: 'مرسم الوادي', surface: 'grass', ambient: [['bird', 2, .35], ['leaves', 2, .2], ['brush', 0, .16], ['bird', 2, .3]],
    theme: {sky: ['#49a9ee', '#a4ddf6', '#fff3da'], fog: ['#f4f3e2', 60, 230], hemi: ['#fbfdff', '#f1e2c6', 1.75], sun: ['#fff1d2', 2.3], sunWay: [.42, .8, .5], sea: ['#7fe6dc', '#36a6d8'], glow: '#ffe2a0', mountainTint: 0xf2f0ff},
    start: {x: 1.4, z: 31, yaw: Math.PI + .1}, spots,
    ground: {
      seed: 23, level: 1.2, colors: {grass: '#7fcb4b', grass2: '#b4e35c', path: '#ffe7ba', edge: '#e39a5f', cliff: '#ffeccb', ink: '#c06a4a', sand: '#fdebc2'},
      base(x, z) { const k = Math.max(0, Math.min(1, (26 - z) / 52)), r = Math.hypot(x * 1.12, z * .97), a = Math.atan2(x, z);
        return 1.3 + k * k * 3.6 + Math.sin(x * .21 + 1) * Math.cos(z * .17) * .85 + Math.max(0, 1 - Math.abs(Math.abs(x) - 23) / 8) * 1.5 - Math.max(0, r - 32 - Math.sin(a * 4 + 1) * 1.6) * 1.15 - 3.4 * Math.max(0, 1 - Math.hypot((x + 17) / 5.5, (z - 5) / 4)) ** .5; },
      paths: [{points: road, width: 3.8, soft: 4}, {points: [[1, -24.6, 4.6], [EXIT.x, EXIT.z, 4.7]], width: 3.4}],
      flats: [{x: 1.6, z: 30.4, r: 4.2, h: 1.2}, ...spots.flatMap(s => { const w = wallAt(s); return [{x: s.x, z: s.z, r: 3.7, h: s.h}, {x: (s.x + w.x) / 2, z: (s.z + w.z) / 2, r: 4, h: s.h, hidden: true}, {x: w.x, z: w.z, r: 5, h: s.h, hidden: true}]; }), {x: 9, z: -32, r: 6, h: 4.9, hidden: true}],
      paint(c, at, k) {
        const colors = TINTS.map(css); let n = 5; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
        spots.forEach((s, i) => { const w = wallAt(s); for (let j = 0; j < 7; j++) { const a = rnd() * 6.3, d = 4.4 + rnd() * 5; splat(c, at(s.x + Math.sin(a) * d), at(s.z + Math.cos(a) * d), (.5 + rnd() * .9) * k, colors[(i + (j % 3 ? 0 : j + 1)) % 5], 31 + i * 9 + j, .85); } splat(c, at((s.x + w.x) / 2), at((s.z + w.z) / 2), 1.5 * k, colors[i], 7 + i, .8); });
        for (let j = 0; j < 46; j++) splat(c, at(rnd() * 64 - 32), at(rnd() * 64 - 32), (.35 + rnd() * .8) * k, colors[j % 5], 90 + j, .7);
        [[4.4, 28.4], [-1.2, 28], [3.8, 33], [-1.4, 32.4], [1.6, 26.6]].forEach(([x, z], j) => splat(c, at(x), at(z), (.7 + rnd() * .5) * k, colors[j], 200 + j));
      },
    },
    build(z) {
      const {T, ground, statics: b} = z, art = new Kit.Builder(), texts = stations[7].tasks.map(t => t.text), high = 1.13 * H;
      // ---- صبغة الحديقة: ما هو خارج دوائر اللون يبقى ورقيًا باهتًا
      const dyes = Array.from({length: 7}, () => new T.Vector3(0, 0, 0)), hue = [...TINTS, GOLD, GOLD].map(v => new T.Color(v)), uniforms = {uDye: {value: dyes}, uHue: {value: hue}};
      const REACH = [15.5, 16, 15, 16, 17];
      spots.forEach((s, i) => { const w = wallAt(s); dyes[i].set((s.x + w.x) / 2, (s.z + w.z) / 2, 0); }); dyes[5].set(1.6, 30.4, 6.4); dyes[6].set(0, 0, 0);
      const glsl = rim => `
        uniform vec3 uDye[7]; uniform vec3 uHue[7];
        vec3 dyed(vec3 c, vec2 p){ float k = 0.; vec3 rim = vec3(0.); float line = 0.;
          for (int i = 0; i < 7; i++) { float R = uDye[i].z; if (R < .02) continue; vec2 d = p - uDye[i].xy; float a = atan(d.y, d.x), l = length(d), f = float(i);
            float e = R * (1. + .055 * sin(a * 7. + f * 2.) + .035 * sin(a * 12. + f)) + .13 * sin(a * 23. + f);
            float q = smoothstep(e + .12, e - .12, l);
            vec2 g = floor(p / 1.15), o = fract(sin(vec2(dot(g, vec2(127.1, 311.7)), dot(g, vec2(269.5, 183.3)))) * 43758.5);
            q = max(q, step(l, e + 2.6) * smoothstep(.02, -.06, length((fract(p / 1.15) - .3 - .4 * o)) - .3 * o.x * smoothstep(2.6, .2, l - e)));
            float b = smoothstep(e - .75, e - .45, l) * smoothstep(e + .12, e - .1, l); if (b > line) { line = b; rim = uHue[i]; } k = max(k, q); }
          float m = dot(c, vec3(.3, .59, .11)); vec3 pale = mix(vec3(m) * vec3(1.03, 1., .96) * 1.25, vec3(.93, .90, .82), .6); pale = mix(pale, c * 1.25 + .1, .16);
          vec3 r = mix(pale, c, k); ${rim ? 'float inside = 0.; for (int i = 0; i < 7; i++) inside = max(inside, smoothstep(-.8, -1.4, length(p - uDye[i].xy) - uDye[i].z * .93) * step(.02, uDye[i].z)); r = mix(r, rim, line * .55 * (1. - inside));' : ''} return r; }\n`;
      const gm = (ground.mesh.material ? ground.mesh : ground.mesh.children[0]).material, groundShader = gm.onBeforeCompile;
      gm.onBeforeCompile = s => { groundShader(s); Object.assign(s.uniforms, uniforms); s.fragmentShader = s.fragmentShader.replace('void main() {', glsl(true) + 'void main() {').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = dyed(diffuseColor.rgb, vPlace.xz);'); };
      gm.customProgramCacheKey = () => 'studio-ground';
      const dye = Kit.mat.clone(); dye.onBeforeCompile = s => { Kit.mat.onBeforeCompile(s); Object.assign(s.uniforms, uniforms);
        s.vertexShader = 'varying vec2 vDyeP;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vDyeP = (modelMatrix * vec4(transformed, 1.)).xz;');
        s.fragmentShader = 'varying vec2 vDyeP;\n' + s.fragmentShader.replace('void main() {', glsl(false) + 'void main() {').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = dyed(diffuseColor.rgb, vDyeP);'); };
      dye.customProgramCacheKey = () => 'studio-dye';

      // ---- قطع المرسم
      const inFront = (s, side, forward, up = 0) => { const q = z.at(s, side, forward); return {x: q.x, y: spots[s].h + up, z: q.z}; };
      function pot(m, x, zz, r, h, color, {y = ground.height(x, zz) - .1, solid = true, full = true} = {}) {
        m.cyl(r, r * .93, h, 0xf6f1e6, {x, y: y + h / 2, z: zz, seg: 16}); m.cyl(r * 1.02, r * 1.0, h * .42, color, {x, y: y + h * .5, z: zz, seg: 16, shadow: false}); m.torus(r, r * .07, 0xc9d2da, {x, y: y + h, z: zz, rx: Math.PI / 2, seg: 14, shadow: false}); m.cyl(r * 1.01, r * 1.01, r * .1, 0xc9d2da, {x, y: y + r * .05, z: zz, seg: 16, shadow: false});
        if (full) { m.cyl(r * .95, r * .95, .04, color, {x, y: y + h - .02, z: zz, seg: 14, shadow: false}); for (let k = 0; k < 4; k++) { const a = k * 1.7 + x, l = h * (.16 + (k * 7 % 5) * .05); m.cyl(r * .1, r * .1, l, color, {x: x + Math.sin(a) * r * 1.02, y: y + h - l / 2, z: zz + Math.cos(a) * r * 1.02, seg: 5, shadow: false}).sphere(r * .12, color, {x: x + Math.sin(a) * r * 1.02, y: y + h - l, z: zz + Math.cos(a) * r * 1.02, seg: 6, shadow: false}); } }
        if (solid) ground.solid({x, z: zz, r: r * 1.02, y0: y - 1, y1: y + h, surface: 'wood', sight: h > 2});
      }
      // فرشاة قائمة: الأصل عند أسفل المقبض والشعيرات في الأعلى
      function brush(m, o, len, color, handle = 0xe07b39) {
        m.push(o); const t = len / 8; m.cyl(.2 * t, .3 * t, len * .3, handle, {y: len * .15, seg: 10}).cyl(.36 * t, .2 * t, len * .32, handle, {y: len * .45, seg: 10}).cyl(.42 * t, .36 * t, len * .13, 0xd8dee4, {y: len * .67, seg: 12}).torus(.42 * t, .05 * t, 0xaab4bd, {y: len * .7, rx: Math.PI / 2, seg: 9, shadow: false}); m.sphere(.62 * t, color, {y: len * .82, sy: 1.55, seg: 11}).cone(.45 * t, len * .15, color, {y: len * .97, seg: 12}); m.pop();
      }
      function pencilPost(m, x, zz, h, color, y = 0) { m.cyl(.42, .42, h, color, {x, y: y + h / 2, z: zz, seg: 6}).cyl(.45, .45, .3, 0xd8dee4, {x, y: y + .35, z: zz, seg: 12}).cyl(.4, .4, .3, 0xff8fa3, {x, y: y + .1, z: zz, seg: 12}).cone(.42, .85, 0xffe0ae, {x, y: y + h + .42, z: zz, seg: 6}).cone(.16, .33, color, {x, y: y + h + .7, z: zz, seg: 6}); }
      // ---- الجدران الخمسة، كل واحد بطراز
      const walls = spots.map((s, i) => {
        const w = wallAt(s), face = s.yaw + Math.PI, tint = TINTS[i], y = s.h; art.push({x: w.x, y, z: w.z, ry: face});
        const top = UP + H / 2;
        art.box(W + .5, top + .5, .55, [0xfff0d6, 0xc98a52, 0xffe9d9, 0xf3e4ff, 0xeef7dc][i], {y: (top + .5) / 2 - .15, z: -.34, r: .08});
        art.box(W + .3, .16, .3, 0xffffff, {y: UP - H / 2 - .09, z: .02, r: .03}).box(W + .3, .16, .3, 0xffffff, {y: top + .09, z: .02, r: .03}); for (const k of [-1, 1]) art.box(.16, H + .3, .3, 0xffffff, {x: k * (W / 2 + .08), y: UP, z: .02, r: .03});
        if (i === 0) { for (let k = 0; k < 14; k++) art.cyl(.37, .37, 1.15, k % 2 ? 0xf2694d : 0xff8a5c, {x: (k - 6.5) * .72, y: top + .55, z: -.3, rx: Math.PI / 2, seg: 10}); for (const k of [-1, 1]) { art.box(1, top + 1, 1, 0xffd79a, {x: k * 5.2, y: (top + 1) / 2 - .1, z: -.34, r: .1}).box(1.25, .25, 1.25, 0xf2694d, {x: k * 5.2, y: top + .95, z: -.34, r: .06}); pot(b, w.x - Math.cos(s.yaw) * k * 5.2 - Math.sin(s.yaw) * -.34, w.z + Math.sin(s.yaw) * k * 5.2 - Math.cos(s.yaw) * -.34, .42, .6, k < 0 ? BLUE : GOLD, {y: y + top + 1.05, solid: false}); } }
        else if (i === 1) { for (const k of [-1, 1]) art.box(.36, 7.6, .36, 0xa8662f, {x: k * 3.4, y: 3.5, z: -.85, rz: k * .12, r: .06}).sphere(.26, 0xffc93a, {x: k * 2.92, y: 7.35, z: -.85, seg: 10}); art.box(.3, 7, .3, 0x8f5426, {y: 3, z: -2, rx: .22, r: .05}).box(5.8, .3, .3, 0xa8662f, {y: 6.1, z: -.85, r: .05}).box(10, .2, 1, 0xb87339, {y: .2, z: .2, r: .05}); }
        else if (i === 2) { for (const k of [-1, 1]) pencilPost(art, k * 5.05, -.3, 5.6, k < 0 ? RED : BLUE); art.box(W + .4, .5, .8, 0x5fc0e8, {y: top + .6, z: -.34, r: .12}); for (let k = -4; k < 5; k++) art.sphere(.33, k % 2 ? 0xffffff : 0x2f9be8, {x: k * 1.05, y: top + .95, z: -.34, seg: 9, shadow: false}); }
        else if (i === 3) { for (let k = 0; k < 10; k++) art.box(.96, .12, 1.7, k % 2 ? 0xffffff : VIOLET, {x: (k - 4.5) * .96, y: top + .72, z: .22, rx: .38, r: .03}).cyl(.48, .48, .1, k % 2 ? 0xffffff : VIOLET, {x: (k - 4.5) * .96, y: top + .38, z: 1.0, rx: Math.PI / 2 + .1, seg: 12}); for (const k of [-1, 1]) art.cyl(.13, .13, top + .7, 0xffd24a, {x: k * 4.95, y: (top + .7) / 2, z: .75, seg: 10}).sphere(.22, 0xffd24a, {x: k * 4.95, y: top + .8, z: .75, seg: 10}); }
        else { for (const k of [-1, 1]) brush(art, {x: k * 5.2, y: -.3, z: -.3, rz: -k * .07}, 7.4, k < 0 ? GREEN : 0xff8fb0, 0xffc93a); for (let k = 0; k < 15; k++) { const q = k / 14 * Math.PI, x = -Math.cos(q) * 4.5, h = top + .25 + Math.sin(q) * .85; art.sphere(.42, [0x57b84c, 0x3fa24a][k % 2], {x, y: h - .1, z: -.34, seg: 8, shadow: false}); art.sphere(.23, [0xff6f8f, 0xffd23f, 0xffffff, 0x9360e0][k % 4], {x: x + .1, y: h + .12, z: .02, seg: 7, shadow: false}); } art.box(W + .6, .6, .7, 0x57b84c, {y: top + .3, z: -.4, r: .2}); }
        art.pop(); ground.solid({x: w.x - Math.sin(face) * .34, z: w.z - Math.cos(face) * .34, hw: 5.5, hd: .5, ry: face, y1: y + top + .6, sight: true});
        // عدة الرسام حول الجدار، بعيدًا عن اللوح
        const side = (a, f) => inFront(i, a, f); let q = side(5.9, 3.7); pot(b, q.x, q.z, .55, .95, tint); q = side(6.7, 4.4); pot(b, q.x, q.z, .42, .7, TINTS[(i + 2) % 5]); q = side(-5.9, 3.9); pot(b, q.x, q.z, .5, .8, TINTS[(i + 1) % 5]);
        q = side(-6.8, 4.6); brush(b, {x: q.x, y: y - .1, z: q.z, rz: .16, ry: face}, 3.4, tint);
        const blank = Kit.board(W, H, pencil(i), {density: 52, transparent: false}), paint = Kit.board(W, H, mural(i, texts[i]), {density: z.quality === 2 ? 150 : 120, transparent: false}), reveal = {value: 0};
        paint.material.onBeforeCompile = sh => { sh.uniforms.uReveal = reveal; sh.fragmentShader = 'uniform float uReveal;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          if (uReveal < 3.) { float y = (1. - vMapUv.y) * 3. + .05 * sin(vMapUv.x * 21.) + .03 * sin(vMapUv.x * 53.), row = clamp(floor(y), 0., 2.), x = mod(row, 2.) < .5 ? 1. - vMapUv.x : vMapUv.x;
            if (row + x + .018 * sin(vMapUv.y * 190.) + .012 * sin(vMapUv.y * 71.) > uReveal - .02) discard; }`); };
        paint.material.customProgramCacheKey = () => 'studio-mural';
        const g = z.group(w.x, y + UP, w.z, face); blank.position.z = .02; paint.position.z = .06; g.add(blank, paint); paint.visible = false;
        // أزهار تتفتح عند اكتمال الجدارية
        const bloom = z.group(w.x, y, w.z, face); bloom.add(z.build(m => { for (let k = 0; k < 26; k++) { const e = k % 2 ? 1 : -1, x = k < 12 ? e * (4.4 + (k * 37 % 20) / 9) : (k - 18.5) * .62, zz = k < 12 ? .7 + (k * 53 % 17) / 7 : .55 + (k % 3) * .22; m.model(['flower-red-c', 'flower-yellow-c', 'flower-purple-a', 'flower-red-c'][(k + i) % 4], {x, z: zz, s: 2.8 + (k % 4) * .35, ry: k, sway: .12}); } }, {shadow: false})); bloom.visible = false;
        return {w, face, blank, paint, reveal, bloom, center: new T.Vector3(w.x, y + UP, w.z), right: new T.Vector3(-Math.cos(s.yaw), 0, Math.sin(s.yaw)), out: new T.Vector3(-Math.sin(s.yaw), 0, -Math.cos(s.yaw))};
      });

      // ---- المعلم: لوحة ألوان عملاقة على حامل، وجرّة فرش كالأبراج
      const L = {x: 9.4, z: -32.4, y: 4.8};
      const shape = new T.Shape(); shape.moveTo(-4.6, .2); shape.bezierCurveTo(-4.9, 3.4, -1.8, 4.7, 1.2, 4.3); shape.bezierCurveTo(4.2, 3.9, 5.5, 1.6, 4.9, -.5); shape.bezierCurveTo(4.4, -2.4, 2.6, -1.6, 1.8, -2.4); shape.bezierCurveTo(1, -3.3, 1.2, -4.2, -.8, -4.1); shape.bezierCurveTo(-3.2, -3.9, -4.4, -2, -4.6, .2);
      const hole = new T.Path(); hole.absellipse(2.3, -.3, .85, .62, 0, Math.PI * 2); shape.holes.push(hole);
      const slab = new T.ExtrudeGeometry(shape, {depth: .4, bevelThickness: .14, bevelSize: .14, bevelSegments: 2, curveSegments: 14}); slab.setIndex(Array.from({length: slab.attributes.position.count}, (_, k) => k));
      const Lface = -.2, tilt = -.14; b.push({x: L.x, y: L.y, z: L.z, ry: Lface});
      b.push({y: 6.9, rx: tilt}); b.add(slab, 0xf3c48a); b.pop();
      for (const k of [-1, 1]) b.box(.5, 13.4, .5, 0xa8662f, {x: k * 2.7, y: 6.2, z: -.9, rz: k * .19, r: .08}); b.box(.45, 13, .45, 0x8f5426, {y: 5.8, z: -3, rx: .24, r: .08}).box(8.6, .45, 1.2, 0xb87339, {y: 2.35, z: .15, r: .1}).box(3.2, .4, .5, 0xb87339, {y: 11.6, z: -1.1, r: .08}).sphere(.5, 0xffc93a, {y: 12.9, z: -1.3});
      b.pop(); slab.dispose(); ground.solid({x: L.x, z: L.z - .9, hw: 4.3, hd: 1.7, ry: Lface, y1: 19, sight: true});
      const wells = [[-2.9, 1.1], [-1.1, 2.9], [1.4, 2.7], [3.4, 1.4], [-2.4, -1.5]], drops = wells.map(([x, y], i) => { const a = new T.Vector3(x, y, .56).applyAxisAngle(new T.Vector3(1, 0, 0), tilt), v = new T.Vector3(a.x, a.y + 6.9, a.z).applyAxisAngle(new T.Vector3(0, 1, 0), Lface);
        b.push({x: L.x, y: L.y, z: L.z, ry: Lface}).push({y: 6.9, rx: tilt}).cyl(.92, .92, .1, 0xe0a868, {x, y, z: .53, rx: Math.PI / 2, seg: 22}).pop().pop();
        const g = z.group(L.x + v.x, L.y + v.y, L.z + v.z); g.rotation.set(tilt, Lface, 0, 'YXZ'); g.add(z.build(m => { m.sphere(.98, TINTS[i], {sz: .34, seg: 18}); for (let k = 0; k < 7; k++) m.sphere(.26 + (k % 3) * .07, TINTS[i], {x: Math.sin(k * .9 + i) * .84, y: Math.cos(k * .9 + i) * .8, sz: .5, seg: 9}); m.sphere(.15, 0xffffff, {x: -.3, y: .34, z: .24, sz: .3, sx: 1.6, rz: .5, seg: 8}); })); g.visible = false; return g; });
      // جرّة الفرش، وعلب ألوان للقفز إلى الريشة المخفية
      const J = {x: 18.2, z: -27, y: ground.height(18.2, -27)}; pot(b, J.x, J.z, 2.3, 5.4, BLUE, {y: J.y - .4, full: false}); b.cyl(2.2, 2.2, .1, 0x6b4a34, {x: J.x, y: J.y + 4.96, z: J.z, seg: 20});
      [[-.9, -.8, .13, 10.5, RED, 0xffc93a], [.95, -.7, -.16, 9.4, GOLD, 0x3fb862], [0, -1.3, 0, 12.2, VIOLET, 0xe07b39]].forEach(([x, zz, rz, len, c1, c2]) => brush(b, {x: J.x + x, y: J.y + 1.6, z: J.z + zz, rz}, len, c1, c2));
      const HOPS = [[11.8, -24.6, 1.5, 1.15, RED], [14.2, -22.6, 2.9, 1.15, GOLD], [17.2, -21.6, 4.1, 1.15, GREEN], [20.4, -22.6, 5.0, 1.15, VIOLET]];
      HOPS.forEach(([x, zz, up, r, color]) => { const y0 = ground.height(x, zz), top = J.y + up; pot(b, x, zz, r, top - y0 + .3, color, {y: y0 - .3, full: false}); b.cyl(r * .96, r * .96, .08, 0xfff3d6, {x, y: top - .02, z: zz, seg: 20}).cyl(r * .55, r * .55, .1, color, {x, y: top, z: zz, seg: 16}); });
      z.quill = {x: J.x + .1, y: J.y + 5.05, z: J.z + .6}; z.letters = [{x: 3.4, z: 9, up: 1}, {x: -2.6, z: -2.9, up: 1}, {x: 4.6, z: -13.6, up: 1.5}];
      // ---- بوابة البداية: فرشاتان متقاطعتان ولافتة
      brush(b, {x: -3.4, y: .9, z: 25.6, rz: -.1}, 6.2, RED, 0x2f9be8); brush(b, {x: 5, y: .9, z: 25, rz: .1}, 6.2, GOLD, 0x3fb862); ground.solid({x: -3.4, z: 25.6, r: .3, y1: 6, sight: false}); ground.solid({x: 5, z: 25, r: .3, y1: 6, sight: false});
      b.box(7.8, .16, .16, 0xb87339, {x: .8, y: 5.62, z: 25.3, ry: .07, r: .04}); z.add(Kit.label('مَرْسَمُ الوَادِي', 4.4, 1.15, {font: 'Baloo', y: .68, double: true}), .8, 5.02, 25.4, .07);
      const flagColors = TINTS; for (let k = 0; k < 12; k++) if (Math.abs(k - 5.5) > 3.4) b.cone(.26, .5, flagColors[k % 5], {x: -2.9 + k * .68, y: 5.3, z: 25.52 - k * .045, rx: Math.PI, sz: .2, seg: 3, sway: .3});
      // جدران واطئة ملونة على جانبي الطريق
      const low = (x, zz, len, ry, color) => { const y = Math.min(ground.height(x + Math.cos(ry) * len * .4, zz - Math.sin(ry) * len * .4), ground.height(x - Math.cos(ry) * len * .4, zz + Math.sin(ry) * len * .4)); art.box(len, 1.3, .5, 0xfff3e0, {x, y: y + .2, z: zz, ry, r: .1}).box(len + .2, .2, .7, color, {x, y: y + .92, z: zz, ry, r: .08}); for (const k of [-1, 1]) art.sphere(.3, color, {x: x + Math.cos(ry) * k * len * .46, y: y + 1.2, z: zz - Math.sin(ry) * k * len * .46, seg: 8, shadow: false}); ground.solid({x, z: zz, hw: len / 2, hd: .3, ry, y1: y + 1.02, sight: false, surface: 'stone'}); };
      for (let i = 4; i < road.length - 3; i += 3) { const [x, zz] = road[i], [nx, nz] = road[i + 1], a = Math.atan2(nx - x, nz - zz); for (const k of [-1, 1]) { const px = x + Math.cos(a) * k * 3.15, pz = zz - Math.sin(a) * k * 3.15; if (z.onPath(px, pz) < .7 || spots.some(s => Math.hypot(s.x - px, s.z - pz) < 6.2) || corridor(px, pz) < 3.4) continue; low(px, pz, 2.5, a + Math.PI / 2, TINTS[(i + (k > 0 ? 2 : 0)) % 5]); } }
      // المسافة إلى خط نظر الكاميرا (تبتعد الكاميرا في الشاشات الطولية)
      function corridor(x, zz) { let best = 99; for (const s of spots) for (let d = -10.5; d < 4.6; d += 1.5) best = Math.min(best, Math.hypot(s.x + Math.sin(s.yaw) * d - x, s.z + Math.cos(s.yaw) * d - zz)); return best; }
      // ---- الأشجار والزهور
      const keep = [{x: L.x, z: L.z, r: 7}, {...J, r: 4.2}, {x: 1.6, z: 30, r: 7}, {x: -17, z: 5, r: 5}, ...HOPS.map(([x, zz]) => ({x, z: zz, r: 2.6})), ...spots.flatMap(s => [[-10, 4.2], [-7, 4.2], [-4, 4.2], [2.5, 5.6], [5, 6.6]].map(([d, r]) => ({x: s.x + Math.sin(s.yaw) * d, z: s.z + Math.cos(s.yaw) * d, r})))];
      z.scatter(['tree-1-a', 'tree-7-a', 'tree-1-a', 'tree-6-a', 'tree-7-a'], 24, {from: 8, to: 33, s: [1.3, 2], solid: .28, sway: .5, clear: 1.8, avoid: keep});
      z.scatter(['bush-1-c', 'bush-3-c', 'bush-1-c', 'rock-3-e'], 28, {shadow: false, from: 4, to: 34, s: [1, 1.8], clear: .6, avoid: keep});
      z.scatter(['flower-red-c', 'flower-yellow-c', 'flower-red-c', 'flower-purple-a', 'flower-red-c'], 110, {shadow: false, from: 2, to: 34, s: [2.6, 3.8], clear: .25, sway: .2, avoid: keep.map(q => ({...q, r: q.r * .55}))});
      for (const [x, zz, s] of [[-19, 4.4, 5], [-15.4, 6.6, 4.4], [-18, 7, 4]]) b.model('lily-large', {x, y: .02, z: zz, s, ry: x}); for (const [x, zz] of [[-21.4, 6.6], [-13.4, 3.2], [-20.6, 2.4]]) b.model('waterplant-c', {x, y: Math.max(-.2, ground.height(x, zz)), z: zz, s: 5, sway: .15});
      // تنتقل القطع النباتية إلى الخامة المصبوغة، وتبقى قطع الرسم ملوّنة دائمًا
      { const plants = [], keepB = []; for (const p of b.parts) (p.color === null ? plants : keepB).push(p); b.parts = keepB; art.parts.push(...plants); const cells = art.cells(24); cells.traverse(o => { if (o.isMesh) o.material = dye; }); z.root.add(cells); }
      // ---- أهل المرسم
      [['rabbit', 0xfff6ea, RED, 0, 6.6, 2.2], ['fox', 0xf07f3c, BLUE, 3, 6.4, 1.6]].forEach(([kind, coat, dress, s, side, f], k) => { const q = z.at(s, side, f), c = createCritter(kind, {coat, dress}); z.add(c, q.x, q.y, q.z, spots[s].yaw + Math.PI + (side > 0 ? -.7 : .7) * -1); const hold = Kit.build(m => brush(m, {x: .5, y: .1, z: .25, rz: -.18}, 1.9, TINTS[k + 1])); c.children[0].add(hold); c.children[0].castShadow = hold.castShadow = false; z.update(c.userData.update); ground.solid({x: q.x, z: q.z, r: .5, y1: q.y + 1.6, sight: false}); });
      // نافورة ألوان عند اللوحة بعد اكتمال المرسم
      let full = false, spray = 0; z.update((dt, t) => { drops.forEach((g, i) => { if (g.visible && g.userData.still) g.scale.setScalar(1 + Math.sin(t * 2 + i) * .025); }); if (!full) return; spray += dt * 7; if (spray < 1) return; spray = 0; const i = Math.floor(Math.random() * 5), q = drops[i].position; z.fx.puff('ink', q.x, q.y, q.z + .3, {n: 2, color: [css(TINTS[i]), '#ffffff'], spread: .5, up: [2, 4.4], v: [2.2, 2.2]}); });

      function settle(i, on) { const w = walls[i]; w.paint.visible = w.bloom.visible = drops[i].visible = on; w.reveal.value = on ? 9 : 0; w.bloom.scale.setScalar(1); drops[i].scale.setScalar(1); drops[i].userData.still = true; dyes[i].z = on ? REACH[i] : 0; }
      function restore(n) { walls.forEach((_, i) => settle(i, i < n)); full = n >= 5; dyes[6].z = full ? 64 : 0; }
      return {
        restore,
        present(i) {
          const w = walls[i], s = spots[i], tall = z.stage.rig.w < z.stage.rig.h, tint = css(TINTS[i]); let live = true, solved = false, tool = null, foot = z.at(i, tall ? 1.4 : (i % 2 ? -3.75 : 3.75), tall ? 3.2 : 3.9);
          const corner = (a, u) => ({x: w.center.x + w.right.x * a + w.out.x * .08, y: w.center.y + u, z: w.center.z + w.right.z * a + w.out.z * .08}), hh = PEN * 330 / 960 / 2;
          return {
            board: {corners: [corner(PEN / 2, hh), corner(-PEN / 2, hh), corner(-PEN / 2, -hh), corner(PEN / 2, -hh)]}, yaw: s.yaw, pitch: .045, near: 4, stand: foot,
            async solve() {
              solved = true; await z.wait(.7); if (!live || !z.alive) return;
              // فرشاة كبيرة تمسح الجدار فتظهر الجدارية
              tool = z.group(); const inner = z.build(m => brush(m, {}, 3.1, TINTS[i], [0x2f9be8, 0x3fb862, 0xffc93a, 0xffb71f, 0xf2503f][i])); inner.position.y = -3.2; const lean = new T.Group(); lean.add(inner); lean.rotation.set(Math.PI + .62, 0, -.75); tool.add(lean); tool.rotation.y = w.face;
              w.reveal.value = 0; w.paint.visible = true; z.effect('brush'); let row = 0;
              await z.tween(2.3, k => { if (!live || !tool) return; const p = Math.min(2.999, k * 3), r = Math.floor(p), f = p - r, x = r % 2 ? f - .5 : .5 - f; w.reveal.value = k >= 1 ? 9 : k * 3; tool.position.set(w.center.x + w.right.x * x * W + w.out.x * .3, w.center.y + H * (.5 - (r + .5) / 3) + Math.sin(f * 40) * .06, w.center.z + w.right.z * x * W + w.out.z * .3); if (r !== row) { row = r; z.effect('brush'); } if (Math.random() < .5) z.fx.puff('ink', tool.position.x, tool.position.y, tool.position.z, {n: 1, color: [tint, '#fff6dc'], up: [.2, 1.2]}); }, 'linear');
              if (!live || !z.alive) return; w.reveal.value = 9; Kit.dispose(tool); tool = null;
              // ينسكب اللون على الحديقة وتتفتح الأزهار
              { const q = z.at(i, (tall ? 3.8 : 5.4) * (!tall && i % 2 ? -1 : 1), 3.3); foot.x = q.x; foot.z = q.z; }
              z.effect('splash'); z.effect('burst', {gain: .6}); wide(w, s); z.fx.burst(w.center.x + w.out.x, w.center.y + 1, w.center.z + w.out.z, 30, .8);
              for (let k = 0; k < 9; k++) { const a = (k - 4) * 1.05; z.fx.puff('ink', w.center.x + w.right.x * a + w.out.x * .5, s.h + .4, w.center.z + w.right.z * a + w.out.z * .5, {n: 4, color: [tint, css(TINTS[(i + 1) % 5]), '#ffffff'], size: [.3, .7], up: [3, 6], v: [2.6, 2.6]}); }
              w.bloom.visible = drops[i].visible = true; drops[i].userData.still = false;
              const reach = REACH[i]; z.tween(1.9, k => { if (live) dyes[i].z = reach * k; }, 'out'); z.tween(1.1, k => { if (live) { w.bloom.scale.setScalar(Math.max(.01, k)); drops[i].scale.setScalar(Math.max(.01, k)); } }, 'pop');
              await z.wait(.35); if (!live || !z.alive) return; z.effect('grow'); await z.wait(1.6); if (live && z.alive) { restore(i + 1); if (i === 4) z.effect('fountain', {gain: .5}); }
            },
            close() { live = false; if (tool) { Kit.dispose(tool); tool = null; } if (solved) restore(i + 1); },
          };
        },
        async finish() { z.shot([-1, 27, 25], [1, 1, -12], {k: 1.5}); z.effect('fountain', {gain: .7}); for (let k = 0; k < 5 && z.alive; k++) { const q = walls[k].center; z.fx.burst(q.x, q.y + 2.6, q.z, 18, 1); z.effect('splash', {gain: .4}); await z.wait(.85); } },
        exit: EXIT,
      };
      // لقطة أوسع بعد الرسم: الجدارية كلها والحديقة من حولها
      function wide(w, s) {
        const rig = z.stage.rig, tall = rig.w < rig.h, top = $('#task').getBoundingClientRect().bottom + 6, a = tall ? 4.7 : 6.8, p = (x, y) => ({x: w.center.x + w.right.x * x, y, z: w.center.z + w.right.z * x});
        z.stage.frame({points: [p(a, w.center.y + H / 2 + .9), p(-a, w.center.y + H / 2 + .9), p(a, s.h - .6), p(-a, s.h - .6)], yaw: s.yaw, pitch: .2, region: {top, bottom: rig.h - (rig.h < 500 ? 66 : 96), left: 6, right: rig.w - 6}, min: 6, max: 30}); if (rig.goal) rig.goal.k = 2;
      }
    },
  };
})();
