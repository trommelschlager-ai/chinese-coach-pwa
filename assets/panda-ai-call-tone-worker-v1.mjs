import {analyzeCallPromptV30,partialVoicedEvidenceV29,describeToneEvidence} from './panda-tone-validator-v6.mjs?v=22';
import {wordPitch} from './panda-pitch-v5-fusion.mjs';
import {callToneTarget,callToneResult,prepareCallToneAudio} from './panda-ai-call-tone-targets-v1.mjs?v=17';
let prepared=null,points=null,rate=null,pitchMs=null;
self.onmessage=({data})=>{
 try{
  if(data.phase==='prepare'||data.samples instanceof Float32Array){
   if(!Number.isFinite(data.sampleRate)||!(data.samples instanceof Float32Array))throw Error('unsupported-input');
   prepared=prepareCallToneAudio(data.samples);rate=data.sampleRate;
   const start=performance.now();
   points=wordPitch({sampleRate:rate,getChannelData:()=>prepared.samples});
   pitchMs=Math.round(performance.now()-start);
   if(data.phase==='prepare'){
    if(data.preview===true){const contour=points.filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.y)).map(p=>({t:p.t,y:p.y,break:!!p.break}));self.postMessage({phase:'preview',contour,pitchMs,grade:null,canAffectProgress:false});}
    return;
   }
  }
  const target=callToneTarget(data.text);
  if(!target||!prepared||!points)throw Error('unsupported-input');
  const analysis=analyzeCallPromptV30({sampleRate:rate,getChannelData:()=>prepared.samples},target.syllables.map(s=>s.han),{precomputedPitch:points});
  const result=callToneResult(target,analysis),fragments=partialVoicedEvidenceV29(analysis);
  result.syllables=result.syllables.map((syllable,index)=>({...syllable,partial:fragments[index]??null}));
  self.postMessage({...result,gain:prepared.gain,pitchMs,evidence:describeToneEvidence(analysis)});
  prepared=null;points=null;
 }catch{self.postMessage({status:'unavailable',reason:'worker-error',grade:null,canAffectProgress:false});}
};
