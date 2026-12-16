// Research-only: measure actual lesson recordings with the current call pitch
// pipeline, then compare each measured contour to all four target tones.
// The lesson label is nominal, not an independently verified human judgement.
// Off-diagonal cases are controlled mismatches, not genuine learner errors.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {analyzePrompt} from '../assets/panda-tone-validator-v6.mjs';
import {classifyCallTone,prepareCallToneAudio} from '../assets/panda-ai-call-tone-targets-v1.mjs';
const rate=16000;
const fixtures=['妈','麻','马','骂'].map((han,i)=>({han,tone:i+1,file:'assets/lesson1-xiaoxiao-v260/ma'+(i+1)+'.mp3'}));
const mapping=readFileSync('assets/hsk1-first-v189.js','utf8');
const rows=[],hashes=new Set();
for(const f of fixtures){
 assert.ok(mapping.includes(JSON.stringify(f.han)+":'./"+f.file+"'"),'Lesson mapping mismatch '+f.han);
 const hash=createHash('sha256').update(readFileSync(f.file)).digest('hex');
 assert.ok(!hashes.has(hash),'Duplicate recording');hashes.add(hash);
 const bytes=execFileSync('ffmpeg',['-v','error','-i',f.file,'-ac','1','-ar',String(rate),'-f','f32le','pipe:1'],{maxBuffer:8*1024*1024});
 assert.equal(bytes.length%4,0);const samples=new Float32Array(bytes.length/4);
 for(let i=0;i<samples.length;i++)samples[i]=bytes.readFloatLE(i*4);
 const prepared=prepareCallToneAudio(samples);
 const m=analyzePrompt({sampleRate:rate,getChannelData:()=>prepared.samples},[f.han]);
 const shape=m.syllables?.[0]?.contour?.shape??null;
 const results=[1,2,3,4].map(expected=>({expected,decision:classifyCallTone({expected,shape},0,1),sameNominalTone:expected===f.tone}));
 const row={...f,hash,measured:m.status,frames:m.points?.length??0,shape,results};
 rows.push(row);console.log(JSON.stringify(row));
}
const cells=rows.flatMap(r=>r.results);
const same=cells.filter(c=>c.sameNominalTone),different=cells.filter(c=>!c.sameNominalTone);
const count=(a,d)=>a.filter(c=>c.decision===d).length;
const summary={recordings:rows.length,comparisons:cells.length,nominalMatches:{ok:count(same,'ok'),error:count(same,'error'),uncertain:count(same,'uncertain')},nominalMismatches:{ok:count(different,'ok'),error:count(different,'error'),uncertain:count(different,'uncertain')},note:'Four lesson recordings, one nominal example per tone. Not a learner accuracy benchmark. No change to production grading.'};
assert.equal(rows.length,4);assert.equal(cells.length,16);
assert.equal(same.length,4);assert.equal(different.length,12);
assert.ok(cells.every(c=>['ok','error','uncertain'].includes(c.decision)));
mkdirSync('reports',{recursive:true});
writeFileSync('reports/panda-tone-contrast-v612.json',JSON.stringify({summary,rows},null,2)+'\n');
console.log('CONTRAST_SUMMARY '+JSON.stringify(summary));
// Research succeeds when measurements are reported, including uncertain or
// incorrect candidates; it must not imply the classifier passed accuracy QA.


// Follow-up exploratory comparison. Thresholds are fixed before decoding the
// independent human recordings; they are not production grading thresholds.
function candidate(shape){
 if(!Array.isArray(shape)||shape.length!==5||!shape.every(Number.isFinite))return null;
 const [a,b,c,d,e]=shape,range=Math.max(...shape)-Math.min(...shape),net=e-a;
 const valley=Math.min(b,c,d);
 const dip=Math.min(a-valley,e-valley);
 if(dip>=.8&&range>=1.2&&Math.abs(net)<=Math.max(2.5,range*.55))return 3;
 if(net>=2.5&&net>=range*.65&&e>=d-.4)return 2;
 if(net<=-2.5&&-net>=range*.65&&e<=d+.4)return 4;
 if(range<=2.5&&dip<.8)return 1;
 return null;
}
const human=[['妈',1],['他',1],['八',1],['麻',2],['人',2],['十',2],['马',3],['你',3],['好',3],['骂',4],['四',4],['是',4],['不',4]];
const independent=[];
for(const [han,tone] of human){
 const file='assets/course-human/cmn-'+han+'.mp3';
 const hash=createHash('sha256').update(readFileSync(file)).digest('hex');
 assert.ok(!hashes.has(hash),'Duplicate across samples '+file);hashes.add(hash);
 const bytes=execFileSync('ffmpeg',['-v','error','-i',file,'-ac','1','-ar',String(rate),'-f','f32le','pipe:1'],{maxBuffer:8*1024*1024});
 assert.equal(bytes.length%4,0);
 const samples=new Float32Array(bytes.length/4);
 for(let i=0;i<samples.length;i++)samples[i]=bytes.readFloatLE(i*4);
 const prepared=prepareCallToneAudio(samples);
 const m=analyzePrompt({sampleRate:rate,getChannelData:()=>prepared.samples},[han]);
 const shape=m.syllables?.[0]?.contour?.shape??null;
 const row={han,tone,file,hash,shape,frames:m.points?.length??0,baseline:[1,2,3,4].map(expected=>({expected,decision:classifyCallTone({expected,shape},0,1)})),candidate:candidate(shape)};
 independent.push(row);console.log('HUMAN_TONE '+JSON.stringify(row));
}
const report=items=>{
 const out={recordings:items.length,correct:0,wrong:0,uncertain:0,perTone:{}};
 for(const row of items){
  const decision=candidate(row.shape),key=decision===null?'uncertain':decision===row.tone?'correct':'wrong';
  out[key]++;const t=out.perTone[row.tone]??={correct:0,wrong:0,uncertain:0};t[key]++;
 }
 return out;
};
const baselineHuman={correct:0,wrong:0,uncertain:0};
for(const row of independent){
 const ok=row.baseline.filter(x=>x.decision==='ok');
 const key=ok.length!==1?'uncertain':ok[0].expected===row.tone?'correct':'wrong';
 baselineHuman[key]++;
}
const experiment={development:report(rows),independentHuman:report(independent),baselineHuman,disclaimer:'Exploratory isolated syllables with nominal labels, not independently rated learner speech or connected speech. Human recordings from AUDIO-CREDITS.md. No production grading changes.'};
assert.equal(independent.length,13);
console.log('HUMAN_CONTRAST_SUMMARY '+JSON.stringify(experiment));
writeFileSync('reports/panda-tone-contrast-v612.json',JSON.stringify({summary,rows,experiment,independent},null,2)+'\n');
