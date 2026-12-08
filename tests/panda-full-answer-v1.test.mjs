import test from 'node:test';
import assert from 'node:assert/strict';
import {movieChoiceAnswer,normalizeAnswer} from '../assets/panda-hsk2-basic-context-v1.mjs?v=5';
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
