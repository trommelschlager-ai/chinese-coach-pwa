import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {callToneTarget} from '../assets/panda-ai-call-tone-targets-dec11-test.mjs';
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
let failed=0;
for(const [zh,file] of fixtures){
 if(!existsSync(file)){console.log(JSON.stringify({zh,file,status:'missing fixture'}));failed++;continue;}
 const raw=execFileSync('ffmpeg',['-v','error','-i',file,'-ac','1','-ar','16000','-f','f32le','pipe:1']);
 const samples=new Float32Array(raw.length/4);
 for(let i=0;i<samples.length;i++)samples[i]=raw.readFloatLE(i*4);
 response=null;
 const t=performance.now();
 self.onmessage({data:{samples,sampleRate:16000,text:zh,gradeEligible:false}});
 const expected=callToneTarget(zh)?.syllables.length;
 const measured=response?.syllables?.filter(x=>x.shape?.filter(Number.isFinite).length>=4).length??0;
 const pass=response?.status==='measured'&&measured===expected&&response.syllables.every(x=>x.grade==='uncertain');
 console.log(JSON.stringify({zh,file,seconds:samples.length/16000,ms:Math.round(performance.now()-t),status:response?.status,reason:response?.reason,expected,measured,pitchPoints:response?.pitch?.length,syllables:response?.syllables?.map(x=>({han:x.han,shape:x.shape})),pass}));
 if(!pass)failed++;
}
console.log('Recorded phrase coverage:',fixtures.length-failed,'/',fixtures.length);
if(failed)process.exitCode=1;
