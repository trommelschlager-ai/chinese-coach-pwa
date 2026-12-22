import {hannPitch} from './panda-pitch-v5-hann.mjs';
import {wordPitch as multi} from './panda-pitch-v4-harmonic.mjs';
import {wordPitch as strict} from './panda-pitch-v5-strict.mjs';
const distance=(a,b)=>Math.abs(12*Math.log2(a/b));
function near(points,t){let best=null;for(const p of points)if(Math.abs(p.t-t)<=.008&&(!best||Math.abs(p.t-t)<Math.abs(best.t-t)))best=p;return best;}
export function wordPitch(buffer,{twoOfThree=false}={}){
 const h=hannPitch(buffer),v=multi(buffer),s=strict(buffer),accepted=[];
 for(const p of h){const a=near(v,p.t),b=near(s,p.t);if(a&&distance(a.hz,p.hz)<=1.5&&(!b||distance(b.hz,p.hz)<=2))accepted.push(p);else if((!a||distance(a.hz,p.hz)>1.5)&&b&&distance(b.hz,p.hz)<=1.5)accepted.push(p);}
 if(twoOfThree){
  for(const a of v){
   if(near(accepted,a.t))continue;
   const b=near(s,a.t);
   if(b&&distance(a.hz,b.hz)<=1.2)
    accepted.push({t:(a.t+b.t)/2,hz:Math.sqrt(a.hz*b.hz),break:false});
  }
  accepted.sort((a,b)=>a.t-b.t);
 }
 if(accepted.length<2)return [];
 const f=accepted.map(p=>p.hz).sort((a,b)=>a-b),base=(f[Math.floor((f.length-1)/2)]+f[Math.floor(f.length/2)])/2,start=accepted[0].t,span=accepted.at(-1).t-start;
 return accepted.map((p,i)=>({...p,x:(p.t-start)/span,y:12*Math.log2(p.hz/base),break:i===0||p.break||p.t-accepted[i-1].t>.025||distance(p.hz,accepted[i-1].hz)>6}));
}

