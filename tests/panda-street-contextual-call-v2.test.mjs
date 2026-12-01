import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreetCall,STREET_CALL_TOPICS,STREET_CALL_MEMORY_KEY,readStreetCallMemory,setStreetCallMemoryEnabled,clearStreetCallMemory,saveStreetCallMemory} from '../assets/panda-street-call-pilot-v1.mjs';
function call(){const c=createStreetCall();c.accept();return c}
test('short meaningful replies advance without forced repetition',()=>{
 const c=call();assert.equal(c.answer('好').kind,'next');
 assert.equal(c.answer('工作').kind,'next');
 assert.equal(c.answer('再见').kind,'complete');
});
test('tired answer triggers contextual follow-up',()=>{
 const c=call();const a=c.answer('有点儿累');
 assert.equal(a.kind,'next');assert.match(a.turn.prompt.zh,/累/);
 assert.equal(c.answer('没睡好').kind,'next');
});
test('negative mood triggers clarification and respects refusal',()=>{
 const c=call();assert.equal(c.answer('不太好').turn.prompt.zh,'怎么了？');
 assert.equal(c.answer('不想说').kind,'next');
});
test('low confidence and help do not advance',()=>{
 const c=call();assert.equal(c.answer('好',{fromSpeech:true,confidence:.3}).kind,'uncertain');
 assert.equal(c.answer('再说一遍').kind,'help');assert.equal(c.snapshot().index,0);
});
test('branch state does not leak to a new call',()=>{
 const a=call(),b=call();a.answer('很累');assert.equal(b.answer('很好').turn.prompt.zh,'最近忙啥呢？');
});

test('daily topic accepts meal and activity fragments, not unrelated replies',()=>{
 const c=createStreetCall({topic:'daily'});c.accept();
 assert.equal(c.snapshot().turn.prompt.zh,'你吃饭了吗？');
 assert.equal(c.answer('工作').kind,'retry');
 assert.equal(c.answer('吃了').kind,'next');
 assert.equal(c.answer('上班').kind,'next');
 assert.equal(c.answer('看书').kind,'next');
 assert.equal(c.answer('再见').kind,'complete');
});
test('work topic uses relevant prompts and accepts occupations',()=>{
 const c=createStreetCall({topic:'work'});c.accept();
 assert.equal(c.answer('老师').turn.prompt.zh,'你晚上有什么计划？');
 assert.equal(c.answer('休息').kind,'next');
 assert.equal(c.answer('拜拜').kind,'complete');
});
test('unknown topics fall back and models answer their own question',()=>{
 assert.equal(createStreetCall({topic:'__proto__'}).snapshot().topic,'greeting');
 for(const [topic,turns] of Object.entries(STREET_CALL_TOPICS)){
  const c=createStreetCall({topic});c.accept();
  let count=0;while(c.snapshot().state==='active'){assert.ok(count++<10);const t=c.snapshot().turn;const result=c.answer(t.model.zh);assert.ok(['next','complete'].includes(result.kind),t.model.zh);}
 }
});
test('new topic prompts use existing approved male audio',async()=>{
 await import('../assets/panda-street-voice-v20261125.js');
 const pending=new Set(['你家有几口人？','你有兄弟姐妹吗？','你平时喜欢做什么？','你周末有空吗？','您好，您想吃什么？','您想喝什么？','您还需要什么？','您好，您想买什么？','您要多少？','您怎么付款？','您好，您去哪儿？','您着急吗？','到了，您在哪儿下车？',"你昨天做什么了？","你昨天上班了吗？","你去过上海吗？","你怎么去上班？","路上需要多久？","你会用电脑吗？","你下个月打算做什么？","你为什么学习中文？","如果明天有空，你做什么？","地铁和公交车，哪个更方便？","不管天气好还是不好，你都会运动吗？"]);
 for(const [topic,turns] of Object.entries(STREET_CALL_TOPICS))for(const t of turns){
  const clip=globalThis.PandaStreetVoiceV20261125.lookup(t.prompt.zh,'male');
  if(pending.has(t.prompt.zh)){assert.ok(['family','hobby','restaurant','shop','taxi','directions','meetings','yesterday','transport','workstudy','future','choices'].includes(topic)); /* Pending audio may be added later without invalidating the lesson. */}
  else assert.ok(clip,t.prompt.zh);
 }
});

test('personality changes greeting register without changing reply acceptance',()=>{
 const greetings=new Set();
 for(const personality of ['friendly','formal','street','assertive','humorous']){
  const c=createStreetCall({personality});c.accept();
  assert.equal(c.snapshot().personality,personality);
  greetings.add(c.snapshot().turn.prompt.zh);
  assert.equal(c.snapshot().speed,1);
  assert.equal(c.answer('好').kind,'next');
  assert.equal(c.answer('工作').kind,'next');
  assert.equal(c.answer('再见').kind,'complete');
 }
 assert.equal(greetings.size,5);
});
test('random personality is selected once per call, invalid input falls back',()=>{
 let draws=0;const c=createStreetCall({personality:'random',rng:()=>{draws++;return .99}});
 assert.equal(c.snapshot().personality,'humorous');c.accept();c.answer('好');
 assert.equal(c.snapshot().personality,'humorous');assert.equal(draws,1);
 assert.equal(createStreetCall({personality:'__proto__'}).snapshot().personality,'street');
});
test('personality does not replace a selected curriculum topic',()=>{
 const c=createStreetCall({topic:'daily',personality:'formal'});c.accept();
 assert.equal(c.snapshot().turn.prompt.zh,'你吃饭了吗？');
 assert.equal(c.answer('吃了').kind,'next');
});

test('ambiguous time prompts clarification and does not count as a completed voice turn',()=>{
 const c=createStreetCall({topic:'daily'});c.accept();c.answer('吃了');
 const r=c.answer('八点',{fromSpeech:true,confidence:.99});
 assert.equal(r.kind,'clarify');assert.equal(r.index,1);assert.equal(r.voiceTurns,0);assert.match(r.turn.prompt.zh,/起床/);
 assert.equal(c.answer('再说一遍').turn.prompt.zh,r.turn.prompt.zh);
 assert.equal(c.answer('起床',{fromSpeech:true,confidence:.99}).kind,'next');
 assert.equal(c.snapshot().voiceTurns,1);
 assert.equal(c.answer('我晚上十点睡觉').kind,'next');
});
test('reciprocal greeting receives a response without skipping unanswered question',()=>{
 const c=call();const a=c.answer('你呢？');
 assert.equal(a.kind,'reciprocal');assert.equal(a.index,0);assert.equal(a.aside.zh,'挺好的！');
 const b=c.answer('还不错，你呢？');assert.equal(b.kind,'next');assert.equal(b.aside.zh,'挺好的！');
 assert.equal(c.answer('工作').kind,'next');assert.equal(c.snapshot().aside,null);
});
test('requests for meaning show a hint, not a mistake or an advanced turn',()=>{
 const c=call();const a=c.answer('我听不懂');
 assert.equal(a.kind,'hint');assert.equal(a.index,0);assert.equal(a.voiceTurns,0);assert.equal(a.example.zh,'挺好的！');
 assert.equal(c.answer('还可以').kind,'next');
});
test('negative mood variants and unrelated answers stay distinct',()=>{
 const c=call();assert.equal(c.answer('心情不好').turn.prompt.zh,'怎么了？');
 assert.equal(c.answer('不想说').kind,'next');
 const d=call();assert.equal(d.answer('我要一碗面').kind,'retry');
});

test('introduction remembers facts only within this call and follows a positive study answer',()=>{
 const c=createStreetCall({topic:'intro'});c.accept();
 assert.equal(c.snapshot().turn.prompt.zh,'我叫小明，你呢？');
 assert.equal(c.answer('安东').aside.zh,'很高兴认识你！');
 assert.equal(c.answer('俄罗斯').kind,'next');
 assert.equal(c.answer('我住在莫斯科').kind,'next');
 assert.equal(c.answer('学').turn.prompt.zh,'你为什么想学中文？');
 assert.equal(c.answer('工作').kind,'next');
 assert.equal(c.answer('再见').kind,'complete');
 assert.equal(c.snapshot().sessionFacts.name,'安东');
 assert.deepEqual(createStreetCall({topic:'intro'}).snapshot().sessionFacts,{});
});
test('no motivation question after a negative study answer',()=>{
 const c=createStreetCall({topic:'intro'});c.accept();c.answer('安娜');c.answer('德国');c.answer('北京');
 assert.equal(c.answer('还没学').turn.prompt.zh,'先走啦！');
 assert.equal(c.answer('拜拜').kind,'complete');
});

