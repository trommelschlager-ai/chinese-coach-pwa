import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreetCall} from '../assets/panda-street-call-pilot-v1.mjs';

function practice(topic){const call=createStreetCall({topic});call.accept();return call;}

test('meal semantics accepts natural completed and not-yet-eaten variants',()=>{
 for(const [text,meaning] of [
  ['我刚刚吃完饭了呀','eaten'],
  ['我吃饱了呀','eaten'],
  ['我还没有吃东西呢','not-eaten'],
  ['我还没来得及吃','not-eaten']
 ]){
  const call=practice('daily');
  const result=call.answer(text);
  assert.equal(result.kind,'next',text);
  assert.equal(result.stats.semantic,1,text);
  assert.equal(result.sessionFacts.lastSemantic.intent,meaning,text);
  assert.equal(result.index,1,text);
 }
});

test('meeting semantics handles availability statements without demanding a fixed phrase',()=>{
 for(const [text,canonical] of [
  ['我明天有事','没时间'],
  ['明天我有安排','没时间'],
  ['我明天可以','有时间'],
  ['明天没问题','有时间']
 ]){
  const call=practice('meetings');
  const result=call.answer(text);
  assert.equal(result.kind,'next',text);
  assert.equal(result.stats.semantic,1,text);
  assert.equal(result.sessionFacts.meetingAvailability,canonical,text);
 }
});

test('busy semantics understands everyday paraphrases but does not collapse negation or questions',()=>{
 for(const [text,canonical] of [
  ['我今天事情很多','很忙'],
  ['工作太多了','很忙'],
  ['我今天没什么安排','不忙'],
  ['今天事情不多嘛','不忙']
 ]){
  const call=practice('workstudy');
  call.answer('会');
  const result=call.answer(text);
  assert.equal(result.kind,'next',text);
  assert.equal(result.stats.semantic,1,text);
  assert.equal(result.sessionFacts.lastSemantic.canonical,canonical,text);
 }
 const naturalDirect=practice('workstudy');
 naturalDirect.answer('会');
 const direct=naturalDirect.answer('我不太忙');
 assert.equal(direct.kind,'next');
 const workIsAmbiguous=practice('meetings');
 const ambiguous=workIsAmbiguous.answer('我明天要上班');
 assert.notEqual(ambiguous.kind,'next');
 assert.equal(ambiguous.index,0);
 assert.notEqual(ambiguous.sessionFacts.meetingAvailability,'没时间');
 for(const [topic,setup,text] of [
  ['daily',[],'我不吃饭'],
  ['daily',[],'我还没吃饱'],
  ['meetings',[],'我明天有空吗？'],
  ['workstudy',['会'],'我今天不忙吗？']
 ]){
  const call=practice(topic);setup.forEach(value=>call.answer(value));
  const result=call.answer(text);
  assert.notEqual(result.stats.semantic,1,text);
  assert.equal(result.index,topic==='workstudy'?1:0,text);
 }
});
