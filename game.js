function asset(path){return window.embeddedAssets?.[path]||path}
const $=s=>document.querySelector(s);
const number=n=>n.toLocaleString('ar-EG');
const image=id=>'<img src="'+asset('assets/img/'+id+'.svg')+'" alt="'+(words[id]||'')+'">';
const total=stations.reduce((n,s)=>n+s.tasks.length,0);
const modal=$('#modal'),input=$('#player');
let player='',stage=0,index=0,quality=1,screen='start',pending=false;
let progress={},current,replay=['welcome'];
try{
  progress=JSON.parse(localStorage.getItem('lughati-progress')||'{}');
  quality=progress.quality??1;
  input.value=progress.name||'';
}catch{}
function store(data){
  Object.assign(progress,data);
  try{localStorage.setItem('lughati-progress',JSON.stringify(progress))}catch{}
}
function persist(){store({name:player,stage,index})}
const sound=createSound(progress,asset);
const {ping,play:playAudio}=sound;
function updateSound(){
  $('#sound use').setAttribute('href',sound.muted?'#mute':'#volume');
  $('#sound').setAttribute('aria-pressed',String(!sound.muted));
  store({muted:sound.muted,voiceLevel:sound.levels.voice,natureLevel:sound.levels.nature});
}
function listen(...clips) {
  if(!sound.levels.voice) sound.setLevel('voice',95);
  if(sound.muted) sound.mute(false);
  updateSound();
  playAudio(...clips);
}
updateSound();
$('#sound').onclick=()=>{
  sound.mute(!sound.muted);
  if(!sound.muted) playAudio(...replay);
  updateSound();
};
$('#full').hidden=!document.fullscreenEnabled;
$('#full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
};
function dialog(html){
  $('#content').innerHTML=html;
  modal.showModal();
}
$('#close').onclick=()=>modal.close();
$('#help').onclick=()=>{
  dialog('<h2>كيف ألعب؟</h2><p>١. اكتب اسمك كما تحب أن يظهر على الشهادة.</p><p>٢. اضغط على النجمة ليمشي الدب إليها، أو حرّكه بعصا التحكّم أو الأسهم. اقفز بالزر أو بمفتاح المسافة.</p><p>٣. اجمع الحروف الذهبية على الطريق لتكوين كلمة. اقفز لالتقاط الحرف المرتفع.</p><p>٤. استمع للسؤال، واختر الإجابة. تستطيع المحاولة من جديد وتتبّع الحروف بإصبعك.</p><p>٥. اجمع النجوم التسع لتحصل على شهادتك!</p><button class="green" id="understood">فهمت</button>');
  $('#understood').onclick=()=>modal.close();playAudio('welcome','name','go','guide','goal');
};
modal.onclose=()=>{if(screen==='start')playAudio()};
$('#prefs').onclick=()=>{
  const sliders=[['voice','صوت المعلّمة'],['nature','الطيور وخرير الماء']].map(([id,label])=>
    `<label class="level">${label}<output>${number(sound.levels[id])}٪</output>
       <input type="range" min="0" max="100" step="1" data-channel="${id}" value="${sound.levels[id]}" aria-label="${label}" dir="ltr">
     </label>`).join('');
  dialog('<h2>الإعدادات</h2>'+sliders+'<button id="sample"><svg><use href="#volume"/></svg>جرّب الصوت</button><hr><p>جودة الرسوم</p><div class="row">'+['خفيفة','متوسطة','عالية'].map((s,i)=>'<button data-q="'+i+'" class="'+(quality===i?'selected':'')+'">'+s+'</button>').join('')+'</div><p>اختر «خفيفة» للّعب برسوم ثنائية الأبعاد.</p><hr><p>لغتي • الصف الأول الابتدائي • الفصل الأول<br>مدرسة عائشة بنت عثمان</p><p>يُحفظ تقدّم آخر لاعب على هذا الجهاز فقط.</p>');
  $('#content').querySelectorAll('[data-channel]').forEach(slider=>{
    slider.oninput=()=>{
      sound.setLevel(slider.dataset.channel,slider.valueAsNumber);
      slider.previousElementSibling.textContent=number(slider.valueAsNumber)+'٪';
      updateSound();
    };
  });
  $('#sample').onclick=()=>{
    sound.mute(false);
    updateSound();
    playAudio('welcome');
  };
  $('#content').querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{
    quality=+b.dataset.q;store({quality});modal.close();world.change(quality);
  });
};
function show(id,keepAudio=false){
  screen=id;if(!keepAudio)sound.stop();
  replay=id==='start'?['welcome']:[];
  for(const el of document.querySelectorAll('.screen')){el.hidden=el.id!==id;el.scrollTop=0}
  $('#back').hidden=id==='start';
  $('#full').hidden=id!=='start'||!document.fullscreenEnabled;
}
const world=adventure($('#scene'),lesson,ping);
function updateEntry(){
  const same=input.value.trim()!==''&&input.value.trim()===progress.name;
  $('#play span').textContent=same&&progress.stage===stations.length?'عرض الشهادة':same&&(progress.stage||progress.index)?'أكمل المغامرة':'ابدأ المغامرة';
}
input.oninput=()=>{input.setCustomValidity('');updateEntry()};updateEntry();
function home(){
  world.stop();show('start');updateEntry();
}
$('#back').onclick=home;
let threeReady;
function loadThree(){
  if(window.THREE)return;
  if(!threeReady)threeReady=new Promise(resolve=>{
    const script=document.createElement('script');script.src=asset('assets/three.min.js');
    script.onload=script.onerror=resolve;document.head.append(script);
  });
  return threeReady;
}
$('#entry').onsubmit=async e=>{
  e.preventDefault();
  if(pending)return;
  player=input.value.trim();
  if(!/\p{L}/u.test(player)){input.setCustomValidity('اكتب اسمك بالحروف');input.reportValidity();return}
  const same=player===progress.name;
  stage=same?progress.stage:0;index=same?progress.index:0;
  if(stage===stations.length){award();return}
  persist();pending=true;
  if(!index)playAudio('go');
  await loadThree();
  pending=false;
  if(index>0)lesson();else trail(true);
};
function trail(first=false){
  show('world',first);
  $('#walk span').textContent=number(stage+1)+' • '+stations[stage].name;
  $('.score span').textContent=number(stage)+' من '+number(stations.length);
  world.start(stage,quality);
  replay=[first?'go':stage%2?'next':'next2'];
  if(!first)playAudio(...replay);
}
$('#walk').onclick=world.walk;
function shuffle(a){
  const copy=[...a];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}
  return copy;
}
function lesson(){
  show('lesson');
  const section=stations[stage],q=current=section.tasks[index],size=section.tasks.length;
  const card=$('#card');
  const choices=q.ordered?q.choices:shuffle(q.choices);
  card.innerHTML='<div class="head"><span>'+section.name+' • '+number(index+1)+' من '+number(size)+'</span><button id="listen"><svg><use href="#volume"/></svg>استمع</button></div>'+
    '<progress max="'+size+'" value="'+index+'"></progress><h2>'+q.prompt+'</h2>'+
    (q.trace?'<canvas id="trace" width="960" height="330"></canvas>':
    '<div class="word">'+(q.image?image(q.image):'')+q.text+'</div><div class="answers">'+choices.map(a=>'<button>'+(q.pictures?image(a):a)+'</button>').join('')+'</div>')+
    '<div id="note" role="status"></div><div class="row">'+(q.trace?'<button id="erase">امسح</button><button class="green" id="done" disabled>تمّت الكتابة</button>':'')+
    '<button class="green" id="next" hidden>'+(index+1<size?'التالي':stage+1<stations.length?'اجمع النجمة':'استلم الشهادة')+'<svg><use href="#arrow"/></svg></button></div>';
  const note=$('#note'),next=$('#next');
  let part=0,solved=false;
  replay=q.audio;
  playAudio(...replay);
  $('#listen').onclick=()=>listen(...replay);
  function win(){
    solved=true;
    ping();
    const praise=['ok','great','right','excellent'][(index+stage)%4];
    if(q.reply)replay=q.reply;
    playAudio(...(q.sequence?[q.sequence.at(-1),...q.reply]:q.reply||[praise]));
    note.innerHTML='أحسنت! <strong>'+q.result+'</strong>';note.className='win';
    card.querySelectorAll('button:not(#next,#listen)').forEach(el=>el.disabled=true);
    $('progress').value=index+1;next.hidden=false;
    if(q.trace){$('#erase').hidden=$('#done').hidden=true}
    if(!q.trace&&!q.pictures&&!q.sequence&&stage===1)$('.word').innerHTML=image(q.image)+q.result;
    if([3,4,6].includes(stage)){
      const practice=document.createElement('button');
      practice.textContent='أكتبها';
      next.before(practice);
      practice.onclick=()=>{
        const text=q.sequence?q.text:q.answer;
        card.querySelector('h2').textContent='تتبّع الخطّ بإصبعك أو بالفأرة';
        $('.word').remove();$('.answers').remove();
        note.insertAdjacentHTML('beforebegin','<canvas id="trace" width="960" height="330"></canvas>');
        practice.remove();
        next.insertAdjacentHTML('beforebegin','<button id="erase">امسح</button><button class="green" id="done" disabled>تمّت الكتابة</button>');
        next.hidden=true;
        replay=q.practice||['write'];
        playAudio(...replay);
        handwriting(text,()=>{ping();next.hidden=false;$('#done').hidden=$('#erase').hidden=true;note.textContent='أحسنت!'});
      };
    }
    celebrate();
  }
  card.querySelectorAll('.answers button').forEach((btn,i)=>btn.onclick=()=>{
    const answer=choices[i];
    if(solved)return;
    if(answer!==(q.sequence?q.answer[part]:q.answer)){
      btn.className='wrong';setTimeout(()=>btn.classList.remove('wrong'),640);
      note.textContent=q.hint;
      playAudio(...q.retry);return;
    }
    btn.className='correct';btn.disabled=true;
    if(q.sequence){
      part++;
      note.textContent=q.answer.slice(0,part).join(' + ');
      if(part<q.answer.length){playAudio(q.sequence[part-1]);return}
    }
    win();
  });
  if(q.trace)handwriting(q.text,win);
  next.onclick=()=>{
    if(!solved)return;
    if(++index<size){persist();lesson();return}
    stage++;index=0;persist();
    if(stage===stations.length)award();else trail();
  };
}
function handwriting(text,win){
  const c=$('#trace'),ctx=c.getContext('2d',{willReadFrequently:true}),w=c.width,h=c.height;
  let drawing=false,masks,hit,points,previous;
  function reset(){
    ctx.clearRect(0,0,w,h);
    ctx.font=(text.length>12?145:182)+'px Naskh';
    ctx.textAlign='center';ctx.direction='rtl';ctx.fillStyle='#c8d9e5';ctx.fillText(text,w/2,218);
    masks=ctx.getImageData(0,0,w,h).data;points=[];hit=0;
    for(let y=0;y<h;y+=6)for(let x=0;x<w;x+=6)if(masks[(y*w+x)*4+3]>100)points.push({x,y});
    ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#d3e9fc';ctx.fillRect(0,218,w,3);
    ctx.globalCompositeOperation='source-over';ctx.lineWidth=16;ctx.lineCap='round';ctx.strokeStyle='#167aca';
    $('#done').disabled=true;$('#note').textContent='مرّر القلم فوق الخط الرمادي';
  }
  reset();$('#erase').onclick=reset;$('#done').onclick=win;
  function mark(e){
    if(!drawing||!$('#next').hidden)return;
    const rect=c.getBoundingClientRect(),x=(e.clientX-rect.left)*w/rect.width,y=(e.clientY-rect.top)*h/rect.height;
    ctx.lineTo(x,y);ctx.stroke();ctx.beginPath();ctx.moveTo(x,y);
    // Interpolate between pointer samples, including on slow touchscreens.
    const n=previous?Math.max(1,Math.ceil(Math.hypot(x-previous.x,y-previous.y)/12)):1;
    for(let i=1;i<=n;i++){
      const px=x+((previous?.x??x)-x)*(1-i/n),py=y+((previous?.y??y)-y)*(1-i/n);
      for(const p of points)if(!p.hit&&(px-p.x)**2+(py-p.y)**2<25**2){p.hit=true;hit++}
    }
    previous={x,y};
    const fraction=hit/points.length;
    $('#done').disabled=fraction<.65;
    $('#note').textContent=fraction<.65?'أكمل التتبّع • '+number(Math.round(fraction*100))+'٪':'جميل! اضغط على «تمّت الكتابة» عند الانتهاء';
  }
  c.onpointerdown=e=>{drawing=true;previous=null;c.setPointerCapture(e.pointerId);ctx.beginPath();mark(e)};
  c.onpointermove=mark;c.onlostpointercapture=()=>drawing=false;
}
function celebrate(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(let i=0;i<20;i++){
    const p=document.createElement('i');
    p.style.cssText='position:fixed;pointer-events:none;left:50%;top:56%;width:11px;height:15px;border-radius:4px;background:'+['#ffcd09','#58c91f','#ff7042','#21c4ef'][i%4];
    document.body.append(p);
    p.animate([{transform:'scale(0)'},{transform:'translate('+(Math.random()-.5)*84+'vw,'+(Math.random()-.67)*85+'vh) rotate(510deg)',opacity:0}],{duration:900,easing:'ease-out'}).onfinish=()=>p.remove();
  }
}
async function award(){
  show('award');replay=['finish','certificate'];playAudio(...replay);celebrate();
  const canvas=$('#paper'),c=canvas.getContext('2d');
  const trophy=new Image();trophy.src=asset('assets/img/trophy.svg');
  await document.fonts.ready;
  try{await trophy.decode()}catch{}
  c.fillStyle='#fffbeb';c.fillRect(0,0,1650,1275);
  for(const [pad,color,width] of [[30,'#1395ba',22],[65,'#edb03a',7]]){
    c.lineWidth=width;c.strokeStyle=color;c.strokeRect(pad,pad,1650-pad*2,1275-pad*2);
  }
  c.textAlign='center';c.direction='rtl';
  function line(text,size,y,color='#143e67'){
    c.font=size+'px Baloo';c.fillStyle=color;c.fillText(text,825,y,1400);
  }
  if(trophy.naturalWidth)c.drawImage(trophy,700,90,250,250);
  line('شهادة تفوّق',114,454,'#087db2');
  line('تُمنَح هذه الشهادة إلى',52,561);
  line(player,110,723,'#ac5715');
  line('لإتمام مغامرة لغتي وجمع النجوم التسع',62,863);
  line('وإنجاز '+number(total)+' نشاطًا في القراءة والكتابة',49,960);
  line('مدرسة عائشة بنت عثمان  •  الصف الأول الابتدائي  •  الفصل الأول',40,1080,'#096b8b');
  line(new Date().toLocaleDateString('ar-EG'),39,1165);
}
$('#save').onclick=()=>{
  const a=document.createElement('a');a.href=$('#paper').toDataURL('image/png');a.download='شهادة لغتي.png';a.click();
};
$('#print').onclick=()=>window.print();
$('#again').onclick=()=>{store({name:'',stage:0,index:0});input.value='';home()};
document.fonts.load('50px Naskh','س');
