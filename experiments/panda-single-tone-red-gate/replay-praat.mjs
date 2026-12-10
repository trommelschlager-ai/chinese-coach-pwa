import {readFileSync} from 'node:fs';
import {isolatedTone,evaluate} from './benchmark.mjs';
import {shapeFeature,classifyCrossVoice} from './cross-voice.mjs';
const rows=JSON.parse(readFileSync(process.argv[2],'utf8'));
const median=xs=>{const a=[...xs].sort((x,y)=>x-y);return(a[(a.length-1)>>1]+a[a.length>>1])/2};
function parts(raw){
 if(raw.length<2)return null;
 const start=raw[0].t,duration=raw.at(-1).t-start,base=median(raw.map(x=>x.hz));
 if(duration<=0)return null;
 const p=raw.map((x,i)=>[(x.t-start)/duration,12*Math.log2(x.hz/base),!i||x.t-raw[i-1].t>.025||Math.abs(12*Math.log2(x.hz/raw[i-1].hz))>6]);
 return [p];
}
// Short steep falls are especially common for tone 4. Require a
// continuous voiced track, substantial pitch fall and no clear rebound.
// Never label a short flat or rising fragment as a complete tone.
function shortFall(raw){
 if(raw.length<8)return null;
 const duration=raw.at(-1).t-raw[0].t;
 if(duration<.065||duration>.32)return null;
 if(raw.slice(1).some((x,i)=>x.t-raw[i].t>.025||Math.abs(12*Math.log2(x.hz/raw[i].hz))>5))return null;
 const y=raw.map(x=>12*Math.log2(x.hz));
 const edge=Math.max(2,Math.floor(y.length/4));
 const first=median(y.slice(0,edge)),last=median(y.slice(-edge));
 if(first-last<3.5)return null;
 const mid=median(y.slice(edge,-edge));
 if(first-mid<.7||mid-last<.7)return null;
 if(y.some((x,i)=>i>0&&x-y[i-1]>1.2))return null;
 return 4;
}
const combine=(a,b)=>a===null?b:b===null?a:a===b?a:null;
const agree=(a,b)=>a!==null&&a===b?a:null;
const paired=rows.map(r=>{
 const ac=isolatedTone(parts(r.tracks.ac)),cc=isolatedTone(parts(r.tracks.cc));
 const shortAC=ac??shortFall(r.tracks.ac),shortCC=cc??shortFall(r.tracks.cc);
 return {...r,ac,cc,shortAC,shortCC};
});
const summary={};
for(const method of ['ac','cc']){
 const data=rows.map(r=>({...r,feature:shapeFeature(r.tracks[method]),prediction:isolatedTone(parts(r.tracks[method]))}));
 summary[method]={rules:evaluate(data),crossVoice:evaluate(data.map(r=>({...r,...classifyCrossVoice(r,data)})))};
}
// Exploratory shape analysis: robust temporal bins rather than requiring
// uninterrupted pitch in five narrow windows. Preserve abstention for
// missing signal, large gaps, abrupt pitch jumps and ambiguous contours.
function robustShape(raw){
 if(raw.length<8)return {prediction:null,reason:'short-track'};
 const duration=raw.at(-1).t-raw[0].t;
 if(duration<.07||duration>.95)return {prediction:null,reason:'duration'};
 const gaps=raw.slice(1).map((x,i)=>x.t-raw[i].t);
 if(Math.max(...gaps)>.055||raw.length/(1+duration*100)<.75)return {prediction:null,reason:'sparse-track'};
 const p=raw.map(x=>[(x.t-raw[0].t)/duration,12*Math.log2(x.hz)]);
 if(p.slice(1).some((x,i)=>Math.abs(x[1]-p[i][1])>5))return {prediction:null,reason:'pitch-jump'};
 const bins=Array.from({length:5},(_,i)=>p.filter(x=>x[0]>=i/5&&(i===4?x[0]<=1:x[0]<(i+1)/5)).map(x=>x[1]));
 if(bins.some(x=>!x.length))return {prediction:null,reason:'missing-bin'};
 const y=bins.map(median),first=y[0],last=y[4],low=Math.min(...y.slice(1,4)),span=Math.max(...y)-Math.min(...y),rise=last-first;
 const down=first-low,up=last-low;
 let prediction=null;
 if(down>=1.5&&up>=1.8&&span>=2.2)prediction=3;
 else if(rise>=2.2&&down<=.8&&y.slice(1).every((x,i)=>x>=y[i]-1.1))prediction=2;
 else if(rise<=-2.5&&last-low<=.8&&y.slice(1).every((x,i)=>x<=y[i]+1.1))prediction=4;
 else if(duration>=.12&&span<=1.2)prediction=1;
 return {prediction,reason:prediction===null?'ambiguous-shape':'classified'};
}
const quantiles=xs=>{if(!xs.length)return null;const a=[...xs].sort((x,y)=>x-y);return Object.fromEntries([0,.25,.5,.75,1].map(q=>[q,Number(a[Math.round(q*(a.length-1))].toFixed(3))]));};
const diagnostic={};
for(const method of ['ac','cc']){
 diagnostic[method]={};
 for(const tone of [1,2,3,4]){
  const all=rows.filter(r=>r.tone===tone),ungraded=all.filter(r=>isolatedTone(parts(r.tracks[method]))===null);
  const tracks=ungraded.map(r=>r.tracks[method]);
  const reasons={};for(const t of tracks){const k=robustShape(t).reason;reasons[k]=(reasons[k]||0)+1;}
  diagnostic[method][tone]={total:all.length,previouslyUngraded:ungraded.length,voicedFrames:quantiles(tracks.map(t=>t.length)),voicedSpanMs:quantiles(tracks.filter(t=>t.length>1).map(t=>1000*(t.at(-1).t-t[0].t))),netPitchSemitones:quantiles(tracks.filter(t=>t.length>1).map(t=>12*Math.log2(t.at(-1).hz/t[0].hz))),reasons};
 }
}
const robustRows=rows.map(r=>({...r,robustAC:robustShape(r.tracks.ac).prediction,robustCC:robustShape(r.tracks.cc).prediction}));
const candidates={
 robustAC:evaluate(robustRows.map(r=>({...r,prediction:r.robustAC}))),
 robustCC:evaluate(robustRows.map(r=>({...r,prediction:r.robustCC}))),
 robustUnion:evaluate(robustRows.map(r=>({...r,prediction:combine(r.robustAC,r.robustCC)}))),
 agreement:evaluate(paired.map(r=>({...r,prediction:agree(r.ac,r.cc)}))),
 unionNoConflict:evaluate(paired.map(r=>({...r,prediction:combine(r.ac,r.cc)}))),
 shortAC:evaluate(paired.map(r=>({...r,prediction:r.shortAC}))),
 shortCC:evaluate(paired.map(r=>({...r,prediction:r.shortCC}))),
 shortAgreement:evaluate(paired.map(r=>({...r,prediction:agree(r.shortAC,r.shortCC)}))),
 shortUnion:evaluate(paired.map(r=>({...r,prediction:combine(r.shortAC,r.shortCC)})))
};
console.log(JSON.stringify({summary,candidates,diagnostic,warning:'Same recordings, exploratory diagnostic only. No deployment.'},null,2));
