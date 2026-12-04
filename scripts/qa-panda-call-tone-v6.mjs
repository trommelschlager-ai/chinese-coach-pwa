import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import {analyzePrompt} from '../assets/panda-tone-validator-v6.mjs';
import {callToneTarget,callToneResult} from '../assets/panda-ai-call-tone-targets-v1.mjs';
import {lookupClassicHintAudio} from '../assets/panda-ai-call-hint-audio-v1.mjs';
import {lookupApprovedPandaVoice} from '../assets/panda-approved-voice-registry-v516.mjs';
const phrases=['你好','我很好','我是学生','早上好','中午好','下午好','晚上好'];
const report=[];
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
 assert.equal(result.grade,null);
 assert.equal(result.canAffectProgress,false);
 assert.equal(result.syllables.length,target.syllables.length);
 report.push({phrase,src,duration:samples.length/16000,analysisMs:Math.round(performance.now()-start),...result,measuredSyllables:result.syllables.filter(x=>x.shape?.some(Number.isFinite)).length});
}
fs.mkdirSync('qa',{recursive:true});fs.writeFileSync('qa/panda-call-tone-v6.json',JSON.stringify({kind:'reference-recordings-only',warning:'No human tone correctness validation; boundaries approximate',report},null,2));
console.log(JSON.stringify(report,null,2));
assert.ok(report.every(x=>x.measuredSyllables>0),'V6 must return at least one measured contour for each reference phrase');
