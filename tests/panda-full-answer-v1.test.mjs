import test from 'node:test';
import assert from 'node:assert/strict';
import {liveDOM} from './panda-live-dom-fixture.mjs';
import {movieChoiceAnswer,normalizeAnswer,normalizeRoutineRepeat,planRoutineClarification} from '../assets/panda-hsk2-basic-context-v1.mjs?v=5';
import {fullDayAnswer} from '../assets/panda-hsk2-day-understanding-v1.mjs';

test('film choice accepts both natural variants and expands a fragment',()=>{
 for(const answer of ['我想看喜剧','我想看喜剧片','我想看一部喜剧片']){
  assert.equal(movieChoiceAnswer(answer)?.repeat,false);
 }
 for(const answer of ['喜剧','喜剧片','想看喜剧']){
  assert.equal(movieChoiceAnswer(answer)?.repeat,true);
  assert.equal(movieChoiceAnswer(answer)?.phrase[0],'我想看喜剧片。');
 }
 assert.equal(movieChoiceAnswer('我想看《功夫》')?.repeat,false);
 assert.equal(movieChoiceAnswer('纪录片')?.phrase[0],'我想看纪录片。');
 assert.equal(movieChoiceAnswer('还没想好')?.phrase[0],'我还没想好。');
 assert.equal(movieChoiceAnswer('我不想看电影')?.next[0],'我们换个话题吧。');
 for(const unrelated of ['非常好','我喜欢喜剧片','喜剧？','我想看书'])assert.equal(movieChoiceAnswer(unrelated),null);
});

test('My Day expands a contextual short answer and preserves time, negation and intention',()=>{
 for(const [short,index,full] of [
  ['七点',0,'我七点起床。'],['七点半左右',0,'我七点半左右起床。'],
  ['刷牙',1,'我起床以后刷牙。'],['不吃',2,'我早上不吃早饭。'],
  ['没吃',2,'我今天没吃早饭。'],['九点',3,'我九点去上班。'],
  ['不上班',3,'我不上班。'],['十点',4,'我晚上十点睡觉。']
 ])assert.equal(fullDayAnswer(short,index)?.[0],full,short);
 for(const [answer,index] of [['我七点起床',0],['二十五点',0],['七点？',0],['七点起床',0],['想刷牙',1],['七点',2]]) {
  assert.equal(fullDayAnswer(answer,index),null,answer);
 }
 assert.equal(normalizeAnswer('我想看喜剧片。'),'我想看喜剧片');
});

test('Non-Stop clarifies a bare clock after a greeting and models only a confirmed action',()=>{
 const time=planRoutineClarification('8点','你好吗？');
 assert.equal(time.question[0],'你八点做什么？');
 assert.deepEqual(time.spoken,['bā diǎn','В 8:00.']);
 assert.equal(time.model,undefined);
 const answer=planRoutineClarification('睡觉',time.question[0],time.context);
 assert.equal(answer.model[0],'我八点睡觉。');
 assert.equal(planRoutineClarification('睡觉','你想吃什么？',time.context),null);
 assert.equal(normalizeRoutineRepeat('我8点睡觉'),normalizeRoutineRepeat(answer.model[0]));
 assert.equal(planRoutineClarification('八点','你几点吃饭？').model[0],'我八点吃饭。');
 assert.equal(planRoutineClarification('25点','你好吗？'),null);
});

test('Non-Stop follows contextual refusal, hunger and a full time statement',()=>{
 const sleep=planRoutineClarification('我8点睡觉','你好吗？');
 assert.equal(sleep.question[0],'你说的是早上还是晚上？');
 assert.deepEqual(sleep.spoken,['Wǒ bā diǎn shuìjiào.','Я ложусь спать в 8:00.']);
 assert.equal(planRoutineClarification('晚上',sleep.question[0],sleep.context).model[0],'我晚上八点睡觉。');
 assert(planRoutineClarification('我八点去上班','你好吗？'));
 assert.equal(planRoutineClarification('我很饿','你好吗？').question[0],'你想吃什么？');
 assert.equal(planRoutineClarification('不想','那你休息一下吧。').model[0],'我不想休息。');
 assert.equal(planRoutineClarification('不想','你好吗？').question[0],'你不想做什么？');
});


test('published Non-Stop entry resolves all four screenshot inputs through the live engine',async()=>{
 const f=await liveDOM(null,{active:true});
 try{
  const bridge=f.w.PandaApprovedBridge337;
  const last=()=>bridge.snapshot().history.at(-1);
  bridge.setMode('nonstop');
  f.send('8点');
  assert.equal(last().hanzi,'你八点做什么？');
  assert.equal(bridge.snapshot().awaitingFullAnswer,false);
  f.send('睡觉');
  assert.equal(last().hanzi,'我八点睡觉。');
  assert.equal(bridge.snapshot().awaitingFullAnswer,true);
  f.send('我8点睡觉');
  assert.equal(bridge.snapshot().awaitingFullAnswer,false);
  f.send('我8点睡觉');
  assert.equal(last().hanzi,'你说的是早上还是晚上？');
  f.send('我很饿');
  assert.equal(last().hanzi,'你想吃什么？');
  f.send('我今天很累');
  assert.match(last().hanzi,/休息/);
  f.send('不想');
  assert.equal(last().hanzi,'我不想休息。');
  assert.equal(bridge.snapshot().awaitingFullAnswer,true);
  f.send('我不想休息');
  assert.equal(last().hanzi,'你今天想做什么？');
 }finally{f.close()}
});
