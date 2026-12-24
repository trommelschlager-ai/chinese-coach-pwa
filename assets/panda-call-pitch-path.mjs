// SVG y increases downwards. Both tracks share a scale in semitones.
// Compress large excursions uniformly instead of clipping peaks or flattening valleys.
export function pitchPaths(guide,voice,{minExtent=3}={}){
 const tracks=[guide,voice].map(values=>(values||[]).map((p,i)=>
  Array.isArray(p)?p:[i/Math.max(1,values.length-1),p]));
 const extent=tracks.flat().reduce((max,[,v])=>Number.isFinite(v)?Math.max(max,Math.abs(v)):max,minExtent);
 const scale=13/extent;
 return tracks.map((points,index)=>{
  let d='',pen=false;
  for(const [t,v] of points){
   if(!Number.isFinite(t)||!Number.isFinite(v)){pen=false;continue}
   const x=6+t*88,y=(index?47:16)-v*scale;
   d+=(pen?' L':'M')+x.toFixed(2)+' '+y.toFixed(2);
   pen=true;
  }
  return d;
 });
}

// Keep the pitch detector's voiced-region boundaries. A pen-up marker uses
// null, not a zero-semitone sample. Short isolated runs are not reliable.
export function callVoicePitchTrace(points){
 const runs=[];
 let run=[];
 for(const sample of points??[]){
  if(!Number.isFinite(sample?.t)||!Number.isFinite(sample?.hz)||sample.hz<=0)continue;
  const v=12*Math.log2(sample.hz),last=run.at(-1),t=sample.t;
  if(last&&(sample.break||t<=last.t||t-last.t>.035||Math.abs(v-last.v)>6)){
   runs.push(run);run=[];
  }
  run.push({t,v});
 }
 if(run.length)runs.push(run);
 const kept=runs.filter(r=>r.length>=3&&r.at(-1).t-r[0].t>=.02-1e-9);
 const actual=kept.flat();
 if(actual.length<10||actual.at(-1).t-actual[0].t<.12)return [];
 const values=actual.map(p=>p.v).sort((a,b)=>a-b);
 const median=values[Math.floor(values.length/2)],t0=actual[0].t,span=actual.at(-1).t-t0;
 const step=Math.max(1,Math.ceil(actual.length/180));
 return kept.flatMap((r,i)=>{
  const trace=r.filter((_,j)=>j===0||j===r.length-1||j%step===0).map(p=>[(p.t-t0)/span,p.v-median]);
  return i?[[trace[0][0],null],...trace]:trace;
 });
}

export function callVoicePitchSvg(points,{minExtent=9.5}={}){
 const max=points.reduce((scale,[,value])=>Number.isFinite(value)?Math.max(scale,Math.abs(value)):scale,minExtent);
 let path='',prev=null;
 for(const [x,y] of points){
  if(!Number.isFinite(x)||!Number.isFinite(y)){prev=null;continue;}
  path+=(prev!==null&&x>prev&&x-prev<.085?' L':' M')+(3+x*194).toFixed(2)+' '+(22-y*19/max).toFixed(2);
  prev=x;
 }
 return path.trim();
}

