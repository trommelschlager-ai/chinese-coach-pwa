import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {measuredPitchRuns} from '../assets/panda-tone-dec11-measured-runs.mjs';
import {performance} from 'node:perf_hooks';
import {callToneTarget,prepareCallToneAudio} from '../assets/panda-ai-call-tone-targets-dec11-test.mjs';
import {analyzePrompt as analyzeConsensus} from '../assets/panda-tone-research-dec11-consensus.mjs';
import {analyzePrompt as analyzeCandidate} from '../assets/panda-tone-research-dec11-voiced.mjs';
import {lookupApprovedPandaVoice} from '../assets/panda-approved-voice-registry-v516.mjs';
const fixtures=[['你好','assets/panda-live-voice-v2/hello.mp3'],['很好','assets/panda-live-voice-v2/good.mp3'],['谢谢','assets/panda-live-voice-v2/thanks.mp3'],['早上好','assets/panda-live-voice-v4/p01.mp3']];
for(const zh of ['我很好','我很好谢谢']){
 const clip=lookupApprovedPandaVoice(zh);
 if(clip?.src && !clip.start && !clip.end)fixtures.push([zh,clip.src.replace(/^\.\//,'')]);
 else console.log(JSON.stringify({zh,status:'no exact standalone fixture'}));
}
let response;
globalThis.self={postMessage(value){response=value;}};
await import('../assets/panda-ai-call-tone-worker-dec11-test.mjs');
const baselineHandler=self.onmessage;
await import('../assets/panda-ai-call-tone-worker-dec11-runs.mjs');
const integratedHandler=self.onmessage;
let integratedPassed=0,integratedMeasured=0;
let consensusMeasured=0,consensusPassed=0,runMeasured=0,runPassed=0;
// A real gap must remain a gap. No artificial line through silence.
const synthetic=[...Array.from({length:9},(_,i)=>({t:.02+i*.005,hz:180+i})),...Array.from({length:9},(_,i)=>({t:.14+i*.005,hz:200+i}))];
assert.equal(measuredPitchRuns(synthetic,0,.2).length,2);
assert.deepEqual(measuredPitchRuns([],0,.2),[]);
assert.deepEqual(measuredPitchRuns([{t:.1,hz:200}],0,.2),[]);
let failed=0,candidatePassed=0,candidateMeasured=0,totalSyllables=0,baselineMeasured=0;
for(const [zh,file] of fixtures){
 if(!existsSync(file)){console.log(JSON.stringify({zh,file,status:'missing fixture'}));failed++;continue;}
 const raw=execFileSync('ffmpeg',['-v','error','-i',file,'-ac','1','-ar','16000','-f','f32le','pipe:1']);
 const samples=new Float32Array(raw.length/4);
 for(let i=0;i<samples.length;i++)samples[i]=raw.readFloatLE(i*4);
 response=null;
 const t=performance.now();
 baselineHandler({data:{samples,sampleRate:16000,text:zh,gradeEligible:false}});
 const expected=callToneTarget(zh)?.syllables.length;
 const measured=response?.syllables?.filter(x=>x.shape?.filter(Number.isFinite).length>=4).length??0;
 const prepared=prepareCallToneAudio(samples);
 const t2=performance.now();
 const candidate=analyzeCandidate({sampleRate:16000,getChannelData:()=>prepared.samples},callToneTarget(zh).syllables.map(s=>s.han));
 const candidateMs=Math.round(performance.now()-t2);
 const candidateCount=candidate.syllables?.filter(s=>s.contour?.shape?.filter(Number.isFinite).length>=4).length??0;
 candidateMeasured+=candidateCount; baselineMeasured+=measured; totalSyllables+=expected;
 if(candidateCount===expected)candidatePassed++;
 console.log(JSON.stringify({variant:'voicing-aware-research',zh,ms:candidateMs,expected,measured:candidateCount,syllables:candidate.syllables?.map(s=>({han:s.token,start:s.start,end:s.end,voicedFrames:candidate.points.filter(p=>p.t>=s.start&&p.t<s.end).length,shape:s.contour?.shape??null}))}));
 const t3=performance.now();
 const consensus=analyzeConsensus({sampleRate:16000,getChannelData:()=>prepared.samples},callToneTarget(zh).syllables.map(s=>s.han));
 const consensusMs=Math.round(performance.now()-t3);
 const consensusCount=consensus.syllables?.filter(s=>s.contour?.shape?.filter(Number.isFinite).length>=4).length??0;
 consensusMeasured+=consensusCount;
 if(consensusCount===expected)consensusPassed++;
 console.log(JSON.stringify({variant:'independent-pitch-agreement',zh,ms:consensusMs,expected,measured:consensusCount,added:consensus.points?.filter(p=>p.source==='independent-agreement').length,syllables:consensus.syllables?.map(s=>({han:s.token,start:s.start,end:s.end,shape:s.contour?.shape??null,frames:s.pitchEvidence?.length,voicedSpan:s.pitchEvidence?.length?s.pitchEvidence.at(-1).t-s.pitchEvidence[0].t:0,added:s.pitchEvidence?.filter(p=>p.source==='independent-agreement').length}))}));

 const runs=consensus.syllables.map(s=>({han:s.token,start:s.start,end:s.end,runs:measuredPitchRuns(s.pitchEvidence,s.start,s.end)}));
 const runCount=runs.filter(s=>s.runs.length>0).length;
 runMeasured+=runCount;if(runCount===expected)runPassed++;
 console.log(JSON.stringify({variant:'measured-gapped-display',zh,expected,measured:runCount,syllables:runs.map(s=>({han:s.han,segments:s.runs.length,points:s.runs.flat().length}))}));
 if(process.env.PANDA_PRAAT_QA==='1'){
  const py=[
   'import sys,json,numpy as np,parselmouth',
   'x=np.frombuffer(sys.stdin.buffer.read(),dtype="<f4").astype(float)',
   'p=parselmouth.Sound(x,sampling_frequency=16000).to_pitch_ac(time_step=.005,pitch_floor=65,pitch_ceiling=600)',
   'print(json.dumps([[float(t),float(h)] for t,h in zip(p.xs(),p.selected_array["frequency"]) if h>0]))'
  ].join('\n');
  const points=JSON.parse(execFileSync('python3',['-c',py],{input:raw,encoding:'utf8'}));
  const rows=consensus.syllables.map(s=>{
   const reference=points.filter(([t])=>t>=s.start&&t<s.end);
   const pairs=(s.pitchEvidence||[]).flatMap(p=>{
    const closest=reference.reduce((a,b)=>!a||Math.abs(b[0]-p.t)<Math.abs(a[0]-p.t)?b:a,null);
    return closest&&Math.abs(closest[0]-p.t)<=.008?[12*Math.log2(p.hz/closest[1])]:[];
   });
   const abs=pairs.map(Math.abs).sort((a,b)=>a-b);
   return {han:s.token,start:s.start,end:s.end,praatFrames:reference.length,pairedFrames:pairs.length,medianAbsSemitones:abs.length?abs[Math.floor(abs.length/2)]:null,octaveLikeDisagreements:abs.filter(x=>x>=10&&x<=14).length,praatHz:reference};
  });
  console.log(JSON.stringify({variant:'praat-independent-reference',zh,syllables:rows}));
 }
 const pass=response?.status==='measured'&&measured===expected&&response.syllables.every(x=>x.grade==='uncertain');
 console.log(JSON.stringify({zh,file,seconds:samples.length/16000,ms:Math.round(performance.now()-t),status:response?.status,reason:response?.reason,expected,measured,pitchPoints:response?.pitch?.length,syllables:response?.syllables?.map(x=>({han:x.han,shape:x.shape})),pass}));
 if(!pass)failed++;
 response=null;
 const integrationStart=performance.now();
 integratedHandler({data:{samples,sampleRate:16000,text:zh,gradeEligible:false}});
 const integratedCount=response?.syllables?.filter(s=>s.runs?.some(run=>run.length>=3)).length??0;
 const integratedOk=response?.status==='measured'&&integratedCount===expected&&response.syllables.every(s=>s.grade==='uncertain'&&s.shape===null)&&response.canAffectProgress===false;
 integratedMeasured+=integratedCount;
 if(integratedOk)integratedPassed++;
 console.log(JSON.stringify({variant:'integrated-display-worker',zh,ms:Math.round(performance.now()-integrationStart),expected,measured:integratedCount,pass:integratedOk}));
}
console.log('Recorded phrase coverage:',fixtures.length-failed,'/',fixtures.length);
console.log('Research candidate coverage:',candidatePassed,'/',fixtures.length,'phrases;',candidateMeasured,'/',totalSyllables,'syllables; baseline:',baselineMeasured,'/',totalSyllables);
console.log('Independent agreement coverage:',consensusPassed,'/',fixtures.length,'phrases;',consensusMeasured,'/',totalSyllables,'syllables');
console.log('Measured gapped display coverage:',runPassed,'/',fixtures.length,'phrases;',runMeasured,'/',totalSyllables,'syllables');
console.log('Integrated display coverage:',integratedPassed,'/',fixtures.length,'phrases;',integratedMeasured,'/',totalSyllables,'syllables');
response=null;
integratedHandler({data:{samples:new Float32Array(16000),sampleRate:16000,text:'你好',gradeEligible:false}});
assert.equal(response.status,'unavailable');
assert.ok(!response.syllables?.some(s=>s.runs?.length));
// Gate for experimental display only, not syllable alignment, grade accuracy or production release.
assert.equal(fixtures.length,6);
assert.equal(totalSyllables,17);
assert.equal(integratedPassed,6);
assert.equal(integratedMeasured,17);
