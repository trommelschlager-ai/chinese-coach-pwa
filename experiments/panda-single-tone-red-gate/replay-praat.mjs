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
const candidates={
 agreement:evaluate(paired.map(r=>({...r,prediction:agree(r.ac,r.cc)}))),
 unionNoConflict:evaluate(paired.map(r=>({...r,prediction:combine(r.ac,r.cc)}))),
 shortAC:evaluate(paired.map(r=>({...r,prediction:r.shortAC}))),
 shortCC:evaluate(paired.map(r=>({...r,prediction:r.shortCC}))),
 shortAgreement:evaluate(paired.map(r=>({...r,prediction:agree(r.shortAC,r.shortCC)}))),
 shortUnion:evaluate(paired.map(r=>({...r,prediction:combine(r.shortAC,r.shortCC)})))
};
console.log(JSON.stringify({summary,candidates,warning:'Same recordings, exploratory diagnostic only. No deployment.'},null,2));
