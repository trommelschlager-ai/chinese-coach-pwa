// Exercise the current production-bound tone worker using existing recorded Mandarin.
// This is a signal/coverage regression, not proof of phonetic alignment or grade accuracy.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import {callToneTarget} from '../assets/panda-ai-call-tone-targets-v1.mjs';
import {lookupApprovedPandaVoice} from '../assets/panda-approved-voice-registry-v516.mjs';

const fixtures=[["你好","assets/panda-live-voice-v2/hello.mp3"],["很好","assets/panda-live-voice-v2/good.mp3"],["谢谢","assets/panda-live-voice-v2/thanks.mp3"],["早上好","assets/panda-live-voice-v4/p01.mp3"]];
for(const zh of ['我很好','我很好谢谢','我是老师']){
 const clip=lookupApprovedPandaVoice(zh);
 if(clip?.src&&!clip.start&&!clip.end)fixtures.push([zh,clip.src.replace(/^\.\//,'')]);
 else console.log(JSON.stringify({zh,status:'no standalone exact recorded fixture'}));
}
let response;
globalThis.self={postMessage(value){response=value;}};
await import('../assets/panda-ai-call-tone-worker-v1.mjs');
function run(samples,text,extra={}){
 response=null;
 const start=performance.now();
 self.onmessage({data:{samples,sampleRate:16000,text,gradeEligible:true,...extra}});
 assert(response,'worker must return a result');
 return {result:response,ms:Math.round(performance.now()-start)};
}
function decode(file){
 const raw=execFileSync('ffmpeg',['-v','error','-i',file,'-ac','1','-ar','16000','-f','f32le','pipe:1']);
 const samples=new Float32Array(raw.length/4);
 for(let i=0;i<samples.length;i++)samples[i]=raw.readFloatLE(i*4);
 return samples;
}
let total=0,measured=0,whole=0;
for(const [zh,file] of fixtures){
 const samples=decode(file),target=callToneTarget(zh);
 assert(target&&!target.rawOnly,zh+' target missing');
 const {result,ms}=run(samples,zh);
 const count=result.syllables?.filter(s=>s.shape?.filter(Number.isFinite).length>=4).length??0;
 total+=target.syllables.length;measured+=count;
 if(count===target.syllables.length)whole++;
 console.log(JSON.stringify({zh,file,ms,status:result.status,expected:target.syllables.length,measured:count,pitchPoints:result.pitch?.length??0,boundarySource:result.boundarySource,syllables:result.syllables?.map(s=>({han:s.han,expected:s.expected,candidate:s.candidateGrade,confirmed:s.grade,shape:s.shape}))}));
 assert.equal(result.status,'measured',zh+' actual pitch missing');
 assert.ok(result.pitch?.length>=10,zh+' global pitch absent');
 assert.equal(result.canAffectProgress,false,zh);
 if(zh==='很好')assert.notEqual(result.syllables?.[1]?.candidateGrade,'error','approved third-tone recording must not be falsely flagged');
 assert.ok(!result.syllables?.some(s=>s.grade==='error'||s.grade==='correct'),zh+' unverified grade');
 if(result.syllables?.length)assert.deepEqual(result.syllables.map(s=>s.han),target.syllables.map(s=>s.han));
}
console.log('Recorded live worker coverage: '+whole+'/'+fixtures.length+' complete phrases; '+measured+'/'+total+' measured syllables. Not a tone accuracy score.');
 assert.ok(measured>=19,'measured coverage must not regress below 19 syllables');
 assert.ok(whole>=5,'complete phrase coverage must not regress');
const silent=run(new Float32Array(16000),'你好').result;
assert.equal(silent.status,'unavailable');
assert.ok(!silent.pitch?.length);
const unsupported=run(decode(fixtures[0][1]),'我失血').result;
assert.ok(!unsupported.syllables?.some(s=>s.grade==='error'||s.grade==='correct'));
assert.equal(unsupported.canAffectProgress,false);
