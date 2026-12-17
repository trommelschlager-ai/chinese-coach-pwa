import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import vm from 'node:vm';
import {performance} from 'node:perf_hooks';
import {wordPitch} from '../assets/panda-pitch-v5-fusion.mjs';
import {measurePreview} from '../assets/panda-tone-fast-preview-v612.mjs';
const ctx={window:{}};vm.runInNewContext(readFileSync('assets/hsk2-lesson1-voice-v459.js','utf8'),ctx);
const voices=ctx.window.PandaGoHSK2Lesson1NativeAudioV459;
const oldMs=[],newMs=[],rows=[];
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
for(const [phrase,uri] of Object.entries(voices)){
 const d=spawnSync('ffmpeg',['-v','error','-i','pipe:0','-f','f32le','-ac','1','-ar','16000','pipe:1'],{input:Buffer.from(uri.split(',')[1],'base64'),maxBuffer:4e6});
 if(d.status!==0||!d.stdout.length)throw Error('decode failed');
 const x=new Float32Array(d.stdout.length/4);for(let i=0;i<x.length;i++)x[i]=d.stdout.readFloatLE(i*4);
 const buffer={sampleRate:16000,getChannelData:()=>x};
 let a,b;for(let i=0;i<4;i++){
  let t=performance.now();a=wordPitch(buffer);if(i)oldMs.push(performance.now()-t);
  t=performance.now();b=measurePreview(x,16000);if(i)newMs.push(performance.now()-t);
 }
 rows.push({phrase,duration:Math.round(x.length/16)/1000,oldVoiced:a.length,newVoiced:b.voicedFrames??0,newStatus:b.status});
}
const p95=a=>[...a].sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1];
console.log(JSON.stringify({clips:rows.length,iterations:oldMs.length,baselineMedianMs:median(oldMs),previewMedianMs:median(newMs),baselineP95Ms:p95(oldMs),previewP95Ms:p95(newMs),rows},null,2));
