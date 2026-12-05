// Isolated-tone research only. Never used for lesson grading.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {wordPitchShared} from '../assets/panda-pitch-v35-shared.mjs';
import {wordPitch} from '../assets/panda-pitch-v5-fusion.mjs';
import {toneFeatures,featureDistance} from '../assets/panda-tone-isolated-features-v1.mjs';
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
// The pinned Tonely mirror contains contrast pairs, not the complete
// Tone Perfect corpus. Only compare tone labels available in both voices.
// No missing tone is synthesized; all four classes must be represented
// in each partition, with disjoint syllables and a held-out voice.
const inventory=[...groups.values()].flat();
const voices=[...new Set(inventory.map(r=>r.voice))].sort();
assert.ok(voices.length>=2,'Need distinct corpus voice IDs');
const shared=new Map();
for(const syllable of new Set(inventory.map(r=>r.syllable))){
 const tones=[1,2,3,4].filter(t=>voices.every(v=>inventory.some(r=>r.syllable===syllable&&r.tone===t&&r.voice===v)));
 if(tones.length>=2)shared.set(syllable,tones);
}
const common=[...shared.keys()].sort((a,b)=>hash(a).localeCompare(hash(b))).slice(0,60);
console.log('CORPUS_INVENTORY',JSON.stringify({voices,files:inventory.length,sharedContrastSyllables:shared.size,completeQuartets:[...shared.values()].filter(t=>t.length===4).length,selected:common.length}));
assert.ok(common.length>=20,'Need enough shared contrast syllables');
const counts=set=>[1,2,3,4].map(t=>[...set].filter(s=>shared.get(s).includes(t)).length);
let split=null;
// Partition by labels only, before extracting any audio features. Never
// choose a partition based on a model's predictions or held-out accuracy.
for(let seed=0;seed<256&&!split;seed++){
 const ordered=[...common].sort((a,b)=>hash(seed+':'+a).localeCompare(hash(seed+':'+b)));
 const k=Math.floor(ordered.length/3);
 const test=new Set(ordered.slice(0,k)),dev=new Set(ordered.slice(k,k*2)),train=new Set(ordered.slice(k*2));
 if(counts(train).every(n=>n>=3)&&counts(dev).every(n=>n>=3)&&counts(test).every(n=>n>=3))split={train,dev,test,seed};
}
assert.ok(split,'Insufficient representation of all four labels in disjoint syllable splits');
const {train,dev,test}=split;
const selection=inventory.filter(r=>common.includes(r.syllable)&&shared.get(r.syllable).includes(r.tone));
console.log('SPLIT_LABEL_COUNTS_PER_VOICE',JSON.stringify({seed:split.seed,train:counts(train),development:counts(dev),test:counts(test)}));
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
for(const r of selection){
 const raw=execFileSync('ffmpeg',['-v','error','-i',path.join(dir,r.file),'-ac','1','-ar','16000','-f','f32le','pipe:1']);
 const samples=Float32Array.from({length:raw.length/4},(_,j)=>raw.readFloatLE(j*4));
 const buffer={sampleRate:16000,getChannelData:()=>samples};
 const points=wordPitchShared(buffer),trajectory=toneFeatures(points);
 const level=points.length>=8?median(points.map(p=>12*Math.log2(p.hz))):null;
 rows.push({...r,sha256:crypto.createHash('sha256').update(raw).digest('hex'),v35:feature(points),v5:feature(wordPitch(buffer)),trajectory,level});
 }