test('family accepts short counts and respects absence of siblings',()=>{
 const c=createStreetCall({topic:'family'});c.accept();
 assert.equal(c.answer('三口').kind,'next');
 assert.equal(c.answer('没有').turn.prompt.zh,'先走啦！');
 assert.equal(c.answer('再见').kind,'complete');
 assert.equal(c.snapshot().sessionFacts.siblings,'没有');
});
test('family asks for sibling count only when an affirmative answer lacks details',()=>{
 const c=createStreetCall({topic:'family'});c.accept();c.answer('三');
 assert.equal(c.answer('有').turn.prompt.zh,'你有几个兄弟姐妹？');
 assert.equal(c.answer('两个').kind,'next');
 assert.equal(c.answer('拜拜').kind,'complete');
 const d=createStreetCall({topic:'family'});d.accept();d.answer('三口');
 assert.equal(d.answer('姐姐').turn.prompt.zh,'先走啦！');
});
test('hobby motivation follows stated interest, not absence of interests',()=>{
 const c=createStreetCall({topic:'hobby'});c.accept();
 assert.equal(c.answer('听音乐').turn.prompt.zh,'你为什么喜欢这个爱好？');
 assert.equal(c.answer('放松').turn.prompt.zh,'你周末有空吗？');
 assert.equal(c.answer('没空').kind,'next');assert.equal(c.answer('拜拜').kind,'complete');
 const d=createStreetCall({topic:'hobby'});d.accept();
 assert.equal(d.answer('没有爱好').turn.prompt.zh,'你周末有空吗？');
});

test('emotional reactions are contextual, not a pronunciation score',()=>{
 const c=call();const a=c.answer('很累');
 assert.equal(a.reaction.zh,'辛苦了！');assert.equal(a.sessionFacts.mood,'tired');
 assert.equal(c.answer('不想说').reaction.zh,'没关系。');
 const d=call();assert.equal(d.answer('很好').reaction.zh,'那就好！');
 assert.equal(d.answer('工作').reaction,null);
 const e=call();assert.equal(e.answer('心情不好').reaction.zh,'没关系，我们慢慢来。');
 assert.equal(e.answer('生病了').reaction.zh,'多休息吧。');
 const f=call();assert.equal(f.answer('很累',{fromSpeech:true,confidence:.3}).reaction,null);
 assert.deepEqual(f.snapshot().sessionFacts,{});
});
test('meal reaction respects negative answers',()=>{
 const c=createStreetCall({topic:'daily'});c.accept();
 assert.equal(c.answer('还没吃').reaction.zh,'那你先吃饭吧。');
 const d=createStreetCall({topic:'daily'});d.accept();assert.equal(d.answer('吃了').reaction,null);
});
test('work plans extend dialogue and preserve workplace and hours',()=>{
 const c=createStreetCall({topic:'work'});c.accept();c.answer('老师');
 assert.equal(c.answer('工作').turn.prompt.zh,'你在哪里工作？');
 assert.equal(c.answer('学校').turn.prompt.zh,'你每天工作几个小时？');
 assert.equal(c.answer('八个小时').turn.prompt.zh,'先走啦！');
 assert.equal(c.answer('再见').kind,'complete');
 assert.equal(c.snapshot().sessionFacts.workplace,'学校');
 assert.equal(c.snapshot().sessionFacts.workHours,'八个小时');
 const d=createStreetCall({topic:'work'});d.accept();d.answer('没工作');
 assert.equal(d.answer('休息').turn.prompt.zh,'先走啦！');
});

test('daily accepts several relevant activities but not unrelated clauses',()=>{
 const c=createStreetCall({topic:'daily'});c.accept();c.answer('吃了');
 assert.equal(c.answer('我早上八点起床，然后吃早饭').kind,'next');
 assert.equal(c.snapshot().sessionFacts.morning,'我早上八点起床然后吃早饭');
 assert.equal(c.answer('看书，然后我要一碗面').kind,'retry');
 assert.equal(c.answer('看书，然后睡觉').kind,'next');
 assert.equal(c.answer('再见').kind,'complete');
});
test('hobby accepts multiple familiar interests without treating unrelated words as correct',()=>{
 const c=createStreetCall({topic:'hobby'});c.accept();
 assert.equal(c.answer('听音乐和买东西').kind,'retry');
 assert.equal(c.answer('我喜欢听音乐和看书').turn.prompt.zh,'你为什么喜欢这个爱好？');
 assert.equal(c.answer('放松').kind,'next');
});
test('plans asks when only after a stated destination',()=>{
 const c=createStreetCall({topic:'plans'});c.accept();
 assert.equal(c.answer('我打算去超市').turn.prompt.zh,'你打算什么时候去？');
 assert.equal(c.answer('晚上七点').kind,'next');
 assert.equal(c.snapshot().sessionFacts.planTime,'晚上七点');
 assert.equal(c.answer('再见').kind,'complete');
 const d=createStreetCall({topic:'plans'});d.accept();
 assert.equal(d.answer('没计划').turn.prompt.zh,'先走啦！');
 assert.equal(d.answer('拜拜').kind,'complete');
});

test('daily period must agree with the question even for timed and compound replies',()=>{
 const c=createStreetCall({topic:'daily'});c.accept();c.answer('吃了');
 assert.equal(c.answer('晚上八点睡觉').kind,'retry');
 assert.equal(c.answer('起床，然后晚上八点看书').kind,'retry');
 assert.equal(c.snapshot().index,1);
 assert.equal(c.answer('早上八点起床，然后喝咖啡').kind,'next');
 assert.equal(c.answer('早上七点起床').kind,'retry');
 assert.equal(c.answer('晚上十点睡觉').kind,'next');
});

function memoryStorage(){const data=new Map();return {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};}
test('call memory is opt-in and saves only completed calls and allowed facts',()=>{
 const store=memoryStorage();
 const snapshot={state:'complete',sessionFacts:{name:'安东',hobby:'听音乐',occupation:'老师',mood:'tired',origin:'俄罗斯',familySize:'三口',residence:'莫斯科'}};
 assert.equal(saveStreetCallMemory(store,snapshot),false);
 assert.equal(setStreetCallMemoryEnabled(store,true),true);
 assert.equal(saveStreetCallMemory(store,{...snapshot,state:'ended'}),false);
 assert.equal(saveStreetCallMemory(store,snapshot),true);
 assert.deepEqual(readStreetCallMemory(store),{enabled:true,facts:{name:'安东',hobby:'听音乐',occupation:'老师'}});
 const c=createStreetCall({topic:'hobby',memory:readStreetCallMemory(store)});c.accept();
 assert.match(c.snapshot().welcome.zh,/安东/);assert.equal(c.snapshot().rememberedHobby,'听音乐');
 assert.equal(createStreetCall().snapshot().welcome,null);
 assert.equal(setStreetCallMemoryEnabled(store,false),true);
 assert.deepEqual(readStreetCallMemory(store),{enabled:false,facts:{}});
 assert.equal(saveStreetCallMemory(store,snapshot),false);
});
test('memory clears, rejects malformed fields and survives blocked storage',()=>{
 const s=memoryStorage();s.setItem(STREET_CALL_MEMORY_KEY,JSON.stringify({enabled:true,facts:{name:'<script>',hobby:'看书',extra:'测试'}}));
 assert.deepEqual(readStreetCallMemory(s).facts,{hobby:'看书'});
 assert.equal(clearStreetCallMemory(s),true);assert.deepEqual(readStreetCallMemory(s),{enabled:true,facts:{}});
 s.setItem(STREET_CALL_MEMORY_KEY,'{broken');
 assert.equal(readStreetCallMemory(s).enabled,false);
 assert.equal(setStreetCallMemoryEnabled(null,true),false);
});

