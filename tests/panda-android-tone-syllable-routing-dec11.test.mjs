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
