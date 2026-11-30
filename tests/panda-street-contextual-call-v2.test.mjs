import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreetCall} from '../assets/panda-street-call-pilot-v1.mjs';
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