test('free call accepts learner questions without fixed turn limit and ends explicitly',()=>{
 const c=createStreetCall({topic:'free'});c.accept();
 assert.equal(c.snapshot().turn.prompt.zh,'你想聊什么？');
 assert.equal(c.answer('你叫什么名字？').aside.zh,'叫我小明就行。');
 assert.equal(c.answer('你喜欢什么？',{fromSpeech:true,confidence:.99}).aside.zh,'我喜欢和你聊天。');
 assert.equal(c.answer('你会说中文吗？').kind,'reciprocal');
 assert.equal(c.answer('你住在哪里？').kind,'reciprocal');
 assert.equal(c.answer('你做什么工作？').kind,'reciprocal');
 assert.equal(c.snapshot().freeTurns,5);assert.equal(c.snapshot().voiceTurns,1);
 assert.equal(c.answer('你怎么看量子力学？').kind,'hint');
 assert.equal(c.snapshot().freeTurns,5);
 assert.equal(c.answer('再说一遍').kind,'help');
 assert.equal(c.answer('你好吗？',{fromSpeech:true,confidence:.2}).kind,'uncertain');
 assert.equal(c.answer('再见').kind,'complete');
 assert.equal(c.answer('你好吗？').kind,'inactive');
});
test('direct learner question inside a themed call does not skip its pending question',()=>{
 const c=createStreetCall({topic:'daily'});c.accept();
 const a=c.answer('你叫什么名字？');assert.equal(a.kind,'reciprocal');assert.equal(a.index,0);
 assert.equal(a.turn.prompt.zh,'你吃饭了吗？');assert.equal(c.answer('吃了').kind,'next');
 assert.equal(c.snapshot().index,1);
});

test('restaurant mission follows a food order, spice preference, drink and bill',()=>{
 const c=createStreetCall({topic:'restaurant'});c.accept();
 assert.equal(c.snapshot().mission.role,'Официант');
 assert.equal(c.answer('一碗面').turn.prompt.zh,'要辣的吗？');
 assert.equal(c.answer('不要辣').turn.prompt.zh,'您想喝什么？');
 assert.equal(c.answer('茶').turn.prompt.zh,'您还需要什么？');
 assert.equal(c.answer('买单谢谢').kind,'complete');
 assert.equal(c.snapshot().sessionFacts.missionFood,'一碗面');
 assert.equal(c.snapshot().sessionFacts.missionSpice,'不要辣');
});
test('restaurant simple order skips spice and price questions do not advance',()=>{
 const c=createStreetCall({topic:'restaurant'});c.accept();
 assert.equal(c.answer('多少钱').aside.zh,'这道菜二十元。');
 assert.equal(c.snapshot().index,0);
 assert.equal(c.answer('米饭').turn.prompt.zh,'您想喝什么？');
 assert.equal(c.answer('不用了').kind,'next');
 assert.equal(c.answer('买单').kind,'complete');
});
test('shop mission handles quantity and price as different intents',()=>{
 const c=createStreetCall({topic:'shop'});c.accept();
 assert.equal(c.snapshot().mission.role,'Продавец');
 assert.equal(c.answer('苹果').turn.prompt.zh,'您要多少？');
 assert.equal(c.answer('多少钱').aside.zh,'这个十元。');
 assert.equal(c.snapshot().index,1);
 assert.equal(c.answer('两斤').turn.prompt.zh,'您怎么付款？');
 assert.equal(c.answer('微信支付').kind,'complete');
 assert.equal(c.snapshot().sessionFacts.missionPayment,'微信支付');
 const s=memoryStorage();setStreetCallMemoryEnabled(s,true);saveStreetCallMemory(s,c.snapshot());
 assert.deepEqual(readStreetCallMemory(s).facts,{});
});

test('taxi mission distinguishes destination, fictional fare, urgency and stop',()=>{
 const c=createStreetCall({topic:'taxi'});c.accept();
 assert.equal(c.snapshot().mission.role,'Таксист');
 assert.equal(c.answer('机场').turn.prompt.zh,'您着急吗？');
 assert.equal(c.answer('多少钱').aside.zh,'大概三十元。');
 assert.equal(c.snapshot().index,1);
 assert.equal(c.answer('不着急').turn.prompt.zh,'到了，您在哪儿下车？');
 assert.equal(c.answer('这里').kind,'complete');
 assert.equal(c.snapshot().sessionFacts.missionDestination,'机场');
});
test('street meeting accepts polite contact refusal without saving roleplay identity',()=>{
 const c=createStreetCall({topic:'streetmeet'});c.accept();
 assert.equal(c.answer('安东').aside.zh,'叫我小明就行。');
 assert.equal(c.answer('刚学').turn.prompt.zh,'加个微信？');
 assert.equal(c.answer('不好意思不方便').kind,'complete');
 assert.equal(c.snapshot().sessionFacts.missionContact,'declined');
 const s=memoryStorage();setStreetCallMemoryEnabled(s,true);saveStreetCallMemory(s,c.snapshot());
 assert.deepEqual(readStreetCallMemory(s).facts,{});
 const d=createStreetCall({topic:'streetmeet'});d.accept();d.answer('安娜');d.answer('学中文');
 assert.equal(d.answer('可以').kind,'complete');
 assert.equal(d.snapshot().sessionFacts.missionContact,'accepted');
});

test('characters vary follow-up questions and reactions while keeping the same acceptance',()=>{
 const followups=new Set(),replies=new Set(),farewells=new Set();
 for(const personality of ['friendly','formal','street','assertive','humorous']){
  const c=createStreetCall({personality});c.accept();
  const a=c.answer('很好');assert.equal(a.kind,'next');followups.add(a.turn.prompt.zh);replies.add(a.reaction.zh);
  assert.equal(c.answer('我要一碗面').kind,'retry');
  const b=c.answer('工作');assert.equal(b.kind,'next');farewells.add(b.turn.prompt.zh);
  assert.equal(c.answer('再见').kind,'complete');
 }
 assert.equal(followups.size,5);assert.equal(replies.size,5);assert.equal(farewells.size,5);
});
test('formal character preserves lesson meaning and mission role wording',()=>{
 const c=createStreetCall({topic:'work',personality:'formal'});c.accept();
 assert.equal(c.snapshot().turn.prompt.zh,'请问您做什么工作？');
 assert.equal(c.answer('老师').kind,'next');
 const m=createStreetCall({topic:'taxi',personality:'assertive'});m.accept();
 assert.equal(m.snapshot().turn.prompt.zh,'您好，您去哪儿？');
});
test('character keeps supportive reply even for tired or private learners',()=>{
 const c=createStreetCall({personality:'assertive'});c.accept();
 assert.equal(c.answer('很累').reaction.zh,'别太累了，休息一下。');
 assert.equal(c.answer('不想说').reaction.zh,'没关系。');
});

