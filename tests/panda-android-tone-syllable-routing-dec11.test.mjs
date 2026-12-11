import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCallToneCapture} from '../assets/panda-ai-call-tone-capture-quiet-trial-v1.mjs';
test('same Android PCM is routed to known syllables without assigning a grade',()=>{
 const previous=globalThis.Worker;
 const jobs=[];
 class MockWorker {
  constructor(){jobs.push(this);}
  postMessage(data){this.data=data;}
  terminate(){this.terminated=true;}
 }
 globalThis.Worker=MockWorker;
 const capture=createCallToneCapture({gradeEnabled:true});
 try {
  const recording={samples:new Float32Array(1600).fill(.01),sampleRate:16000,duration:.1};
  capture.fromSamples(recording);
  assert.equal(jobs[0].data.rawOnly,true);
  capture.fromSamples(recording,'你好');
  assert.equal(jobs[0].terminated,true);
  assert.equal(jobs[1].data.rawOnly,false);
  assert.equal(jobs[1].data.text,'你好');
  assert.equal(jobs[1].data.gradeEligible,false);
  assert.notEqual(jobs[1].data.samples,recording.samples);
  jobs[1].onmessage({data:{status:'measured',syllables:[{han:'你',shape:[-3,-2,0,2,3]},{han:'好',shape:[1,-2,-3,-1,2]}]}});
  assert.equal(capture.snapshot().referenceOnly,true);
  assert.equal(capture.snapshot().syllables.length,2);
  assert.equal(capture.snapshot().canAffectProgress,false);
  capture.fromSamples(recording,'早上好');
  assert.equal(jobs[2].data.text,'早上好');
  assert.equal(jobs[2].data.rawOnly,false);
  capture.fromSamples(recording,'未知词语');
  assert.equal(jobs[3].data.rawOnly,true);
 } finally {capture.reset();globalThis.Worker=previous;}
});
test('Android core forwards recognized text and pilot uses new cached assets',()=>{
 const core=readFileSync(new URL('../assets/panda-hsk2-preview-core-quiet-trial-v1.mjs',import.meta.url),'utf8');
 const ui=readFileSync(new URL('../assets/panda-go-quiet-tone-ui-v1.mjs',import.meta.url),'utf8');
 const html=readFileSync(new URL('../panda-go-quiet-mic-trial.html',import.meta.url),'utf8');
 assert.match(core,/callTone\?\.fromSamples\(recording,text\)/);
 assert.match(core,/\?850:1100/);
 assert.match(html,/panda-call-boot/);
 assert.match(html,/modulepreload/);
 assert.match(ui,/result\.referenceOnly\?'uncertain':result\.syllables\[i\]\.grade/);
 assert.match(html,/panda-go-quiet-tone-ui-v1\.mjs\?v=5/);
 assert.match(html,/panda-hsk2-preview-core-quiet-trial-v1\.mjs\?v=5/);
});

test('actual tone worker measures synthetic pitch and rejects silence without inventing grades',async()=>{
 const oldSelf=globalThis.self;
 let result;
 globalThis.self={postMessage(value){result=value;}};
 try {
  await import('../assets/panda-ai-call-tone-worker-quiet-trial-v1.mjs');
  const rate=16000,samples=new Float32Array(rate*2);
  let phase=0;
  for(let i=0;i<samples.length;i++){
   const t=i/rate,first=t>=.15&&t<.85,second=t>=1.05&&t<1.75;
   if(!first&&!second)continue;
   const u=first?(t-.15)/.7:(t-1.05)/.7;
   const hz=first?145+65*u:190-65*Math.sin(Math.PI*u);
   phase+=2*Math.PI*hz/rate;
   const envelope=Math.min(1,u*18,(1-u)*18);
   samples[i]=.16*envelope*(Math.sin(phase)+.2*Math.sin(2*phase));
  }
  self.onmessage({data:{samples,sampleRate:rate,rawOnly:true,gradeEligible:false}});
  assert.equal(result.status,'measured');
  assert.ok(result.pitch.length>=10);
  assert.deepEqual(result.syllables,[]);
  assert.equal(result.canAffectProgress,false);
  self.onmessage({data:{samples,sampleRate:rate,text:'你好',gradeEligible:false}});
  assert.equal(result.status,'measured');
  assert.ok(result.pitch.length>=10);
  assert.ok(result.syllables.length===0||result.syllables.length===2);
  assert.ok(result.syllables.every(s=>s.grade==='uncertain'));
  assert.equal(result.canAffectProgress,false);
  self.onmessage({data:{samples:new Float32Array(rate),sampleRate:rate,text:'你好',gradeEligible:true}});
  assert.equal(result.status,'unavailable');
  assert.equal(result.pitch.length,0);
  assert.ok(result.syllables.every(s=>!s.shape?.some(Number.isFinite)&&s.grade!=='error'));
 } finally {if(oldSelf===undefined)delete globalThis.self;else globalThis.self=oldSelf;}
});
