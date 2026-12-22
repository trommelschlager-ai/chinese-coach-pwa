import {hannPitch} from './panda-pitch-v5-hann.mjs?v=register2';
import {wordPitch as strictPitch} from './panda-pitch-v5-strict.mjs?v=register2';
import {wordPitch} from './panda-pitch-v5-fusion.mjs?v=phrase39';

// Real voiced portions only. No syllable alignment or tone classification.
export function sentenceContour(audio){
 const rate=audio?.sampleRate, source=audio?.getChannelData(0);
 if(!rate||!source?.length||source.length/rate>12)return null;
 // Downsample long mobile PCM for the existing acoustic analyzer.
 const stride=Math.max(1,Math.floor(rate/16000)), hz=rate/stride;
 const samples=stride===1?source:Float32Array.from({length:Math.floor(source.length/stride)},(_,i)=>{
  let total=0;for(let j=0;j<stride;j++)total+=source[i*stride+j];return total/stride;
 });
 let peakRms=0;
 const block=Math.floor(hz*.025);
 if(!block)return null;
 for(let i=0;i+block<=samples.length;i+=block){
  let e=0;for(let j=0;j<block;j++)e+=samples[i+j]**2;
  peakRms=Math.max(peakRms,Math.sqrt(e/block));
 }
 if(peakRms<.00075)return null;
 const gain=Math.min(8,Math.max(1,.028/peakRms));
 const signal=gain===1?samples:Float32Array.from(samples,x=>x*gain);
 const runs=[];
 const buffer={sampleRate:hz,getChannelData:()=>signal};
 const original=wordPitch(buffer,{twoOfThree:true});
 for(const p of withLowRegister(original,buffer)){
  if(p.break||!runs.length)runs.push([]);
  runs.at(-1).push(p);
 }
 const stable=runs.filter(r=>r.length>=4&&r.at(-1).t-r[0].t>=.027);
 const voiced=stable.reduce((sum,r)=>sum+r.at(-1).t-r[0].t,0);
 if(voiced<.16)return null;
 const points=stable.flat(), start=points[0].t, span=points.at(-1).t-start;
 if(span<.24)return null;
 const ordered=points.map(p=>p.hz).sort((a,b)=>a-b);
 const base=ordered[Math.floor(ordered.length/2)];
 return stable.flatMap(r=>r.map((p,i)=>({...p,x:(p.t-start)/span,y:12*Math.log2(p.hz/base),break:i===0})));
}
export function sentencePath(contour,yCenter=40){
 return (contour??[]).map(({x,y,break:b},i)=>
  (b||!i?'M':'L')+(12+x*216).toFixed(1)+' '+(yCenter-Math.max(-8,Math.min(8,y))*2.4).toFixed(1)
 ).join(' ');
}

// Measured from film.mp3, 电影要开始了。
export const filmReferencePath="M12.0 8.7 L13.6 8.4 L15.2 9.3 L16.8 10.2 L18.4 10.3 L19.9 10.3 L21.5 10.4 L23.1 10.5 L24.7 10.8 L26.3 11.1 L27.9 11.4 L29.5 11.8 L31.1 12.2 L32.6 13.0 L34.2 13.8 L35.8 14.6 L37.4 15.4 L39.0 16.2 L40.6 17.1 L42.2 18.0 L43.8 19.1 L45.4 20.4 L46.9 21.6 L48.5 22.9 L50.1 24.0 L51.7 25.0 L53.3 26.1 L54.9 27.0 L56.5 28.0 L58.1 28.7 L59.6 29.4 L61.2 29.9 L62.8 30.0 L64.4 29.8 L66.0 29.5 L67.6 29.2 L69.2 28.6 L70.8 27.5 L72.4 26.2 L73.9 25.0 L75.5 23.6 L77.1 22.7 L78.7 22.1 L80.3 21.8 L81.9 21.4 L83.5 21.2 L85.1 21.3 L86.6 21.3 L88.2 21.3 L89.8 21.2 L91.4 21.1 L93.0 21.1 L94.6 21.3 L96.2 22.6 L97.8 26.4 L99.4 24.3 M123.2 10.4 L124.8 9.8 L126.4 9.3 L127.9 9.0 L129.5 8.6 L131.1 8.4 L132.7 8.0 L134.3 7.9 L135.9 8.0 L137.5 7.7 L139.1 7.4 L140.6 7.2 M177.2 24.3 L178.8 25.7 L180.4 27.4 L181.9 29.0 L183.5 31.4 L185.1 34.0 L186.7 34.9 L188.3 36.1 L189.9 37.2 L191.5 37.9 L193.1 38.4 L194.6 37.8 L196.2 37.6 L197.8 37.6 L199.4 37.3 L201.0 36.8 L202.6 36.4 L204.2 35.2 L205.8 34.2 L207.4 34.0 L208.9 33.9 L210.5 33.7 L212.1 33.4 L213.7 33.1 L215.3 32.5 L216.9 31.8 L218.5 31.2 L220.1 30.4 L221.6 29.9 L223.2 29.5 L224.8 28.7 L226.4 27.9 L228.0 27.3";

