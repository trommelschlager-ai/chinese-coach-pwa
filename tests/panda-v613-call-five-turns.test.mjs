import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {liveDOM} from './panda-live-dom-fixture.mjs';

test('five replies in the actual HSK1 call screen follow the lesson context',async()=>{
 const f=await liveDOM(1,{params:'call=1&from=hsk1-course&entry=lesson-call-step',active:true});
 const b=f.w.PandaApprovedBridge337;
 const current=()=>b.snapshot().current.hanzi??b.snapshot().current.panda;
 try{
  b.callPilot.accept();
  f.clips.at(-1)?.onended?.();
  await wait(300);
  assert.equal(current(),'你好吗？');
  for(const [input,next] of [
   ['很好','你是学生吗？'],
   ['是的','你学习中文吗？'],
   ['对，我每天学汉语。','你为什么学习中文？'],
   ['因为我想去中国。','你每天学中文吗？'],
   ['有时候。',null]
  ]){
   f.send(input);
   assert(b.snapshot().history.some(turn=>turn.who==='you'&&turn.hanzi===input),input);
   if(next)assert.equal(current(),next);
   else assert.notEqual(current(),'你每天学中文吗？');
   assert(b.snapshot().audioAvailable,'No approved recording for '+current());
  }
  assert.equal(b.callPilot.snapshot().connected,true);
 }finally{b.callPilot.hangup();f.close();}
});
