import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareQuietSpeech} from '../assets/panda-ai-beginner-speech-v1.mjs';
const rate=16000;
test('ignore silence, low steady noise and isolated clicks',()=>{
 const signal=new Float32Array(rate*4);
 assert.equal(prepareQuietSpeech(signal,rate),null);
 signal.fill(.0007);
 signal[100]=.02;
 assert.equal(prepareQuietSpeech(signal,rate),null);
});
test('preserve the original recording and the pause between quiet words',()=>{
 const x=new Float32Array(rate*9);
 for(const start of [rate*3,rate*4.5])for(let i=0;i<3200;i++)x[start+i]=.009*Math.sin(i*.1);
 const original=x.slice();
 const y=prepareQuietSpeech(x,rate);
 assert.deepEqual(x,original);
 assert.ok(y.length<x.length);
 const first=y.findIndex(v=>v>.02);
 assert.ok(first>0);
 assert.ok(y[first+24000]>.02);
 assert.equal(y[first+12000],0);
});
test('ordinary recordings stay untouched',()=>{
 const x=new Float32Array(rate).fill(.08);
 assert.equal(prepareQuietSpeech(x,rate),x);
});
