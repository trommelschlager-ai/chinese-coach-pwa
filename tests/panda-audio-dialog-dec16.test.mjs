import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalize} from '../assets/panda-voice-pilot-engine.mjs';

function verify(audio,core,normalize){
 const api=new Function(audio.replace(/\bexport\s+/g,"")+"\nreturn {prepareBeginnerAsrInput,beginnerDecodedSpeechInput};")();
 const lines=core.split("\n"),i=lines.findIndex(s=>s.includes("if(continuousFirstCall&&callConnected&&state.mode==='nonstop'&&!state.awaitQuestion&&")&&s.includes("studyDailyQuestion"));
 if(i<0)throw Error("daily branch absent");
 const end=lines.findIndex((s,j)=>j>i&&s.includes("Exact reviewed present-progressive"));
 if(end<0)throw Error("daily branch end absent");
 const fn=new Function("continuousFirstCall","callConnected","state","studyDailyQuestion","normalize","input","learner","askNext","clarifyFirstCall",lines.slice(i,end).join("\n"));
 const rate=16000,make=(tail,gap)=>Float32Array.from({length:rate*3},(_,i)=>{const t=i/rate;const amp=t>=.15&&t<.38||t>=.47&&t<.8?.1:t>=.8+gap&&t<1.04+gap?tail:0;return amp*Math.sin(2*Math.PI*170*t)});
 let results=[];
 for(const [name,amp,gap] of [["normal",.1,.15],["weak contiguous",.006,.04],["weak spaced",.006,.35],["weak longer gap",.006,.5]]){const r=api.prepareBeginnerAsrInput(make(amp,gap),rate,{trimShortReply:true});const e=r?r.offset+r.samples.length/rate:0;results.push({name,ok:e>=1.04+gap-1e-8});}
 for(const [name,x] of [["silence",new Float32Array(rate*2)],["steady noise",Float32Array.from({length:rate*2},(_,i)=>.01*Math.sin(i*.1))]])results.push({name,ok:api.beginnerDecodedSpeechInput(x,rate,{trimShortReply:true,requireSpeechEvidence:true})===null});
 for(const [input,cloned,want] of [["是的",false,"advance"],["是的",true,"advance"],["我每天学中文",false,"advance"],["是的，我每天学中文",false,"advance"],["我每天学习中文半个小时",false,"advance"],["我每天学汉语",false,"advance"],["每天",false,"advance"],["我不是每天都学",false,"advance"],["我有时候学中文",false,"advance"],["我今天学中文",false,"clarify"],["星期一",false,"fallthrough"],["我每天喝咖啡",false,"fallthrough"],["我不每天学汉语",true,"advance"]]){
 const q={hanzi:"你每天学中文吗？"},state={mode:"nonstop",awaitQuestion:false,prompt:{line:cloned?{...q}:q},turns:0};let actual="fallthrough";
 fn(true,true,state,q,normalize,input,()=>{},()=>{actual="advance"},()=>{actual="clarify"});
 results.push({name:input+(cloned?" cloned":""),ok:actual===want});
 }return results;
}
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
for(const r of verify(read('assets/panda-ai-beginner-speech-v1.mjs'),read('assets/panda-hsk2-preview-core-v1.mjs'),normalize))test(r.name,()=>assert.equal(r.ok,true));
