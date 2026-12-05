// Real-speech F0 comparison, not a tone classification benchmark.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {performance} from 'node:perf_hooks';
import {wordPitchShared} from '../assets/panda-pitch-v35-shared.mjs';
import {CLASSIC_HINT_AUDIO} from '../assets/panda-ai-call-hint-audio-v1.mjs';
const source=execFileSync('git',['show','1bf72dc405276347c341b6f3b7e5a65d305de51e:street-hsk2-lesson1-preview/assets/panda-tone-analytics-v457.mjs'],{encoding:'utf8'});
const estimate=new Function(source.replace(/^export /gm,'')+'\nreturn estimatePitch')();
const rate=16000;
function oldPitch(samples){
 let peak=0;for(const x of samples)peak=Math.max(peak,Math.abs(x));if(peak<.004)return [];
 const gain=Math.min(4,Math.max(1,.55/peak)),data=Float32Array.from(samples,x=>x*gain),w=Math.max(1024,Math.round(rate*.055)),hop=Math.round(rate*.0125),rows=[];
 for(let i=0;i+w<=data.length;i+=hop){const p=estimate(data.subarray(i,i+w),rate);rows.push(p&&p.clarity>=.82?p.hz:null)}
 const clean=rows.map((hz,i)=>{if(!hz)return null;const nearby=rows.slice(Math.max(0,i-2),i+3).filter(Boolean).sort((a,b)=>a-b),med=nearby[Math.floor(nearby.length/2)];return Math.abs(12*Math.log2(hz/med))>5?null:hz});
 return clean.filter(Boolean).length<10?[]:clean.flatMap((hz,i)=>hz?[{hz,t:(i*hop+w/2)/rate}]:[]);
}
const dir='qa/street-tone-real';fs.mkdirSync(dir,{recursive:true});
const cases=CLASSIC_HINT_AUDIO.slice(0,24);
const rows=[];
for(const [i,clip] of cases.entries()){
 const bytes=execFileSync('ffmpeg',['-v','error','-i',clip.src,'-ac','1','-ar',String(rate),'-f','f32le','pipe:1']);
 const raw=Float32Array.from({length:bytes.length/4},(_,j)=>bytes.readFloatLE(j*4));
 if(raw.length/rate>8||raw.length<rate*.25){rows.push({text:clip.zh,skipped:'duration outside shared supported range'});continue}
 let peak=0;for(const x of raw)peak=Math.max(peak,Math.abs(x));
 for(const variant of ['original','quiet','noise']){
  let seed=42;const samples=Float32Array.from(raw,x=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return variant==='quiet'?x*.015/(peak||1):variant==='noise'?x+(seed/4294967296-.5)*.02:x});
  const id=i+'-'+variant,pcm=Buffer.alloc(samples.length*4);
  for(let j=0;j<samples.length;j++)pcm.writeFloatLE(samples[j],j*4);
  const a=performance.now(),v457=oldPitch(samples),b=performance.now(),v35=wordPitchShared({sampleRate:rate,getChannelData:()=>samples}),c=performance.now();
  // Only transient runner data, never upload PCM or voice files.
  const ref=JSON.parse(execFileSync('python',['scripts/street-tone-praat-reference.py'],{input:pcm,encoding:'utf8',maxBuffer:8*1024*1024}));
  const scores=points=>{
   const nearest=(t)=>{let hit=null;for(const p of points)if(Math.abs(p.t-t)<=.008&&(!hit||Math.abs(p.t-t)<Math.abs(hit.t-t)))hit=p;return hit};
   let matched=0,accurate=0,gross=0,falseVoiced=0;const errors=[];
   for(const p of ref.agreed){const hit=nearest(p.t);if(!hit)continue;matched++;const error=Math.abs(12*Math.log2(hit.hz/p.hz));errors.push(error);if(error<=1)accurate++;if(error>3)gross++}
   for(const t of ref.unvoiced)if(nearest(t))falseVoiced++;
   errors.sort((a,b)=>a-b);
   return {eligible:ref.agreed.length,matched,accurate,gross,unvoiced:ref.unvoiced.length,falseVoiced,medianSt:errors.length?errors[Math.floor(errors.length/2)]:null};
  };
  rows.push({id,text:clip.zh,variant,seconds:raw.length/rate,oldMs:b-a,newMs:c-b,v457:scores(v457),v35:scores(v35)});
 }
}
const totals={};for(const variant of ['original','quiet','noise']){totals[variant]={};for(const k of ['v457','v35']){const group=rows.filter(r=>r.variant===variant),sum={eligible:0,matched:0,accurate:0,gross:0,unvoiced:0,falseVoiced:0};for(const row of group)for(const key of Object.keys(sum))sum[key]+=row[k][key];totals[variant][k]={...sum,coverage:sum.eligible?sum.matched/sum.eligible:null,accuracyAmongMatched:sum.matched?sum.accurate/sum.matched:null,grossAmongMatched:sum.matched?sum.gross/sum.matched:null}}}
const report={method:'Praat AC/CC agreement, 10ms grid, matched within 8ms, F0 only; variants of same utterance not independent speakers',cases:cases.length,totals,rows};fs.writeFileSync(dir+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({cases:cases.length,totals},null,2));
if(!rows.some(r=>r.variant==='original'&&r.v457.eligible>0))throw Error('No usable speech references');
