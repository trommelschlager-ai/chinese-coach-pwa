// Exploratory cross-voice shape classifier. No production import.
// Neither voice nor test syllable is present in its reference pool.
// All thresholds are provisional, and the two-voice corpus is not a release test.
const median=xs=>{const a=[...xs].sort((x,y)=>x-y);return(a[(a.length-1)>>1]+a[a.length>>1])/2};
export function shapeFeature(raw){
 const p=raw.filter(x=>Number.isFinite(x.t)&&Number.isFinite(x.hz)&&x.hz>0&&x.confidence>=.83);
 if(p.length<6)return null;
 const duration=p.at(-1).t-p[0].t;
 if(duration<.045||duration>.95)return null;
 const base=median(p.map(x=>x.hz));
 const points=p.map(x=>[(x.t-p[0].t)/duration,12*Math.log2(x.hz/base)]);
 if(points.slice(1).some((x,i)=>x[0]-points[i][0]>.25||Math.abs(x[1]-points[i][1])>7))return null;
 // Preserve slope and amplitude; remove register, not contour range.
 const bins=Array.from({length:7},(_,i)=>{
  const q=i/6;
  const near=points.filter(x=>Math.abs(x[0]-q)<=.13);
  if(near.length)return median(near.map(x=>x[1]));
  const closest=points.reduce((a,b)=>Math.abs(a[0]-q)<Math.abs(b[0]-q)?a:b);
  return Math.abs(closest[0]-q)<=.15?closest[1]:null;
 });
 if(bins.some(x=>x===null))return null;
 const center=median(bins);
 return bins.map(x=>x-center);
}
const distance=(a,b)=>Math.sqrt(a.reduce((n,x,i)=>n+(x-b[i])**2,0)/a.length);
export function classifyCrossVoice(row,rows){
 if(!row.feature)return {prediction:null,forced:null,reason:'insufficient-track'};
 const pool=rows.filter(x=>x.voice!==row.voice&&x.syllable!==row.syllable&&x.feature);
 const ranked=[1,2,3,4].map(t=>{
  const distances=pool.filter(x=>x.tone===t).map(x=>distance(x.feature,row.feature)).sort((a,b)=>a-b);
  return {tone:t,d:distances.length>=3?median(distances.slice(0,3)):Infinity};
 }).sort((a,b)=>a.d-b.d);
 if(ranked.some(x=>!Number.isFinite(x.d)))return {prediction:null,forced:null,reason:'no-reference'};
 const [best,second]=ranked;
 const margin=second.d-best.d;
 return {prediction:best.d<=2.5&&margin>=.35?best.tone:null,forced:best.tone,reason:best.d>2.5?'out-of-distribution':margin<.35?'ambiguous':'classified',distance:best.d,margin};
}
