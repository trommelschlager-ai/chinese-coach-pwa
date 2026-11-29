import test from 'node:test';
import assert from 'node:assert/strict';
import {createSemanticPilot} from '../assets/panda-unified-pilot-adapter-v1.mjs';
const make=(opts={})=>createSemanticPilot({enabled:true,livingConversation:true,...opts});
const observe=(p,hanzi)=>p.observePanda({hanzi});
const answer=(p,raw='非常好',opts={})=>p.plan(raw,{mode:'free-chat',...opts});
test('same evaluation gets different contextually appropriate responses',()=>{
 for(const [q,pattern] of [['你今天怎么样？',/开心|今天/],['你昨晚睡得怎么样？',/睡|起床/],['你觉得今天的课怎么样？',/学/],['你工作怎么样？',/工作|今天/],['这道菜怎么样？',/吃/]]){
  const p=make();observe(p,q);const x=answer(p);assert.equal(x.kind,'living-reaction');assert.match(x.line.hanzi,pattern);assert.equal(x.spoken.pinyin,'Fēicháng hǎo.');assert.equal(x.toneVerified,false);
 }
});
test('repeated evaluations rotate actually displayed replies',()=>{
 const p=make();const seen=new Set();
 for(let i=0;i<3;i++){observe(p,'哈喽！最近怎么样？');const x=answer(p);assert(!seen.has(x.line.hanzi));seen.add(x.line.hanzi);p.observePanda(x.line);}
 assert.equal(seen.size,3);
});
test('negative and neutral evaluations are not praised',()=>{
 for(const q of ['你今天怎么样？','你昨晚睡得怎么样？','你觉得今天的课怎么样？']){
  const p=make();observe(p,q);const x=answer(p,'不太好');assert.equal(x.kind,'living-reaction');assert.doesNotMatch(x.line.hanzi,/太好了|真不错/);
 }
});
test('exact audio only, missing audio stays text-only',()=>{
 const p=make({lookupExact:q=>q==='太好了！为什么这么开心？'?{src:'approved.mp3'}:null});
 observe(p,'你好吗？');const x=answer(p);assert.equal(x.voiceStatus,'registered-exact');assert.equal(x.audio.src,'approved.mp3');
 p.observePanda(x.line);observe(p,'你好吗？');const y=answer(p);assert.equal(y.voiceStatus,'text-only');assert.equal(y.audio,null);
});
test('explicit tiredness and happiness work without a prior question',()=>{
 for(const [raw,pattern] of [['我今天很累',/休息|忙/],['我今天很开心',/开心|今天/],['我不开心',/怎么了|慢慢来/]]){
  const x=answer(make(),raw);assert.equal(x.kind,'living-reaction');assert.match(x.line.hanzi,pattern);assert.equal(x.toneVerified,false);
 }
});
test('ambiguous stale, unrelated, low-confidence, disabled and graded turns never use living route',()=>{
 for(const q of [null,'你几岁？','你有哥哥吗？','你喜欢跑步吗？']){
  const p=make();if(q)observe(p,q);assert.notEqual(answer(p)?.kind,'living-reaction');
 }
 const p=make();observe(p,'你好吗？');assert.notEqual(answer(p,'非常好',{confidence:.6})?.kind,'living-reaction');
 observe(p,'你好吗？');assert.equal(answer(p,'非常好',{mode:'graded'}),null);
 observe(p,'你好吗？');p.reset();assert.notEqual(answer(p)?.kind,'living-reaction');
 const disabled=make({livingConversation:false});observe(disabled,'你好吗？');assert.notEqual(answer(disabled)?.kind,'living-reaction');
});

test('priority probe does not consume unrelated turns and handles explicit self reports',()=>{
 const p=make();observe(p,'你好吗？');const before=p.snapshot();assert.equal(p.planLiving('我想学中文',{mode:'free-chat'}),null);assert.deepEqual(p.snapshot(),before);
 const x=p.planLiving('非常好',{mode:'free-chat'});assert.equal(x.kind,'living-reaction');assert.equal(p.snapshot().lastSpeaker,'learner');
 const y=make().planLiving('我非常好',{mode:'free-chat'});assert.equal(y.kind,'living-reaction');
});

