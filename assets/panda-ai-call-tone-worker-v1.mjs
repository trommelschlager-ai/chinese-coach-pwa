import {analyzePrompt} from './panda-tone-validator-v6.mjs';
import {callToneTarget,callToneResult} from './panda-ai-call-tone-targets-v1.mjs';
self.onmessage=({data})=>{
 try{
  const target=callToneTarget(data.text);
  if(!target||!Number.isFinite(data.sampleRate)||!(data.samples instanceof Float32Array))throw Error('unsupported-input');
  const analysis=analyzePrompt({sampleRate:data.sampleRate,getChannelData:()=>data.samples},target.syllables.map(s=>s.han));
  self.postMessage(callToneResult(target,analysis));
 }catch{self.postMessage({status:'unavailable',reason:'worker-error',grade:null,canAffectProgress:false});}
};
