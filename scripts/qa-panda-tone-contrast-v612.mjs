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


// Exploratory vowel-trajectory revision. No word-specific exceptions.
// A large discontinuity is an uncertainty signal, never an octave correction.
function candidateV2(shape){
 if(!Array.isArray(shape)||shape.length!==5||!shape.every(Number.isFinite))return null;
 if(shape.some((v,i)=>i>0&&Math.abs(v-shape[i-1])>8))return null;
 const [a,b,c,d,e]=shape,settled=[b,c,d,e];
 const settledRange=Math.max(...settled)-Math.min(...settled);
 // Initial phonation movement followed by a flat vowel is not a sustained rise.
 if(b-a>=.8&&settledRange<=1.25)return 1;
 // A fourth-tone peak may arrive after phonation onset. Require the subsequent
 // measured bins to fall, rather than treating the onset as the entire contour.
 if(b>=a&&b>=c&&c>=d-.4&&d>=e-.4&&b-e>=3&&b-e>=settledRange*.85)return 4;
 return candidate(shape);
}

const {analyzePrompt:analyzeConsensus}=await import('../assets/panda-tone-research-dec11-consensus.mjs');
const checksV2=[{"name":"initial onset then stable vowel","shape":[-2.5695997,0.0783145,0.2179968,-0.1160437,0],"expected":1},{"name":"sustained falling from early peak","shape":[-0.2373035,1.3792589,0.9958258,0,-2.1515458],"expected":4},{"name":"suspected octave discontinuity","shape":[3.4353896,1.6786225,-0.9086213,-13.0536171,0],"expected":null},{"name":"steady pitch","shape":[0.2,0,-0.1,0,0.1],"expected":1},{"name":"sustained rise","shape":[-3,-2,0,2,3],"expected":2},{"name":"dip then rise","shape":[2,0,-2,0,2],"expected":3},{"name":"sustained fall","shape":[3,2,0,-2,-3],"expected":4},{"name":"incomplete contour","shape":[3,null,0,-2,-3],"expected":null}];
for(const c of checksV2)assert.equal(candidateV2(c.shape),c.expected,c.name);
const holdout=[["三",1],["中",1],["吃",1],["高",1],["国",2],["拿",2],["茶",2],["零",2],["五",3],["我",3],["水",3],["小",3],["六",4],["住",4],["大",4],["要",4]];
const newSet=[];
for(const [han,tone] of holdout){
 const file='assets/course-human/cmn-'+han+'.mp3';
 const hash=createHash('sha256').update(readFileSync(file)).digest('hex');
 assert.ok(!hashes.has(hash),'Duplicate across datasets '+file);hashes.add(hash);
 newSet.push({han,tone,file,hash});
}
function remeasure(row){
 const bytes=execFileSync('ffmpeg',['-v','error','-i',row.file,'-ac','1','-ar',String(rate),'-f','f32le','pipe:1'],{maxBuffer:8*1024*1024});
 assert.equal(bytes.length%4,0);const samples=new Float32Array(bytes.length/4);
 for(let i=0;i<samples.length;i++)samples[i]=bytes.readFloatLE(i*4);
 const prepared=prepareCallToneAudio(samples);
 const buffer={sampleRate:rate,getChannelData:()=>prepared.samples};
 const fusion=analyzePrompt(buffer,[row.han]),consensus=analyzeConsensus(buffer,[row.han]);
 const fusionShape=fusion.syllables?.[0]?.contour?.shape??null,consensusShape=consensus.syllables?.[0]?.contour?.shape??null;
 const a=candidateV2(fusionShape),b=candidateV2(consensusShape);
 const consensusOnly=a===null&&b!==null;
 const result={han:row.han,tone:row.tone,file:row.file,sha256:row.hash,fusionShape,consensusShape,fusionFrames:fusion.points?.length??0,consensusFrames:consensus.points?.length??0,prior:candidate(fusionShape),revised:a,alternate:b,agreement:a!==null&&a===b?a:null,recoveryTrial:consensusOnly?b:null};
 console.log('TRAJECTORY '+JSON.stringify(result));return result;
}
const calibration=[...rows,...independent].map(remeasure);
const held=newSet.map(remeasure);
function evaluateSet(items,field){
 const out={correct:0,wrong:0,uncertain:0,perTone:{}};
 for(const item of items){const decision=item[field],key=decision===null?'uncertain':decision===item.tone?'correct':'wrong';out[key]++;const t=out.perTone[item.tone]??={correct:0,wrong:0,uncertain:0};t[key]++}
 return out;
}
const variants=['prior','revised','alternate','agreement'];
const group=items=>Object.fromEntries(variants.map(v=>[v,evaluateSet(items,v)]));
const trajectory={calibration:group(calibration),holdout:group(held),recoveryCandidates:held.filter(x=>x.recoveryTrial!==null).map(x=>({han:x.han,nominal:x.tone,alternate:x.recoveryTrial})),note:'New words held out from rule tuning, from same credited human corpus. Two pitch pipelines are not independent human ratings. Agreement is research only; no production grades.'};
assert.equal(held.length,16);
console.log('TRAJECTORY_SUMMARY '+JSON.stringify(trajectory));
writeFileSync('reports/panda-tone-contrast-v612.json',JSON.stringify({summary,rows,experiment,independent,trajectory,calibration,held},null,2)+'\n');



