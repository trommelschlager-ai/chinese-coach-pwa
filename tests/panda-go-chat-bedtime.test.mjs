import {test} from 'node:test';
import assert from 'node:assert/strict';
import {liveDOM} from './panda-live-dom-fixture.mjs';

for (const [mode,input,time] of [
 ['short','我晚上8点睡觉','20:00'],
 ['short','我晚上八点半睡觉','20:30'],
 ['nonstop','我晚上十一点睡觉','23:00'],
]){
 test(mode+' accepts '+input+' without asking for a full sentence again',async()=>{
  const f=await liveDOM(null,{active:true});
  const b=f.w.PandaApprovedBridge337;
  try{
   if(mode==='nonstop')b.setMode(mode);
   b.send('睡觉');
   assert.equal(b.snapshot().history.at(-1).hanzi,'你晚上几点睡觉？');
   b.send(input);
   const [user,panda]=b.snapshot().history.slice(-2);
   assert.equal(user.hanzi,input);
   assert.match(user.pinyin,/shuìjiào/);
   assert.ok(user.ru?.includes(time));
   assert.equal(panda.hanzi,'你早上吃早饭吗？');
   assert.equal(b.snapshot().awaitingFullAnswer,false);
  }finally{f.close();}
 });
}

test('an invalid hour or a wake-up time is not accepted as a bedtime',async()=>{
 for(const input of ['我晚上29点睡觉','我晚上8点起床','我晚上8点睡觉吗？']){
  const f=await liveDOM(null,{active:true});
  const b=f.w.PandaApprovedBridge337;
  try{
   b.send('睡觉');
   b.send(input);
   assert.notEqual(b.snapshot().history.at(-1).hanzi,'你早上吃早饭吗？');
  }finally{f.close();}
 }
});
