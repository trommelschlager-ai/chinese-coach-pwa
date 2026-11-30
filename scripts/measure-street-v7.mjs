import {createInterface} from 'node:readline';
import {analyzePrompt,analyzeAlignedPrompt,comparePrompts} from '../assets/panda-tone-validator-v6.mjs';
import {classifyMandarinTone} from './external-toneClassifier.ts';
import {hybrid} from './panda-tone-v7-hybrid.mjs';
const retained=new Map();
for await (const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
 const q=JSON.parse(line);
 try{
 const raw=Buffer.from(q.pcm,'base64');
 const x=Float32Array.from({length:raw.length/4},(_,i)=>raw.readFloatLE(i*4));
 const buf={sampleRate:24000,getChannelData:()=>x};
 const a=q.intervals?analyzeAlignedPrompt(buf,q.tokens,q.intervals):analyzePrompt(buf,q.tokens);
 if(q.retain)retained.set(q.id,a);
 const ref=retained.get(q.ref);
 const rows=a.syllables.map((s,i)=>{
 const b=ref?.syllables[i];
 const pairs=(s.contour?.shape??[]).flatMap((v,k)=>v==null||b?.contour?.shape?.[k]==null?[]:[(v-b.contour.shape[k])**2]);
 const distance=pairs.length>=4?Math.sqrt(pairs.reduce((x,y)=>x+y,0)/pairs.length):null;
 const p=q.prosody?.[i]??{};
 const mirror=classifyMandarinTone((q.praat??[]).filter(v=>v.time>=s.start&&v.time<=s.end)).tone;
 return {distance,mirror,expected:p.tone_expected??null,pronounced:p.tone_heard??null,pronProb:p.tone_prob??null,decision:hybrid({distance,mirror,expected:p.tone_expected,pronounced:p.tone_heard,pronProb:p.tone_prob})};
 });
 console.log(JSON.stringify({id:q.id,rows,status:a.status}));
 }catch(e){console.log(JSON.stringify({id:q.id,error:String(e),rows:[]}))}
}