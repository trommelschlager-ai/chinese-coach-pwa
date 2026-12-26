// My Day pronunciation pilot. Measurements are descriptive, never a tone grade.
import {analyzePrompt} from './panda-tone-validator-v6.mjs?v=voice-range-v1';
import {callToneResult,prepareCallToneAudio} from './panda-ai-call-tone-targets-v1.mjs?v=guided-hsk2-tones-v1';
const targets=Object.freeze({'起床':[3,2],'洗脸':[2,3],'刷牙':[1,2],'吃早饭':[1,3,4],'去上班':[4,4,1],'睡觉':[4,4]});
const normalize=s=>String(s??'').normalize('NFKC').replace(/[\p{P}\s]/gu,'');
export const allowAlignedDisplay=(expected,actual)=>Object.hasOwn(targets,expected)&&normalize(actual)===expected;
const empty=()=>({status:'unavailable',pitch:[],syllables:[],grade:null,canAffectProgress:false});
function rawPitch(points){
 const valid=(points||[]).filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.hz)&&p.hz>0);
 if(valid.length<10||valid.at(-1).t-valid[0].t<.12)return [];
 const levels=valid.map(p=>12*Math.log2(p.hz)).sort((a,b)=>a-b),mid=levels[Math.floor(levels.length/2)];
 const first=valid[0].t,width=valid.at(-1).t-first;
 const output=[];let prev=null;
 for(const p of valid){
  const t=(p.t-first)/width,y=12*Math.log2(p.hz)-mid;
  if(prev&&(p.break||p.t-prev.t>.035))output.push([t,null]);
  output.push([t,y]);prev=p;
 }
 return output;
}
export function analyzeWordTone(word,sampleRate,samples){
 if(!Object.hasOwn(targets,word)||!Number.isFinite(sampleRate)||!(samples instanceof Float32Array)||samples.length/sampleRate<.12||samples.length/sampleRate>12)return empty();
 const input=prepareCallToneAudio(samples);
 const target={zh:word,syllables:Array.from(word,(han,i)=>({han,expected:targets[word][i]}))};
 const analysis=analyzePrompt({sampleRate,getChannelData:()=>input.samples},Array.from(word),{preferPauses:true});
 const result=callToneResult(target,analysis,{gradeEligible:false});
 const pitch=rawPitch(analysis.points);
 return {...result,status:result.status==='measured'||pitch.length?'measured':'unavailable',pitch};
}
if(typeof self!=='undefined'&&typeof self.postMessage==='function')self.onmessage=({data})=>{
 try{self.postMessage(analyzeWordTone(data.word,data.sampleRate,data.samples))}catch{self.postMessage(empty())}
};
