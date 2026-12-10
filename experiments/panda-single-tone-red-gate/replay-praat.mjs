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
const summary={};
for(const method of ['ac','cc']){
 const data=rows.map(r=>({...r,feature:shapeFeature(r.tracks[method]),prediction:isolatedTone(parts(r.tracks[method]))}));
 summary[method]={rules:evaluate(data),crossVoice:evaluate(data.map(r=>({...r,...classifyCrossVoice(r,data)})))};
}
console.log(JSON.stringify({summary,warning:'Same recordings, exploratory diagnostic only. No deployment.'},null,2));