test('morning chain maintains six linked learner turns, exact facts and no tone claims',()=>{
 const p=make();observe(p,'你昨晚睡得怎么样？');
 const exchanges=[['非常好',/睡了几个小时/],['我睡了八个小时',/几点起床/],['七点',/吃早饭/],['吃了',/吃了什么/],['鸡蛋',/喝咖啡/],['没喝',/接下来/],['我想休息',/休息一下/]];
 for(const [raw,want] of exchanges){const x=answer(p,raw);assert.equal(x?.kind,'living-reaction',raw);assert.match(x.line.hanzi,want);assert.equal(x.toneVerified,false);p.observePanda(x.line);}
 assert.deepEqual(p.morningSnapshot(),{hours:8,wake:7,breakfast:true,food:'鸡蛋',drink:false,next:'休息'});
});
test('negative breakfast skips food question and respects learner refusal',()=>{
 const p=make();observe(p,'你昨晚睡得怎么样？');for(const raw of ['非常好','八个小时','七点']){const x=answer(p,raw);p.observePanda(x.line);}
 const x=answer(p,'没吃');assert.match(x.line.hanzi,/喝咖啡/);p.observePanda(x.line);assert.equal(p.morningSnapshot().breakfast,false);assert.equal(p.morningSnapshot().food,undefined);
 const refusal=answer(p,'我不想说');assert.match(refusal.line.hanzi,/别的/);assert.equal(p.morningSnapshot(),null);
});
test('reset, unrelated line or unrelated answer cannot preserve stale morning chain',()=>{
 for(const action of ['reset','line','answer','low-confidence','graded']){
  const p=make();observe(p,'你昨晚睡得怎么样？');const x=answer(p);p.observePanda(x.line);
  if(action==='reset')p.reset();
  else if(action==='line')observe(p,'你几岁？');
  else if(action==='answer')answer(p,'火星');
  else if(action==='low-confidence')answer(p,'八个小时',{confidence:.6});
  else answer(p,'八个小时',{mode:'graded'});
  assert.equal(p.morningSnapshot(),null,action);assert.notEqual(answer(p,'八个小时')?.kind,'living-reaction',action);
 }
});

function morningSend(p,raw){
 const x=answer(p,raw);assert(x,raw);p.observePanda(x.line);return x;
}
test('explicit morning opener and fact-only story with negative coffee',()=>{
 const p=make();for(const raw of ['聊聊我的早上吧','八个小时','七点','吃了','鸡蛋','没喝','我想休息'])morningSend(p,raw);
 const x=morningSend(p,'说说我的一天');assert.equal(x.kind,'living-summary');
 assert.equal(x.line.hanzi,'你睡了八个小时。你七点起床。你早饭吃了鸡蛋。你今天没喝咖啡。接下来你想休息。');
 assert.match(x.line.pinyin,/méi hē kāfēi/);assert.match(x.line.ru,/не пил/);assert.equal(x.voiceStatus,'text-only');assert.equal(x.toneVerified,false);
});
test('partial story omits unanswered slots, negative breakfast and refusal are respected',()=>{
 const p=make();for(const raw of ['聊聊我的早上吧','八个小时','七点','没吃'])morningSend(p,raw);
 const x=morningSend(p,'请说说我的一天');assert.match(x.line.hanzi,/没吃早饭/);assert.doesNotMatch(x.line.hanzi,/鸡蛋|咖啡|休息/);
 const q=make();morningSend(q,'聊聊我的早上吧');morningSend(q,'八个小时');morningSend(q,'我不想说');assert.match(morningSend(q,'说说我的一天').line.hanzi,/还不知道/);
});
test('summary cannot leak across reset or unrelated turn; empty summary invents nothing',()=>{
 for(const mode of ['reset','unrelated','empty']){
  const p=make();if(mode!=='empty'){morningSend(p,'聊聊我的早上吧');morningSend(p,'八个小时');if(mode==='reset')p.reset();else observe(p,'你几岁？');}
  const x=morningSend(p,'说说我的一天');assert.match(x.line.hanzi,/还不知道/);assert.doesNotMatch(x.line.hanzi,/八个小时/);
 }
});

