import {hannPitch} from './panda-pitch-v5-hann.mjs';
import {wordPitch as multi} from './panda-pitch-v4-harmonic.mjs';
import {wordPitch as strict} from './panda-pitch-v5-strict.mjs';
const distance=(a,b)=>Math.abs(12*Math.log2(a/b));
function near(points,t){let best=null;for(const p of points)if(Math.abs(p.t-t)<=.008&&(!best||Math.abs(p.t-t)<Math.abs(best.t-t)))best=p;return best;}
export function wordPitch(buffer){
 const h=hannPitch(buffer),v=multi(buffer),s=strict(buffer),accepted=[];
 for(const p of h){const a=near(v,p.t),b=near(s,p.t);if(a&&distance(a.hz,p.hz)<=1.5&&(!b||distance(b.hz,p.hz)<=2))accepted.push(p);else if((!a||distance(a.hz,p.hz)>1.5)&&b&&distance(b.hz,p.hz)<=1.5)accepted.push(p);}
 if(accepted.length<2)return [];
 const f=accepted.map(p=>p.hz).sort((a,b)=>a-b),base=(f[Math.floor((f.length-1)/2)]+f[Math.floor(f.length/2)])/2,start=accepted[0].t,span=accepted.at(-1).t-start;
 return accepted.map((p,i)=>({...p,x:(p.t-start)/span,y:12*Math.log2(p.hz/base),break:i===0||p.break||p.t-accepted[i-1].t>.025||distance(p.hz,accepted[i-1].hz)>6}));
}

// V25 research only. The deployed V23 wordPitch export remains byte-for-byte unchanged.
// Inspect whether the mandatory Hann track rejects independently corroborated
// voiced frames. No extrapolation, no interpolation, no expected-tone input.
export function inspectPitchConsensus(buffer){
 const h=hannPitch(buffer),v=multi(buffer),s=strict(buffer);
 const baseline=[];
 for(const p of h){const a=near(v,p.t),b=near(s,p.t);if(a&&distance(a.hz,p.hz)<=1.5&&(!b||distance(b.hz,p.hz)<=2))baseline.push(p);else if((!a||distance(a.hz,p.hz)>1.5)&&b&&distance(b.hz,p.hz)<=1.5)baseline.push(p);}
 const extra=[];
 for(const p of v){
  if(near(h,p.t)||near(baseline,p.t))continue;
  const b=near(s,p.t);
  if(!b||distance(p.hz,b.hz)>1.0)continue;
  extra.push({t:p.t,hz:Math.sqrt(p.hz*b.hz),source:'multi-strict'});
 }
 // Isolated coincidences are insufficient. Require a continuous 4-frame run,
 // and reject octave jumps relative to neighboring independent observations.
 const runs=[];let run=[];
 for(const p of extra){
  if(run.length&&(p.t-run.at(-1).t>.025||distance(p.hz,run.at(-1).hz)>3)){if(run.length>=4)runs.push(run);run=[];}
  run.push(p);
 }
 if(run.length>=4)runs.push(run);
 const added=runs.flat().filter(p=>baseline.every(q=>Math.abs(q.t-p.t)>.035||distance(q.hz,p.hz)<=4));
 const accepted=[...baseline,...added].sort((a,b)=>a.t-b.t);
 if(accepted.length<2)return {hann:h,multi:v,strict:s,baseline,added,candidate:[]};
 const f=accepted.map(p=>p.hz).sort((a,b)=>a-b),base=(f[Math.floor((f.length-1)/2)]+f[Math.floor(f.length/2)])/2,start=accepted[0].t,span=accepted.at(-1).t-start;
 const candidate=accepted.map((p,i)=>({...p,x:(p.t-start)/span,y:12*Math.log2(p.hz/base),break:i===0||p.t-accepted[i-1].t>.025||distance(p.hz,accepted[i-1].hz)>6}));
 return {hann:h,multi:v,strict:s,baseline,added,candidate};
}

// V26 research: shorter windows on the SAME raw audio, no predicted tone
// and no interpolated data. Default runtime wordPitch is not changed.
export function inspectShortWindowPitch(buffer,existing=null){
 const tracks=existing??inspectPitchConsensus(buffer);
 const baseline=tracks.baseline;
 const variants=[];
 for(const config of [{windowSeconds:.03,minHz:100},{windowSeconds:.035,minHz:90}]){
  const short=hannPitch(buffer,config);
  const candidates=short.filter(p=>{
   if(near(baseline,p.t))return false;
   const a=near(tracks.multi,p.t),b=near(tracks.strict,p.t);
   if(!a||distance(a.hz,p.hz)>1.0||(b&&distance(b.hz,p.hz)>2))return false;
   const neighbors=baseline.filter(q=>Math.abs(q.t-p.t)<=.04);
   return neighbors.length>0&&neighbors.every(q=>distance(q.hz,p.hz)<=4);
  });
  const runs=[];let run=[];
  for(const p of candidates){if(run.length&&(p.t-run.at(-1).t>.021||distance(p.hz,run.at(-1).hz)>3)){if(run.length>=3)runs.push(run);run=[];}run.push(p);}
  if(run.length>=3)runs.push(run);
  const added=runs.flat();
  const accepted=[...baseline,...added].sort((a,b)=>a.t-b.t);
  const freqs=accepted.map(p=>p.hz).sort((a,b)=>a-b);
  const base=(freqs[Math.floor((freqs.length-1)/2)]+freqs[Math.floor(freqs.length/2)])/2;
  const span=accepted.length>=2?accepted.at(-1).t-accepted[0].t:0;
  const points=span>0?accepted.map((p,i)=>({...p,x:(p.t-accepted[0].t)/span,y:12*Math.log2(p.hz/base),break:i===0||p.t-accepted[i-1].t>.025||distance(p.hz,accepted[i-1].hz)>6})):[];
  variants.push({config,short,added,points});
 }
 return variants;
}
