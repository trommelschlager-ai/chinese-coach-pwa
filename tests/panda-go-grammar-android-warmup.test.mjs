import {test} from 'node:test';
import assert from 'node:assert/strict';
import {liveDOM} from './panda-live-dom-fixture.mjs';

test('the Android travel scene warms the bundled on-device recognizer without opening the microphone',async()=>{
 const sessions=[];
 globalThis.Worker=class{constructor(url){sessions.push(url.href);queueMicrotask(()=>this.onmessage?.({data:{type:'ready'}}));}terminate(){}};
 const f=await liveDOM(1,{active:true,params:'call=1&from=hsk1-course&scene=travel&lessonFlow=travel',userAgent:'Mozilla/5.0 Android Chrome Mobile'});
 let requested=0;
 try{
  Object.defineProperty(f.w.navigator,'mediaDevices',{configurable:true,value:{getUserMedia(){requested++;throw Error('unexpected microphone request before the user taps');}}});
  const b=f.w.PandaApprovedBridge337;b.callPilot.accept();
  for(let i=0;i<90&&!sessions.length;i++)await new Promise(r=>setTimeout(r,12));
  assert.equal(b.snapshot().current.hanzi,'你去过上海吗？');
  assert.equal(requested,0);
  assert.equal(sessions.length,1);
  assert.match(sessions[0],/panda-tone-lab-v35\/assets\/panda-phrase-sherpa-worker-v1\.js/);
 }finally{f.close();delete globalThis.Worker;}
});
