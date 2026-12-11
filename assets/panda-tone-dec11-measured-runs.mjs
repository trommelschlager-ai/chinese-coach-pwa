// Display-only measured pitch. Syllable boundaries are estimated, never verified.
// Do not interpolate gaps, force five bins, or use these traces as tone grades.
export function measuredPitchRuns(evidence,start,end){
 if(!Array.isArray(evidence)||!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return [];
 const points=evidence.filter(p=>Number.isFinite(p?.t)&&p.t>=start&&p.t<end&&Number.isFinite(p.hz)&&p.hz>=65&&p.hz<=550)
  .map(p=>({t:p.t,hz:p.hz})).sort((a,b)=>a.t-b.t);
 const unique=points.filter((p,i)=>i===0||p.t>points[i-1].t);
 const dist=(a,b)=>Math.abs(12*Math.log2(a.hz/b.hz));
 const clean=unique.filter((p,i)=>{
  const a=unique[i-1],b=unique[i+1];
  return !(a&&b&&p.t-a.t<=.025&&b.t-p.t<=.025&&dist(a,b)<2&&dist(a,p)>6&&dist(b,p)>6);
 });
 const groups=[];let run=[];
 const flush=()=>{if(run.length>=3&&run.at(-1).t-run[0].t>=.009)groups.push(run);run=[];};
 for(const p of clean){
  const prev=run.at(-1);
  if(prev&&(p.t-prev.t>.025||dist(p,prev)>6))flush();
  run.push(p);
 }
 flush();
 const kept=groups.flat();
 if(kept.length<6||kept.at(-1).t-kept[0].t<.04)return [];
 const levels=kept.map(p=>12*Math.log2(p.hz)).sort((a,b)=>a-b);
 const center=(levels[Math.floor((levels.length-1)/2)]+levels[Math.floor(levels.length/2)])/2;
 return groups.map(g=>g.map(p=>[(p.t-start)/(end-start),12*Math.log2(p.hz)-center]));
}
