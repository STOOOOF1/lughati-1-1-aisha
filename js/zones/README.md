# عقد ملف المنطقة

كل ملف يضبط `Zones[i]` (‏i من 0 إلى 8، والساحة 9). المثال الكامل: `1-station.js`. الملفات سكربتات تقليدية بلا وحدات.

```js
Zones[1] = {
  title, surface: 'grass'|'wood'|'stone', ambient: [[effect, variants, gain], ...],
  theme: {sky:[top,mid,horizon], fog:[color,near,far], hemi:[sky,ground,intensity], sun:[color,intensity], sunWay:[x,y,z], sea:[shallow,deep], glow, stars, clouds, mountains, mountainTint, cloudTint},
  start: {x,z,yaw},
  spots: [{x,z,yaw}],          // spot for every task; yaw = view direction (sin,cos) from the bear towards the options
  ground: {size=84, level, base(x,z)=>height, paths:[{points:[[x,z,h?]..], width, soft, color, hidden}], flats:[{x,z,r,h,soft,color,hidden}], colors:{grass,grass2,path,edge,sand,cliff,ink}, paint(ctx, at, k), seed},
  build(z) { ...; return {restore, present, finish, exit, letters, quill, enter} },
}
```

Water level is y = 0 (ground below ≈ -0.3 cannot be walked). World edge = size/2 - 2. Player: radius .42, height 1.7, speed 6.6 m/s, jump height ≈ 2.0 m, comfortable gap ≤ 3.2 m, steps ≤ .45 m are walked up.

`build(z)` returns
- `restore(n)`: put the world in the state "first n tasks solved", instantly, in either direction. Called at load and around reviews.
- `present(i, q, choices)`: show task i. Returns a view:
  `{slots:[{x,y,z,stand:{x,z}}] (one per choice; index 0 is the rightmost on screen), size (world size of a button), style ('wood','plank','ink','crystal','fruit','long','wide', combinable), yaw, pitch, stand:{x,z}, also:[points that must stay visible], drop:{x,y,z} (enables drag & drop), near, far (camera distance limits), miss(j), part(j, count) (sequence tasks), async solve(j), next:{label, async run()}, close()}`
  Tracing tasks return `board:{corners:[4 world points of a 960:330 board facing the camera]}` in place of `slots`.
  `solve(j)` plays the effect and must end in the same state as `restore(i+1)`; check `z.alive` after every await. `close()` removes temporary objects and must also settle an unfinished `solve`.
- `finish()`: short closing scene (≤ 5 s). `exit:{x,z}`: where the "to the library" star waits.
- `letters`: 3 spots `{x,z,y?,up?}`; `quill`: `{x,z,y}` the secret at the end of an optional jumping route.

`z` offers: `T` (THREE), `statics` (Kit.Builder for everything that never moves), `put`, `scatter`, `platform`, `solid({x,z,r|hw,hd,ry,y0,y1,walk,wall,surface,sight,moving})`, `ground` (`height`, `floor`, `refresh()` after toggling a collider's `on`), `at(i, side, forward, up)`, `row(i, n, {gap, forward, up, stand, arc})`, `group`, `add`, `build(draw)`, `update((dt,t)=>)`, `tween(seconds, k=>, ease)` (ease: linear out in inOut pop bounce; returns a promise), `wait`, `pop(object)`, `fx.puff(kind,x,y,z,options)` (dust steam spark splash water ink leaf glow), `fx.burst(x,y,z,count)`, `effect(name,{gain,variants})` (names in assets/sfx.js), `interact({x,z,r,label,run,when})`, `carry/drop` (set `z.dismount = fn` while carried to offer an «انزل» button), `shot(pos, look, {k,cut})`, `release()`, `bear.cheer()`, `player`, `random`, `rand(a,b)`.
`Kit` offers: `Builder` (`model`, `box`, `sphere`, `cyl`, `cone`, `torus`, `rock`, `star`, `push/pop`, options `x y z rx ry rz s sx sy sz sway shade tint accent`), `label(text,w,h,{paper,edge,color,font})`, `picture(id,size)`, `board(w,h,draw)`, `write(ctx,text,w,h,{size,color,font,y})`, `dispose(object)`. Models: keys of `window.lughatiModels.index` (value[4..9] = bounding box min xyz, max xyz). `accent` recolours the blue parts of a building.

`shadow: false` in `put/model/box/...` options keeps a static part out of the shadow pass; parts under half a metre are left out automatically. The hub also returns `goal()`, `goalLabel()`, `goalRun()` and `receive(index)`.