import {setSharedPandaMemoryEnabled,readSharedPandaProfile,saveSharedPandaProfile,clearSharedPandaProfile} from '../assets/panda-cross-character-memory-v1.mjs';
function preferenceStorage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};}
test('opt-in shared preference survives new character and can be recalled and corrected',()=>{
 const storage=preferenceStorage();setSharedPandaMemoryEnabled(storage,true);
 const p=make({storage});assert.equal(morningSend(p,'我喜欢跑步').kind,'living-memory');assert.equal(morningSend(p,'我想练习声调').kind,'living-memory');
 const q=make({storage});assert.match(morningSend(q,'你还记得我的爱好吗').line.hanzi,/喜欢跑步/);
 assert.match(morningSend(q,'你记得我想练习什么吗').line.hanzi,/练习声调/);
 morningSend(q,'我不喜欢跑步了');assert.equal(readSharedPandaProfile(storage).hobby,undefined);
 assert.match(morningSend(make({storage}),'你还记得我的爱好吗').line.hanzi,/还不知道/);
 setSharedPandaMemoryEnabled(storage,false);assert.match(morningSend(make({storage}),'你记得我想练习什么吗').line.hanzi,/还不知道/);
});
test('memory disabled, uncertain speech or unverified Street speech does not persist preferences',()=>{
 const storage=preferenceStorage();const p=make({storage});answer(p,'我喜欢跑步');assert.equal(readSharedPandaProfile(storage).hobby,undefined);
 setSharedPandaMemoryEnabled(storage,true);answer(p,'我喜欢跑步',{confidence:.6});answer(p,'我想练习声调',{allowMemoryWrite:false});
 assert.equal(readSharedPandaProfile(storage).hobby,undefined);assert.equal(readSharedPandaProfile(storage).studyFocus,undefined);
 for(const raw of ['我今天很累','我想休息','我今天很开心'])answer(p,raw);
 assert.deepEqual(readSharedPandaProfile(storage),{family:{},siblingAges:{}});
});

test('adaptive exercise progresses after two understood answers and accepts negative daily answer',()=>{
 const p=make();let x=morningSend(p,'我们练习对话吧');assert.equal(x.kind,'living-adaptive');assert.equal(x.semantic.level,'basic');
 x=morningSend(p,'喜欢');assert.match(x.line.hanzi,/每天/);
 x=morningSend(p,'不是');assert.equal(x.semantic.level,'extended');assert.match(x.line.hanzi,/为什么/);
 x=morningSend(p,'因为我想去中国');assert.match(x.line.hanzi,/练习什么/);
 x=morningSend(p,'声调');assert.equal(x.semantic.slot,'end');assert.equal(p.adaptiveSnapshot(),null);assert.equal(x.toneVerified,false);
});
test('adaptive explicit help lowers complexity, negative preference avoids assumed motivation',()=>{
 const p=make();for(const raw of ['我们练习对话吧','喜欢','每天'])morningSend(p,raw);
 const x=morningSend(p,'太难了');assert.equal(x.semantic.level,'basic');assert.equal(x.semantic.help,true);assert.match(x.line.hanzi,/练习什么/);
 const q=make();morningSend(q,'我们练习对话吧');assert.match(morningSend(q,'不喜欢').line.hanzi,/练习什么/);
 const stop=morningSend(q,'我不想练习了');assert.equal(stop.semantic.slot,'stop');assert.equal(q.adaptiveSnapshot(),null);
});
test('adaptive practice stays opt-in, not graded, and uncertainty does not increase difficulty',()=>{
 const p=make();assert.notEqual(answer(p,'喜欢')?.kind,'living-adaptive');
 assert.equal(answer(p,'我们练习对话吧',{mode:'graded'}),null);
 morningSend(p,'我们练习对话吧');assert.notEqual(answer(p,'喜欢',{confidence:.7})?.kind,'living-adaptive');assert.equal(p.adaptiveSnapshot(),null);
 morningSend(p,'我们练习对话吧');p.reset();assert.equal(p.adaptiveSnapshot(),null);
});

test('emotional cue is based on understood semantic reaction, not pronunciation or grade',()=>{
 for(const [raw,want] of [['我今天很开心','positive'],['我今天很累','supportive'],['我不开心','supportive'],['非常好','positive'],['还好','neutral']]){
  const p=make();observe(p,'你好吗？');const x=answer(p,raw);assert.equal(x.expression,want,raw);assert.equal(x.toneVerified,false);
 }
 const p=make();for(const raw of ['我们练习对话吧','喜欢','每天'])morningSend(p,raw);
 assert.equal(morningSend(p,'太难了').expression,'supportive');
 assert.notEqual(answer(p,'我今天很开心',{confidence:.6})?.expression,'positive');
 assert.equal(answer(p,'我今天很开心',{mode:'graded'}),null);
});

test('adaptive daily replies accept natural negative forms, not malformed/prototype keys',()=>{
 for(const raw of ['不是每天','不是每天都学','有时候学']){
  const p=make();morningSend(p,'我们练习对话吧');morningSend(p,'喜欢');
  assert.match(morningSend(p,raw).line.hanzi,/为什么/);
 }
 for(const raw of ['不每天','constructor','__proto__']){
  const p=make();morningSend(p,'我们练习对话吧');morningSend(p,'喜欢');
  assert.notEqual(answer(p,raw)?.kind,'living-adaptive');
 }
});

