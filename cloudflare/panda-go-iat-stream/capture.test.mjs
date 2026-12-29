import test from 'node:test';
import assert from 'node:assert/strict';
import {recordCloudPcm} from './public/speech-v5-capture.mjs';
let current;
const node=()=>({connect(){},disconnect(){}});
globalThis.window={AudioContext:class{
 constructor(){this.sampleRate=16000;this.audioWorklet={addModule:async()=>{}};this.destination={}}
 resume(){return Promise.resolve()}
 close(){return Promise.resolve()}
 createMediaStreamSource(){return node()}
 createGain(){return {...node(),gain:{value:1}}}
},AudioWorkletNode:class{}};
globalThis.AudioWorkletNode=class{
 constructor(){current=this;this.port={onmessage:null,postMessage:()=>{this.stopped=true;this.port.onmessage?.({data:{done:true}})}};}
 connect(){}
 disconnect(){}
 push(a){if(!this.stopped)this.port.onmessage?.({data:a});}
};
Object.defineProperty(globalThis.navigator,"mediaDevices",{value:{getUserMedia:async()=>({})},configurable:true});
const micLease={acquire:async()=>({getTracks:()=>[]})};
async function capture(blocks){
 let received=0;const r=recordCloudPcm({autoStop:true,endSilenceMs:1350,micLease,onChunk:a=>received+=a.length});
 assert.equal(await r.ready,true);let stoppedAt=null,count=0;
 for(const x of blocks){current.push(x);count+=x.length;if(current.stopped){stoppedAt=count;break}}
 r.stop();
 const out=await r.result;return {received,stoppedAt,out};
}
function tone(n=2048){return Float32Array.from({length:n},(_,i)=>Math.sin(i/9)*.025)}
function quiet(n=2048){return new Float32Array(n)}
test('a 1.92-second internal hesitation does not interrupt a two-part answer',async()=>{
 const blocks=[...Array.from({length:8},()=>tone()),...Array.from({length:15},()=>quiet()),...Array.from({length:8},()=>tone())];
 const result=await capture(blocks);assert.equal(result.stoppedAt,null);assert.equal(result.out.samples.length,blocks.length*2048);assert.equal(result.received,blocks.length*2048);
});
test('a continuous 12-second spoken answer reaches the sender without truncation',async()=>{
 const blocks=Array.from({length:94},()=>tone());const result=await capture(blocks);
 assert.equal(result.stoppedAt,null);assert.equal(result.out.samples.length,blocks.length*2048);assert.equal(result.received,blocks.length*2048);
});
test('a long silence still finalizes naturally',async()=>{
 const blocks=[...Array.from({length:8},()=>tone()),...Array.from({length:25},()=>quiet())];const result=await capture(blocks);
 assert.ok(result.stoppedAt>=16000*3.4&&result.stoppedAt<=16000*4.0);
});
