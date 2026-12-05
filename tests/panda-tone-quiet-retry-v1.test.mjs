import test from 'node:test';
import assert from 'node:assert/strict';
import {describeRecordedSignal,quietRetryInput} from '../assets/panda-tone-quiet-retry-v1.mjs';
const rate=16000;
function wave(peak,n=rate){return Float32Array.from({length:n},(_,i)=>peak*Math.sin(i*2*Math.PI*180/rate));}
test('quiet retry preserves original pitch samples, bounds gain, restores margins',()=>{
 const trimmed=wave(.01);const raw=new Float32Array(rate*2);raw.set(trimmed,rate/2);
 const copy=trimmed.slice(),r=quietRetryInput(raw,trimmed,rate);
 assert.ok(r);assert.equal(r.gain,8);assert.equal(r.restored,true);
 assert.equal(r.samples.length,raw.length);assert.deepEqual(trimmed,copy);
 assert.ok(Math.max(...r.samples)<=.081);
});
test('silence, isolated click, ordinary full-volume audio do not retry',()=>{
 const silent=new Float32Array(rate);assert.equal(quietRetryInput(silent,silent,rate),null);
 const click=silent.slice();click[100]=.8;assert.equal(quietRetryInput(click,click,rate),null);
 const normal=wave(.3);assert.equal(quietRetryInput(normal,normal,rate),null);
 const hiss=wave(.001);assert.equal(quietRetryInput(hiss,hiss,rate),null);
});
test('diagnostic records actual unamplified signal including silence',()=>{
 const a=wave(.01);assert.deepEqual(describeRecordedSignal(a,rate),{duration:1,peakDb:-40,rmsDb:-43});
 assert.deepEqual(describeRecordedSignal(new Float32Array(rate),rate),{duration:1,peakDb:-160,rmsDb:-160});
});
test('restoring margins with an isolated loud peak cannot clip',()=>{
 const a=wave(.01),raw=new Float32Array(rate*2);raw.set(a,rate/2);raw[0]=.8;
 const r=quietRetryInput(raw,a,rate);assert.ok(r);assert.ok(r.gain<=1.19);assert.ok(Math.max(...r.samples)<=.951);
});
test('nonfinite samples and unsupported rates are rejected',()=>{
 const a=wave(.01);a[4]=NaN;assert.equal(quietRetryInput(a,a,rate),null);assert.equal(describeRecordedSignal(a,rate),null);
 assert.equal(quietRetryInput(wave(.01),wave(.01),1000),null);
});
