import test from 'node:test';
import assert from 'node:assert/strict';
import {asrUploadSamples as trim} from './panda-iat-tail-v1.mjs';
test('removes 730 ms of trailing silence and preserves leading silence, mid-phrase pause and quiet ending',()=>{
 const x=new Float32Array(16000*3);
 x.fill(.018,3200,11200);x.fill(.013,24000,30000);x.fill(.0012,30000,31200);
 const fast=trim(x);
 assert.equal(x.length,48000);assert.equal(fast.length,36320);
 assert.deepEqual(fast.slice(0,31200),x.slice(0,31200));
});
test('short/noisy/empty/non-16k recordings are unchanged',()=>{
 const short=new Float32Array(8000);const noise=new Float32Array(48000).fill(.002);
 const silent=new Float32Array(48000);const close=new Float32Array(16000).fill(.009,5500,12500);
 for(const x of [short,noise,silent,close])assert.equal(trim(x),x);
 assert.equal(trim(noise,48000),noise);
});
