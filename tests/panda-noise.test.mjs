import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpeechGate} from '../assets/panda-ai-beginner-speech-v1.mjs';
function simulate(levels,delay=1100){
 const gate=createSpeechGate(.003,delay);
 let now=0;
 for(const [count,rms] of levels)for(let i=0;i<count;i++){
  now+=55;
  if(gate.update(typeof rms==='function'?rms(i):rms,now))return now;
 }
 return null;
}
for(const noise of [0,.002,.005,.009,.015]){
 test('finish after speech above background '+noise,()=>{
  const floor=i=>noise*(1+.08*Math.sin(i));
  assert.equal(simulate([[12,floor],[14,.06],[55,floor]]),47*55);
  assert.equal(simulate([[100,floor]]),null);
 });
}
test('do not cut a slow answer, a sustained vowel, or a quiet beginning',()=>{
 assert.equal(simulate([[12,.006],[14,.05],[25,.006],[11,.04],[45,.006]],1700),93*55);
 assert.equal(simulate([[65,.02],[25,0]]),86*55);
 assert.equal(simulate([[4,.0035],[25,0]]),25*55);
 assert.equal(simulate([[100,0],[1,.08],[50,0]]),null);
});
