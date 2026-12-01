import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createStreetBrain} from '../assets/panda-street-shared-brain-v1.mjs';
import {streetFacePlacement,streetMouthOpenness,createStreetFaceRig} from '../assets/panda-street-face-rig-v1.mjs';
const source=fs.readFileSync(new URL('../panda-street-ai-preview.html',import.meta.url),'utf8');
const brainSource=fs.readFileSync(new URL('../assets/panda-street-shared-brain-v1.mjs',import.meta.url),'utf8');
const swSource=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');
function storage(){
 const store=new Map();
 return {getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
}

test('the approved Panda Street character artwork and proportional render still exist',()=>{
 assert.match(source,/data:image\/png;base64,/);
 assert.match(source,/const W=693,H=1444/);
 assert.match(source,/s=width\/W/);
 assert.match(source,/Uniform scaling ONLY/);
 assert.match(source,/paintScene\(canvas,src/);
 assert.match(source,/c\.drawImage\(image/);
 assert.match(source,/themeButton\.onclick=async/);
 assert.match(source,/id="art"/);
});
test('the existing layout buttons are still present and connected',()=>{
 for(const id of ['short','nonstop','history','topics','book','send','mic','profile','live-panda','live-learner']){
  assert.match(source,new RegExp('id="'+id+'"'),id+' absent');
 }
 assert.match(source,/el\('profile'\)\.onclick=\(\)=>location\.assign\('\.\/panda-shared-profile-settings\.html'\)/);
 assert.match(source,/streetBrainPromise=import\('\.\/assets\/panda-street-shared-brain-v1\.mjs/);
});
test('microphone requires an explicit disclosure and never claims tone grading',()=>{
 assert.match(source,/let streetRecognition=null,streetMicConsent=false/);
 assert.match(source,/браузер Chrome/);
 assert.match(source,/может отправлять звук своей службе распознавания/);
 assert.match(source,/function stopStreetRecognition\(/);
 assert.match(source,/if\(streetRecognition\)\{stopStreetRecognition\(true\);return\}/);
 assert.match(source,/rec\.lang='zh-CN'/);
 assert.match(source,/if\(e\.results\[i\]\.isFinal\)/);
 assert.match(source,/не является проверкой тонов/);
 assert.doesNotMatch(source,/speechSynthesis|SpeechSynthesisUtterance/);
});
test('male approved Luvvoice only, and no invented audio for missing phrase',()=>{
 assert.match(source,/MALE_VOICE='\.\/assets\/panda-street-lesson1-luvvoice\.m4a'/);
 assert.match(source,/if\(!cue\)\{/);
 assert.match(source,/lookupApprovedStreetMaleMp3\(text\)/);
 assert.match(source,/Фраза показана текстом · мужская запись для неё пока не загружена/);
 assert.doesNotMatch(source,/new Audio\(['"].*xiaoxiao/i);
});
test('the Street brain responds to natural everyday Chinese and uses common HSK code',()=>{
 const brain=createStreetBrain({storage:storage()});
 assert.equal(brain.start('nonstop').zh,'哈喽！最近怎么样？');
 const res=brain.answer('还行吧',{mode:'nonstop'});
 assert.equal(res.kind,'answer');
 assert.equal(res.panda.zh,'挺好的！');
 assert.equal(brain.nextQuestion()?.zh,'你呢？');
 assert.match(brainSource,/from '\.\/panda-live-dialogue-v272\.mjs/);
 assert.match(brainSource,/from '\.\/panda-cross-character-memory-v1\.mjs/);
});


test('Android keyboard changes only viewport height, never scales Panda Street artwork',()=>{
 assert.match(source,/height:var\(--street-stage-h,100dvh\)/);
 assert.match(source,/calc\(var\(--street-stage-h,100dvh\) \* 393 \/ 852\)/);
 assert.match(source,/if\(Math\.abs\(width-streetViewportWidth\)>4\)/);
 assert.match(source,/keepStreetStageSize\(\);paint\(\)/);
});

test('video 38791: 我有点忙 is a valid conversational turn, not an empty explanation',()=>{
 for(const [typed,pinyin] of [
  ['我有点忙','Wǒ yǒudiǎn máng.'],
  ['我有点忙。','Wǒ yǒudiǎn máng.'],
  ['我很忙','Wǒ hěn máng.'],
  ['我现在有点忙','Wǒ xiànzài yǒudiǎn máng.']
 ]){
  const brain=createStreetBrain({storage:storage()});
  brain.start('nonstop');
  const answer=brain.answer(typed,{mode:'nonstop'});
  assert.equal(answer.kind,'answer',typed);
  assert.equal(answer.learner.zh,typed,typed);
  assert.equal(answer.learner.py,pinyin,typed);
  assert.equal(answer.panda.zh,'好，那你先忙吧！',typed);
  assert.equal(answer.panda.py,'Hǎo, nà nǐ xiān máng ba!',typed);
  assert.equal(answer.nextQuestion,null,typed);
 }
 assert.match(source,/closePopup\(\);if\(result\.message\)tip\(result\.message\);speak\(panda\.zh,result\.expression\|\|'neutral'\)/);
});

test('face rig uses the existing approved photo and follows uniform canvas crop',()=>{
 assert.match(source,/import\('\.\/assets\/panda-street-face-rig-v1\.mjs\?v=3'\)/);
 assert.match(source,/streetFaceRig\?\.resize\(\{width,height,scale:s,left:stageX,cutSky:removedSky\}\)/);
 assert.match(source,/streetFaceRig\?\.setState\('listening'\)/);
 assert.match(source,/streetFaceRig\?\.setState\('talking'\)/);
 assert.match(source,/streetFaceRig\?\.talk\(/);
 assert.deepEqual(streetFacePlacement({scale:.5,left:12,cutSky:30},318,609),{x:171,y:289.5});
 assert.equal(streetMouthOpenness(0),0);
 assert.ok(streetMouthOpenness(.9,20)>.4);
 assert.ok(streetMouthOpenness(9,0)<=1);
});
test('Street service worker preloads the once-missing memory and motion module files',()=>{
 for(const required of [
  'panda-cross-character-memory-v1.mjs',
  'panda-street-face-rig-v1.mjs?v=3',
  'panda-street-shared-brain-v1.mjs?v=3'
 ])assert(swSource.includes(required),'Not available offline: '+required);
 const cacheVersion=Number(swSource.match(/const CACHE='chinese-coach-pwa-v(\d+)-/)?.[1]);
 assert(cacheVersion>=543,'Panda Street cache must not roll back below v543');
});

test('broken module import cannot block Panda Street chat or silent mouth reactions',()=>{
 assert.match(source,/function createStreetOfflineBrain\(\)/);
 assert.match(source,/streetBrainPromise=import\('\.\/assets\/panda-street-shared-brain-v1\.mjs\?v=\d+'\)/);
 assert.match(source,/stage\.dataset\.brainState='fallback'/);
 assert.match(source,/createStreetOfflineBrain\(\)\.answer\(zh\)/);
 assert.match(source,/streetFaceRig\?\.acknowledge\?\.\(\)/);
 assert.doesNotMatch(source,/Модуль Panda AI недоступен\. Проверь подключение\./);
 assert.doesNotMatch(source,/speechSynthesis|SpeechSynthesisUtterance/);
});

test('face rig is a transparent, noninteractive animation layer and can be stopped',()=>{
 const calls=[];
 const ctx={
  setTransform:()=>calls.push('transform'),clearRect:()=>calls.push('clear'),
  translate:()=>calls.push('translate'),scale:()=>calls.push('scale'),
  save:()=>{},restore:()=>{},beginPath:()=>{},ellipse:()=>calls.push('ellipse'),
  fill:()=>calls.push('fill'),
  createRadialGradient:()=>({addColorStop:()=>{}})
 };
 const attrs={};
 const canvas={style:{},getContext:()=>ctx,setAttribute:(k,v)=>{attrs[k]=v},remove:()=>calls.push('remove'),width:0,height:0};
 const doc={createElement:()=>canvas,hidden:false};
 const stage={ownerDocument:doc,appendChild:()=>calls.push('append'),clientWidth:693,clientHeight:1444};
 const rig=createStreetFaceRig({stage,source:{naturalWidth:693}});
 assert.equal(canvas.style.pointerEvents,'none');
 assert.equal(canvas.style.zIndex,'1');
 rig.resize({width:693,height:1444,scale:1,left:0,cutSky:0});
 assert.equal(canvas.style.left,'206px','Motion layer must align to approved Panda face');
 assert.equal(canvas.style.top,'406px','Do not animate below the jaw');
 assert.equal(canvas.style.width,'264px');
 assert.equal(canvas.style.height,'190px');
 assert(canvas.width<stage.clientWidth,'Use small face canvas, not expensive full screen');
 rig.setState('talking');rig.talk(.7);
 assert.equal(rig.getState(),'talking');
 assert.ok(calls.includes('ellipse'));
 rig.setState('listening');
 assert.equal(rig.getState(),'listening');
 rig.setState('idle');
 rig.acknowledge();
 assert.equal(attrs['data-motion-state'],'reaction','Text-only answers must trigger visible reaction');
 assert.ok(calls.filter(x=>x==='ellipse').length>=3,'Visible mouth and sunglass motions must render');
 rig.destroy();
 assert.ok(calls.includes('remove'));
});

test('face motion is opt-in to actual voice, not a body or image deformation',()=>{
 assert.match(source,/streetFaceRig\?\.acknowledge\?\.\(\)/);
 assert.match(source,/streetFaceRig\?\.setState\('talking'\)/);
 assert.match(source,/paintScene\(canvas,src/);
 assert.doesNotMatch(source,/speechSynthesis|SpeechSynthesisUtterance/);
});


test('Street opt-in shared conversation preserves male boundary and reviewed text-only context',()=>{
 const male=q=>q==='没关系，我们慢慢来。'?{src:'./assets/panda-street-voice-v20261125/27.mp3'}:null;
 const brain=createStreetBrain({storage:storage(),unified:true,lookupMale:male});brain.start('nonstop');
 let a=brain.answer('我觉得中文很难');assert.equal(a.panda.zh,'你想练习什么？');assert.equal(a.voiceStatus,'text-only');assert.equal(a.toneVerified,false);
 a=brain.answer('我想练习声调');assert.equal(a.panda.zh,'没关系，我们慢慢来。');assert.equal(a.voiceStatus,'registered-exact');assert.equal(a.nextQuestion,null);
 a=brain.answer('我打算坐飞机');assert.equal(a.panda.zh,'祝你旅途愉快！');assert.equal(a.voiceStatus,'text-only');
 assert.match(source,/lookupMale:text=>globalThis\.PandaStreetVoiceV20261125\?\.lookup\(text,'male'\)/);
});

test('Street uncertain speech does not advance adaptive practice or write memory',()=>{
 const s=storage(),brain=createStreetBrain({storage:s,unified:true});brain.start('nonstop');
 const x=brain.answer('我们练习对话吧');assert.equal(x.panda.zh,'你喜欢学中文吗？');
 const uncertain=brain.answer('喜欢',{fromSpeech:true,confidence:.6});
 assert.equal(uncertain.kind,'uncertain');assert.equal(uncertain.toneVerified,false);
 assert.equal(brain.answer('喜欢').panda.zh,'你每天学中文吗？');
 assert.match(source,/respond\(transcript,\{fromSpeech:true,confidence\}\)/);
 assert.match(source,/confidence<\.85/);
});


test('Street voice recovery preserves text and permits a fresh attempt after a provider failure',async()=>{
 const vm=await import('node:vm');
 const start=source.indexOf('let streetRecognition=null,streetMicConsent=false');
 const end=source.indexOf('function phrase(i)',start);
 assert.ok(start>=0&&end>start);
 let recognizers=[],responses=[],timers=new Map(),seq=0;
 const nodes={entry:{value:''},title:{},mic:{style:{},setAttribute(){}}};
 const messages=[];
 class SR{
  constructor(){recognizers.push(this)}
  start(){this.onstart?.()}
  abort(){this.aborted=true}
 }
 const ctx=vm.createContext({window:{SpeechRecognition:SR,isSecureContext:true},navigator:{userAgent:'Android Chrome'},location:{host:'example.test',pathname:'/street',search:''},document:{createElement:()=>({setAttribute(){}})},body:{prepend:n=>messages.push(n.textContent),append(){}},el:id=>nodes[id],composition:()=>{},tip:()=>{},playing:null,voiceToken:0,streetFaceRig:null,responseSeq:0,respond:(...args)=>responses.push(args),setTimeout:fn=>{timers.set(++seq,fn);return seq},clearTimeout:id=>timers.delete(id)});
 vm.runInContext(source.slice(start,end),ctx);
 vm.runInContext('streetMicConsent=true;startStreetRecognition()',ctx);
 recognizers[0].onerror({error:'network'});
 assert.ok(recognizers[0].aborted);
 assert.match(messages.at(-1),/Служба распознавания Chrome недоступна/);
 assert.equal(timers.size,0);
 vm.runInContext('startStreetRecognition()',ctx);
 assert.equal(recognizers.length,2);
 const results=[[{transcript:'你好',confidence:.96}]];results[0].isFinal=true;
 recognizers[1].onresult({resultIndex:0,results});
 assert.equal(responses[0][0],'你好');
 assert.equal(responses[0][1].fromSpeech,true);
 assert.equal(timers.size,0);
 vm.runInContext("streetVoiceRecovery('uncertain','非常好')",ctx);
 assert.equal(nodes.entry.value,'非常好');
 vm.runInContext('startStreetRecognition()',ctx);
 const watchdog=[...timers.values()][0];watchdog();
 assert.match(messages.at(-1),/не вернуло результат/);
 assert.ok(recognizers[2].aborted);
 assert.equal(timers.size,0);
});
test('Street keeps approved UI and clips only the bottom control reflection',()=>{
 assert.match(source,/#send,\.street-live-v12 #mic\{clip-path:ellipse/);
 assert.match(source,/speak\(streetVisiblePanda\?\.zh\|\|activeCues\[current\]\.zh\)/);
 assert.match(source,/if\(playing&&!playing\.paused&&!playing\.ended\)\{setTimeout\(askNext,400\);return\}/);
});


test('audit actual Street replies and exact male recording coverage for everyday conversation',async()=>{
 const vm=await import('node:vm');
 const registry={};
 const env=vm.createContext(registry);
 vm.runInContext(fs.readFileSync(new URL('../assets/panda-street-voice-v20261125.js',import.meta.url),'utf8'),env);
 const lookupMale=q=>registry.PandaStreetVoiceV20261125.lookup(q,'male');
 const samples=['你好','非常好','我今天很累','你叫什么名字','你喜欢做什么','我没听懂','请说慢一点','我想去中国','你还记得我吗','我们昨天聊了什么','我有点忙','谢谢','我想练习声调','我想学中文','我今天很开心','我不开心','我想吃饭','我喜欢跑步','你是老师吗','我打算坐飞机'];
 const report=[];
 for(const raw of samples){
  const brain=createStreetBrain({storage:storage(),unified:true,lookupMale});
  brain.start('nonstop');
  const r=brain.answer(raw,{mode:'nonstop'});
  const reply=r?.panda?.zh||null;
  report.push({input:raw,kind:r?.kind||'none',reply,maleAudio:reply?Boolean(lookupMale(reply)):false});
 }
 console.log('STREET_REPLY_AUDIT '+JSON.stringify(report));
 assert.equal(report.length,samples.length);
 assert.ok(report.some(r=>r.maleAudio),'At least one actual exact male reply must be available');
 assert.ok(report.some(r=>r.reply),'Conversation should return reviewed replies');
});


test('Panda Brain integration clarifies an ambiguous standalone time, without grading tones or writing memory',()=>{
 for(const unified of [false,true]){
  const store=storage(),brain=createStreetBrain({storage:store,unified});
  brain.start('nonstop');
  const answer=brain.answer('8点');
  assert.equal(answer.kind,'question');
  assert.equal(answer.panda.zh,'八点做什么？');
  assert.equal(answer.toneVerified,false);
  assert.equal(answer.nextQuestion,null);
  assert.equal(brain.answer('7点',{fromSpeech:true,confidence:.3}).kind,'uncertain');
 }
});
test('Street reuses reviewed ordinary Panda natural reply handlers',()=>{
 const brain=createStreetBrain({storage:storage()});
 brain.start('nonstop');
 const reply=brain.answer('你现在在做什么？');
 assert.equal(reply.kind,'answer');
 assert.equal(reply.panda.zh,'我在和你聊天。');
 assert.equal(reply.toneVerified,false);
 const fragment=brain.answer('睡觉');
 assert.equal(fragment.panda.zh,'你晚上几点睡觉？');
 assert.equal(fragment.toneVerified,false);
});


test('Street clock clarification retains time, asks day part and accepts valid short reply',()=>{
 for(const unified of [false,true]){
  const store=storage(),brain=createStreetBrain({storage:store,unified});
  brain.start('nonstop');
  assert.equal(brain.answer('8点').panda.zh,'八点做什么？');
  assert.equal(brain.answer('睡觉',{fromSpeech:true,confidence:.3}).kind,'uncertain');
  const x=brain.answer('睡觉');
  assert.equal(x.panda.zh,'你八点睡觉。是早上还是晚上？');
  assert.equal(x.toneVerified,false);
  const y=brain.answer('晚上');
  assert.match(y.panda.zh,/你晚上八点睡觉。/);
  assert.equal(y.toneVerified,false);
  brain.start('nonstop');
  assert.equal(brain.answer('21点半').panda.zh,'二十一点半做什么？');
  assert.match(brain.answer('工作').panda.zh,/你二十一点半工作。/);
  brain.start('nonstop');
  assert.equal(brain.answer('7点15分').panda.zh,'七点十五分做什么？');
  assert.match(brain.answer('吃饭').panda.zh,/你七点十五分吃饭。/);
  brain.start('nonstop');brain.answer('8点');
  brain.setPrompt({zh:'你喜欢做什么？'});
  assert.doesNotMatch(brain.answer('睡觉').panda?.zh||'',/八点睡觉/);
  brain.start('nonstop');
  assert.notEqual(brain.answer('99点').panda?.zh,'九十九点做什么？');
 }
});
