// One short stretch of trail per station. Both renderers share the same movement.
function adventure(host, arrive, collect) {
  let view,active=false,stage=0,x,z,y,speedY,target,auto,t=0,angle,frame,previous,quality;
  const keys=new Set(),stick=document.querySelector('#stick'), knob=stick.firstElementChild;
  const jump=document.querySelector('#jump');
  let dx=0,dz=0,tokens;
  const trailWords=['شمس','بيت','توت','جمل','ورد','نمر','باب','صقر','رمل'];
  function collectLetter(token){
    token.got=true;
    collect();
    const letters=document.querySelector('#letters');
    letters.textContent=tokens.every(c=>c.got)?trailWords[stage]:tokens.map(c=>c.got?c.l:'ـ').join(' ');
    letters.hidden=false;
  }
  function stopStick(){dx=dz=0;knob.style.transform=''}
  function clear(){keys.clear();stopStick();auto=false}
  function leap(){if(active&&y===0)speedY=7.5}
  jump.onpointerdown=e=>{e.preventDefault();leap()};
  jump.onclick=e=>{if(!e.detail)leap()};
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);move(e)};
  stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))move(e)};
  stick.onlostpointercapture=stopStick;
  function move(e){
    const b=stick.getBoundingClientRect(),r=b.width*.34;
    dx=e.clientX-b.left-b.width/2;dz=e.clientY-b.top-b.height/2;
    const d=Math.max(r,Math.hypot(dx,dz));dx/=d;dz/=d;
    knob.style.transform='translate('+dx*r+'px,'+dz*r+'px)';auto=false;
  }
  window.addEventListener('keydown',e=>{
    if(!active||document.querySelector('dialog[open]'))return;
    if(e.code==='Space'){e.preventDefault();leap()}
    if(/^(Arrow|Key[WASD])/.test(e.code)){keys.add(e.code);auto=false;e.preventDefault()}
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',clear);
  host.onpointerdown=()=>auto=true;
  function renderer(q){
    view?.dispose();
    host.replaceChildren();
    quality=q;
    const canvas=document.createElement('canvas');
    host.append(canvas);
    try{
      if(q!==0&&window.THREE&&canvas.getContext('webgl2',{antialias:q===2,alpha:true})){
        view=valley(canvas,q);
      }else view=lightTrail(canvas);
    }catch(e){
      console.warn(e);
      const backup=document.createElement('canvas');host.replaceChildren(backup);view=lightTrail(backup);
    }
    view.resize();
  }
  window.addEventListener('resize',()=>{if(active)view.resize()});
  function tick(now){
    if(!active)return;
    frame=requestAnimationFrame(tick);
    const dt=Math.min((now-previous)/1000,.06);previous=now;
    if(document.querySelector('dialog[open]')){clear();return}
    t+=dt;
    const down=(key,code)=>Number(keys.has('Arrow'+key)||keys.has('Key'+code));
    let a=dx+down('Right','D')-down('Left','A'), b=dz+down('Down','S')-down('Up','W');
    if(auto){
      const next=tokens.find(c=>!c.got&&c.z<z+.25);
      a=(next?.x??target)-x;b=(next?.z??0)-z;
      if(next?.high&&Math.hypot(a,b)<2.1)leap();
    }
    const d=Math.hypot(a,b),moving=d>.06;
    if(moving){
      const step=dt*6/Math.max(1,d);
      x=Math.max(-4,Math.min(4,x+a*step));z=Math.max(0,Math.min(15,z+b*step));
      angle=Math.atan2(a,b);
    }
    y=Math.max(0,y+speedY*dt);speedY-=dt*18;
    if(!y)speedY=0;
    for(const c of tokens)if(!c.got&&Math.hypot(c.x-x,c.z-z)<.99&&(!c.high||y>.52))collectLetter(c);
    if(Math.hypot(x-target,z)<1.35){stop();arrive();return}
    view.draw({x,y,z,t,angle,target,stage,tokens,walk:moving?Math.sin(t*14):0});
  }
  function stop(){active=false;cancelAnimationFrame(frame);clear()}
  return {stop,walk:()=>auto=true,change(q){if(active)renderer(q)},
    start(i,q){
      stop();stage=i;target=i%2?1.65:-1.65;x=y=speedY=0;z=12;angle=Math.PI;
      document.querySelector('#letters').hidden=true;
      tokens=[...trailWords[i]].map((l,n)=>({l,x:[-target*1.16,-target*.27,target*1.44][n],z:9-n*3,high:n===1,got:false}));
      if(q!==quality)renderer(q);
      active=true;view.resize();previous=performance.now();tick(previous);
    }};
}

function valley(canvas,quality){
  const T=window.THREE,r=new T.WebGLRenderer({canvas,alpha:true,antialias:quality===2});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(53,1,.1,95);
  scene.fog=new T.Fog(0xbfefff,13,46);
  const sun=new T.DirectionalLight(0xffeed4,2.35);sun.position.set(-5,10,5);
  scene.add(sun,new T.HemisphereLight(0xfffaff,0xffdfc6,1.72));
  const ball=new T.SphereGeometry(1,16,12),box=new T.BoxGeometry(2,2,2),
    trunk=new T.CylinderGeometry(.7,1,2,9),rock=new T.DodecahedronGeometry(1,0);
  const materials=new Map();
  function shape(parent,c,x,y,z,w,h=w,d=w,geo=ball){
    if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.78}));
    const ob=new T.Mesh(geo,materials.get(c));ob.position.set(x,y,z);ob.scale.set(w,h,d);parent.add(ob);return ob;
  }
  const bear=new T.Group();scene.add(bear);
  const fur=0xb7602c,cream=0xffc27b,dark=0x331c21;
  const part=(...args)=>shape(bear,...args);
  part(fur,0,.82,0,.57,.63,.49);
  part(cream,0,.74,.29,.43,.48,.23);
  part(fur,0,1.7,0,.81,.7,.66);
  part(cream,0,1.54,.55,.43,.29,.21);
  part(dark,0,1.64,.75,.145,.09,.08);
  const feet=[],arms=[];
  for(const s of [-1,1]){
    part(fur,s*.59,2.17,0,.31,.33,.19);
    part(0xf99372,s*.59,2.19,.12,.2,.22,.11);
    part(dark,s*.31,1.84,.58,.091,.12,.064);
    part(0xffffff,s*.31,1.89,.634,.031);
    part(0xff9278,s*.5,1.6,.499,.105,.063,.04);
    arms.push(part(fur,s*.57,.84,0,.2,.39,.21));
    feet.push(part(fur,s*.28,.27,.05,.24,.29,.32));
    part(0xff8a14,s*.38,.94,-.24,.087,.41,.14);
  }
  part(0x00addd,0,1.24,0,.63,.165,.57);
  part(0x00a5d7,.59,1.14,-.34,.34,.096,.09).rotation.z=-.45;
  part(0xff7510,0,.82,-.48,.435,.46,.23);
  part(0xfca51d,0,.96,-.61,.38,.21,.13);
  part(0x9e4316,0,.83,-.75,.065,.11,.03,box);
  part(0xffdf49,0,.83,-.79,.057);
  const shadow=shape(scene,0x814621,0,.018,0,.76,.01,.53);
  shadow.material.transparent=true;shadow.material.opacity=.27;
  const outline=new T.Shape();
  for(let i=0;i<10;i++){
    const th=i*Math.PI/5,rad=i%2?.53:1;
    outline[i?'lineTo':'moveTo'](Math.sin(th)*rad,Math.cos(th)*rad);
  }
  outline.closePath();
  const star=shape(scene,0xffca05,0,2,0,.88,.88,.88,new T.ExtrudeGeometry(outline,{depth:.22,bevelThickness:.11,bevelSize:.11,bevelSegments:5}));
  star.material.emissive.setHex(0xff9200);star.material.emissiveIntensity=.52;
  const field=new T.Group();scene.add(field);
  const grass=shape(scene,0x93d33a,0,-.18,0,45,.17,55,box);
  shape(scene,0xffc478,0,-.095,0,2.94,.1,48,box);
  // Instance the static landscape to limit draw calls on mobile.
  const foliage=new T.SphereGeometry(1,10,7);
  const batches=new Map(),dummy=new T.Object3D();
  function add(geo,color,x,y,z,w,h=w,d=w){
    if(geo===ball)geo=foliage;
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
    if(!batches.has(geo))batches.set(geo,[]);
    batches.get(geo).push([dummy.matrix.clone(),new T.Color(color)]);
  }
  let seed=87;function random(){seed=seed*16807%2147483647;return seed/2147483647}
  for(const side of [-1,1]){
    for(let i=0;i<14;i++){
      const x=side*(5.7+random()*2),z=21-i*4.4,h=2+random()*2;
      add(trunk,0x9c5527,x,h*.5,z,.39,h*.5,.39);
      add(ball,0x6fb92b,x,h,z,1.85,1.83,1.7);
      add(ball,0xa3d527,x+.62,h+.68,z,1.21);
      add(ball,0x419d32,x-.93,h-.17,z,1.24);
      add(ball,0x58ae26,x,.16,z,2,.85,1.35);
      add(ball,0x70bf63,x*2,0,z,6,3+random()*7,5);
      add(ball,0xffffff,x*1.7,9,z-11,4,1,1.8);
      add(ball,0xffffff,x*1.7+1,10,z-11,2);
    }
    for(let i=0;i<140;i++){
      const x=side*(3+random()*2.5),z=random()*49-28;
      add(rock,0xaccf37,x,.04,z,.29,.19,.22);
      add(rock,0xecaf62,x*.52,.007,z,.07,.009,.05);
      if(i%3)continue;
      const c=[0xffffff,0xff6291,0xffbf0c][i%5%3];
      add(trunk,0x39972c,x,.15,z,.03,.17,.03);
      for(let k=0;k<5;k++)add(rock,c,x+.12*Math.sin(k*1.257),.4+.12*Math.cos(k*1.257),z,.095);
      add(rock,0xff9614,x,.4,z+.05,.094);
    }
    for(let i=0;i<5;i++){
      add(ball,0x5898bc,side*(i*6+2),0,-31,6,6+random()*7,6);
    }
  }
  for(let i=1;i<6;i++) add(rock,0xffe6aa,0,.012,i*2,.115,.01,.22);
  for(const [g,rows] of batches){
    const inst=new T.InstancedMesh(g,new T.MeshLambertMaterial(),rows.length);
    rows.forEach(([m,c],i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,c)});
    field.add(inst);
  }
  const gate=new T.Group();scene.add(gate);
  shape(gate,0xffa10e,0,.05,0,1.55,.1,1.55,trunk);
  shape(gate,0xffec60,0,.16,0,1.33,.035,1.33,trunk);
  for(const s of [-1,1]){
    shape(gate,0x934321,s*1.66,1.7,0,.075,1.7,.075,trunk);
    shape(gate,0xff4c45,s*1.66,3.37,0,.2);
    shape(gate,0x009be1,s*2.1,2.83,0,.43,.31,.06,box);
  }
  const coins=Array.from({length:3},()=>{
    const surface=document.createElement('canvas');surface.width=surface.height=192;
    const map=new T.CanvasTexture(surface);map.colorSpace=T.SRGBColorSpace;
    const sprite=new T.Sprite(new T.SpriteMaterial({map}));
    sprite.scale.set(1.03,1.03,1);scene.add(sprite);
    return sprite;
  });
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    r.setPixelRatio(Math.min(devicePixelRatio,quality===2?2:1,Math.sqrt((quality===2?2800000:1000000)/(w*h))));
    r.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  return {resize,dispose(){scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()});r.dispose()},
    draw({x,y,z,t,angle,target,walk,stage,tokens}){
      coins.forEach((coin,i)=>{
        const c=tokens[i],map=coin.material.map;
        coin.visible=!c.got;
        if(coin.name!==c.l){
          map.image.getContext("2d").clearRect(0,0,192,192);
          coin.name=c.l;
          paintCoin(map.image.getContext('2d'),c.l);map.needsUpdate=true;
        }
        coin.position.set(c.x,(c.high?2.45:1.2)+.1*Math.sin(4*t+i),c.z);
      });
      field.rotation.y=stage%2*Math.PI*0.012;
      gate.children.slice(4).forEach((flag,i)=>{if(i%3===0)flag.material.color.setHex([0x009be1,0xff46a6,0x9551df][stage%3])});
      grass.material.color.setHex([0x93d33a,0x6fdb6a,0xbadc34][stage%3]);
      bear.position.set(x,y+Math.abs(walk)*.09,z);bear.rotation.y=angle;
      feet.forEach((f,i)=>{const a=i?1:-1;f.position.z=.05+walk*.28*a;arms[i].rotation.x=walk*.76*a;arms[i].rotation.z=a*(y?.95:.25)});
      shadow.position.set(x,.025,z);shadow.material.opacity=.31-y*.1;
      gate.position.x=target;star.position.set(target,1.78+Math.sin(t*3)*.23,0);
      star.rotation.y=Math.sin(t*2)*.67;star.rotation.z=Math.sin(t)*.1;
      const zoom=Math.max(1,Math.min(1.54,.75/camera.aspect));
      camera.position.set(x*.84,4.4*zoom,z+5.85*zoom);
      camera.lookAt(x*.84,1.28,z-2.7);
      r.render(scene,camera);
    }};
}

