import {analyzePrompt} from './panda-tone-validator-v6.mjs';
import {analyzePrompt as analyzePreview} from './panda-tone-validator-dec11-preview.mjs?v=1';
import {callToneTarget,callToneResult,prepareCallToneAudio} from './panda-ai-call-tone-targets-dec11-test.mjs?v=1';
import {callYinPitch} from './panda-go-tone-compare-yin-v1.worker.mjs';
import {analyzePrompt as analyzeMeasured} from './panda-tone-research-dec11-consensus.mjs?v=1';
import {measuredPitchRuns} from './panda-tone-dec11-measured-runs.mjs?v=1';
const noGrade={grade:null,canAffectProgress:false};
function rawPitch(points){
 const p=points?.filter(x=>Number.isFinite(x.t)&&Number.isFinite(x.hz)&&x.hz>0)||[];
 if(p.length<10||p.at(-1).t-p[0].t<.12)return [];
 const level=p.map(x=>12*Math.log2(x.hz)).sort((a,b)=>a-b),mid=level[Math.floor(level.length/2)];
 const start=p[0].t,width=p.at(-1).t-start,stride=Math.max(1,Math.floor(p.length/150));
 return p.filter((x,i)=>i%stride===0||i===p.length-1).map(x=>[(x.t-start)/width,12*Math.log2(x.hz)-mid]);
}
self.onmessage=({data})=>{
 try{
  const target=data.rawOnly?{rawOnly:true}:callToneTarget(data.text,{fallback:true});
  if(!target||!Number.isFinite(data.sampleRate)||!(data.samples instanceof Float32Array))throw Error('unsupported-input');
  const prepared=prepareCallToneAudio(data.samples);
  const buffer={sampleRate:data.sampleRate,getChannelData:()=>prepared.samples};
  // Android runs local ASR concurrently. A raw preview needs only one pitch
  // estimator; reserve full syllable analysis for the recognized phrase.
  if(target.rawOnly){
   const pitch=rawPitch(callYinPitch(buffer));
   if(pitch.length){self.postMessage({status:'measured',syllables:[],pitch,voicedFrames:pitch.length,gain:prepared.gain,...noGrade});return;}
  }
  // Local ASR is ungraded: preserve actual, possibly disconnected pitch runs.
  if(!target.rawOnly&&data.gradeEligible!==true){
   const analysis=analyzeMeasured(buffer,target.syllables.map(s=>s.han));
   const syllables=target.syllables.map((s,i)=>{
    const a=analysis.syllables?.[i];
    return {...s,shape:null,grade:'uncertain',runs:a?.token===s.han?measuredPitchRuns(a.pitchEvidence,a.start,a.end):[]};
   });
   const pitch=rawPitch(analysis.points);
   const measured=syllables.some(s=>s.runs.length>0);
   self.postMessage({status:measured||pitch.length?'measured':'unavailable',phrase:target.zh,syllables,pitch,reason:measured?null:analysis.status,voicedFrames:analysis.points?.length??0,gain:prepared.gain,boundaries:'estimated',...noGrade});
   return;
  }
  let analysis;
  try{const tokens=target.rawOnly?['声']:target.syllables.map(s=>s.han);analysis=data.gradeEligible===true?analyzePrompt(buffer,tokens):analyzePreview(buffer,tokens);}
  catch{analysis={status:'insufficient-pitch',points:[]};}
  const result=target.rawOnly?{status:'unavailable',reason:analysis.status,syllables:[],voicedFrames:analysis.points?.length??0,...noGrade}:callToneResult(target,analysis,{gradeEligible:data.gradeEligible===true});
  if(result.status!=='measured'){
   // Display-only rescue: independent YIN contour when strict consensus fails.
   // Never convert this fallback into syllable scores or a verified tone.
   const pitch=rawPitch(analysis.points);
   const fallback=pitch.length?[]:rawPitch(callYinPitch(buffer));
   if(!pitch.length&&fallback.length){self.postMessage({...result,...noGrade,status:'measured',syllables:[],pitch:fallback,voicedFrames:fallback.length,gain:prepared.gain});return;}
   if(pitch.length){self.postMessage({...result,status:'measured',syllables:[],pitch,gain:prepared.gain});return;}
  }
  const pitch=result.status==='measured'?(rawPitch(analysis.points).length?rawPitch(analysis.points):rawPitch(callYinPitch(buffer))):[];
  self.postMessage({...result,pitch,gain:prepared.gain});
 }catch{self.postMessage({status:'unavailable',reason:'worker-error',...noGrade});}
};
