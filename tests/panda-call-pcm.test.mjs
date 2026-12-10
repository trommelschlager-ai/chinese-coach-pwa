import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pcmWave,callPCMData} from '../assets/panda-call-pcm-v1.mjs';
test('PCM WAV retains rate and original floats',async()=>{
 for(const rate of [16000,44100,48000]){
 const samples=new Float32Array([-1,-.5,0,.5,1]);const blob=pcmWave(samples,rate);const v=new DataView(await blob.arrayBuffer());
 assert.equal(blob.type,'audio/wav');assert.equal(v.getUint32(24,true),rate);assert.equal(v.getUint16(22,true),1);assert.equal(v.getUint32(40,true),10);assert.equal(v.getInt16(44,true),-32768);assert.equal(v.getInt16(52,true),32767);assert.equal(callPCMData(blob).samples,samples);
 }
});
test('worklet retains all samples and outputs silence',async()=>{
 const code=await readFile(new URL('../assets/panda-call-pcm-processor-v1.js',import.meta.url),'utf8');let Processor;const messages=[];
 class Base{constructor(){this.port={postMessage:d=>messages.push(d)}}}
 new Function('AudioWorkletProcessor','registerProcessor','sampleRate',code)(Base,(_,p)=>Processor=p,16000);
 const p=new Processor();const source=Float32Array.from({length:2305},(_,i)=>i/2305);
 for(let i=0;i<source.length;i+=127){const out=new Float32Array(127).fill(1);p.process([[source.subarray(i,i+127)]],[[out]]);assert(out.every(x=>x===0));}
 p.port.onmessage({data:'stop'});assert.equal(messages.at(-1).total,source.length);assert.deepEqual(messages.filter(m=>m.type==='pcm').flatMap(m=>Array.from(m.samples)),Array.from(source));assert.equal(p.process([],[]),false);
});
