import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import {analyzePrompt,partialVoicedEvidence} from '../assets/panda-tone-validator-v6.mjs';
import {callToneTarget,callToneResult,prepareCallToneAudio} from '../assets/panda-ai-call-tone-targets-v1.mjs';
import {lookupClassicHintAudio} from '../assets/panda-ai-call-hint-audio-v1.mjs';
import {lookupApprovedPandaVoice} from '../assets/panda-approved-voice-registry-v516.mjs';
const phrases=['你好','我很好','我是学生','早上好','中午好','下午好','晚上好'];
const report=[],quietReport=[],boundaryReport=[];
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
console.log('V20 boundary audit:',JSON.stringify(boundaryReport));
console.log(JSON.stringify(report,null,2));
console.log('Quiet audio at -36.5 dBFS peak:',JSON.stringify(quietReport));
assert.equal(prepareCallToneAudio(new Float32Array(16000)).gain,1);
assert.ok(report.every(x=>x.measuredSyllables>0),'V6 must return at least one measured contour for each reference phrase');
