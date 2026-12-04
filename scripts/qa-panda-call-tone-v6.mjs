import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import {analyzePrompt,partialVoicedEvidence,analyzePitchSupportedPrompt} from '../assets/panda-tone-validator-v6.mjs';
import {callToneTarget,callToneResult,prepareCallToneAudio} from '../assets/panda-ai-call-tone-targets-v1.mjs';
import {lookupClassicHintAudio} from '../assets/panda-ai-call-hint-audio-v1.mjs';
import {lookupApprovedPandaVoice} from '../assets/panda-approved-voice-registry-v516.mjs';
const phrases=['你好','我很好','我是学生','早上好','中午好','下午好','晚上好'];
import {inspectPitchConsensus,inspectShortWindowPitch} from '../assets/panda-pitch-v5-fusion.mjs';
const report=[],quietReport=[],boundaryReport=[],v24=[];
const v25=[],v26=[];
// Research only: expose existing V6 boundary evidence without changing gates.
function boundaryEvidence(analysis){return (analysis.syllables||[]).map(s=>{const points=(analysis.points||[]).filter(p=>p.t>=s.start&&p.t<s.end);const span=points.length>1?points.at(-1).t-points[0].t:0;const duration=s.end-s.start;const bins=new Set(points.map(p=>span>0?Math.min(4,Math.floor(5*(p.t-points[0].t)/span)):0));return {token:s.token,startMs:Math.round(s.start*1000),endMs:Math.round(s.end*1000),voicedFrames:points.length,voicedSpanMs:Math.round(span*1000),voicedCoverage:duration>0?+(span/duration).toFixed(3):0,occupiedBins:bins.size,measured:!!s.contour,missingReason:s.contour?null:points.length<8?'fewer-than-eight-voiced-frames':span<.05?'voiced-span-under-50ms':span<duration*.35?'voiced-coverage-under-35-percent':'insufficient-contour-bins'};});}
for(const phrase of phrases){
 const clip=lookupClassicHintAudio(phrase)||lookupApprovedPandaVoice(phrase);
 assert.ok(clip?.src,'Missing exact audio: '+phrase);
 const src=clip.src.replace(/^\.\//,'');
 assert.ok(fs.existsSync(src),src);
 const bytes=execFileSync('ffmpeg',['-v','error','-i',src,'-ac','1','-ar','16000','-f','f32le','pipe:1']);
 const samples=new Float32Array(bytes.length/4);
 for(let i=0;i<samples.length;i++)samples[i]=bytes.readFloatLE(i*4);
 const target=callToneTarget(phrase),start=performance.now();
 const analysis=analyzePrompt({sampleRate:16000,getChannelData:()=>samples},target.syllables.map(s=>s.han));
 const result=callToneResult(target,analysis);
 const candidateStart=performance.now();
 const alternative=analyzePitchSupportedPrompt({sampleRate:16000,getChannelData:()=>samples},target.syllables.map(s=>s.han),{precomputedPitch:analysis.points});
 const candidateMs=Math.round(performance.now()-candidateStart);
 assert.equal(alternative.grade,null);
 assert.equal(alternative.canAffectProgress,false);
 assert.strictEqual(alternative.points,analysis.points,'same measured pitch evidence for both boundary algorithms');
 const old=boundaryEvidence(analysis),next=boundaryEvidence(alternative);
 const tracks=inspectPitchConsensus({sampleRate:16000,getChannelData:()=>samples});
 assert.deepEqual(tracks.baseline.map(p=>[p.t,p.hz]),analysis.points.map(p=>[p.t,p.hz]),'audit must reproduce deployed pitch observations');
 const experimental=analyzePrompt({sampleRate:16000,getChannelData:()=>samples},target.syllables.map(s=>s.han),{precomputedPitch:tracks.candidate});
 const observations=(points,start,end)=>points.filter(p=>p.t>=start&&p.t<end).length;
 v25.push({phrase,syllables:analysis.syllables.map(z=>({token:z.token,startMs:Math.round(z.start*1000),endMs:Math.round(z.end*1000),hann:observations(tracks.hann,z.start,z.end),multi:observations(tracks.multi,z.start,z.end),strict:observations(tracks.strict,z.start,z.end),accepted:observations(tracks.baseline,z.start,z.end),extra:observations(tracks.added,z.start,z.end)})),baseline:old,candidate:boundaryEvidence(experimental),addedFrames:tracks.added.length,grade:null});

 const shortVariants=inspectShortWindowPitch({sampleRate:16000,getChannelData:()=>samples},tracks);
 v26.push({phrase,baseline:old,variants:shortVariants.map(v=>({config:v.config,addedFrames:v.added.length,syllables:boundaryEvidence(analyzePrompt({sampleRate:16000,getChannelData:()=>samples},target.syllables.map(s=>s.han),{precomputedPitch:v.points}))}))});
 const count=rows=>rows.filter(x=>x.measured).length;
 v24.push({phrase,baseline:old,candidate:next,baselineMeasured:count(old),candidateMeasured:count(next),candidateMs,boundariesVerified:false,grade:null});

 const peak=Math.max(...samples.map(Math.abs));
 const quiet=Float32Array.from(samples,v=>v*.015/peak);
 const prepared=prepareCallToneAudio(quiet);
 const quietAnalysis=analyzePrompt({sampleRate:16000,getChannelData:()=>prepared.samples},target.syllables.map(s=>s.han));
 const quietResult=callToneResult(target,quietAnalysis);
 boundaryReport.push({phrase,normal:boundaryEvidence(analysis),quiet:boundaryEvidence(quietAnalysis),partial:partialVoicedEvidence(analysis),quietPartial:partialVoicedEvidence(quietAnalysis)});
 quietReport.push({phrase,gain:prepared.gain,measured:quietResult.syllables.filter(s=>s.shape?.some(Number.isFinite)).length});
 assert.ok(quietResult.syllables.some(s=>s.shape?.some(Number.isFinite)), 'quiet reference must retain measured pitch: '+phrase);
 assert.equal(result.grade,null);
 assert.equal(result.canAffectProgress,false);
 assert.equal(result.syllables.length,target.syllables.length);
 report.push({phrase,src,duration:samples.length/16000,analysisMs:Math.round(performance.now()-start),...result,measuredSyllables:result.syllables.filter(x=>x.shape?.some(Number.isFinite)).length});
}
fs.mkdirSync('qa',{recursive:true});fs.writeFileSync('qa/panda-call-tone-v6.json',JSON.stringify({kind:'reference-recordings-only',warning:'No human tone correctness validation; boundaries approximate',report},null,2));
fs.writeFileSync('qa/panda-call-tone-boundary-audit.json',JSON.stringify({kind:'diagnostic-only',warning:'Energy-based approximate boundaries, no verified phone alignment or tone grade',boundaryReport},null,2));
const sum=(key)=>v24.reduce((total,item)=>total+item[key],0);
const v24Report={kind:'unverified-boundary-research',baselineMeasured:sum('baselineMeasured'),candidateMeasured:sum('candidateMeasured'),totalSyllables:phrases.reduce((n,p)=>n+Array.from(p).length,0),warning:'Coverage does not prove boundary or tone accuracy. Never deploy automatically based on increased coverage.',cases:v24};
fs.writeFileSync('qa/panda-call-tone-v24.json',JSON.stringify(v24Report,null,2));
console.log('V24 pitch-supported comparison:',JSON.stringify(v24Report));
 const noiseSamples=new Float32Array(16000);let seed=12345;for(let i=0;i<noiseSamples.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noiseSamples[i]=(seed/4294967296-.5)*.04;}
 const blank=inspectPitchConsensus({sampleRate:16000,getChannelData:()=>new Float32Array(16000)});
 const noise=inspectPitchConsensus({sampleRate:16000,getChannelData:()=>noiseSamples});
 assert.equal(blank.candidate.length,0,'silence cannot produce a contour');
 const report25={kind:'pitch-consensus-research',cases:v25,noiseFrames:noise.candidate.length,noiseAdded:noise.added.length,silenceFrames:blank.candidate.length,grade:null,warning:'Two agreeing tracks do not establish pitch ground truth; no automatic deployment.'};
 fs.writeFileSync('qa/panda-call-tone-v25.json',JSON.stringify(report25,null,2));
 console.log('V25 consensus audit:',JSON.stringify(report25));
// Synthetic ground truth measures F0, not Mandarin tone classification.
const fixtures=[];
for(const [name,f0] of [['low-flat',()=>95],['high-flat',()=>300],['rise',t=>120+240*t],['fall',t=>340-240*t]]){
 const sr=16000,signal=new Float32Array(sr),truth=[];let phase=0;
 for(let i=0;i<signal.length;i++){
  const t=i/sr,hz=f0(t);truth.push(hz);phase+=2*Math.PI*hz/sr;
  const envelope=t<.08||t>.92?0:Math.min(1,(t-.08)*100,(.92-t)*100);
  signal[i]=.08*envelope*(Math.sin(phase)+.45*Math.sin(2*phase)+.20*Math.sin(3*phase));
 }
 const buf={sampleRate:sr,getChannelData:()=>signal},base=inspectPitchConsensus(buf);
 const metrics=points=>{const voiced=points.filter(p=>p.t>=.12&&p.t<=.88);const errs=voiced.map(p=>Math.abs(12*Math.log2(p.hz/f0(p.t))));return {frames:voiced.length,meanErrorSemitones:errs.length?+(errs.reduce((a,b)=>a+b,0)/errs.length).toFixed(3):null,largeErrors:errs.filter(e=>e>2).length};};
 fixtures.push({name,baseline:metrics(base.baseline),variants:inspectShortWindowPitch(buf,base).map(v=>({config:v.config,added:v.added.length,...metrics(v.points)}))});
}
const negative=[['silence',new Float32Array(16000)],['noise',noiseSamples]].map(([name,signal])=>({name,variants:inspectShortWindowPitch({sampleRate:16000,getChannelData:()=>signal}).map(v=>({config:v.config,frames:v.points.length,added:v.added.length}))}));
const report26={kind:'short-window-pitch-research',cases:v26,fixtures,negative,grade:null,warning:'Synthetic known F0 is not human speech ground truth. No deployment or scoring.'};
fs.writeFileSync('qa/panda-call-tone-v26.json',JSON.stringify(report26,null,2));
console.log('V26 short-window comparison:',JSON.stringify(report26));

const silence=analyzePitchSupportedPrompt({sampleRate:16000,getChannelData:()=>new Float32Array(16000)},['你','好']);
assert.equal(silence.status,'insufficient-signal');
assert.equal(silence.grade,null);
assert.equal(silence.canAffectProgress,false);
console.log('V20 boundary audit:',JSON.stringify(boundaryReport));
console.log(JSON.stringify(report,null,2));
console.log('Quiet audio at -36.5 dBFS peak:',JSON.stringify(quietReport));
assert.equal(prepareCallToneAudio(new Float32Array(16000)).gain,1);
assert.ok(report.every(x=>x.measuredSyllables>0),'V6 must return at least one measured contour for each reference phrase');
