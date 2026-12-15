import {analyzePrompt} from './panda-tone-validator-v6.mjs';
import {callToneTarget,callToneResult,prepareCallToneAudio,callToneAnchors} from './panda-ai-call-tone-targets-v1.mjs?v=context-timing-v1';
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
  const anchors=target.rawOnly?null:callToneAnchors(data.asrTiming,target.zh,data.recovery,data.samples.length/data.sampleRate);
  const analysis=analyzePrompt(buffer,target.rawOnly?['声']:target.syllables.map(s=>s.han),{anchors});
  const result=target.rawOnly?{status:'unavailable',reason:analysis.status,syllables:[],voicedFrames:analysis.points?.length??0,...noGrade}:callToneResult(target,analysis,{gradeEligible:data.gradeEligible===true});
  // Preserve the actual measured trace even when only some syllables align.
  // Never synthesize a missing contour from the reference tone.
  const pitch=rawPitch(analysis.points);
  if(pitch.length){
   self.postMessage({...result,status:'measured',syllables:result.status==='measured'?result.syllables:[],pitch,gain:prepared.gain});return;
  }
  self.postMessage({...result,gain:prepared.gain});
 }catch{self.postMessage({status:'unavailable',reason:'worker-error',...noGrade});}
};

