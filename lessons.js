// Each station contains the tasks from one part of the review sheet.
const stations = [
  'صور وكلمات','الحرف الناقص','هذه أم هذا؟','أول حرف','أشكال الحروف',
  'السكون والمدّ','مقاطع الكلمات','خطّي الجميل','نسخ الحروف'
].map(name => ({name, tasks:[]}));

function task(stage, prompt, text, choices, answer, audio, extra={}) {
  stations[stage].tasks.push({prompt,text,choices,answer,audio,...extra});
}
const words = {
  train:'قِطَار',bee:'نَحْلَة',fruit:'رُمَّان',snake:'ثُعْبَان',
  sun:'شَمْسٌ',banana:'مَوْزٌ',horse:'حِصَانٌ',elephant:'فِيلٌ',
  door:'بَاب',palm:'نَخْلَةٌ',house:'بَيْت',city:'مَدِينَة',berry:'تُوت',room:'حُجْرَة',
  book:'كِتَابٌ',bag:'حَقِيبَةٌ',fish:'سَمَكَةٌ',car:'سَيَّارَةٌ',girl:'بِنْتٌ مُهَذَّبَةٌ',
  rabbit:'أَرْنَب',plane:'طَائِرَة',giraffe:'زَرَافَة',camel:'جَمَل',rose:'وَرْد',goat:'مَاعِز'
};
for(const group of [['train','bee','fruit','snake'],['sun','banana','horse','elephant']]){
  for(const id of group) task(0,'أين صورة هذه الكلمة؟',words[id],group,id,['find-'+id],
    {pictures:true,retry:['again',id],result:words[id],hint:'استمع إلى الكلمة وانظر إلى الصور'});
}
for(const [id,blank,answer,options] of [
  ['door','بَا…','ب','ب ت ن'],['sun','شَـ…ـسٌ','م','م س ن'],
  ['palm','…ـخْلَةٌ','ن','ف ن ت'],['house','بَيْـ…','ت','ب ت ي'],
  ['city','مَدِينَـ…','ـة'],['berry','تُو…','ت'],['room','حُجْرَ…','ة']
]){
  const hint=options?'ردّد الكلمة ببطء':id==='berry'?'تُسمَع تاءً عند الوقف':id==='city'?'تاء مربوطة تتّصل بالنون':'تاء مربوطة لا تتّصل بالرّاء';
  task(1,options?'ما الحرف الناقص؟':'اختر التاء المناسبة',blank,(options||'ت ة ـة').split(' '),answer,
    ['missing-'+id],{image:id,result:words[id],hint,retry:[options?'hintWord':'retry',id],reply:[id]});
}
for(const id of ['book','bag','girl','fish','car']){
  const girl=id==='girl', male=id==='book', answer=girl?'أَنْتِ':male?'هَذَا':'هَذِهِ';
  task(2,girl?'كيف نخاطب البنت؟':'اختر اسم الإشارة','… '+words[id],
    girl?['أَنْتَ','أَنْتِ']:['هَذَا','هَذِهِ'],answer,girl?['girl']:[id,'demo'],
    {image:id,result:answer+' '+words[id],reply:[id+'2'],retry:[girl?'hintGirl':male?'hintM':'hintF'],hint:girl?'للبنت نكسر التاء':male?'كتاب اسم مذكّر':'هذا الاسم مؤنّث'});
}
['rabbit','plane','giraffe','camel','sun','rose','goat'].forEach((id,i)=>{
  // الهمزة المكسورة في أول الكلمة تُكتب تحت الألف: إِ
  const initial=words[id][0], other='طزجشومأ'[i];
  task(3,'اختر أوّل حرف مع حركته','',[initial+'َ',(initial==='أ'?'إ':initial)+'ِ',initial+'ُ',other+'َ'],initial+'َ',[id,'first'],
    {image:id,result:words[id],hint:'اسمع الفتحة في أوّل الكلمة',retry:['listenFirst',id],reply:['fat'+(i+1),id]});
});
const letters=['م','ف','ش','ت','ج','ن'], sounds=['m','f','sh','t','j','n'];
const forms=l=>[l+'ـ','ـ'+l+'ـ','ـ'+l,l];
['بداية الكلمة','وسط الكلمة','آخر الكلمة متّصلًا','آخر الكلمة منفصلًا'].forEach((position,j)=>{
  letters.forEach((l,i)=>{
    const placement=['start','middle','end','alone'][j];
    task(4,'كيف نكتب الحرف في '+position+'؟',l,forms(l),forms(l)[j],[placement+'-'+sounds[i]],
      {hint:['يتّصل من اليسار','يتّصل من الجهتين','يتّصل من اليمين','لا يتّصل بأيّ حرف'][j],result:forms(l)[j]+' • '+position,retry:['hint-'+placement],practice:['traceLetter',sounds[i]]});
  });
});
for(const [id,word,parts,sound] of [
  ['school','مَدْرَسَةٌ','مَدْ رَ سَ ةٌ','mad'],['tiger','نَمْرٌ','نَمْ رٌ','nam'],
  ['sand','رَمْلٌ','رَمْ لٌ','ram'],['falcon','صَقْرٌ','صَقْ رٌ','saq'],
  ['truth','صَادِق','صَ ا دِ ق','maddA'],['catch','نَصِيدُ','نَ صِ ي دُ','maddI'],
  ['photo','صُورَة','صُ و رَ ة','maddU'],['fire','نَار','نَ ا ر','maddA']
]){
  const long=sound.startsWith('madd'), choices=parts.split(' '), answer=choices[long?choices.findIndex(c=>['ا','و','ي'].includes(c)):0];
  task(5,long?'أين حرف المدّ؟':'أين المقطع الساكن؟',word,choices,answer,['ask-'+id],
    {ordered:true,hint:long?'ابحث عن الألف أو الواو أو الياء':'ابحث عن السكون ْ مع الحرف الذي قبله',result:answer+' ← '+word,reply:[sound,id],retry:[long?'hintLong':'hintSukun',id]});
}
for(const [id,word,parts,voices,distractors] of [
  ['garden','بُسْتَانٌ',['بُسْ','تَا','نٌ'],['bus','ta','nun'],['بَسَاتِين','بُسْتَانِي']],
  ['doorNun','بَابٌ',['بَا','بٌ'],['ba','bun'],['بَابَة','بُوبٌ']]
]){
  task(6,'حلّل الكلمة بالترتيب',word,parts,parts,['split',id],{sequence:voices,retry:['hintParts',id],reply:[id],result:parts.join(' + '),hint:'ابدأ من يمين الكلمة وردّدها'});
  task(6,'ركّب المقاطع واختر الكلمة',parts.join(' + '),[word,...distractors],word,['join',...voices],
    {result:word,reply:[id],retry:['hintParts',...voices],hint:'اقرأ المقاطع متتابعةً'});
}
function trace(stage,text,id){
  task(stage,'تتبّع الخطّ بإصبعك أو بالفأرة',text,[],null,[stage===7?'write':'traceLetter',id],{trace:true,result:text,reply:[id]});
}
['أَنَا أُحِبُّ وَطَنِي','فُتِحَ','صَقْرٌ','حَسَبٌ','تَقِفُ'].forEach((w,i)=>trace(7,w,['country','opened','falcon','according','stand'][i]));
['صـ','ـف','ـسـ','ـقـ','ـتـ','ـحـ'].forEach((w,i)=>trace(8,w,['sad','f','s','q','t','h'][i]));