test('adaptive support simplifies equivalent prompts without penalizing recognition uncertainty',()=>{
 const c=createStreetCall({topic:'daily',adaptive:true});c.accept();c.answer('吃了');
 assert.equal(c.answer('起床',{fromSpeech:true,confidence:.2}).stats.uncertain,1);
 assert.equal(c.snapshot().difficulty,'normal');
 assert.equal(c.answer('听不懂').kind,'hint');
 assert.equal(c.answer('不知道').difficulty,'supported');
 assert.equal(c.snapshot().turn.prompt.zh,'早上做什么？');
 assert.equal(c.answer('起床').kind,'next');
 assert.equal(c.answer('看书').kind,'next');
 assert.equal(c.answer('再见').kind,'complete');
 assert.equal(c.snapshot().stats.accepted,4);
 assert.equal(c.snapshot().stats.retries,1);
 assert.equal(c.snapshot().stats.hints,1);
});
test('adaptive challenge follows successful compound answer, never short answer alone',()=>{
 const c=createStreetCall({topic:'daily',adaptive:true});c.accept();c.answer('吃了');
 c.answer('起床，然后吃早饭');
 const result=c.answer('看书');
 assert.equal(result.difficulty,'extended');assert.equal(result.turn.prompt.zh,'你觉得今天过得怎么样？');
 assert.equal(result.stats.compound,1);
 assert.equal(c.answer('挺好的').kind,'next');
 assert.equal(c.answer('再见').kind,'complete');
 const d=createStreetCall({topic:'daily',adaptive:true});d.accept();d.answer('吃了');d.answer('起床');
 assert.equal(d.answer('看书').turn.prompt.zh,'先走啦！');
 assert.equal(d.answer('再见').stats.accepted,4);
});
test('summary lists only explicit contextual corrections, not uncertain transcription',()=>{
 const c=createStreetCall({topic:'work',assessReply:(input)=>input==='我是医生了'?{known:true,correctionEvidence:'reviewed',correction:{zh:'我是医生。',py:'Wǒ shì yīshēng.',ru:'Я врач.'}}:null});c.accept();
 c.answer('我是医生了',{fromSpeech:true,confidence:.2});
 assert.equal(c.snapshot().stats.corrections.length,0);
 c.answer('我是医生了');
 assert.equal(c.snapshot().stats.corrections.length,1);
 c.answer('我是医生了');assert.equal(c.snapshot().stats.corrections.length,1);
 c.answer('医生');c.answer('休息');const done=c.answer('再见');
 assert.equal(done.stats.accepted,3);assert.equal(done.stats.retries,2);
 assert.equal(done.stats.uncertain,1);
});

test('audit: HSK2 daily course examples are accepted in context',()=>{
 const c=createStreetCall({topic:'daily'});c.accept();assert.equal(c.answer('还没呢').kind,'next');
 assert.equal(c.answer('我先刷牙，再吃早饭').kind,'next');
 assert.equal(c.answer('我晚上常常看书').kind,'next');
 assert.equal(c.answer('再见').kind,'complete');
 const d=createStreetCall({topic:'daily'});d.accept();d.answer('吃了');
 assert.equal(d.answer('我每天七点起床').kind,'next');
 assert.equal(d.snapshot().sessionFacts.morningTime,'每天七点');
});
test('audit: clarifying an activity retains the stated time and resets it for next turn',()=>{
 const c=createStreetCall({topic:'daily'});c.accept();c.answer('吃了');
 c.answer('八点');assert.equal(c.answer('起床').sessionFacts.morningTime,'八点');
 c.answer('晚上十点');assert.equal(c.answer('睡觉').sessionFacts.eveningTime,'晚上十点');
});
test('audit: Street lesson 4 orders and HSK2 additional orders require a final bill',()=>{
 const c=createStreetCall({topic:'restaurant'});c.accept();
 assert.equal(c.answer('给我来碗面吧').turn.prompt.zh,'要辣的吗？');
 assert.equal(c.answer('少放点儿辣').kind,'next');
 assert.equal(c.answer('请给我一杯茶').kind,'next');
 assert.equal(c.answer('我还要一碗汤').turn.prompt.zh,'您现在要买单吗？');
 assert.equal(c.answer('买单谢谢').kind,'complete');
 const d=createStreetCall({topic:'restaurant'});d.accept();d.answer('米饭');d.answer('水');
 assert.equal(d.answer('不用了').turn.prompt.zh,'您现在要买单吗？');
 assert.equal(d.answer('买单').kind,'complete');
});
test('audit: already supplied workplace is not asked again',()=>{
 const c=createStreetCall({topic:'work'});c.accept();
 assert.equal(c.answer('我在一家餐厅工作').kind,'next');
 assert.equal(c.snapshot().sessionFacts.occupation,undefined);
 assert.equal(c.answer('工作').turn.prompt.zh,'你每天工作几个小时？');
 assert.equal(c.answer('八小时').kind,'next');
});
test('audit: real learner questions in mission and greeting count without advancing',()=>{
 const c=createStreetCall({topic:'shop'});c.accept();
 assert.equal(c.answer('多少钱').stats.questions,1);assert.equal(c.snapshot().index,0);
 const d=call();assert.equal(d.answer('你呢').stats.questions,1);assert.equal(d.snapshot().index,0);
});

test('Street lesson 5 directions: precise location, route and distance',()=>{
 const c=createStreetCall({topic:'directions'});c.accept();
 assert.equal(c.answer('地铁站就在前面').kind,'next');
 assert.equal(c.answer('从这儿一直走').kind,'next');
 assert.equal(c.answer('不远，走五分钟').kind,'next');
 assert.equal(c.answer('再见').kind,'complete');
});
test('Street lesson 7 meeting: agree, choose time and place; respect refusal',()=>{
 const c=createStreetCall({topic:'meetings'});c.accept();
 assert.equal(c.answer('我下午有空啊').kind,'next');
 assert.equal(c.answer('行啊，没问题').kind,'next');
 assert.equal(c.answer('晚上七点见').kind,'next');
 assert.equal(c.answer('门口见').sessionFacts.meetingPlace,'门口见');
 assert.equal(c.answer('再见').kind,'complete');
 const d=createStreetCall({topic:'meetings'});d.accept();
 assert.equal(d.answer('没空').turn.prompt.zh,'先走啦！');
 assert.equal(d.answer('再见').kind,'complete');
 const e=createStreetCall({topic:'meetings'});e.accept();e.answer('有空');
 assert.equal(e.answer('不方便').turn.prompt.zh,'先走啦！');
});
test('HSK2 yesterday and experience: completed actions and negative replies',()=>{
 const c=createStreetCall({topic:'yesterday'});c.accept();
 assert.equal(c.answer('我昨天看了电影').kind,'next');
 assert.equal(c.answer('没有，我昨天没有上班').kind,'next');
 assert.equal(c.answer('去过，我去过上海').kind,'next');
 assert.equal(c.answer('再见').kind,'complete');
});
test('optional particles do not turn an unrelated or negative reply into a correct one',()=>{
 const c=call();assert.equal(c.answer('很好呀').kind,'next');
 assert.equal(c.answer('我要一碗面呀').kind,'retry');
 assert.equal(c.answer('工作呢').kind,'next');
 const d=createStreetCall({topic:'yesterday'});d.accept();d.answer('看了电影');
 assert.equal(d.answer('我昨天没有上班了').kind,'retry');
});

test('transport chooses appropriate follow-up for commuting, public transport and no commute',()=>{
 const c=createStreetCall({topic:'transport'});c.accept();
 assert.equal(c.answer('我坐地铁去上班').turn.prompt.zh,'路上需要多久？');
 assert.equal(c.answer('需要一个小时').turn.prompt.zh,'你需要换车吗？');
 assert.equal(c.answer('不需要换车').kind,'next');
 assert.equal(c.answer('再见').kind,'complete');
 const d=createStreetCall({topic:'transport'});d.accept();
 assert.equal(d.answer('我在家工作').turn.prompt.zh,'先走啦！');
 const e=createStreetCall({topic:'transport'});e.accept();e.answer('走路');
 assert.equal(e.answer('十分钟').turn.prompt.zh,'先走啦！');
});
test('work-study accepts negative skill answers and relevant daily tasks',()=>{
 const c=createStreetCall({topic:'workstudy'});c.accept();
 assert.equal(c.answer('不会').kind,'next');
 assert.equal(c.answer('我今天很忙').turn.prompt.zh,'你今天有什么任务？');
 assert.equal(c.answer('我今天要发邮件').kind,'next');
 assert.equal(c.answer('再见').kind,'complete');
 const d=createStreetCall({topic:'workstudy'});d.accept();d.answer('会，我会用电脑');
 assert.equal(d.answer('不忙').turn.prompt.zh,'先走啦！');
});
test('clothing shopping asks color and size before quantity and payment',()=>{
 const c=createStreetCall({topic:'shop'});c.accept();
 assert.equal(c.answer('裤子').turn.prompt.zh,'您喜欢什么颜色？');
 assert.equal(c.answer('黑色').turn.prompt.zh,'您要什么尺码？');
 assert.equal(c.answer('大号').turn.prompt.zh,'您要多少？');
 assert.equal(c.answer('一件').kind,'next');
 assert.equal(c.answer('现金').kind,'complete');
 assert.equal(c.snapshot().sessionFacts.missionColor,'黑色');
 assert.equal(c.snapshot().sessionFacts.missionSize,'大号');
});