assert.equal(new Set(rows.map(r=>r.sha256)).size,rows.length,'Duplicate audio across source recordings');
const distance=(a,b)=>{if(!a||!b)return Infinity;const p=a.flatMap((x,i)=>x===null||b[i]===null?[]:[(x-b[i])**2]);return p.length>=4?Math.sqrt(p.reduce((a,b)=>a+b,0)/p.length):Infinity};
function predict(r,bank,key,method='shape'){
 if(!r[key])return null;
 const ranked=[1,2,3,4].map(t=>{const d=bank.filter(x=>x.tone===t).map(x=>key==='register'?registerDistance(r[key],x[key]):key==='trajectory'?featureDistance(r[key],x[key],method):distance(r[key],x[key])).filter(Number.isFinite).sort((a,b)=>a-b);return {tone:t,d:d.length>=3?median(d.slice(0,3)):Infinity}}).sort((a,b)=>a.d-b.d);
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
// Separate, explicitly supervised speaker calibration on first-tone clips.
// Test speaker calibration uses only development syllables, never test audio.
// This models a user completing a short known-tone calibration exercise.
// Not an uncalibrated or independent speaker-generalization result.
const reports=[];
function calibrationLevel(voice,partition){
 const levels=rows.filter(r=>r.voice===voice&&partition.has(r.syllable)&&r.tone===1&&Number.isFinite(r.level)).map(r=>r.level);
 return levels.length>=3?median(levels):null;
}
function withRegister(r,level){
 return {...r,register:r.trajectory&&Number.isFinite(r.level)&&Number.isFinite(level)?{...r.trajectory,register:r.level-level}:null};
}
function registerDistance(a,b){
 if(!a||!b)return Infinity;
 const d=featureDistance(a,b,'trajectory-duration');
 return Math.sqrt(d*d+.8*(a.register-b.register)**2);
}
for(const [key,method] of [['v5','shape'],['v35','shape'],['trajectory','trajectory'],['trajectory','trajectory-duration']])for(const voice of voices){
 const bank=rows.filter(r=>r.voice!==voice&&train.has(r.syllable));
 const calibration=rows.filter(r=>r.voice!==voice&&dev.has(r.syllable)).map(r=>({tone:r.tone,p:predict(r,bank,key,method)}));
 const heldout=rows.filter(r=>r.voice===voice&&test.has(r.syllable)).map(r=>({tone:r.tone,p:predict(r,bank,key,method)}));
 // Predeclared exploratory criterion. Select threshold using development only.
 // If no threshold passes, report no candidate instead of tuning on held-out data.
 const table=thresholds.map(t=>({threshold:t,...metrics(calibration,t)}));
 const chosen=table.filter(r=>r.coverage>=.60&&r.accuracyAmongAccepted>=.95&&r.wrongPromptAcceptRate<=.02).sort((a,b)=>b.coverage-a.coverage||a.threshold-b.threshold)[0]??null;
 reports.push({engine:key,method,heldoutVoice:voice,training:bank.length,development:table,selectedThreshold:chosen?.threshold??null,heldoutUnfiltered:metrics(heldout,0),heldoutSelected:chosen?metrics(heldout,chosen.threshold):null});
}
for(const voice of voices){
 const others=voices.filter(v=>v!==voice);
 const bases=new Map(others.map(v=>[v,calibrationLevel(v,train)]));
 const targetBase=calibrationLevel(voice,dev);
 const bank=rows.filter(r=>r.voice!==voice&&train.has(r.syllable)).map(r=>withRegister(r,bases.get(r.voice)));
 const calibration=rows.filter(r=>r.voice!==voice&&dev.has(r.syllable)).map(r=>({tone:r.tone,p:predict(withRegister(r,bases.get(r.voice)),bank,'register')}));
 const heldout=rows.filter(r=>r.voice===voice&&test.has(r.syllable)).map(r=>({tone:r.tone,p:predict(withRegister(r,targetBase),bank,'register')}));
 const table=thresholds.map(t=>({threshold:t,...metrics(calibration,t)}));
 const chosen=table.filter(r=>r.coverage>=.60&&r.accuracyAmongAccepted>=.95&&r.wrongPromptAcceptRate<=.02).sort((a,b)=>b.coverage-a.coverage||a.threshold-b.threshold)[0]??null;
 reports.push({engine:'v35',method:'speaker-calibrated-register',heldoutVoice:voice,training:bank.length,calibrationSource:'known first-tone development clips of held-out voice; distinct from test syllables',calibrationAvailable:Number.isFinite(targetBase),development:table,selectedThreshold:chosen?.threshold??null,heldoutUnfiltered:metrics(heldout,0),heldoutSelected:chosen?metrics(heldout,chosen.threshold):null});
}
const report={scope:'Tone Perfect contrast-pair subset in pinned Tonely mirror; isolated syllables, incomplete per-syllable tone sets; all four labels represented per partition; disjoint syllables and held-out voice; previously used corpus and inspected test results, retrospective comparison only; fresh independent learner evaluation required; no automatic grades',voices,splitSeed:split.seed,labelCountsPerVoice:{train:counts(train),development:counts(dev),test:counts(test)},train:[...train],development:[...dev],test:[...test],recordings:rows.length,reports};
fs.mkdirSync('qa/street-tone-classification',{recursive:true});fs.writeFileSync('qa/street-tone-classification/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({scope:report.scope,voices,recordings:rows.length,train:train.size,development:dev.size,test:test.size,reports:reports.map(({development,...r})=>r)},null,2));
