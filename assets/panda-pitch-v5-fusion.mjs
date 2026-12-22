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


// Call-specific consensus: rescue frames where two independent detectors agree,
// even if the Hann detector has no result. Never fill unvoiced gaps.
export function callWordPitch(buffer){
 const h=hannPitch(buffer),v=multi(buffer),s=strict(buffer);
 const accepted=[];
 const groups=[h,v,s];
 const times=[...new Set(groups.flat().map(p=>Math.round(p.t*100)))].sort((a,b)=>a-b);
 for(const tick of times){
  const t=tick/100, candidates=groups.map(g=>near(g,t));
  const pairs=[[0,1],[0,2],[1,2]].flatMap(([i,j])=>{
   const a=candidates[i],b=candidates[j];
   return a&&b&&distance(a.hz,b.hz)<=1.5?[{a,b,d:distance(a.hz,b.hz)}]:[];
  }).sort((a,b)=>a.d-b.d);
  if(!pairs.length)continue;
  const {a,b}=pairs[0];
  accepted.push({t,hz:Math.sqrt(a.hz*b.hz)});
 }
 // Reject isolated octave glitches; preserve sustained real pitch changes.
 const clean=accepted.filter((p,i)=>{
  const a=accepted[i-1],b=accepted[i+1];
  return !(a&&b&&p.t-a.t<=.021&&b.t-p.t<=.021&&distance(a.hz,b.hz)<2&&distance(p.hz,a.hz)>7&&distance(p.hz,b.hz)>7);
 });
 if(clean.length<2)return [];
 const f=clean.map(p=>p.hz).sort((a,b)=>a-b),base=f[Math.floor(f.length/2)],start=clean[0].t,span=clean.at(-1).t-start;
 return clean.map((p,i)=>({...p,x:(p.t-start)/span,y:12*Math.log2(p.hz/base),break:i===0||p.t-clean[i-1].t>.031||distance(p.hz,clean[i-1].hz)>6}));
}
