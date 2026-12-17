// Experimental visualization only. No text verification, tone grades or progress.
import {callYinPitch} from './panda-go-tone-compare-yin-v1.worker.mjs';
const finite=Number.isFinite;
const median=xs=>{const a=[...xs].sort((x,y)=>x-y);return (a[(a.length-1)>>1]+a[a.length>>1])/2;};
export function displayRuns(points,duration){
 if(!finite(duration)||duration<=0||duration>18||!Array.isArray(points))return [];
 const p=points.filter(x=>finite(x?.t)&&x.t>=0&&x.t<=duration&&finite(x.hz)&&x.hz>=65&&x.hz<=550).sort((a,b)=>a.t-b.t).filter((x,i,a)=>!i||x.t>a[i-1].t);
 if(p.length<5)return [];
 const base=median(p.map(x=>12*Math.log2(x.hz)));
 const runs=[];let run=[];
 for(const x of p){
  const t=x.t,y=12*Math.log2(x.hz)-base,prev=run.at(-1);
  if(prev&&(x.break===true||t-prev[0]>.025||Math.abs(y-prev[1])>6)){
   if(run.length>=2)runs.push(run);run=[];
  }
  run.push([t,y]);
 }
 if(run.length>=2)runs.push(run);
 return runs;
}
export function measurePreview(samples,sampleRate){
 const none={status:'unavailable',runs:[],duration:0,grade:null,canAffectProgress:false};
 if(!(samples instanceof Float32Array)||!finite(sampleRate)||sampleRate<8000||sampleRate>96000||samples.length/sampleRate<.15||samples.length/sampleRate>12)return none;
 let peak=0;for(const x of samples){if(!finite(x))return none;peak=Math.max(peak,Math.abs(x));}
 const duration=samples.length/sampleRate;if(peak<.001)return {...none,duration};
 const gain=Math.max(1,Math.min(8,.11/peak)),input=gain===1?samples:Float32Array.from(samples,x=>x*gain);
 const points=callYinPitch({sampleRate,getChannelData:()=>input});
 const runs=displayRuns(points,duration);
 return {...none,status:runs.length?'measured':'unavailable',runs,duration,voicedFrames:runs.reduce((n,r)=>n+r.length,0)};
}
export function plotDomain(reference,student){
 const traces=[reference,student].filter(Boolean);
 const seconds=Math.max(1,...traces.map(t=>t.duration||0));
 const range=Math.max(6,...traces.flatMap(t=>t.runs.flatMap(r=>r.map(p=>Math.abs(p[1])))));
 return {seconds:Math.ceil(seconds*2)/2,semitones:Math.ceil(range/2)*2};
}