function paintCoin(ctx,letter){

  ctx.beginPath();ctx.arc(96,96,86,0,Math.PI*2);
  const g=ctx.createLinearGradient(0,0,0,192);
  g.addColorStop(0,'#fffbc1');g.addColorStop(.5,'#ffdc24');g.addColorStop(1,'#ff8700');
  ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=8;ctx.stroke();
  ctx.fillStyle='#673408';ctx.font='114px Baloo';ctx.textAlign='center';ctx.fillText(letter,96,122);
}

function lightTrail(canvas){
  const ctx=canvas.getContext('2d');
  const images=['bear','star','rose','palm','sun'].map(n=>{let i=new Image();i.src=asset('assets/img/'+n+'.svg');return i});
  let w,h,u;
  function resize(){w=canvas.width=canvas.clientWidth;h=canvas.height=canvas.clientHeight;u=Math.min(w/11,h/7)}
  function icon(i,x,y,size){if(images[i].naturalWidth)ctx.drawImage(images[i],x-size/2,y-size/2,size,size)}
  return {resize,dispose(){},draw({x,y,z,t,target,walk,tokens}){
    ctx.clearRect(0,0,w,h);
    icon(4,w*.8,h*.21,u*1.4);
    ctx.fillStyle='#92d443';ctx.fillRect(0,h*.32,w,h);
    ctx.fillStyle='#ffcb74';ctx.beginPath();ctx.moveTo(w/2-u,h*.32);ctx.lineTo(w/2+u,h*.32);
    ctx.lineTo(w/2+u*5,h);ctx.lineTo(w/2-u*5,h);ctx.fill();
    for(let i=0;i<6;i++){
      const a=((i*3+12-z)%18+18)%18/18;
      for(const side of [-1,1])icon(i%2?2:3,w/2+side*u*(1.65+a*4),h*(.31+.64*a),u*(.7+a*1.6));
    }
    icon(1,w/2+target*u,h*(.76-z*.031)+Math.sin(t*4)*6,1.65*u);
    for(const c of tokens){
      if(c.got||c.z>z+1)continue;
      ctx.save();ctx.translate(w/2+(c.x-.54)*u,h*(.76-(z-c.z)*.031)-u*(c.high?1.6:.6));
      ctx.scale(u/178,u/178);
      paintCoin(ctx,c.l);ctx.restore();
    }
    icon(0,w/2+x*u,.76*h-y*u+Math.abs(walk)*5,u*1.7);
  }};
}