test('grammar cause and condition preserve both clauses and accept relevant short answers',()=>{
 const c=createStreetCall({topic:'future'});c.accept();
 assert.equal(c.answer('我打算下个月去上海').kind,'next');
 assert.equal(c.answer('因为我喜欢中文，所以我要一碗面').kind,'retry');
 assert.equal(c.answer('因为我喜欢中文，所以我每天学习').kind,'next');
 assert.deepEqual(c.snapshot().sessionFacts.lastGrammar,{structure:'cause',cause:'我喜欢中文',result:'我每天学习'});
 assert.equal(c.answer('如果明天没空，我就去公园').kind,'retry');
 assert.equal(c.answer('如果明天有空，我就去公园').kind,'next');
 assert.deepEqual(c.snapshot().sessionFacts.lastGrammar,{structure:'condition',condition:'明天有空',result:'去公园'});
 assert.equal(c.answer('再见').stats.grammar,2);
 const d=createStreetCall({topic:'future'});d.accept();d.answer('旅游');
 assert.equal(d.answer('喜欢中文').kind,'next');assert.equal(d.answer('休息').kind,'next');
});
test('comparison and concession distinguish meaning and preserve negation',()=>{
 const c=createStreetCall({topic:'choices'});c.accept();
 assert.equal(c.answer('地铁比地铁方便').kind,'retry');
 assert.equal(c.answer('公交车比地铁方便').kind,'next');
 assert.deepEqual(c.snapshot().sessionFacts.lastGrammar,{structure:'comparison',preferred:'公交车',other:'地铁',property:'方便'});
 assert.equal(c.answer('不管天气好还是不好，我都不会运动').kind,'next');
 assert.equal(c.snapshot().sessionFacts.lastGrammar.result,'不会运动');
 assert.equal(c.answer('再见').stats.grammar,2);
});
test('sequence grammar identifies independently validated actions',()=>{
 const c=createStreetCall({topic:'daily'});c.accept();c.answer('吃了');
 assert.equal(c.answer('我先刷牙，再吃早饭').kind,'next');
 assert.equal(c.snapshot().sessionFacts.lastGrammar.structure,'sequence');
 assert.equal(c.snapshot().sessionFacts.lastGrammar.steps.length,2);
});

test('semantic mood equivalents preserve intended branches and original text evidence',()=>{
 for(const phrase of ['我今天特别累','我今天累得不行','我最近没什么精神']){
  const c=call(),a=c.answer(phrase);assert.equal(a.kind,'next');assert.match(a.turn.prompt.zh,/累/);
  assert.equal(a.sessionFacts.lastSemantic.original,phrase);assert.equal(a.sessionFacts.lastSemantic.intent,'tired');
 }
 const positive=call();assert.equal(positive.answer('我今天心情不错').sessionFacts.mood,'positive');
 const negative=call();assert.equal(negative.answer('我今天心情很差').turn.prompt.zh,'怎么了？');
 assert.equal(negative.snapshot().sessionFacts.mood,'negative');
 const d=call();assert.equal(d.answer('我今天不累').kind,'retry');assert.equal(d.answer('你今天特别累吗？').kind,'retry');
});
test('semantic alternatives are scoped to question and do not erase negation',()=>{
 const c=createStreetCall({topic:'work'});c.accept();
 assert.equal(c.answer('我不是一名教师').kind,'retry');
 const a=c.answer('我是一名教师');assert.equal(a.kind,'next');assert.equal(a.sessionFacts.occupation,'我是老师');
 assert.equal(a.sessionFacts.lastSemantic.original,'我是一名教师');
 const d=createStreetCall({topic:'daily'});d.accept();
 assert.equal(d.answer('我不想吃饭').kind,'retry');
 assert.equal(d.answer('我还没有吃饭').reaction.zh,'那你先吃饭吧。');
 assert.equal(d.answer('我是一名教师').kind,'retry');
 const e=createStreetCall({topic:'transport'});e.accept();
 assert.equal(e.answer('我每天乘地铁上班').turn.prompt.zh,'路上需要多久？');
 assert.equal(e.answer('十分钟').turn.prompt.zh,'你需要换车吗？');
 const f=createStreetCall({topic:'meetings'});f.accept();
 assert.equal(f.answer('我明天抽不出时间').turn.prompt.zh,'先走啦！');
});
test('free call understands self-report, accepts follow-up and allows an unrelated question',()=>{
 const c=createStreetCall({topic:'free'});c.accept();
 const a=c.answer('我今天累得不行');assert.equal(a.kind,'next');assert.match(a.turn.prompt.zh,/累/);
 assert.equal(a.reaction.zh,'辛苦了！');assert.equal(a.freeStatements,1);
 assert.equal(c.answer('你叫什么名字？').kind,'reciprocal');assert.match(c.snapshot().turn.prompt.zh,/累/);
 assert.equal(c.answer('没睡好').kind,'next');assert.equal(c.snapshot().turn.prompt.zh,'你想聊什么？');
 assert.equal(c.snapshot().freeStatements,2);
 assert.equal(c.answer('你吃饭了吗？').turn.prompt.zh,'你吃饭了吗？');
 assert.equal(c.answer('我刚刚吃完饭了').kind,'next');assert.equal(c.snapshot().reaction.zh,'那就好！');
 assert.equal(c.snapshot().freeStatements,3);
 assert.equal(c.answer('再见').kind,'complete');
});
test('free call rejects unsupported self-report and does not infer a fact from a question',()=>{
 const c=createStreetCall({topic:'free'});c.accept();
 assert.equal(c.answer('我今天不累').kind,'hint');
 assert.equal(c.answer('我今天特别累？').kind,'hint');
 assert.equal(c.snapshot().freeStatements,0);
 const d=createStreetCall({topic:'free'});d.accept();assert.equal(d.snapshot().turn.prompt.zh,'你想聊什么？');
});

test('reciprocal pronouns refer to the prior answered context without advancing',()=>{
 const c=createStreetCall({topic:'daily'});c.accept();c.answer('吃了');
 const a=c.answer('那你呢？');assert.equal(a.kind,'reciprocal');assert.equal(a.aside.zh,'我不用吃饭。');assert.equal(a.index,1);
 assert.equal(a.turn.prompt.zh,'你早上做什么？');
 const d=createStreetCall({topic:'hobby'});d.accept();d.answer('听音乐');
 const b=d.answer('你呢');assert.equal(b.aside.zh,'我喜欢和你聊天。');assert.equal(b.index,1);
});
test('explicit time self-repair changes only a known prior fact and does not advance',()=>{
 const c=createStreetCall({topic:'daily'});c.accept();c.answer('吃了');c.answer('八点');c.answer('起床');
 const a=c.answer('不对，是七点半');assert.equal(a.kind,'reciprocal');assert.equal(a.index,2);
 assert.equal(a.sessionFacts.morningTime,'七点半');assert.equal(a.sessionFacts.morning,'起床');
 const b=c.answer('不对，晚上九点');assert.equal(b.aside.zh,'你是说刚才的回答吗？');assert.equal(b.sessionFacts.morningTime,'七点半');
 assert.equal(c.answer('看书').kind,'next');assert.equal(c.answer('再见').kind,'complete');
});
test('free call explicit topic switch retains scoped meaning, then returns to open question',()=>{
 const c=createStreetCall({topic:'free'});c.accept();
 const a=c.answer('我们聊聊工作吧');assert.equal(a.kind,'next');assert.equal(a.freeTopic,'work');assert.equal(a.turn.prompt.zh,'你做什么工作？');
 const b=c.answer('我是一名教师');assert.equal(b.kind,'next');assert.equal(b.freeTopic,null);assert.equal(b.sessionFacts.lastSemantic.canonical,'我是老师');
 assert.equal(c.answer('你呢').aside.zh,'我帮你学中文。');
 const d=c.answer('聊聊爱好吧');assert.equal(d.freeTopic,'hobby');
 assert.equal(c.answer('听音乐').kind,'next');assert.equal(c.answer('再见').kind,'complete');
});

