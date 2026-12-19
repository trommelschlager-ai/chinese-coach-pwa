import {test} from 'node:test';
import assert from 'node:assert/strict';
import {liveDOM} from './panda-live-dom-fixture.mjs';

const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
test('a complete Go call accepts yes and no, but does not advance for unrelated speech',async()=>{
 for(const answer of ['是的','不是','我是学生']){
  const f=await liveDOM(1,{active:true,params:'call=1&from=hsk1-course'});
  const bridge=f.w.PandaApprovedBridge337;
  const call=bridge.callPilot;
  const phrase=()=>f.el('phrase').textContent;
  async function reach(expected){
   const handled=new Set();
   for(let i=0;i<90;i++){
    for(const audio of f.clips){if(!handled.has(audio)){handled.add(audio);audio.playing();audio.onended?.();}}
    if(phrase()===expected)return;
    await delay(15);
   }
   assert.equal(phrase(),expected);
  }
  try{
   call.accept();
   assert.equal(phrase(),'你好！');
   await reach('你好吗？');
   bridge.send('很好');
   await reach('你是学生吗？');
   if(answer==='是的'){
    bridge.send('月亮');
    assert.equal(call.snapshot().done,false);
    assert.equal(phrase(),'你是学生吗？');
    assert.match(f.el('status').textContent,/月亮.*не поняла, да это или нет/i);
   }
   bridge.send(answer);
   assert.equal(call.snapshot().done,true,answer);
   assert.match(f.el('status').textContent,/диалог завершён/i);
  }finally{f.close();}
 }
});
