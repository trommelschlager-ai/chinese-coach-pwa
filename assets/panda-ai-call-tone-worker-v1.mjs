import {analyzePrompt} from './panda-tone-validator-v6.mjs';
import {analyzePrompt as analyzeVoicing} from './panda-tone-research-dec11-consensus.mjs';
import {callToneTarget,callToneResult,prepareCallToneAudio,callToneAnchors} from './panda-ai-call-tone-targets-v1.mjs?v=context-coverage-v2';
const noGrade={grade:null,canAffectProgress:false};
export function rawPitch(points,allowShort=false){
 const p=points?.filter(x=>Number.isFinite(x.t)&&Number.isFinite(x.hz)&&x.hz>0)||[];
 if(p.length<10)return [];
 const widthSeconds=p.at(-1).t-p[0].t;
 // A short continuous vowel can be displayed for a known single syllable.
 // This exception never applies to unbound audio and cannot authorize scoring.
 const shortContinuous=allowShort&&widthSeconds>=.10&&p.slice(1).every((x,i)=>x.t>p[i].t&&x.t-p[i].t<=.022);
 if(widthSeconds<.12&&!shortContinuous)return [];
 const level=p.map(x=>12*Math.log2(x.hz)).sort((a,b)=>a-b),mid=level[Math.floor(level.length/2)];
 const start=p[0].t,width=p.at(-1).t-start,stride=Math.max(1,Math.floor(p.length/150));
 // Keep actual unvoiced gaps and detected pitch breaks when decimating.
 const breaks=p.map((x,i)=>i>0&&(x.break===true||x.t-p[i-1].t>.035||Math.abs(12*Math.log2(x.hz/p[i-1].hz))>6));
 return p.flatMap((x,i)=>{
  if(i%stride!==0&&i!==p.length-1&&!breaks[i]&&!breaks[i+1])return [];
  const point=[(x.t-start)/width,12*Math.log2(x.hz)-mid];
  if(breaks[i])point.push(true);
  return [point];
 });
}
self.onmessage=({data})=>{
 try{
  const target=data.rawOnly?{rawOnly:true}:callToneTarget(data.text,{fallback:true});
  if(!target||!Number.isFinite(data.sampleRate)||!(data.samples instanceof Float32Array))throw Error('unsupported-input');
  const prepared=prepareCallToneAudio(data.samples);
  const buffer={sampleRate:data.sampleRate,getChannelData:()=>prepared.samples};
  const anchors=target.rawOnly?null:callToneAnchors(data.asrTiming,target.zh,data.recovery,data.samples.length/data.sampleRate);
  const tokens=target.rawOnly?['声']:target.syllables.map(s=>s.han);
  let analysis=analyzePrompt(buffer,tokens,{anchors});
  const coverage=a=>a?.status==='candidate'&&a.syllables?.length===tokens.length&&a.syllables.every((s,i)=>s.token===tokens[i])?a.syllables.filter(s=>s.contour?.shape?.filter(Number.isFinite).length>=4).length:0;
  // Only recover measured pitch for short incomplete phrases. Never replace
  // ASR timestamp hints, invent missing points or authorize a tone grade.
  if(!target.rawOnly&&!anchors&&tokens.length<=12&&data.samples.length/data.sampleRate<=5&&coverage(analysis)<tokens.length&&analysis.points?.length>=10){
   const alternate=analyzeVoicing(buffer,tokens);
   if(coverage(alternate)>coverage(analysis))analysis=alternate;
  }
  const result=target.rawOnly?{status:'unavailable',reason:analysis.status,syllables:[],voicedFrames:analysis.points?.length??0,...noGrade}:callToneResult(target,analysis,{gradeEligible:data.gradeEligible===true});
  if(analysis.boundarySource==='energy-and-voicing')for(const syllable of result.syllables??[])syllable.candidateGrade='uncertain';
  // Preserve the actual measured trace even when only some syllables align.
  // Never synthesize a missing contour from the reference tone.
  const pitch=rawPitch(analysis.points,!target.rawOnly&&!target.composed&&tokens.length===1&&analysis.status==='candidate');
  if(pitch.length){
   self.postMessage({...result,status:'measured',syllables:result.status==='measured'?result.syllables:[],pitch,gain:prepared.gain});return;
  }
  self.postMessage({...result,gain:prepared.gain});
 }catch{self.postMessage({status:'unavailable',reason:'worker-error',...noGrade});}
};

