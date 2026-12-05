// Isolated-tone research only. Never used for lesson grading.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {wordPitchShared} from '../assets/panda-pitch-v35-shared.mjs';
import {wordPitch} from '../assets/panda-pitch-v5-fusion.mjs';
const corpus=process.env.NATIVE_CORPUS;
assert.equal(execFileSync('git',['-C',corpus,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),'8477f953d4c2665d2e2d9db95f02da7d178da84a');
const dir=path.join(corpus,'audio'), groups=new Map();
for(const file of fs.readdirSync(dir).sort()){
 const m=file.match(/^([a-z]+)([1-4])_([FM]V\d+)\.mp3$/);
 if(!m)continue;
 const [,syllable,tone,voice]=m,key=syllable+'|'+voice;
 if(!groups.has(key))groups.set(key,[]);
 groups.get(key).push({file,syllable,tone:+tone,voice});
}
const hash=s=>crypto.createHash('sha256').update('panda-tone-20261206-fixed:'+s).digest('hex');
const quartets=[...groups.values()].filter(g=>new Set(g.map(r=>r.tone)).size===4);
const voices=[...new Set(quartets.map(g=>g[0].voice))].sort();
assert.ok(voices.length>=2,'Need distinct corpus voice IDs');
const common=[...new Set(quartets.map(g=>g[0].syllable))].filter(s=>voices.every(v=>quartets.some(g=>g[0].syllable===s&&g[0].voice===v))).sort((a,b)=>hash(a).localeCompare(hash(b))).slice(0,60);
assert.ok(common.length>=20,'Need enough complete quartets across speakers');
const test=new Set(common.slice(0,Math.floor(common.length/3)));
const dev=new Set(common.slice(test.size,test.size+Math.floor(common.length/3)));
const train=new Set(common.filter(s=>!test.has(s)&&!dev.has(s)));
const median=a=>{const b=[...a].sort((a,b)=>a-b);return b.length?(b[(b.length-1)>>1]+b[b.length>>1])/2:null};
function feature(points){
 const pts=points.filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.hz)&&p.hz>0);
 if(pts.length<8||pts.at(-1).t-pts[0].t<.07)return null;
 const first=pts[0].t,span=pts.at(-1).t-first;
 const bins=Array.from({length:5},()=>[]);
 for(const p of pts)bins[Math.min(4,Math.floor(5*(p.t-first)/span))].push(12*Math.log2(p.hz));
 const a=bins.map(median),center=median(a.filter(x=>x!==null));
 if(a[0]===null||a[4]===null||a.filter(x=>x!==null).length<4)return null;
 return a.map(x=>x===null?null:x-center);
}
const rows=[];
for(const group of quartets.filter(g=>common.includes(g[0].syllable))){
 for(const r of group){
 const raw=execFileSync('ffmpeg',['-v','error','-i',path.join(dir,r.file),'-ac','1','-ar','16000','-f','f32le','pipe:1']);
 const samples=Float32Array.from({length:raw.length/4},(_,j)=>raw.readFloatLE(j*4));
 const buffer={sampleRate:16000,getChannelData:()=>samples};
 rows.push({...r,sha256:crypto.createHash('sha256').update(raw).digest('hex'),v35:feature(wordPitchShared(buffer)),v5:feature(wordPitch(buffer))});
 }}
assert.equal(new Set(rows.map(r=>r.sha256)).size,rows.length,'Duplicate audio across source recordings');
const distance=(a,b)=>{if(!a||!b)return Infinity;const p=a.flatMap((x,i)=>x===null||b[i]===null?[]:[(x-b[i])**2]);return p.length>=4?Math.sqrt(p.reduce((a,b)=>a+b,0)/p.length):Infinity};
function predict(r,bank,key){
 if(!r[key])return null;
 const ranked=[1,2,3,4].map(t=>{const d=bank.filter(x=>x.tone===t).map(x=>distance(r[key],x[key])).filter(Number.isFinite).sort((a,b)=>a-b);return {tone:t,d:d.length>=3?median(d.slice(0,3)):Infinity}}).sort((a,b)=>a.d-b.d);
 if(!ranked.every(x=>Number.isFinite(x.d)))return null;
 return {tone:ranked[0].tone,distance:ranked[0].d,margin:ranked[1].d-ranked[0].d};
}
const thresholds=[0,.25,.5,1,1.5,2];
function metrics(preds,threshold){
 const confusion=Array.from({length:4},()=>[0,0,0,0,0]);let accepted=0,correct=0;
 for(const {tone,p} of preds){const out=p&&p.margin>=threshold?p.tone:0;confusion[tone-1][out?out-1:4]++;if(out){accepted++;if(out===tone)correct++;}}
 // Each true recording also has three wrong prompted tones. One wrong
 // classification can falsely accept one of those prompts; abstentions do not.
 return {n:preds.length,accepted,correct,wrongAccepted:accepted-correct,abstained:preds.length-accepted,coverage:accepted/preds.length,accuracyAmongAccepted:accepted?correct/accepted:null,wrongPromptAcceptRate:(accepted-correct)/(3*preds.length),correctPromptNotAcceptedRate:1-correct/preds.length,confusion};
}
const reports=[];
for(const key of ['v5','v35'])for(const voice of voices){
 const bank=rows.filter(r=>r.voice!==voice&&train.has(r.syllable));
 const calibration=rows.filter(r=>r.voice!==voice&&dev.has(r.syllable)).map(r=>({tone:r.tone,p:predict(r,bank,key)}));
 const heldout=rows.filter(r=>r.voice===voice&&test.has(r.syllable)).map(r=>({tone:r.tone,p:predict(r,bank,key)}));
 // Predeclared exploratory criterion. Select threshold using development only.
 // If no threshold passes, report no candidate instead of tuning on held-out data.
 const table=thresholds.map(t=>({threshold:t,...metrics(calibration,t)}));
 const chosen=table.filter(r=>r.coverage>=.60&&r.accuracyAmongAccepted>=.95&&r.wrongPromptAcceptRate<=.02).sort((a,b)=>b.coverage-a.coverage||a.threshold-b.threshold)[0]??null;
 reports.push({engine:key,heldoutVoice:voice,training:bank.length,development:table,selectedThreshold:chosen?.threshold??null,heldoutUnfiltered:metrics(heldout,0),heldoutSelected:chosen?metrics(heldout,chosen.threshold):null});
}
const report={scope:'Tone Perfect corpus labels; isolated syllables only; fixed distinct syllables and heldout voice IDs; previously used corpus, not independent learner validation; no automatic grades',voices,train:[...train],development:[...dev],test:[...test],recordings:rows.length,reports};
fs.mkdirSync('qa/street-tone-classification',{recursive:true});fs.writeFileSync('qa/street-tone-classification/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({scope:report.scope,voices,recordings:rows.length,train:train.size,development:dev.size,test:test.size,reports:reports.map(({development,...r})=>r)},null,2));