test('reviewed recap uses corrected times, explicit actions and no invented name',()=>{
 const c=createStreetCall({topic:'daily'});c.accept();c.answer('吃了');c.answer('八点');c.answer('起床');
 c.answer('不对，是七点半');c.answer('看书');const done=c.answer('再见');
 assert.deepEqual(done.recap.map(x=>x.zh),['我早上七点半起床。','我晚上看书。']);
 assert.equal(done.recap[0].py,'Wǒ zǎoshang qī diǎn bàn qǐchuáng.');
 assert.equal(done.recap[0].ru,'Утром в 7:30 встаю.');
});
test('recap preserves explicitly ordered actions but does not infer sequence or unsupported frequency',()=>{
 const a=createStreetCall({topic:'daily'});a.accept();a.answer('吃了');a.answer('我先刷牙，再吃早饭');a.answer('看书，散步');a.answer('再见');
 assert.deepEqual(a.snapshot().recap.map(x=>x.zh),['我早上先刷牙，再吃早饭。','我晚上看书，散步。']);
 const b=createStreetCall({topic:'daily'});b.accept();b.answer('吃了');b.answer('我有时候跑步');b.answer('我晚上常常看书');b.answer('再见');
 assert.deepEqual(b.snapshot().recap,[]);
});
test('free topic revisits choose an unanswered question; story includes only accepted facts',()=>{
 const c=createStreetCall({topic:'free'});c.accept();c.answer('聊聊工作吧');c.answer('我是一名教师');
 c.answer('聊聊爱好吧');c.answer('听音乐');
 const q=c.answer('聊聊工作吧');
 assert.equal(q.turn.prompt.zh,'你晚上有什么计划？');
 c.answer('休息');const done=c.answer('再见');
 assert.deepEqual(done.recap.map(x=>x.zh),['我是老师。','我喜欢听音乐。']);
 const d=createStreetCall({topic:'free'});d.accept();assert.deepEqual(d.snapshot().recap,[]);
});
test('roleplay and rejected answers are excluded from personal recap',()=>{
 const c=createStreetCall({topic:'work'});c.accept();c.answer('医生',{fromSpeech:true,confidence:.2});c.answer('我要一碗面');
 assert.deepEqual(c.snapshot().recap,[]);
 const d=createStreetCall({topic:'streetmeet'});d.accept();d.answer('安东');d.answer('刚学');d.answer('可以');
 assert.deepEqual(d.snapshot().recap,[]);
});

test('reviewed grammar rule corrects time ordering and a typed confirmation, never counts unverified speech',async()=>{
 const {createStreetBrain}=await import('../assets/panda-street-shared-brain-v1.mjs');
 const brain=createStreetBrain({storage:null});const c=createStreetCall({topic:'daily',assessReply:brain.assessPracticeReply});
 c.accept();c.answer('吃了');
 const a=c.answer('我起床七点',{fromSpeech:true,confidence:.99});
 assert.equal(a.kind,'verify');assert.equal(a.feedbackType,'transcript');assert.equal(a.index,1);
 assert.equal(a.stats.grammarErrors,0);assert.equal(a.stats.recognitionChecks,1);assert.equal(a.stats.corrections.length,0);
 const b=c.answer('我起床七点');assert.equal(b.kind,'retry');assert.equal(b.feedbackType,'grammar');
 assert.equal(b.example.zh,'我七点起床。');assert.ok(b.feedbackWhy);
 assert.equal(b.stats.grammarErrors,1);
 assert.equal(c.answer('我七点起床').kind,'next');
 assert.equal(c.answer('看书').kind,'next');assert.equal(c.answer('再见').kind,'complete');
});
test('reviewed introduction rule is not bypassed by permissive name regex',async()=>{
 const {createStreetBrain}=await import('../assets/panda-street-shared-brain-v1.mjs');
 const brain=createStreetBrain({storage:null});const c=createStreetCall({topic:'intro',assessReply:brain.assessPracticeReply});
 c.accept();const a=c.answer('我叫是小明');assert.equal(a.kind,'retry');assert.equal(a.feedbackType,'grammar');
 assert.equal(a.example.zh,'我叫小明。');assert.equal(a.sessionFacts.name,undefined);
 assert.equal(c.answer('我叫小明').kind,'next');assert.equal(c.snapshot().sessionFacts.name,'小明');
});
test('unverified proposed correction is not labelled a grammar error or stored',()=>{
 const c=createStreetCall({assessReply:()=>({known:true,correction:{zh:'很好。',py:'Hěn hǎo.',ru:'Хорошо.'},correctionEvidence:'unverified'})});
 c.accept();const a=c.answer('我要一碗面');
 assert.equal(a.kind,'retry');assert.equal(a.feedbackType,'off-topic');assert.equal(a.stats.grammarErrors,0);assert.deepEqual(a.stats.corrections,[]);
 const d=createStreetCall();d.accept();const b=d.answer('量子力学');
 assert.equal(b.feedbackType,'unknown');assert.equal(b.stats.grammarErrors,0);
});
test('natural short answers and stylistic preferences are never forced into a correction',()=>{
 const c=createStreetCall({assessReply:()=>({known:true,correctionEvidence:'preference',correction:{zh:'我很好。'}})});
 c.accept();assert.equal(c.answer('还行吧').kind,'next');assert.equal(c.snapshot().stats.grammarErrors,0);
 assert.equal(c.answer('工作').kind,'next');assert.equal(c.answer('再见').kind,'complete');
});

test('post-call review uses only completed verified corrections, with no recognition penalty',async()=>{
 const {createStreetErrorPractice}=await import('../assets/panda-street-call-pilot-v1.mjs');
 const {createStreetBrain}=await import('../assets/panda-street-shared-brain-v1.mjs');
 const brain=createStreetBrain({storage:null});const c=createStreetCall({topic:'daily',assessReply:brain.assessPracticeReply});
 c.accept();c.answer('吃了');c.answer('我起床七点',{fromSpeech:true,confidence:.99});
 assert.equal(createStreetErrorPractice(c.snapshot()).snapshot().total,0);
 c.answer('我起床七点');c.answer('我起床七点');c.answer('我七点起床');c.answer('看书');c.answer('再见');
 const p=createStreetErrorPractice(c.snapshot());assert.equal(p.snapshot().total,1);
 assert.equal(p.snapshot().card.example,null);assert.ok(p.snapshot().card.why);
 assert.equal(p.answer('').kind,'empty');assert.equal(p.snapshot().attempts,0);
 assert.equal(p.answer('我七点起床。').kind,'matched');assert.equal(p.snapshot().correct,1);assert.equal(p.snapshot().complete,true);
 assert.equal(c.snapshot().stats.grammarErrors,2);
});
test('review hints and mismatches do not count as independent recall or change call result',async()=>{
 const {createStreetErrorPractice}=await import('../assets/panda-street-call-pilot-v1.mjs');
 const snap={state:'complete',stats:{corrections:[{zh:'我七点起床。',py:'Wǒ qī diǎn qǐchuáng.',ru:'Я встаю в семь.',why:'Время перед действием.'},{zh:'我叫小明。',py:'Wǒ jiào Xiǎomíng.',ru:'Меня зовут Сяомин.'}]}};
 const p=createStreetErrorPractice(snap);assert.equal(p.answer('我八点起床').kind,'practice');
 assert.equal(p.snapshot().card.example.zh,'我七点起床。');p.answer('我七点起床');
 p.reveal();p.answer('我叫小明');const result=p.snapshot();
 assert.equal(result.correct,0);assert.equal(result.wrong,1);assert.equal(result.attempts,3);assert.equal(result.complete,true);
 assert.equal(snap.stats.corrections.length,2);
});

