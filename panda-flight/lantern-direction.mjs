import {median,normalize} from './pitch.mjs?v=6';
import {contour} from './flight-analysis.mjs?v=6';
const semitone=hz=>12*Math.log2(hz);
function stableTrack(frames){
 const peak=Math.max(0,...frames.map(f=>f.rms||0));
 // Ignore weak edge and consonant frames. Keep actual competing pitch candidates.
 const points=contour(frames).filter(p=>p.rms>=Math.max(.0003,peak*.055)&&p.confidence>=.72);
 if(points.length<9)return [];
 const lattice=points.map(p=>{
  const raw=[{hz:p.hz,confidence:p.confidence},...(p.candidates||[])].filter(c=>Number.isFinite(c.hz)&&c.hz>=65&&c.hz<=500&&c.confidence>=.68);
  const unique=[];
  for(const c of raw)if(!unique.some(q=>Math.abs(normalize(q.hz,c.hz))<.2))unique.push(c);
  return unique;
 });
 if(lattice.some(v=>!v.length))return [];
 const costs=[],back=[];
 for(let i=0;i<lattice.length;i++){
  const row=lattice[i];costs[i]=[];back[i]=[];
  for(let j=0;j<row.length;j++){
   const cand=row[j],emission=-cand.confidence*2+.32*Math.min(14,Math.abs(normalize(cand.hz,points[i].hz)));
   if(!i){costs[i][j]=emission;back[i][j]=-1;continue}
   const gap=Math.max(1,(points[i].t-points[i-1].t)/.012);let best=Infinity,kbest=0;
   for(let k=0;k<lattice[i-1].length;k++){
    const d=Math.abs(normalize(cand.hz,lattice[i-1][k].hz)),cost=costs[i-1][k]+.16*d*d/Math.min(gap,3);
    if(cost<best){best=cost;kbest=k}
   }
   costs[i][j]=best+emission;back[i][j]=kbest
  }
 }
 let k=costs.at(-1).indexOf(Math.min(...costs.at(-1))),out=[];
 for(let i=lattice.length-1;i>=0;i--){out.push({t:points[i].t,st:semitone(lattice[i][k].hz)});k=back[i][k]}
 return out.reverse();
}
export function directionEvidence(frames,tone){
 if(tone!==2&&tone!==4)return {kind:'not-required'};
 const track=stableTrack(frames);
 if(track.length<9||track.at(-1).t-track[0].t<.095)return {kind:'uncertain'};
 const span=track.at(-1).t-track[0].t;
 if(track.length*.012/span<.5||track.some((p,i)=>i>0&&p.t-track[i-1].t>.12))return {kind:'uncertain'};
 const s=track.map((p,i)=>median(track.slice(Math.max(i-1,0),i+2).map(q=>q.st)));
 const n=s.length,k=Math.max(2,Math.floor(n*.20));
 const start=median(s.slice(0,k)),end=median(s.slice(-k));
 const middle=s.slice(k,n-k);const trough=median([...middle].sort((a,b)=>a-b).slice(0,Math.max(2,Math.ceil(middle.length*.25))));
 const delta=end-start,lateRise=end-trough;
 let kind='uncertain';
 if(tone===4){
  if(delta>=1.5||lateRise>=2)kind='opposite';
  else if(delta<=-1.8&&lateRise<1.4)kind='match';
 }else{
  if(delta<=-1.5&&lateRise<1.2)kind='opposite';
  else if(delta>=1.4||(lateRise>=2.3&&delta>=-.6))kind='match';
 }
 return {kind,delta,lateRise,frames:track.length};
}
