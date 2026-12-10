import {analyzePrompt} from './panda-tone-validator-v6.mjs';
import {callToneTarget,callToneResult,prepareCallToneAudio} from './panda-ai-call-tone-targets-v1.mjs?v=4';
const noGrade={grade:null,canAffectProgress:false};
function rawPitch(points){
 const p=points?.filter(x=>Number.isFinite(x.t)&&Number.isFinite(x.hz)&&x.hz>0)||[];
 if(p.length<10||p.at(-1).t-p[0].t<.12)return [];
 const level=p.map(x=>12*Math.log2(x.hz)).sort((a,b)=>a-b),mid=level[Math.floor(level.length/2)];
 const start=p[0].t,width=p.at(-1).t-start;
 return p.map((x,i)=>[(x.t-start)/width,12*Math.log2(x.hz)-mid,i===0||!!x.break||x.t-p[i-1].t>.025]);
}
self.onmessage=({data})=>{
 try{
  const target=data.rawOnly?{rawOnly:true}:callToneTarget(data.text,{fallback:true});
  if(!target||!Number.isFinite(data.sampleRate)||!(data.samples instanceof Float32Array))throw Error('unsupported-input');
  const prepared=prepareCallToneAudio(data.samples);
  const buffer={sampleRate:data.sampleRate,getChannelData:()=>prepared.samples};
  const analysis=analyzePrompt(buffer,target.rawOnly?['声']:target.syllables.map(s=>s.han));
  const result=target.rawOnly?{status:'unavailable',reason:analysis.status,syllables:[],voicedFrames:analysis.points?.length??0,...noGrade}:callToneResult(target,analysis);
  if(result.status!=='measured'||result.syllables?.some(s=>!s.curve?.length)){
   const pitch=rawPitch(analysis.points);
   if(pitch.length){self.postMessage({...result,status:'measured',pitch,gain:prepared.gain});return;}
  }
  self.postMessage({...result,gain:prepared.gain});
 }catch{self.postMessage({status:'unavailable',reason:'worker-error',...noGrade});}
};