test('spaced review is opt-in, due immediately, advances intervals and resets after hints',async()=>{
 const {readStreetReview,setStreetReviewEnabled,saveStreetReview,createStreetSpacedPractice}=await import('../assets/panda-street-call-pilot-v1.mjs');
 const store=new Map(),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 const day=86400000;let now=1700000000000;
 const completed={state:'complete',stats:{corrections:[{zh:'我七点起床。',py:'Wǒ qī diǎn qǐchuáng.',ru:'Я встаю в семь.',why:'Время перед действием.'}]}};
 assert.equal(saveStreetReview(storage,completed,now),false);assert.equal(store.size,0);
 assert.equal(setStreetReviewEnabled(storage,true),true);
 assert.equal(saveStreetReview(storage,{...completed,state:'active'},now),false);
 assert.equal(saveStreetReview(storage,completed,now),true);
 assert.equal(saveStreetReview(storage,completed,now),true);
 assert.equal(readStreetReview(storage,now).due.length,1);
 for(const days of [1,3,7,14,30]){
  const p=createStreetSpacedPractice(storage,()=>now);
  assert.equal(p.snapshot().total,1);
  assert.equal(p.answer('我七点起床').correct,1);
  assert.equal(readStreetReview(storage,now).due.length,0);
  assert.equal(readStreetReview(storage,now).cards[0].dueAt,now+day*days);
  now+=day*days;
 }
 const p=createStreetSpacedPractice(storage,()=>now);p.reveal();p.answer('我七点起床');
 assert.equal(p.snapshot().correct,0);
 assert.equal(readStreetReview(storage,now).cards[0].stage,0);
 assert.equal(readStreetReview(storage,now).cards[0].dueAt,now+day);
});
test('disabling spaced review deletes stored cards and stale practice cannot recreate them',async()=>{
 const {readStreetReview,setStreetReviewEnabled,saveStreetReview,createStreetSpacedPractice,STREET_REVIEW_KEY}=await import('../assets/panda-street-call-pilot-v1.mjs');
 const store=new Map(),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 const now=1700000000000;
 const complete={state:'complete',stats:{corrections:[{zh:'我叫小明。',py:'Wǒ jiào Xiǎomíng.',ru:'Меня зовут Сяомин.'}]}};
 setStreetReviewEnabled(storage,true);saveStreetReview(storage,complete,now);
 const p=createStreetSpacedPractice(storage,()=>now);
 setStreetReviewEnabled(storage,false);assert.equal(store.has(STREET_REVIEW_KEY),false);
 p.answer('我叫小明');assert.equal(p.snapshot().saveFailed,true);
 assert.equal(readStreetReview(storage,now).enabled,false);
 assert.equal(store.size,0);
});

test('transfer tasks use verified rule identity, exclude original phrase and accept reviewed alternative order',async()=>{
 const {createStreetTransferPractice}=await import('../assets/panda-street-call-pilot-v1.mjs');
 const {createStreetBrain}=await import('../assets/panda-street-shared-brain-v1.mjs');
 const brain=createStreetBrain({storage:null});const c=createStreetCall({topic:'daily',assessReply:brain.assessPracticeReply});
 c.accept();c.answer('吃了');c.answer('我起床七点',{fromSpeech:true,confidence:.99});
 assert.equal(createStreetTransferPractice(c.snapshot()).snapshot().total,0);
 c.answer('我起床七点');c.answer('我七点起床');c.answer('看书');c.answer('再见');
 const done=c.snapshot();assert.equal(done.stats.corrections[0].ruleId,'H39');
 const p=createStreetTransferPractice(done);assert.equal(p.snapshot().total,1);
 assert.equal(p.snapshot().card.ru,'Я ложусь спать в десять вечера.');
 assert.equal(p.snapshot().card.example,null);
 assert.equal(p.answer('晚上十点我睡觉').correct,1);assert.equal(p.snapshot().complete,true);
});
test('transfer is conservative with unknown rules, avoids duplicates and excludes all previous examples',async()=>{
 const {createStreetTransferPractice}=await import('../assets/panda-street-call-pilot-v1.mjs');
 const snap={state:'complete',stats:{corrections:[{ruleId:'H39',zh:'我七点起床。'},{ruleId:'H40',zh:'我晚上十点睡觉。'},{ruleId:'H05',zh:'我叫安娜。'},{ruleId:'unknown',zh:'我很好。'}]}};
 const p=createStreetTransferPractice(snap);assert.equal(p.snapshot().total,2);
 assert.equal(p.snapshot().card.ru,'Я иду на работу в восемь.');
 assert.equal(p.answer('我七点起床').kind,'practice');
 assert.equal(p.snapshot().card.example.zh,'我八点去上班。');
 p.answer('我八点去上班');assert.equal(p.snapshot().correct,0);
 assert.equal(p.snapshot().card.ru,'Меня зовут Давид.');
 assert.equal(p.answer('我叫大卫').correct,1);assert.equal(p.snapshot().complete,true);
 assert.equal(createStreetTransferPractice({state:'complete',stats:{corrections:[{zh:'我七点起床。'}]}}).snapshot().total,0);
});
test('spaced storage preserves a reviewed rule id for future transfer use',async()=>{
 const {readStreetReview,setStreetReviewEnabled,saveStreetReview}=await import('../assets/panda-street-call-pilot-v1.mjs');
 const store=new Map(),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 setStreetReviewEnabled(storage,true);
 saveStreetReview(storage,{state:'complete',stats:{corrections:[{ruleId:'H39',zh:'我七点起床。',py:'Wǒ qī diǎn qǐchuáng.',ru:'Я встаю в семь.'}]}},1000);
 assert.equal(readStreetReview(storage,1000).cards[0].ruleId,'H39');
});

test('invalid clock values and contradictory replies trigger clarification without saving facts', () => {
 for (const [topic, setup, bad, good, field] of [
   ['meetings', ['有空','好'], '99点见', '七点见', 'meetingTime'],
   ['daily', ['吃了'], '八点六十分起床', '八点起床', 'morningTime'],
   ['workstudy', [], '不会，我会用电脑', '不会，我不会用电脑', 'computerSkill'],
   ['yesterday', ['看了电影'], '没有，我昨天上班了', '没有，我昨天没有上班', 'yesterdayWork'],
 ]) {
   const call = createStreetCall({topic});
   call.accept();
   setup.forEach(reply => call.answer(reply));
   const before = call.snapshot();
   const clarified = call.answer(bad);
   assert.equal(clarified.kind, 'clarify', bad);
   assert.equal(clarified.index, before.index);
   assert.equal(clarified.sessionFacts[field], undefined);
   assert.equal(clarified.stats.grammarErrors, 0);
   assert.equal(call.answer(good).kind, 'next', good);
   assert.ok(call.snapshot().sessionFacts[field]);
 }
});

test('explicit hobby self-repair updates recap without consuming a turn', () => {
 const call = createStreetCall({topic:'free'});
 call.accept();
 call.answer('我们聊聊爱好吧');
 assert.equal(call.answer('我喜欢看电影').recap[0].zh, '我喜欢看电影。');
 const before = call.snapshot();
 const repaired = call.answer('不是，我喜欢看书');
 assert.equal(repaired.kind, 'reciprocal');
 assert.equal(repaired.stats.accepted, before.stats.accepted);
 assert.deepEqual(repaired.recap.map(line => line.zh), ['我喜欢看书。']);
});

test('daily call understands qualified wake times while keeping clock-only replies distinct',()=>{
 for(const [text,time] of [
  ['我今天八点起床。','八点'],
  ['今天我早上八点半起床了。','八点半'],
  ['昨天七点起床。','七点'],
  ['我通常六点起床。','六点'],
  ['我今天8点起床。','8点'],
 ]){
  const call=createStreetCall({topic:'daily'});
  call.accept();
  call.answer('吃了');
  const r=call.answer(text);
  assert.equal(r.kind,'next',text);
  assert.equal(r.index,2,text);
  assert.equal(r.sessionFacts.morningTime,time,text);
  assert.match(r.sessionFacts.morning,/起床/u);
 }
 const call=createStreetCall({topic:'daily'});
 call.accept();
 call.answer('吃了');
 for(const text of ['我今天八点没起床','我今天八点起床？','我今天晚上八点起床']){
  const r=call.answer(text);
  assert.equal(r.index,1,text);
  assert.equal(r.sessionFacts.morningTime,undefined,text);
 }
 assert.equal(call.answer('我今天99点起床').kind,'clarify');
 assert.equal(call.answer('八点').kind,'clarify');
 assert.equal(call.answer('起床').sessionFacts.morningTime,'八点');
});

