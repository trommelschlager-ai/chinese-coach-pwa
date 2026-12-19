import {test} from 'node:test';
import assert from 'node:assert/strict';
import {liveDOM} from './panda-live-dom-fixture.mjs';

const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
test('the first dialogue can be replayed in the same connection after finishing',async()=>{
 const f=await liveDOM(1,{active:true,params:'call=1&from=hsk1-course'});
 const bridge=f.w.PandaApprovedBridge337,call=bridge.callPilot;
 const phrase=()=>f.el('phrase').textContent;
 const handled=new Set();
 async function reach(expected){
  for(let i=0;i<260;i++){
   for(const audio of f.clips)if(!handled.has(audio)){handled.add(audio);audio.playing();audio.onended?.();}
   if(phrase()===expected&&call.snapshot().connected)return;
   await delay(15);
  }
  assert.equal(phrase(),expected);
 }
 async function finish(answer){
  await reach('你好吗？');bridge.send('很好');await reach('你是学生吗？');
  bridge.send(answer);assert.equal(call.snapshot().done,true);
 }
 try{
  globalThis.MutationObserver=f.w.MutationObserver;
  globalThis.getComputedStyle=f.w.getComputedStyle.bind(f.w);
  if(!('innerText' in f.w.HTMLElement.prototype))Object.defineProperty(f.w.HTMLElement.prototype,'innerText',{get(){return this.textContent;}});
  globalThis.ResizeObserver=class {observe(){} disconnect(){}};
  await import('../assets/panda-ai-call-pilot-v1.mjs?repeat-ui-test');
  const root=f.w.document.querySelector('#pg-classic-call');
  root.querySelector('.pgc-answer').click();
  await finish('是的');
  const repeat=root.querySelector('.pgc-text-main');
  for(let i=0;i<35&&repeat.textContent!=='Пройти заново';i++)await delay(15);
  assert.equal(repeat.textContent,'Пройти заново');
  assert.equal(repeat.disabled,false);
  const timer=root.querySelector('time');
  const url=f.w.location.href,completion=f.w.localStorage.getItem('pg-panda-voice-pilot-v1-last');
  assert.ok(completion);
  repeat.click();
  assert.equal(root.dataset.phase,'active');
  assert.equal(root.querySelector('time'),timer);
  assert.equal(f.w.location.href,url);
  assert.equal(bridge.callPilot,call);
  assert.equal(call.snapshot().connected,true);
  assert.equal(call.snapshot().done,false);
  assert.equal(phrase(),'你好！');
  assert.equal(f.w.localStorage.getItem('pg-panda-voice-pilot-v1-last'),completion);
  assert.equal(call.restartLesson(),false,'do not restart an unfinished round');
  await finish('不是');
 }finally{f.close();}
});
