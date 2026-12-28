// Run the same curriculum as the browser without creating a DOM.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {stations,words} = vm.runInNewContext(fs.readFileSync('lessons.js','utf8')+'\n;({stations,words})');
const audio = new Set(['welcome','name','go','guide','goal','next','next2','finish','certificate',
  'ok','great','right','excellent','write','valley']);
const images = new Set(['trophy','star','bear','rose','palm','sun']);
assert.deepEqual(Array.from(stations,s=>s.tasks.length),[8,7,5,7,24,8,4,5,6]);
for(const station of stations)for(const task of station.tasks){
  const {answer,choices,sequence,trace}=task;
  assert.ok(task.audio.length);
  if(!trace) assert.ok(task.retry?.length,task.text);
  for(const key of [...task.audio,...(task.retry||[]),...(task.practice||[]),...(task.reply||[]),...(sequence||[])]) audio.add(key);
  if(task.image) images.add(task.image);
  if(task.pictures)for(const key of choices){
    assert.ok(words[key]);images.add(key);audio.add(key);
  }
  if(trace){assert.ok(task.text);continue}
  assert.equal(new Set(choices).size,choices.length);
  if(sequence){
    assert.equal(sequence.length,answer.length);
    assert.equal(answer.join(''),task.text);
    assert.deepEqual([...choices].sort(),[...answer].sort());
  }else assert.ok(choices.includes(answer),task.text);
}
for(const name of audio)assert.ok(fs.statSync('assets/audio/'+name+'.mp3').size>500,name);
for (const file of fs.readdirSync('assets/audio')) assert.ok(audio.has(file.replace(/\.mp3$/,'')),file);
for(const name of images)assert.ok(fs.statSync('assets/img/'+name+'.svg').size>200,name);
console.log('74 activities,',audio.size-1,'voice clips, one ambient loop and',images.size,'illustrations checked.');