test('daily recap preserves the reported day and applies an explicit time correction',()=>{
 const call=createStreetCall({topic:'daily'});
 call.accept();
 call.answer('吃了');
 const wake=call.answer('昨天我早上八点半起床了。');
 assert.deepEqual(wake.recap[0],{
  zh:'我昨天早上八点半起床了。',
  py:'Wǒ zuótiān zǎoshang bā diǎn bàn qǐchuáng le.',
  ru:'Вчера утром в 8:30 встал(а).'
 });
 const correction=call.answer('说错了，七点半。');
 assert.equal(correction.index,wake.index);
 assert.equal(correction.recap[0].zh,'我昨天早上七点半起床了。');
 call.answer('我晚上看书');
 assert.equal(call.answer('回头聊').recap[0].ru,'Вчера утром в 7:30 встал(а).');
});

test('daily recap distinguishes normal routine from a one-off wake time',()=>{
 const call=createStreetCall({topic:'daily'});
 call.accept();
 call.answer('吃了');
 const {recap}=call.answer('我每天七点起床。');
 assert.equal(recap[0].zh,'我每天早上七点起床。');
 assert.equal(recap[0].ru,'Каждое утро в 7:00 встаю.');
});

test('daily recap preserves minute precision in answers and self-corrections',()=>{
 const call=createStreetCall({topic:'daily'});
 call.accept();
 call.answer('吃了');
 const wake=call.answer('我今天八点二十五分起床了。');
 assert.equal(wake.kind,'next');
 assert.equal(wake.recap[0].ru,'Сегодня утром в 8:25 встал(а).');
 const correction=call.answer('说错了，七点零五分。');
 assert.equal(correction.index,wake.index);
 assert.deepEqual(correction.recap[0],{
  zh:'我今天早上七点零五分起床了。',
  py:'Wǒ jīntiān zǎoshang qī diǎn líng wǔ fēn qǐchuáng le.',
  ru:'Сегодня утром в 7:05 встал(а).'
 });
 call.answer('说错了，八点六十分。');
 assert.deepEqual(call.snapshot().recap,correction.recap);
});

test('daily call retains qualified bedtime and corrects it in the recap',()=>{
 const call=createStreetCall({topic:'daily'});
 call.accept();
 call.answer('吃了');
 call.answer('起床');
 for(const text of ['昨天我上午十一点睡觉了。','昨天我晚上十一点没睡觉。','昨天我晚上十一点睡觉了？']){
  const r=call.answer(text);
  assert.equal(r.index,2,text);
  assert.equal(r.sessionFacts.eveningTime,undefined,text);
 }
 const bedtime=call.answer('昨天我晚上十一点十五分睡觉了。');
 assert.equal(bedtime.kind,'next');
 assert.equal(bedtime.sessionFacts.eveningTime,'十一点十五分');
 assert.deepEqual(bedtime.recap.at(-1),{
  zh:'我昨天晚上十一点十五分睡觉了。',
  py:'Wǒ zuótiān wǎnshang shí yī diǎn shí wǔ fēn shuìjiào le.',
  ru:'Вчера вечером в 11:15 лёг/легла спать.'
 });
 const correction=call.answer('说错了，十点半。');
 assert.equal(correction.index,bedtime.index);
 assert.equal(correction.recap.at(-1).zh,'我昨天晚上十点半睡觉了。');
});

test('short evening time survives action clarification and a later correction',()=>{
 const call=createStreetCall({topic:'daily'});
 call.accept();
 call.answer('吃了');
 call.answer('起床');
 const clock=call.answer('十一点二十分');
 assert.equal(clock.kind,'clarify');
 assert.equal(clock.sessionFacts.eveningTime,undefined);
 const action=call.answer('睡觉');
 assert.equal(action.kind,'next');
 assert.equal(action.sessionFacts.eveningTime,'十一点二十分');
 assert.equal(action.recap.at(-1).ru,'Вечером в 11:20 ложусь спать.');
 const correction=call.answer('说错了，十点半。');
 assert.equal(correction.index,action.index);
 assert.equal(correction.recap.at(-1).zh,'我晚上十点半睡觉。');
 assert.equal(correction.recap.at(-1).ru,'Вечером в 10:30 ложусь спать.');
});

test('bedtime accepts both date-first and evening-first word order',()=>{
 for(const [text,expectedZh,expectedRu] of [
  ['我今天晚上十一点睡觉。','我今天晚上十一点睡觉。','Сегодня вечером в 11:00 лёг/легла спать.'],
  ['我晚上十一点睡觉。','我晚上十一点睡觉。','Вечером в 11:00 ложусь спать.'],
  ['我昨天十一点睡觉。','我昨天晚上十一点睡觉。','Вчера вечером в 11:00 лёг/легла спать.']
 ]){
  const call=createStreetCall({topic:'daily'});
  call.accept();
  call.answer('吃了');
  call.answer('起床');
  const result=call.answer(text);
  assert.equal(result.kind,'next',text);
  assert.equal(result.recap.at(-1).zh,expectedZh,text);
  assert.equal(result.recap.at(-1).ru,expectedRu,text);
 }
});

test('daily routine accepts a broader set of natural morning and bedtime forms',()=>{
 const morning=[
  ['我每天早上七点起床。','我每天早上七点起床。','Каждое утро в 7:00 встаю.','每天早上七点'],
  ['我通常六点半起床。','我通常早上六点半起床。','Обычно утром в 6:30 встаю.','六点半'],
  ['我今天早上6点15分起床。','我今天早上六点十五分起床。','Сегодня утром в 6:15 встал(а).','6点15分'],
  ['今天我早上七点零五分起床。','我今天早上七点零五分起床。','Сегодня утром в 7:05 встал(а).','七点零五分'],
  ['我明天早上七点起床。','我明天早上七点起床。','Завтра утром в 7:00 встану.','七点']
 ];
 for(const [text,zh,ru,expectedTime] of morning){
  const call=createStreetCall({topic:'daily'});call.accept();call.answer('吃了');
  const r=call.answer(text);
  assert.equal(r.kind,'next',text);
  assert.equal(r.recap[0].zh,zh,text);
  assert.equal(r.recap[0].ru,ru,text);
  assert.equal(r.sessionFacts.morningTime,expectedTime,text);
 }
 const evening=[
  ['昨晚十一点睡了。','我昨天晚上十一点睡觉了。','Вчера вечером в 11:00 лёг/легла спать.'],
  ['我明天晚上十一点睡觉。','我明天晚上十一点睡觉。','Завтра вечером в 11:00 лягу спать.'],
  ['我每天晚上十一点睡觉。','我每天晚上十一点睡觉。','Каждый вечер в 11:00 ложусь спать.'],
  ['我昨天晚上11点睡觉。','我昨天晚上十一点睡觉。','Вчера вечером в 11:00 лёг/легла спать.']
 ];
 for(const [text,zh,ru] of evening){
  const call=createStreetCall({topic:'daily'});call.accept();call.answer('吃了');call.answer('起床');
  const r=call.answer(text);
  assert.equal(r.kind,'next',text);
  assert.equal(r.recap.at(-1).zh,zh,text);
  assert.equal(r.recap.at(-1).ru,ru,text);
  assert.notEqual(r.sessionFacts.eveningTime,'我',text);
 }
});

test('daily routine does not save negated or time-shifted statements as facts',()=>{
 for(const [slot,invalid] of [
  ['morning',['我每天早上七点没起床。','我每天晚上七点起床。','我明天早上十三点起床。']],
  ['evening',['我昨天晚上十一点没睡觉。','我昨天早上十一点睡觉。','我明天晚上十一点睡觉了。']]
 ]){
  const call=createStreetCall({topic:'daily'});call.accept();call.answer('吃了');
  if(slot==='evening')call.answer('起床');
  for(const text of invalid){
   const r=call.answer(text);
   assert.equal(r.index,slot==='morning'?1:2,text);
   assert.equal(r.sessionFacts[slot+'Time'],undefined,text);
  }
 }
});
