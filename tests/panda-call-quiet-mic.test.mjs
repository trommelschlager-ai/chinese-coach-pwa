import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareCallToneAudio} from '../assets/panda-ai-call-tone-targets-v1.mjs';
import {prepareQuietRecognition,createQuietVoiceGate} from '../assets/panda-ai-beginner-speech-v1.mjs';
const rate=16000;
const tone=(amp)=>Float32Array.from({length:rate},(_,i)=>amp*Math.sin(2*Math.PI*(185*i/rate+22*(i/rate)**2)));
test('quiet voice gets bounded digital gain for pitch and recognition',()=>{
 const input=tone(.0008);
 const prepared=prepareCallToneAudio(input);
 assert.equal(prepared.gain,64);
 assert.ok(Math.max(...prepared.samples)>.04);
 const speech=prepareQuietRecognition(input);
 assert.ok(speech&&Math.max(...speech)>.025);
 assert.ok(Math.max(...speech)<=.65);
 assert.ok(Math.max(...input)<.001);
});
test('silence and invalid samples are rejected by speech preparation',()=>{
 assert.equal(prepareQuietRecognition(new Float32Array(rate)),null);
 assert.equal(prepareQuietRecognition(Float32Array.of(NaN)),null);
 assert.equal(prepareCallToneAudio(new Float32Array(rate)).gain,1);
});
test('quiet voice can trigger automatic completion, silence alone cannot',()=>{
 const gate=createQuietVoiceGate();
 assert.equal(gate(.0002,0,1100),false);
 assert.equal(gate(.0002,2000,1100),false);
 assert.equal(gate(.0025,2055,1100),false);
 assert.equal(gate(.0025,2110,1100),false);
 assert.equal(gate(.0003,3000,1100),false);
 assert.equal(gate(.0003,3300,1100),true);
});
test('call worker renders measured quiet voice without grading and refuses digital silence',async()=>{
 const messages=[];
 globalThis.self={postMessage:v=>messages.push(v)};
 try{
  await import('../assets/panda-ai-call-tone-worker-v1.mjs');
  self.onmessage({data:{text:'我是老师',rawOnly:true,gradeEligible:false,sampleRate:rate,samples:tone(.0008)}});
  assert.equal(messages.at(-1).status,'measured');
  assert.ok(messages.at(-1).pitch.length>=10);
  assert.equal(messages.at(-1).grade,null);
  assert.equal(messages.at(-1).canAffectProgress,false);
  self.onmessage({data:{text:'',rawOnly:true,gradeEligible:false,sampleRate:rate,samples:new Float32Array(rate)}});
  assert.equal(messages.at(-1).status,'unavailable');
 }finally{delete globalThis.self;}
});
