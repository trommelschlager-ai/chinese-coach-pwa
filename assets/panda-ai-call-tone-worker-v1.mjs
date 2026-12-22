import {callVoicePitchTrace} from './panda-call-pitch-path.mjs?v=syllable-tone-v2';
import {callWordPitch} from './panda-pitch-v5-fusion.mjs?v=call-consensus-v2';
import {analyzePrompt} from './panda-tone-validator-v6.mjs?v=syllable-tone-v2';
import {callToneTarget,callToneResult,prepareCallToneAudio} from './panda-ai-call-tone-targets-v1.mjs?v=syllable-tone-v2';
const noGrade={grade:null,canAffectProgress:false};
self.onmessage=({data})=>{
 try{
  const target=data.rawOnly?{rawOnly:true}:callToneTarget(data.text,{fallback:true});
  if(!target||!Number.isFinite(data.sampleRate)||!(data.samples instanceof Float32Array))throw Error('unsupported-input');
  const prepared=prepareCallToneAudio(data.samples);
  const buffer={sampleRate:data.sampleRate,getChannelData:()=>prepared.samples};
  const analysis=analyzePrompt(buffer,target.rawOnly?['声']:target.syllables.map(s=>s.han),{preferPauses:true,pitchDetector:callWordPitch});
  const result=target.rawOnly?{status:'unavailable',reason:analysis.status,syllables:[],voicedFrames:analysis.points?.length??0,...noGrade}:callToneResult(target,analysis,{gradeEligible:data.gradeEligible===true});
  const pitch=callVoicePitchTrace(analysis.points);
  if(result.status!=='measured'&&pitch.length){
   self.postMessage({...result,status:'measured',syllables:[],pitch,gain:prepared.gain});return;
  }
  self.postMessage({...result,pitch,gain:prepared.gain});
 }catch{self.postMessage({status:'unavailable',reason:'worker-error',...noGrade});}
};


