import {estimatePitch} from './panda-tone-analytics-v457.mjs';
import {alignFromReference} from './panda-street-spectral-align-v2.mjs';

export const SYLLABLES=['我','有','点','忙'];
const EXPECTED=['low','rise','low','rise'];
// Approximate landmarks for chat-20261206-03.mp3 only, in seconds.
const LANDMARKS=[.115,.282,.442,.724,.923];
export const SOLO_TOKENS=['有','忙'];
export function soloLandmarks(token){
 if(!SOLO_TOKENS.includes(token))return null;
 const i=SYLLABLES.indexOf(token);
 return [LANDMARKS[i], LANDMARKS[i+1]];
}
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
const median=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?b[b.length>>1]:null};
const finite=Number.isFinite;
// A second periodicity measure recovers voiced windows that conservative YIN
// misses. Disagreement or nonperiodic sound stays blank.
function periodicPitch(samples,rate){
 const stride=Math.max(1,Math.round(rate/8000)),size=Math.floor(samples.length/stride),sr=rate/stride;
 const x=new Float32Array(size);let mean=0;
 for(let i=0;i<size;i++){let sum=0;for(let j=0;j<stride;j++)sum+=samples[i*stride+j];x[i]=sum/stride;mean+=x[i];}
 mean/=size;for(let i=0;i<size;i++)x[i]-=mean;
 const lo=Math.max(2,Math.floor(sr/510)),hi=Math.min(Math.floor(sr/65),Math.floor(size/2));
 let best=0;const corr=new Float32Array(hi+1);
 for(let lag=lo;lag<=hi;lag++){
  let s=0,a=0,b=0;for(let i=0;i<size-lag;i++){const u=x[i],v=x[i+lag];s+=u*v;a+=u*u;b+=v*v;}
  corr[lag]=a&&b?s/Math.sqrt(a*b):0;best=Math.max(best,corr[lag]);
 }
 for(let lag=lo+1;lag<hi;lag++)if(corr[lag]>=Math.max(.8,best*.94)&&corr[lag]>corr[lag-1]&&corr[lag]>=corr[lag+1]){
  const a=corr[lag-1],b=corr[lag],c=corr[lag+1],den=a-2*b+c;
  const n=den<0?clamp(.5*(a-c)/den,-.5,.5):0;
  return {hz:sr/(lag+n),quality:b};
 }
 return null;
}
export function trackVoice(buffer) {
 const rate=buffer.sampleRate,input=buffer.getChannelData(0),limit=Math.min(rate*8,input.length);
 const samples=input.slice(0,limit);
 let peak=0; for(const x of samples) peak=Math.max(peak,Math.abs(x));
 if(peak<.004)return null;
 const gain=clamp(.65/peak,1,7);
 for(let i=0;i<samples.length;i++)samples[i]*=gain;
 const width=Math.max(1024,Math.round(rate*.043)),hop=Math.round(rate*.01),frames=[];
 const inset=Math.floor(Math.max(0,width-rate*.034)/2);
 for(let pos=0;pos+width<=samples.length;pos+=hop){
  const window=samples.subarray(pos,pos+width);
  let squares=0;for(const x of window)squares+=x*x;
  const rms=Math.sqrt(squares/width);
  const p=estimatePitch(window,rate),q=rms>=.012?periodicPitch(window.subarray(inset,width-inset),rate):null;
  const agree=p&&q&&Math.abs(12*Math.log2(p.hz/q.hz))<1.6;
  const hz=agree?q.hz:(!p&&q?.quality>=.85?q.hz:(!q&&p?.clarity>=.87?p.hz:null));
  frames.push({t:(pos+width/2)/rate,hz,rms});
 }
 const voiced=frames.filter(f=>finite(f.hz));
 if(voiced.length<10)return null;
 const floor=Math.max(.011,median(voiced.map(f=>f.rms))*.10);
 for(let i=0;i<frames.length;i++){
  const f=frames[i];if(f.rms<floor)f.hz=null;
 }
 // Median only within a contiguous voiced run. In particular never fill an unvoiced gap.
 const mid=median(frames.map(f=>f.hz).filter(finite));if(!mid)return null;
 const pts=frames.map((f,i)=>{
  if(!finite(f.hz))return {...f,st:null};
  const prev=frames[i-1]?.hz,next=frames[i+1]?.hz;
  const values=[f.hz];
  if(finite(prev)&&Math.abs(12*Math.log2(prev/f.hz))<5)values.push(prev);
  if(finite(next)&&Math.abs(12*Math.log2(next/f.hz))<5)values.push(next);
  const hz=values.length===3?median(values):f.hz;
  return {...f,st:12*Math.log2(hz/mid)};
 });
 const first=pts.findIndex(f=>finite(f.st)),last=pts.findLastIndex(f=>finite(f.st));
 if(first<0||last-first<10)return null;
 return {buffer,frames:pts,start:Math.max(0,pts[first].t-.032),end:Math.min(limit/rate,pts[last].t+.032)};
}
export function describeMovement(frames,{minVoiced=9}={}){
 const run=[];
 for(const point of frames){
  if(!finite(point.st))continue;
  const current=run.at(-1),prev=current?.at(-1);
  if(!prev||point.t-prev.t>.014||Math.abs(point.st-prev.st)>3.2)run.push([point]);else current.push(point);
 }
 const clean=run.sort((a,b)=>b.length-a.length)[0]??[];
 if(clean.length<minVoiced||clean.length<frames.length*.52){
  // Sparse but agreeing voiced islands can indicate a clear overall direction.
  // Never connect those islands on the chart.
  const chunks=run.filter(x=>x.length>=3).sort((a,b)=>a[0].t-b[0].t);
  if(chunks.length<2||chunks.flat().length<minVoiced-1)return 'unknown';
  const first=chunks[0],last=chunks.at(-1),v=median(first.map(f=>f.st)),w=median(last.map(f=>f.st));
  const span=last.at(-1).t-first[0].t;
  if(span<.075||span>.40||Math.abs(w-v)>7.5)return 'unknown';
  const a=first.at(-1).st-first[0].st,b=last.at(-1).st-last[0].st;
  if(w-v>=2.6&&a>=.12&&b>=.12)return 'rise';
  if(w-v<=-2.8&&a<=-.12&&b<=-.12)return 'fall';
  return 'unknown';
 }
 const values=clean.map(f=>f.st),n=values.length,k=Math.max(2,Math.floor(n*.23));
 const first=median(values.slice(0,k)),last=median(values.slice(-k));
 const middle=median(values.slice(Math.floor(n*.35),Math.ceil(n*.65)));
 const range=Math.max(...values)-Math.min(...values),delta=last-first;
 if(first-middle>1.3&&last-middle>1.3)return 'dip';
 if(Math.abs(delta)<.9&&range<2.1)return 'level';
 // Require directional evidence throughout, not a single onset or end jump.
 if(delta>=2.0&&middle-first>.38&&last-middle>.38)return 'rise';
 if(delta<=-2.2&&first-middle>.38&&middle-last>.38)return 'fall';
 return 'unknown';
}
export function soloVoice(learner,token){
 if(!SOLO_TOKENS.includes(token)||!learner)return {status:'no-voice',segments:[]};
 const frames=learner.frames.filter(f=>f.t>=learner.start&&f.t<=learner.end);
 const voiced=frames.filter(f=>finite(f.st));
 const first=voiced[0]?.t,last=voiced.at(-1)?.t;
 if(voiced.length<8||last-first<.070)return {status:'no-voice',segments:[]};
 const duration=last-first;
 // Refuse to show a phrase-width plot as a single syllable.
 if(duration>1.20||voiced.some((f,i)=>i>0&&f.t-voiced[i-1].t>.22))
  return {status:'solo-repeat',segments:[]};
 const direction=describeMovement(frames,{minVoiced:8});
 return {status:'solo',segments:[{token,start:first,end:last,frames,direction,
   feedback:direction==='rise'?'similar':direction==='fall'?'falling':'unknown'}]};
}
export function compareVoice(reference,learner) {
 if(!learner)return {status:'no-voice',segments:[]};
 if(!reference)return {status:'unaligned',segments:[],frames:learner.frames};
 const dr=LANDMARKS.at(-1)-LANDMARKS[0],du=learner.end-learner.start;
 if(du<.39||du>2.65)return {status:'unaligned',segments:[],frames:learner.frames};
 const initial=LANDMARKS.map(t=>learner.start+(t-LANDMARKS[0])/dr*du);
 const plain=alignFromReference(reference.buffer,learner.buffer,LANDMARKS,initial);
 const isValid=(f,cost)=>f.ok&&f.diagnostics.avgCost<=cost&&f.diagnostics.warpingFraction<=.60&&
   f.bounds.slice(1).every((t,i)=>t-f.bounds[i]>=.075);
 let fit=plain;
 if(!isValid(fit,.90)){
  const centered=alignFromReference(reference.buffer,learner.buffer,LANDMARKS,initial,{centered:true});
  // Rescue only when two comparisons place every boundary near the same point.
  if(!isValid(plain,1.50)||!isValid(centered,.50)||
      centered.bounds.some((t,i)=>Math.abs(t-plain.bounds[i])>.055))
   return {status:'unaligned',segments:[],frames:learner.frames};
  fit={...centered,method:'dual-spectral-dtw'};
 }
 const strong=fit===plain&&fit.diagnostics.avgCost<=.63&&fit.diagnostics.warpingFraction<=.48;
 const segments=SYLLABLES.map((token,i)=>{
  const start=fit.bounds[i],end=fit.bounds[i+1];
  const frames=learner.frames.filter(f=>f.t>=start&&f.t<end);
  // Drop the edges (coarticulation may otherwise dominate the shape label).
  const trim=Math.min(.016,(end-start)*.09);
  const direction=strong?describeMovement(frames.filter(f=>f.t>=start+trim&&f.t<end-trim)):'unknown';
  const low=median(frames.map(f=>f.st).filter(finite));
  const ok=EXPECTED[i]==='rise'?direction==='rise':
    direction==='dip'||(low!==null&&low<-.7&&(direction==='level'||direction==='fall'));
  const hint=EXPECTED[i]==='rise'&&direction==='fall';
  return {token,start,end,frames,direction,feedback:ok?'similar':hint?'falling':'unknown'};
 });
 return {status:'aligned',segments,diagnostics:fit.diagnostics};
}
export function contourPath(frames,start,end,{x=0,width=75,y=100,scale=3,smooth=false}={}){
 let d='',prev=null;
 const runs=[];
 for(const f of frames){
  if(f.t<start||f.t>end)continue;
  if(!finite(f.st)){prev=null;continue;}
  if(!prev||Math.abs(f.st-prev.st)>4.5||f.t-prev.t>.02)runs.push([]);
  runs.at(-1).push([x+clamp((f.t-start)/(end-start),0,1)*width,y-clamp(f.st,-8,8)*scale]);
  prev=f;
 }
 const pt=(a,b)=>a.toFixed(1)+' '+b.toFixed(1)+' ';
 for(const run of runs){
  d+='M'+pt(...run[0]);
  for(let i=1;i<run.length;i++){
   const [a,b]=run[i];
   if(smooth&&i<run.length-1){
    const [c,e]=run[i+1];d+='Q'+pt(a,b)+pt((a+c)/2,(b+e)/2);
   }else d+='L'+pt(a,b);
  }
 }
 return d;
}
