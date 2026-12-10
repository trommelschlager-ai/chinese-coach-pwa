import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {callYinPitch} from '../assets/panda-ai-call-tone-worker-v1.mjs';
import {analyzePrompt} from '../assets/panda-tone-validator-v6.mjs';
import {callToneTarget,callToneResult,prepareCallToneAudio} from '../assets/panda-ai-call-tone-targets-v1.mjs';
import {pcmWave,callPCMData} from '../assets/panda-call-pcm-v1.mjs';
// Existing course TTS recordings, not independent native-speaker ground truth.
const clips=[
 ['你好','assets/lesson1-xiaoxiao-v260/nihao.mp3'],
 ['我是学生','assets/lesson1-xiaoxiao-v260/woshixuesheng.mp3'],
 ['早上好呀','assets/panda-ai-call-hint-voice-20261204/CH-026.mp3'],
 ['中午好呀','assets/panda-ai-call-hint-voice-20261204/CH-029.mp3'],
 ['下午好呀','assets/panda-ai-call-hint-voice-20261204/CH-032.mp3'],
 ['晚上好呀','assets/panda-ai-call-hint-voice-20261204/CH-035.mp3']
];
for(const [text,file] of clips)test('course audio '+text,()=>{
 const rate=48000,bytes=execFileSync('ffmpeg',['-v','error','-i',file,'-ac','1','-ar',String(rate),'-f','f32le','pipe:1']);
 const samples=new Float32Array(bytes.length/4);for(let i=0;i<samples.length;i++)samples[i]=bytes.readFloatLE(i*4);
 const pcm=callPCMData(pcmWave(samples,rate));
 const audio=prepareCallToneAudio(pcm.samples);
 const target=callToneTarget(text);
 assert(target,'missing target');
 const buffer={sampleRate:pcm.sampleRate,getChannelData:()=>audio.samples};
 const analysis=analyzePrompt(buffer,target.syllables.map(s=>s.han),callYinPitch);
 const result=callToneResult(target,analysis);
 const points=analysis.points;
 const count=result.syllables.map(s=>s.curve.length);
 console.log(JSON.stringify({text,duration:samples.length/rate,voicedFrames:points.length,syllableFrames:count,minimumHz:Math.min(...points.map(p=>p.hz)),maximumHz:Math.max(...points.map(p=>p.hz)),grade:result.grade}));
 assert(points.length>=10,'no usable F0');
 assert(result.status==='measured','no syllable contour');
 assert(result.syllables.length===target.syllables.length);
 assert(points.every(p=>Number.isFinite(p.hz)&&p.hz>=65&&p.hz<=550));
 assert(result.grade===null&&result.canAffectProgress===false);
 // Missing syllables are reported rather than invented. This is not a tone accuracy test.
});
