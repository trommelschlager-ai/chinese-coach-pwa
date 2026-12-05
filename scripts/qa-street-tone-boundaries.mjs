// Research only. Estimated intervals are not phonetic ground truth.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {wordPitchShared} from '../assets/panda-pitch-v35-shared.mjs';
import {analyzeCallPromptV30,describeToneEvidence} from '../assets/panda-tone-validator-v6.mjs';
import {CLASSIC_HINT_AUDIO} from '../assets/panda-ai-call-hint-audio-v1.mjs';
const rate=16000;
function decode(input){const args=['-v','error','-i',typeof input==='string'?input:'pipe:0','-ac','1','-ar',String(rate),'-f','f32le','pipe:1'];const b=execFileSync('ffmpeg',args,typeof input==='string'?{}:{input});return Float32Array.from({length:b.length/4},(_,j)=>b.readFloatLE(j*4))}
const source=execFileSync('git',['show','1bf72dc405276347c341b6f3b7e5a65d305de51e:street-hsk2-lesson1-preview/index.html'],{encoding:'utf8'});
const m=[...source.matchAll(/"我有点忙"\s*:\s*"data:audio\/mpeg;base64,([A-Za-z0-9+/=]+)"/g)];assert.equal(m.length,1);
const busy=decode(Buffer.from(m[0][1],'base64'));
const phrases=[{text:'我有点忙',samples:busy},...['我今天很好','我每天早上六点半起床','我今天早上先吃早饭，再去上班'].map(text=>{const clip=CLASSIC_HINT_AUDIO.find(c=>c.zh.replace(/[\p{P}\s]/gu,'')===text.replace(/[\p{P}\s]/gu,''));assert.ok(clip,text);return {text,samples:decode(clip.src)}})];
const rows=[];
for(const {text,samples} of phrases){
 const tokens=[...text.replace(/[\p{P}\s]/gu,'')];assert.ok(samples.length/rate<=12,text+' exceeds pitch limit');
 let peak=0;for(const x of samples)peak=Math.max(peak,Math.abs(x));
 const repeated=new Float32Array(samples.length*2+rate/4);repeated.set(samples);repeated.set(samples,samples.length+rate/4);
 const variants=[['original',samples],['quiet',Float32Array.from(samples,x=>x*.015/(peak||1))],['truncated',samples.slice(0,Math.floor(samples.length*.55))],['repeated',repeated],['silence',new Float32Array(rate)]];
 for(const [variant,pcm] of variants){
 if(pcm.length/rate>12){rows.push({text,variant,skipped:'duration limit'});continue;}
 const buffer={sampleRate:rate,getChannelData:()=>pcm};const points=wordPitchShared(buffer);
 const analysis=analyzeCallPromptV30(buffer,tokens,{precomputedPitch:points});
 assert.equal(analysis.grade,null);assert.notEqual(analysis.canAffectProgress,true);
 const evidence=describeToneEvidence(analysis);
 if(variant==='silence')assert.notEqual(analysis.status,'candidate');
 rows.push({text,variant,seconds:pcm.length/rate,status:analysis.status,grade:null,promptVerified:false,...evidence});
 }
}
const report={method:'Exact Street embedded MP3 and three library phrases. Altered clips are negative controls, not independently labeled syllables. All boundaries provisional. No correctness grades.',rows};
fs.mkdirSync('qa/street-tone-boundaries',{recursive:true});fs.writeFileSync('qa/street-tone-boundaries/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
