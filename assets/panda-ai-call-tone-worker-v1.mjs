import {analyzePrompt} from './panda-tone-validator-v6.mjs';
import {callToneTarget,callToneResult,prepareCallToneAudio} from './panda-ai-call-tone-targets-v1.mjs?v=12';
self.onmessage=({data})=>{
 try{
  const target=callToneTarget(data.text);
  if(!target||!Number.isFinite(data.sampleRate)||!(data.samples instanceof Float32Array))throw Error('unsupported-input');
  const prepared=prepareCallToneAudio(data.samples);
  const analysis=analyzePrompt({sampleRate:data.sampleRate,getChannelData:()=>prepared.samples},target.syllables.map(s=>s.han));
  self.postMessage({...callToneResult(target,analysis),gain:prepared.gain});
 }catch{self.postMessage({status:'unavailable',reason:'worker-error',grade:null,canAffectProgress:false});}
};