test('personal summary uses only explicitly stored hobby and practice preference',()=>{
 const storage=preferenceStorage();setSharedPandaMemoryEnabled(storage,true);
 const p=make({storage});morningSend(p,'我喜欢看电影');morningSend(p,'我想练习口语');
 const q=make({storage});
 let x=morningSend(q,'说说我吧');
 assert.equal(x.line.hanzi,'你喜欢看电影。你想练习口语。');
 assert.equal(x.voiceStatus,'text-only');assert.equal(x.toneVerified,false);
 morningSend(q,'我不喜欢看电影了');
 x=morningSend(make({storage}),'你能介绍一下我吗');
 assert.equal(x.line.hanzi,'你想练习口语。');
 setSharedPandaMemoryEnabled(storage,false);
 assert.equal(morningSend(make({storage}),'说说我吧').line.hanzi,'我还不知道。');
});
test('movie intention alone or low confidence is not a lasting hobby',()=>{
 const storage=preferenceStorage();setSharedPandaMemoryEnabled(storage,true);
 const p=make({storage});answer(p,'我想看电影');answer(p,'我喜欢看电影',{confidence:.6});
 assert.equal(readSharedPandaProfile(storage).hobby,undefined);
 observe(p,'你有什么爱好？');morningSend(p,'看电影');
 assert.equal(readSharedPandaProfile(storage).hobby,'看电影');
});

test('memory v2 summarizes confirmed reviewed fields, negatives and nothing unknown',()=>{
 const storage=preferenceStorage();setSharedPandaMemoryEnabled(storage,true);
 saveSharedPandaProfile(storage,{name:'安东',city:'北京',profession:'医生',family:{哥哥:true,妹妹:false}});
 const p=make({storage});let x=morningSend(p,'说说我吧');
 assert.equal(x.line.hanzi,'你叫安东。你住在北京。你是医生。你有哥哥。你没有妹妹。');
 assert.match(x.line.pinyin,/Āndōng.*Běijīng.*yīshēng.*méiyǒu mèimei/);
 assert.equal(x.voiceStatus,'text-only');assert.equal(x.audio,null);assert.equal(x.toneVerified,false);
 saveSharedPandaProfile(storage,{city:'上海',family:{哥哥:false}});
 x=morningSend(make({storage}),'说说我吧');
 assert.match(x.line.hanzi,/上海.*没有哥哥/);assert.doesNotMatch(x.line.hanzi,/北京|你有哥哥/);
 clearSharedPandaProfile(storage);assert.equal(morningSend(make({storage}),'说说我吧').line.hanzi,'我还不知道。');
});
test('memory v2 contextual short answer, replacement and deletion across characters',()=>{
 const storage=preferenceStorage();setSharedPandaMemoryEnabled(storage,true);
 const p=make({storage});
 answer(p,'游泳');assert.equal(readSharedPandaProfile(storage).hobby,undefined);
 observe(p,'你的爱好是什么？');morningSend(p,'游泳');
 assert.equal(readSharedPandaProfile(storage).hobby,'游泳');
 observe(p,'你最想练习什么？');morningSend(p,'语法');
 assert.equal(readSharedPandaProfile(storage).studyFocus,'语法');
 const stale=readSharedPandaProfile(storage);
 const q=make({storage});morningSend(q,'我想练习口语');
 assert.equal(readSharedPandaProfile(storage).studyFocus,'口语');
 answer(q,'我不想练习口语了',{confidence:.6});assert.equal(readSharedPandaProfile(storage).studyFocus,'口语');
 morningSend(q,'我不想练习口语了');
 saveSharedPandaProfile(storage,stale);
 assert.equal(readSharedPandaProfile(storage).studyFocus,undefined);
 assert.match(morningSend(make({storage}),'你记得我想练习什么吗').line.hanzi,/还不知道/);
});
test('memory v2 focused review is optional, respects mode and never asserts tone verification',()=>{
 const storage=preferenceStorage();setSharedPandaMemoryEnabled(storage,true);
 const p=make({storage});morningSend(p,'我想练习声调');
 const x=morningSend(p,'我们复习吧');
 assert.equal(x.line.hanzi,'你想练习第几声？');assert.equal(x.toneVerified,false);assert.equal(x.voiceStatus,'text-only');
 assert.equal(answer(p,'我们复习吧',{mode:'graded'}),null);
 morningSend(p,'我想练习语法');assert.match(morningSend(p,'我们复习吧').line.hanzi,/因为/);
 setSharedPandaMemoryEnabled(storage,false);assert.notEqual(answer(p,'我们复习吧')?.kind,'living-memory');
});

