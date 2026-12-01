import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreetCall} from '../assets/panda-street-call-pilot-v1.mjs';

const callFor=topic=>{const call=createStreetCall({topic});call.accept();return call;};

test('explicit correction of meal updates the accepted session fact without consuming a turn',()=>{
 const call=callFor('daily');
 const first=call.answer('吃了');
 assert.equal(first.kind,'next');
 assert.equal(first.sessionFacts.meal,'吃了');
 const acceptedBefore=first.stats.accepted;
 const correction=call.answer('说错了，我还没吃饭');
 assert.equal(correction.kind,'reciprocal');
 assert.equal(correction.aside.zh,'哦，我知道了。');
 assert.equal(correction.index,first.index);
 assert.equal(correction.sessionFacts.meal,'还没吃');
 assert.equal(correction.stats.accepted,acceptedBefore);
 assert.equal(correction.stats.context,1);
 assert.equal(correction.stats.grammarErrors,0);
 assert.equal(correction.turn.prompt.zh,'你早上做什么？');
});

test('unsupported meal correction cannot erase or invent a negated fact',()=>{
 const call=callFor('daily');
 const first=call.answer('吃了');
 for(const text of ['说错了，我不吃饭','说错了，我还没吃饱','说错了，我吃了吗？']){
  const result=call.answer(text);
  assert.equal(result.index,first.index,text);
  assert.equal(result.sessionFacts.meal,'吃了',text);
  assert.notEqual(result.kind,'reciprocal',text);
 }
});

test('correcting meeting availability from free to unavailable skips the invite steps',()=>{
 const call=callFor('meetings');
 const first=call.answer('明天有空');
 assert.equal(first.index,1);
 assert.equal(first.turn.prompt.zh,'一起吃饭吧！');
 const acceptedBefore=first.stats.accepted;
 const correction=call.answer('不对，我明天没空');
 assert.equal(correction.kind,'reciprocal');
 assert.equal(correction.index,1);
 assert.equal(correction.sessionFacts.meetingAvailability,'明天没空');
 assert.equal(correction.stats.accepted,acceptedBefore);
 assert.equal(correction.turn.prompt.zh,'先走啦！');
 assert.equal(correction.stats.context,1);
});

test('correcting meeting availability from unavailable to free restores the invite flow',()=>{
 const call=callFor('meetings');
 const first=call.answer('我明天没空');
 assert.equal(first.index,1);
 assert.equal(first.turn.prompt.zh,'先走啦！');
 const correction=call.answer('说错了，我明天有空');
 assert.equal(correction.kind,'reciprocal');
 assert.equal(correction.index,1);
 assert.equal(correction.sessionFacts.meetingAvailability,'我明天有空');
 assert.equal(correction.turn.prompt.zh,'一起吃饭吧！');
 assert.equal(correction.stats.accepted,first.stats.accepted);
});

test('spoken self-corrections are shown for transcript confirmation before any fact changes',()=>{
 const cases=[
  {topic:'daily',setup:['吃了'],spoken:'说错了，我还没吃饭',field:'meal',before:'吃了',after:'还没吃'},
  {topic:'meetings',setup:['我明天有空'],spoken:'不对，我明天没空',field:'meetingAvailability',before:'明天有空',after:'明天没空'},
  {topic:'daily',setup:['吃了','八点','起床'],spoken:'说错了，是七点半',field:'morningTime',before:'八点',after:'七点半'},
  {topic:'hobby',setup:['听音乐'],spoken:'说错了，我喜欢看书',field:'hobby',before:'听音乐',after:'我喜欢看书'}
 ];
 for(const item of cases){
  const call=callFor(item.topic);
  item.setup.forEach(text=>call.answer(text));
  const before=call.snapshot();
  const result=call.answer(item.spoken,{fromSpeech:true,confidence:.99});
  assert.equal(result.kind,'verify',item.topic);
  assert.equal(result.index,before.index,item.topic);
  assert.equal(result.sessionFacts[item.field],item.before,item.topic);
  assert.equal(result.stats.accepted,before.stats.accepted,item.topic);
  assert.equal(result.stats.recognitionChecks,1,item.topic);
  assert.equal(result.stats.grammarErrors,0,item.topic);
  const applied=call.answer(item.spoken);
  assert.equal(applied.kind,'reciprocal',item.topic);
  assert.equal(applied.sessionFacts[item.field],item.after,item.topic);
  assert.equal(applied.stats.accepted,before.stats.accepted,item.topic);
 }
});

test('low-confidence spoken self-correction remains uncommitted and retryable',()=>{
 const call=callFor('daily');call.answer('吃了');
 const before=call.snapshot();
 const result=call.answer('说错了，我还没吃饭',{fromSpeech:true,confidence:.4});
 assert.equal(result.kind,'uncertain');
 assert.equal(result.index,before.index);
 assert.equal(result.sessionFacts.meal,'吃了');
 assert.equal(result.stats.accepted,before.stats.accepted);
 assert.equal(result.stats.grammarErrors,0);
});
