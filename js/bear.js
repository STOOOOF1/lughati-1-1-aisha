// دب «لغتي»: وشاح يشبه علامة الكتاب، وحقيبة على هيئة كتاب.
const SCARVES = [0x19b5cf, 0xff6b5a, 0x8e6be0, 0x46b84c, 0xffb01f];
const STICKERS = ['star', 'rose', 'sun', 'palm', 'fish'];
function createBear({scarf = 0, sticker = 0} = {}) {
  const T = window.THREE, fur = 0x9b5a2b, light = 0xe3ae74, dark = 0x2c1a14, pad = 0xf59b8b;
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const part = (parent, draw, x = 0, y = 0, z = 0) => { const m = Kit.build(draw); m.position.set(x, y, z); parent.add(m); return m; };
  // الأصل عند القدمين، والوجه نحو +z
  const torso = part(body, b => {
    b.sphere(.5, fur, {y: .78, sx: 1.02, sy: 1.08, sz: .92, seg: 17}); b.sphere(.4, light, {y: .74, z: .17, sx: .88, sy: .98, sz: .82, seg: 10});
    b.sphere(.11, light, {y: .56, z: -.47});
    for (const s of [-1, 1]) b.torus(.3, .04, 0xd95f0e, {x: s * .3, y: .92, z: -.12, ry: Math.PI / 2 + s * .15, sy: 1.1, seg: 14});
  });
  const head = new T.Group(); head.position.set(0, 1.18, .02); body.add(head);
  part(head, b => {
    b.sphere(.58, fur, {y: .42, sx: 1.12, sy: .98, sz: 1, seg: 20});
    b.sphere(.3, light, {y: .27, z: .43, sx: 1.05, sy: .74, sz: .72, seg: 10});
    b.sphere(.1, dark, {y: .4, z: .64, sx: 1.25, sy: .8, sz: .7});
    b.sphere(.025, 0xffffff, {y: .43, z: .705, x: -.03});
    b.torus(.1, .018, dark, {y: .27, z: .635, rz: Math.PI, rx: -.15, arc: Math.PI, seg: 12});
    b.sphere(.07, 0xe5615c, {y: .185, z: .62, sx: 1, sy: .55, sz: .4});
    for (const s of [-1, 1]) {
      b.sphere(.12, pad, {x: s * .41, y: .26, z: .4, sx: 1, sy: .7, sz: .4, ry: s * .7});
      b.box(.17, .045, .05, 0x5b3014, {x: s * .24, y: .74, z: .49, rz: -s * .22, rx: -.5, r: .02});
      b.cone(.07, .18, fur, {x: s * .05, y: 1.02, z: .05, rz: -s * .5});
    }
  });
  const eyes = [-1, 1].map(s => part(head, b => {
    b.sphere(.115, dark, {sy: 1.22, sz: .55}); b.sphere(.04, 0xffffff, {x: .035, y: .055, z: .05}); b.sphere(.02, 0xffffff, {x: -.035, y: -.045, z: .055});
  }, s * .235, .5, .5)); eyes.forEach(m => m.castShadow = false);
  const ears = [-1, 1].map(s => part(head, b => {
    b.sphere(.21, fur, {y: .1, sz: .6}); b.sphere(.135, pad, {y: .1, z: .07, sz: .5});
  }, s * .45, .83, 0));
  const limb = (r, h, tip) => b => { b.sphere(r, fur, {y: -h * .3, sy: h / r * .62, seg: 10}); b.sphere(r * 1.06, fur, {y: -h * .78, z: tip * .4, sz: 1 + tip, seg: 10}); b.sphere(r * .62, pad, {y: -h * (tip ? 1.02 : .92), z: tip * .55, sy: .35, sz: 1 + tip}); };
  const arms = [-1, 1].map(s => part(body, limb(.165, .52, 0), s * .47, 1.08, .02));
  const legs = [-1, 1].map(s => part(body, limb(.19, .42, .35), s * .23, .44, 0));
  // الحقيبة: كتاب برتقالي بصفحات كريمية
  const bag = new T.Group(); bag.position.set(0, .86, -.5); body.add(bag);
  part(bag, b => {
    b.box(.66, .74, .1, 0xf0791c, {z: -.17, r: .05}); b.box(.66, .74, .1, 0xf0791c, {z: .13, r: .05}); b.box(.58, .64, .26, 0xfff3d3, {z: -.02, x: .03, r: .02});
    for (let i = -2; i < 3; i++) b.box(.6, .012, .27, 0xd9bd8a, {y: i * .1, z: -.02, x: .03, r: 0});
    b.box(.1, .74, .4, 0xd95f0e, {x: -.31, z: -.02, r: .05}); b.box(.18, .1, .06, 0xffd24a, {y: .3, z: -.23, r: .03});
  });
  let badge = null, neck = null, tail = null, tint;
  function wear(next = {}) {
    if (next.scarf !== undefined && next.scarf !== tint) {
      tint = next.scarf; const color = SCARVES[tint] || SCARVES[0];
      for (const m of [neck, tail]) if (m) { m.geometry.dispose(); m.removeFromParent(); }
      neck = part(body, b => { b.torus(.36, .1, color, {y: 1.2, rx: Math.PI / 2, sz: .9, seg: 20}); b.sphere(.12, color, {y: 1.14, z: .4, sy: .8}); }); neck.castShadow = false;
      // ذيل علامة الكتاب: شريط بطرف مشقوق ونجمة
      tail = part(body, b => {
        b.box(.25, .62, .035, color, {y: -.31, r: .012});
        for (const s of [-1, 1]) b.box(.125, .2, .035, color, {x: s * .063, y: -.66, rz: s * .42, r: .01});
        b.star(.085, 0xffe27a, {y: -.42, z: .02, depth: .02});
      }, .1, 1.12, .43);
      tail.rotation.x = -.18;
    }
    if (next.sticker !== undefined) {
      if (badge) Kit.dispose(badge);
      badge = Kit.picture(STICKERS[next.sticker] || 'star', .36, {frame: false}); badge.position.set(.03, -.06, -.232); badge.rotation.y = Math.PI; bag.add(badge);
    }
  }
  wear({scarf, sticker});
  const shadow = Kit.board(1.7, 1.7, (c, w) => { const g = c.createRadialGradient(w/2, w/2, w * .08, w/2, w/2, w/2); g.addColorStop(0, 'rgba(50,26,10,.55)'); g.addColorStop(1, 'rgba(50,26,10,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }, {density: 40});
  shadow.rotation.x = -Math.PI / 2; shadow.material.depthWrite = false; shadow.renderOrder = 1; root.add(shadow);
  let phase = 0, land = 0, blink = 2, cheer = 0, shake = 0, lean = 0, flap = 0, spin = 0;
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  return {
    root, body, head, wear,
    cheer(seconds = 1.5) { cheer = seconds; }, wrong() { shake = .6; }, landed(force = 1) { land = Math.min(1, force); },
    get cheering() { return cheer > 0; },
    // state: {speed 0..1, air, vy, floorY, sit}
    update(dt, t, {speed = 0, air = false, vy = 0, floorY = root.position.y, sit = false} = {}) {
      phase += dt * (4 + speed * 9.5) * (speed > .05 ? 1 : 0);
      const swing = Math.sin(phase), run = speed;
      land = Math.max(0, land - dt * 4.2); cheer = Math.max(0, cheer - dt); shake = Math.max(0, shake - dt);
      const breathe = Math.sin(t * 2.2) * .014, squash = Math.sin(land * Math.PI) * .2;
      const hop = cheer > 0 ? Math.abs(Math.sin(cheer * 7)) * .42 : 0;
      body.scale.set(1 + squash * .5 - breathe * .4, 1 - squash + breathe + (air ? .04 : 0), 1 + squash * .5 - breathe * .4);
      body.position.y = Math.abs(Math.cos(phase)) * .1 * run + hop - (sit ? .22 : 0);
      lean = damp(lean, air ? -.1 : run * .2, 8, dt); body.rotation.x = lean;
      spin = cheer > 0 ? damp(spin, Math.sin(cheer * 7) * .35, 10, dt) : damp(spin, 0, 8, dt); body.rotation.z = spin * .3 + swing * .035 * run;
      legs.forEach((leg, i) => { const s = i ? 1 : -1; leg.rotation.x = sit ? -1.45 : damp(leg.rotation.x, air ? (i ? -.7 : .45) : swing * s * 1.05 * run, 22, dt); });
      arms.forEach((arm, i) => { const s = i ? 1 : -1;
        arm.rotation.x = damp(arm.rotation.x, cheer > 0 ? 0 : air ? -.5 : -swing * s * .95 * run - .12, 18, dt);
        arm.rotation.z = damp(arm.rotation.z, cheer > 0 ? s * 2.6 : air ? s * 1.5 : s * (.3 + run * .12), 14, dt); });
      flap = damp(flap, air ? -vy * .05 : Math.abs(swing) * run * .3, 9, dt);
      ears.forEach((ear, i) => { const s = i ? 1 : -1; ear.rotation.z = -s * (.32 + flap * .6 + (Math.sin(t * .9 + i) > .985 ? .22 : 0)); ear.rotation.x = -flap * .5; });
      bag.rotation.x = -flap * .32 - Math.abs(swing) * run * .06; bag.position.y = .86 - squash * .12 + flap * .1;
      tail.rotation.x = -.18 - run * .55 - flap * .4 + Math.sin(t * 2 + phase) * .05; tail.rotation.z = Math.sin(t * 1.7 + phase * .7) * .09;
      head.rotation.y = shake > 0 ? Math.sin(shake * 26) * .38 : damp(head.rotation.y, 0, 7, dt); head.rotation.x = -lean * .6 + Math.sin(t * 1.1) * .018;
      blink -= dt; if (blink < 0) blink = 2 + Math.random() * 3.2;
      for (const eye of eyes) eye.scale.y = blink < .12 ? .12 : 1;
      const gap = root.position.y - floorY; shadow.position.y = .035 - gap; shadow.scale.setScalar(Math.max(.35, 1 - gap * .16)); shadow.material.opacity = Math.max(.12, 1 - gap * .22);
    },
  };
}
// أهل الوادي: حيوانات لطيفة بسيطة. kind: rabbit | cat | fox | panda | bird
function createCritter(kind, {coat = 0xffffff, dress = 0x4fb3d9} = {}) {
  const T = window.THREE, dark = 0x2c1a14, root = new T.Group();
  const main = Kit.build(b => {
    b.sphere(.4, dress, {y: .45, sy: 1.15}); b.torus(.24, .05, 0xffe08a, {y: .82, rx: Math.PI / 2, seg: 14});
    b.sphere(.44, coat, {y: 1.16, sx: 1.08, seg: 14}); b.sphere(.2, 0xfff4e4, {y: 1.05, z: .32, sy: .72, sz: .7});
    b.sphere(.06, kind === 'bird' ? 0xff9b21 : 0x3a2420, {y: 1.13, z: .47});
    for (const s of [-1, 1]) {
      b.sphere(.065, dark, {x: s * .17, y: 1.25, z: .385, sy: 1.25}); b.sphere(.022, 0xffffff, {x: s * .17 + .02, y: 1.285, z: .44});
      b.sphere(.07, 0xf9a59a, {x: s * .28, y: 1.1, z: .33, sz: .4}); b.sphere(.13, coat, {x: s * .4, y: .55, z: .1, sy: 1.5, rz: s * .5}); b.sphere(.14, coat, {x: s * .17, y: .08, z: .08, sz: 1.4});
      if (kind === 'rabbit') { b.sphere(.12, coat, {x: s * .17, y: 1.8, sy: 2.7, sz: .55, rz: -s * .12}); b.sphere(.07, 0xf9b9b4, {x: s * .17, y: 1.8, z: .05, sy: 2.7, sz: .4, rz: -s * .12}); }
      if (kind === 'cat' || kind === 'fox') b.cone(.16, .34, coat, {x: s * .26, y: 1.62, rz: -s * .25, seg: 8});
      if (kind === 'panda') { b.sphere(.14, dark, {x: s * .32, y: 1.52}); b.sphere(.12, dark, {x: s * .17, y: 1.24, z: .32, sy: 1.2, sz: .5}); }
    }
    if (kind === 'fox') b.sphere(.16, coat, {y: .4, z: -.5, sz: 2.2, rx: -.5});
    if (kind === 'bird') b.cone(.12, .26, 0xffb52e, {y: 1.62, rx: -.4});
  });
  root.add(main);
  const phase = Math.random() * 9;
  root.userData.update = (dt, t) => { main.position.y = Math.abs(Math.sin(t * 2.4 + phase)) * .07; main.rotation.z = Math.sin(t * 1.3 + phase) * .05; };
  return root;
}
