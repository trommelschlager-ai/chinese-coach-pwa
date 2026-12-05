// Identical-output gate for V35. Real recordings + attenuated copies + synthetic/noise.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import {wordPitch} from '../assets/panda-pitch-v5-fusion.mjs';
import {wordPitchShared} from '../assets/panda-pitch-v35-shared.mjs';
import {prepareCallToneAudio} from '../assets/panda-ai-call-tone-targets-v1.mjs';
import {lookupClassicHintAudio} from '../assets/panda-ai-call-hint-audio-v1.mjs';
import {lookupApprovedPandaVoice} from '../assets/panda-approved-voice-registry-v516.mjs';
const cases=[];
for(const phrase of ['你好','我很好','我是学生','早上好','中午好','下午好','晚上好']){
 const clip=lookupClassicHintAudio(phrase)||lookupApprovedPandaVoice(phrase);
 assert.ok(clip?.src,phrase);
 const src=clip.src.replace(/^\.\//,'');
 const bytes=execFileSync('ffmpeg',['-v','error','-i',src,'-ac','1','-ar','16000','-f','f32le','pipe:1']);
 const samples=new Float32Array(bytes.length/4);let peak=0;
 for(let i=0;i<samples.length;i++){samples[i]=bytes.readFloatLE(i*4);peak=Math.max(peak,Math.abs(samples[i]));}
 cases.push([phrase,16000,prepareCallToneAudio(samples).samples]);
 cases.push([phrase+' quiet',16000,prepareCallToneAudio(Float32Array.from(samples,v=>v*.015/peak)).samples]);
}
for(const rate of [8000,16000,44100,48000]){
 const n=Math.round(rate*1.1),silence=new Float32Array(n),noise=new Float32Array(n),rise=new Float32Array(n);let seed=12345,phase=0;
 for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise[i]=(seed/4294967296-.5)*.04;phase+=2*Math.PI*(90+240*i/n)/rate;rise[i]=.08*(Math.sin(phase)+.4*Math.sin(2*phase));}
 cases.push(['silence '+rate,rate,silence],['noise '+rate,rate,noise],['rise '+rate,rate,rise]);
}
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
const rows=[];
for(const [name,sampleRate,samples] of cases){
 const buffer={sampleRate,getChannelData:()=>samples};
 const reference=wordPitch(buffer),optimized=wordPitchShared(buffer);
 assert.deepEqual(optimized,reference,name+' must preserve every measured point exactly');
 const old=[],next=[];
 for(let i=0;i<3;i++){for(const [fn,times] of (i%2?[[wordPitchShared,next],[wordPitch,old]]:[[wordPitch,old],[wordPitchShared,next]])){
   const t=performance.now();fn(buffer);times.push(performance.now()-t);
 }}
 rows.push({name,frames:reference.length,oldMs:+median(old).toFixed(2),newMs:+median(next).toFixed(2)});
}
const real=rows.slice(0,14),oldMs=real.reduce((n,r)=>n+r.oldMs,0),newMs=real.reduce((n,r)=>n+r.newMs,0);
const result={cases:rows.length,exact:rows.length,referenceFrames:rows.reduce((n,r)=>n+r.frames,0),oldMs,newMs,speedup:oldMs/newMs,rows};
fs.mkdirSync('qa/panda-pitch-v35',{recursive:true});fs.writeFileSync('qa/panda-pitch-v35/comparison.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
assert.ok(newMs<oldMs*.85,'V35 must reduce total median calculation time by at least 15% on reference recordings');
