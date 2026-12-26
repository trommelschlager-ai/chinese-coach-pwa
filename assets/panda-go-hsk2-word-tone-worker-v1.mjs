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
function levelQuietRegions(samples,rate){
 const hop=Math.max(1,Math.round(rate*.02)),levels=[];
 for(let i=0;i<samples.length;i+=hop){let e=0;const end=Math.min(i+hop,samples.length);for(let j=i;j<end;j++)e+=samples[j]*samples[j];levels.push(Math.sqrt(e/(end-i)));}
 const peak=Math.max(...levels);
 if(peak<.003)return null;
 const sorted=[...levels].sort((a,b)=>a-b),floor=sorted[Math.floor(sorted.length*.20)];
 const gate=Math.max(.0008,floor*2.8),target=Math.min(.065,peak*.4);
 const gains=levels.map((r,i)=>{
  const nearby=Math.max(r,levels[i-1]||0,levels[i+1]||0);
  return r>=gate?Math.max(1,Math.min(16,target/Math.max(r,nearby*.35))):1;
 });
 return Float32Array.from(samples,(v,i)=>{
  const at=Math.max(0,i/hop-.5),left=Math.floor(at),f=at-left;
  return v*((gains[left]??1)*(1-f)+(gains[left+1]??gains[left]??1)*f);
 });
}
export function analyzeWordTone(word,sampleRate,samples){
 if(!Object.hasOwn(targets,word)||!Number.isFinite(sampleRate)||!(samples instanceof Float32Array)||samples.length/sampleRate<.12||samples.length/sampleRate>12)return empty();
 const input=prepareCallToneAudio(samples);
 const target={zh:word,syllables:Array.from(word,(han,i)=>({han,expected:targets[word][i]}))};
 const measure=audio=>{
  const analysis=analyzePrompt({sampleRate,getChannelData:()=>audio},Array.from(word),{preferPauses:true});
  const result=callToneResult(target,analysis,{gradeEligible:false});
  const pitch=rawPitch(analysis.points);
  return {...result,status:result.status==='measured'||pitch.length?'measured':'unavailable',pitch};
 };
 const primary=measure(input.samples);
 const supported=s=>s?.shape?.filter(Number.isFinite).length>=4||s?.trace?.filter(p=>Number.isFinite(p[1])).length>=3;
 const coverage=r=>r.syllables.filter(supported).length;
 if(coverage(primary)===word.length)return primary;
 // Recover quiet voiced segments only if a second measurement adds support.
 // Smooth amplitude changes; do not invent F0, fill gaps or grade the tones.
 const boosted=levelQuietRegions(input.samples,sampleRate);
 if(!boosted)return primary;
 const retry=measure(boosted);
 if(coverage(retry)>coverage(primary)&&primary.syllables.every((s,i)=>!supported(s)||supported(retry.syllables[i])))return {...retry,recoveredQuiet:true};
 return primary;
}
if(typeof self!=='undefined'&&typeof self.postMessage==='function')self.onmessage=({data})=>{
 try{self.postMessage(analyzeWordTone(data.word,data.sampleRate,data.samples))}catch{self.postMessage(empty())}
};