// A presentation-only curve. Round each corner within its adjacent samples,
// never bridge unvoiced gaps or extend the measured endpoints.
export const styledFilmReferencePath=filmReferencePath.split(/(?=M)/).map(run=>{
 const p=[...run.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map(([,x,y])=>[+x,+y]);
 if(p.length<3)return run;
 const format=q=>q.map(v=>v.toFixed(2)).join(' ');
 const mid=(a,b)=>a.map((v,i)=>(v+b[i])/2);
 return 'M'+format(p[0])+p.slice(1,-1).map((point,j)=>
  (j===0?' L'+format(mid(p[0],point)):'')+' Q'+format(point)+' '+format(mid(point,p[j+2]))
 ).join('')+' L'+format(p.at(-1));
}).join(' ');

// Deliberately separated pronunciation, not forced alignment of connected speech.
export function pausedSyllablePaths(contour,count=6){
 if(!contour?.length)return null;
 const groups=[];
 let last=-Infinity;
 for(const point of contour){
  if(point.t-last>=.30)groups.push([]);
  groups.at(-1).push(point);
  last=point.t;
 }
 if(groups.length!==count)return null;
 return groups.map(points=>{
  const start=points[0].t, span=points.at(-1).t-start;
  if(points.length<5||span<.055||span>1.15)return '';
  return sentencePath(points.map(p=>({...p,x:(p.t-start)/span})),24);
 });
}

// Select the capture with more actual voiced time, not simply a longer span.
export function voicedTime(contour){
 return (contour??[]).reduce((total,p,i,all)=>total+(i&&!p.break?Math.max(0,p.t-all[i-1].t):0),0);
}

// A low-register extension may add measured samples, never replace an existing
// point. Require agreement from two detectors and continuity with real speech.
function withLowRegister(points,buffer){
 if(!points.some(p=>p.hz<=83))return points;
 const h=hannPitch(buffer,{minHz:48}),s=strictPitch(buffer,{minHz:48});
 const low=[];
 for(const p of h){
  if(p.hz<49||p.hz>68||points.some(q=>Math.abs(q.t-p.t)<.007))continue;
  const q=s.find(q=>Math.abs(q.t-p.t)<.007&&Math.abs(12*Math.log2(q.hz/p.hz))<1.1);
  if(q)low.push({t:p.t,hz:Math.sqrt(p.hz*q.hz),break:false,extra:true});
 }
 if(!low.length)return points;
 const near=(a,b)=>Math.abs(a.t-b.t)<.026&&Math.abs(12*Math.log2(a.hz/b.hz))<2.5;
 const accepted=[];
 for(const group of low.reduce((groups,p)=>{
  const last=groups.at(-1);
  if(last&&near(last.at(-1),p))last.push(p);else groups.push([p]);
  return groups;
 },[])){
  if(group.length>=4&&points.some(p=>near(p,group[0])||near(p,group.at(-1))))accepted.push(...group);
 }
 if(!accepted.length)return points;
 return [...points,...accepted].sort((a,b)=>a.t-b.t).map((p,i,list)=>{
  const previous=list[i-1];
  return {...p,break:!previous||(p.extra||previous.extra?!near(previous,p):p.break)};
 });
}

// Six approximate time windows for connected speech. Prefer nearby pitch gaps.
// No expected tone values enter the learner's trace.
export function learnerStrokes(points,paused){
 if(!points?.length)return null;
 const start=points[0].t, duration=points.at(-1).t-start;
 if(duration<.48)return null;
 const cuts=[0];
 for(let i=1;i<points.length;i++){
  if(paused&&points[i].t-points[i-1].t>=.30)cuts.push(i);
 }
 if(!paused){
  const width=duration/6;
  for(let k=1;k<6;k++){
   const target=start+k*width;
   let cut=points.findIndex(p=>p.t>=target), best=0;
   for(let i=1;i<points.length;i++){
    const gap=points[i].t-points[i-1].t;
    const offset=Math.abs(points[i].t-gap/2-target);
    if(!points[i].break||offset>width*.4)continue;
    const score=Math.min(gap,width)-offset*.5;
    if(score>best){best=score;cut=i;}
   }
   cuts.push(cut);
  }
 }
 cuts.push(points.length);
 if(cuts.length!==7)return null;
 return cuts.slice(1).map((end,k)=>{
  // Use the longest continuous measured fragment. Never connect across silence.
  let run=[], longest=[];
  for(const p of points.slice(cuts[k],end)){
   if(p.break)run=[];
   run.push(p);
   if(run.length>longest.length)longest=run;
  }
  const n=longest.length;
  if(n<5||longest[n-1].t-longest[0].t<.04)return '';
  const smooth=longest.map((p,i)=>{
   const window=longest.slice(Math.max(0,i-2),i+3).map(q=>q.y).sort((a,b)=>a-b);
   return window[Math.floor(window.length/2)];
  });
  const mid=(Math.min(...smooth)+Math.max(...smooth))/2;
  const scale=Math.min(1.75,12/Math.max(1,Math.max(...smooth)-Math.min(...smooth)));
  return smooth.map((y,i)=>(i?'L':'M')+(3+18*i/(n-1)).toFixed(2)+' '+(9-(y-mid)*scale).toFixed(2)).join(' ');
 });
}
