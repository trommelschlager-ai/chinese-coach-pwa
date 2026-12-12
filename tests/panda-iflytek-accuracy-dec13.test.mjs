import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {worklet} from '../assets/panda-iflytek-accuracy-transport-dec13.mjs';
function setup(){let Processor;const messages=[];class AudioWorkletProcessor{constructor(){this.port={postMessage:v=>messages.push(v)}}}vm.runInNewContext(worklet,{AudioWorkletProcessor,Float32Array,registerProcessor:(_,p)=>Processor=p});return {messages,p:new Processor()};}
test('flush preserves partial frame and emits done once',()=>{const {p,messages}=setup();const a=Float32Array.from({length:2304},(_,i)=>i/2304);p.process([[a]]);p.port.onmessage({data:'flush'});p.port.onmessage({data:'flush'});p.process([[new Float32Array(128)]]);assert.equal(messages.length,3);assert.equal(messages[0].length,2048);assert.deepEqual(messages[1],a.slice(2048));assert.equal(messages[2].done,true);});
test('flush of short clip preserves all samples',()=>{const {p,messages}=setup();p.process([[Float32Array.of(.1,.2)]]);p.port.onmessage({data:'flush'});assert.equal(messages[0].length,2);assert.equal(messages[1].done,true);});
test('flush without pending audio emits only done',()=>{const {p,messages}=setup();p.process([[new Float32Array(2048)]]);p.port.onmessage({data:'flush'});assert.equal(messages.length,2);assert.equal(messages[1].done,true);});
