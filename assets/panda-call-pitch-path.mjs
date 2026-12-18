// SVG y increases downwards. Both tracks share a scale in semitones.
// Compress large excursions uniformly instead of clipping peaks or flattening valleys.
export function pitchPaths(guide,voice){
 const tracks=[guide,voice].map(values=>(values||[]).map((p,i)=>
  Array.isArray(p)?p:[i/Math.max(1,values.length-1),p]));
 const extent=tracks.flat().reduce((max,[,v])=>Number.isFinite(v)?Math.max(max,Math.abs(v)):max,3);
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