// Connected speech is a NEW evaluation task: nominal context targets are not
// expert labels of actual recorded pronunciation. Never turn this into grades.
const {callToneTarget}=await import('../assets/panda-ai-call-tone-targets-v1.mjs');
const {lookupApprovedPandaVoice}=await import('../assets/panda-approved-voice-registry-v516.mjs');
const connectedFixtures=[
 ['你好','assets/panda-live-voice-v2/hello.mp3','existing-call'],
 ['很好','assets/panda-live-voice-v2/good.mp3','existing-call'],
 ['早上好','assets/panda-live-voice-v4/p01.mp3','existing-call'],
 ['我是老师','assets/panda-live-voice-v3/p03.mp3','existing-call'],
 ['你好','assets/lesson1-xiaoxiao-v260/nihao.mp3','Xiaoxiao'],
 ['我是学生','assets/lesson1-xiaoxiao-v260/woshixuesheng.mp3','Xiaoxiao'],
 ...['中文','今天','再见','学习','学生','明天','老师','谢谢'].map(zh=>[zh,'assets/course-human/cmn-'+zh+'.mp3','credited-human'])
];
const excluded=[];
for(const zh of ['我很好','我不太好','我也很好','我学习中文','我喜欢中文','你好吗','今天星期一','我每天学中文']){
 const clip=lookupApprovedPandaVoice(zh);
 if(clip?.src&&!clip.start&&!clip.end)connectedFixtures.push([zh,clip.src.replace(/^\.\//,''),'approved-call']);
 else excluded.push({zh,reason:'no exact standalone approved clip'});
}
let response;
globalThis.self={postMessage(value){response=value;}};
await import('../assets/panda-ai-call-tone-worker-v1.mjs');
const handler=self.onmessage;
function contextCandidate(shape,expected){
 if(![1,2,3,4].includes(expected))return null;
 const decision=candidateV2(shape);
 // Nonfinal or final low/falling third tones may overlap fourth tone.
 // A centered contour alone cannot resolve the register distinction.
 if(expected===3&&(decision===4||decision===1))return null;
 return decision;
}
assert.equal(contextCandidate([3,2,0,-2,-3],3),null);
assert.equal(contextCandidate([3,2,0,-2,-3],4),4);
assert.equal(contextCandidate([0,0,0,0,0],0),null);
assert.equal(contextCandidate([0,0,0,0,0],null),null);
const connected=[];
for(const [zh,file,source] of connectedFixtures){
 const target=callToneTarget(zh);
 if(!target?.syllables?.length||target.rawOnly){excluded.push({zh,file,reason:'no checked tone target'});continue}
 if(target.composed){excluded.push({zh,file,reason:'composed target not reviewed'});continue}
 const hash=createHash('sha256').update(readFileSync(file)).digest('hex');
 if(hashes.has(hash)){excluded.push({zh,file,reason:'duplicate audio'});continue}hashes.add(hash);
 const bytes=execFileSync('ffmpeg',['-v','error','-i',file,'-ac','1','-ar',String(rate),'-f','f32le','pipe:1'],{maxBuffer:8*1024*1024});
 assert.equal(bytes.length%4,0);const samples=new Float32Array(bytes.length/4);
 for(let i=0;i<samples.length;i++)samples[i]=bytes.readFloatLE(i*4);
 response=null;handler({data:{samples,sampleRate:rate,text:zh,gradeEligible:false}});
 assert.ok(response,'Worker failed to respond');
 assert.ok(response.syllables?.every(x=>x.grade==='uncertain'),'Research must not assign grades');
 const syllables=target.syllables.map((s,i)=>{
  const measured=response.syllables?.[i],shape=measured?.han===s.han?measured.shape:null;
  return {han:s.han,lexical:s.lexical,expected:s.expected,shape,old:measured?.candidateGrade??'uncertain',isolated:candidateV2(shape),contextual:contextCandidate(shape,s.expected),confirmed:measured?.grade??'uncertain'};
 });
 const row={zh,file,source,hash,boundarySource:response.boundarySource??null,syllables};
 connected.push(row);console.log('CONNECTED_TONE '+JSON.stringify(row));
}
assert.ok(connected.length>=6,'Insufficient connected-speech recordings');
const tallies={nominalMatch:0,nominalMismatch:0,uncertain:0,excludedNeutralOrVariable:0};
const byTone={};
for(const row of connected)for(const s of row.syllables){
 if(![1,2,3,4].includes(s.expected)){tallies.excludedNeutralOrVariable++;continue}
 const key=s.contextual===null?'uncertain':s.contextual===s.expected?'nominalMatch':'nominalMismatch';
 tallies[key]++;const t=byTone[s.expected]??={nominalMatch:0,nominalMismatch:0,uncertain:0};t[key]++;
}
const connectedSummary={recordings:connected.length,tallies,byTone,excluded,note:'Estimated syllable boundaries and nominal contextual tone targets only. Mismatches are not confirmed pronunciation errors. No grades on learner audio.'};
console.log('CONNECTED_SUMMARY '+JSON.stringify(connectedSummary));
writeFileSync('reports/panda-tone-contrast-v612.json',JSON.stringify({summary,rows,experiment,independent,trajectory,calibration,held,connectedSummary,connected},null,2)+'\n');



// Boundary sensitivity audit: reuse the current V6 pitch track, vary only
// the estimated internal boundaries. These are stress tests, not annotations.
// Agreement across estimates cannot establish phonetic alignment or a grade.
const {performance}=await import('node:perf_hooks');
function medianPitch(values){
 const sorted=values.slice().sort((a,b)=>a-b);
 return (sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2;
}
function contourFromExistingPoints(points,start,end){
 const voiced=points.filter(p=>p.t>=start&&p.t<end);
 if(voiced.length<8)return null;
 const span=voiced.at(-1).t-voiced[0].t;
 if(span<.05||span<(end-start)*.35)return null;
 const bins=Array.from({length:5},()=>[]);
 for(const point of voiced){
  const bin=Math.min(4,Math.floor(5*(point.t-voiced[0].t)/span));
  bins[bin].push(12*Math.log2(point.hz));
 }
 const levels=bins.map(bin=>bin.length?medianPitch(bin):null);
 if(levels[0]===null||levels[4]===null||levels.filter(v=>v!==null).length<4)return null;
 const center=medianPitch(levels.filter(v=>v!==null));
 return levels.map(v=>v===null?null:v-center);
}
function perturb(bounds,index,delta){
 if(index<=0||index>=bounds.length-1)return null;
 const out=bounds.slice();out[index]+=delta;
 return out.every((v,i)=>i===0||v-out[i-1]>=.07-1e-9)?out:null;
}
assert.equal(perturb([0,.2,.4],1,.04)[1],.24000000000000002);
assert.equal(perturb([0,.1,.2],1,.08),null);
assert.equal(perturb([0,.2,.4],0,.04),null);
const boundaryRows=[];
for(const row of connected){
 const bytes=execFileSync('ffmpeg',['-v','error','-i',row.file,'-ac','1','-ar',String(rate),'-f','f32le','pipe:1'],{maxBuffer:8*1024*1024});
 const samples=new Float32Array(bytes.length/4);
 for(let i=0;i<samples.length;i++)samples[i]=bytes.readFloatLE(i*4);
 const prepared=prepareCallToneAudio(samples),buffer={sampleRate:rate,getChannelData:()=>prepared.samples},tokens=row.syllables.map(s=>s.han);
 const start=performance.now(),fusion=analyzePrompt(buffer,tokens),fusionMs=performance.now()-start;
 const altStart=performance.now(),alt=analyzeConsensus(buffer,tokens),altMs=performance.now()-altStart;
 if(fusion.status!=='candidate'||fusion.syllables.length!==tokens.length){
  boundaryRows.push({zh:row.zh,file:row.file,unavailable:true,syllables:row.syllables.map(s=>({han:s.han,expected:s.expected,baseline:null,stable:null,paired:null}))});continue;
 }
 const bounds=[fusion.syllables[0].start,...fusion.syllables.map(s=>s.end)];
 const base=fusion.syllables.map((s,i)=>{
  const recalculated=contourFromExistingPoints(fusion.points,s.start,s.end);
  assert.deepEqual(recalculated,s.contour?.shape??null,'Independent boundary audit must reproduce original measured bins');
  return contextCandidate(recalculated,row.syllables[i].expected);
 });
 const sets=base.map(v=>[v]);
 for(let i=1;i<bounds.length-1;i++)for(const delta of [-.08,-.04,.04,.08]){
  const shifted=perturb(bounds,i,delta);
  if(!shifted)continue;
  for(const k of [i-1,i])sets[k].push(contextCandidate(contourFromExistingPoints(fusion.points,shifted[k],shifted[k+1]),row.syllables[k].expected));
 }
 const alternateValid=alt.status==='candidate'&&alt.syllables.length===tokens.length;
 const alternateBounds=alternateValid?[alt.syllables[0].start,...alt.syllables.map(s=>s.end)]:null;
 const syllables=row.syllables.map((s,i)=>{
  const stable=sets[i].length>=3&&base[i]!==null&&sets[i].every(v=>v===base[i])?base[i]:null;
  const alternate=alternateValid?contextCandidate(alt.syllables[i].contour?.shape,s.expected):null;
  return {han:s.han,expected:s.expected,baseline:base[i],shiftedDecisions:sets[i],stable,alternate,paired:stable!==null&&stable===alternate?stable:null};
 });
 const item={zh:row.zh,file:row.file,bounds,alternateBounds,internalDifferencesMs:alternateBounds?bounds.slice(1,-1).map((v,i)=>Math.round(Math.abs(v-alternateBounds[i+1])*1000)):[],fusionMs:Math.round(fusionMs),alternateMs:Math.round(altMs),syllables};
 boundaryRows.push(item);console.log('BOUNDARY_STRESS '+JSON.stringify(item));
}
function boundaryTally(field){
 const out={match:0,mismatch:0,uncertain:0,excluded:0};
 for(const row of boundaryRows)for(const s of row.syllables){
  if(![1,2,3,4].includes(s.expected)){out.excluded++;continue}
  const val=s[field];out[val==null?'uncertain':val===s.expected?'match':'mismatch']++;
 }
 return out;
}
const stressSummary={recordings:boundaryRows.length,baseline:boundaryTally('baseline'),stable:boundaryTally('stable'),stableAndAlternate:boundaryTally('paired'),note:'Boundary offsets are hypothetical, not ground truth. Stable decisions are not confirmed tones or errors. Timing measured in CI, not Android.'};
console.log('BOUNDARY_SUMMARY '+JSON.stringify(stressSummary));
writeFileSync('reports/panda-tone-contrast-v612.json',JSON.stringify({summary,rows,experiment,independent,trajectory,calibration,held,connectedSummary,connected,stressSummary,boundaryRows},null,2)+'\n');