test('full-answer time coach waits for repetition with the action from the actual question',()=>{
 for(const [question,model] of [['你几点起床？','我八点起床'],['你晚上几点睡觉？','我八点睡觉'],['你几点去上班？','我八点去上班'],['你几点吃早饭？','我八点吃早饭']]){
  const p=make({fullAnswerCoach:true});observe(p,question);
  let x=morningSend(p,'8点');assert.equal(x.kind,'living-full-answer');assert.equal(x.semantic.slot,'repeat');
  assert.match(x.line.hanzi,new RegExp(model));assert.equal(x.toneVerified,false);assert.equal(x.voiceStatus,'text-only');
  x=morningSend(p,'八点');assert.equal(x.semantic.slot,'repeat');
  x=morningSend(p,model);assert.equal(x.semantic.slot,'complete');assert.equal(x.toneVerified,false);
 }
});
test('full-answer coaching never guesses an unrelated clock fragment or changes graded mode',()=>{
 for(const question of ['你好吗？','你几岁？','你有什么爱好？']){
  const p=make({fullAnswerCoach:true});observe(p,question);assert.notEqual(answer(p,'8点')?.kind,'living-full-answer');
 }
 const p=make({fullAnswerCoach:true});observe(p,'你几点起床？');
 assert.equal(answer(p,'8点',{mode:'graded'}),null);
 observe(p,'你几点起床？');assert.notEqual(answer(p,'8点',{confidence:.6})?.kind,'living-full-answer');
 observe(p,'你几点起床？');morningSend(p,'8点');assert.equal(morningSend(p,'跳过').semantic.slot,'skip');
 observe(p,'你几点起床？');morningSend(p,'8点');p.reset();assert.notEqual(answer(p,'我八点起床')?.kind,'living-full-answer');
});

test('ambiguous time asks for action before offering a complete sentence',()=>{
 for(const [action,full] of [['吃饭','我八点吃饭'],['睡觉','我八点睡觉'],['工作','我八点工作']]){
  const p=make({fullAnswerCoach:true});
  observe(p,'你今天做什么？');
  let x=morningSend(p,'8点');assert.equal(x.semantic.slot,'clarify');assert.equal(x.line.hanzi,'你八点做什么？');assert.equal(x.toneVerified,false);
  x=morningSend(p,action);assert.equal(x.semantic.slot,'repeat');assert.match(x.line.hanzi,new RegExp(full));
  assert.equal(morningSend(p,full).semantic.slot,'complete');
 }
});
test('ambiguous time clarification cannot survive unrelated prompt, low ASR confidence or reset',()=>{
 for(const cancel of ['prompt','reset','asr','graded']){
  const p=make({fullAnswerCoach:true});observe(p,'你今天做什么？');morningSend(p,'八点');
  if(cancel==='prompt')observe(p,'你有什么爱好？');
  if(cancel==='reset')p.reset();
  if(cancel==='asr')answer(p,'吃饭',{confidence:.6});
  if(cancel==='graded')answer(p,'吃饭',{mode:'graded'});
  assert.notEqual(answer(p,'吃饭')?.kind,'living-full-answer');
 }
});

test('Android replay: another valid action is understood, bedtime question is retained',()=>{
 const p=make({fullAnswerCoach:true});
 observe(p,'你晚上几点睡觉？');
 assert.match(morningSend(p,'八点').line.hanzi,/我八点睡觉/);
 const x=morningSend(p,'我8点起床');
 assert.equal(x.semantic.slot,'reask');assert.match(x.line.hanzi,/你八点起床。你晚上几点睡觉/);
 assert.equal(x.spoken.pinyin,'Wǒ bā diǎn qǐchuáng.');
 assert.equal(x.spoken.translation,'Я встаю в 8:00.');assert.equal(x.toneVerified,false);
 assert.equal(x.voiceStatus,'text-only');
 assert.match(morningSend(p,'十一点').line.hanzi,/我十一点睡觉/);
 assert.equal(morningSend(p,'我11点睡觉').line.hanzi,'谢谢你介绍你的一天。');
});
test('Arabic digits, correction of time, and full clarification are explicit answers',()=>{
 const p=make({fullAnswerCoach:true});observe(p,'你几点起床？');morningSend(p,'八点');
 const x=morningSend(p,'我9点起床');assert.equal(x.semantic.slot,'complete');assert.equal(x.spoken.pinyin,'Wǒ jiǔ diǎn qǐchuáng.');
 observe(p,'你今天做什么？');morningSend(p,'8点');
 assert.equal(morningSend(p,'我8点吃饭').semantic.slot,'complete');
});
