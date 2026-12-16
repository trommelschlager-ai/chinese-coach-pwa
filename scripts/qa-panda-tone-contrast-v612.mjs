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
