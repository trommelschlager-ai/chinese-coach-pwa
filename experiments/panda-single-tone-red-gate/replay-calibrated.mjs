import {readFileSync} from 'node:fs';
import {isolatedTone,evaluate} from './benchmark.mjs';
const {calibration,rows}=JSON.parse(readFileSync(process.argv[2],'utf8'));
if(rows.length!==246)throw Error('Expected disjoint test set of 246 recordings');
const median=xs=>{const a=[...xs].sort((x,y)=>x-y);return(a[(a.length-1)>>1]+a[a.length>>1])/2};
function classify(raw){
 if(raw.length<2)return null;
 const start=raw[0].t,duration=raw.at(-1).t-start,base=median(raw.map(x=>x.hz));
 if(duration<=0)return null;
 return isolatedTone([raw.map((x,i)=>[(x.t-start)/duration,12*Math.log2(x.hz/base),!i||x.t-raw[i-1].t>.025||Math.abs(12*Math.log2(x.hz/raw[i-1].hz))>6])]);
}
const union=(a,b)=>a===null?b:b===null?a:a===b?a:null;
const paired=rows.map(r=>({...r,baseline:union(classify(r.tracks.ac),classify(r.tracks.cc)),adapted:union(classify(r.calibrated.ac),classify(r.calibrated.cc))}));
const transitions={};
for(const r of paired){
 const outcome=p=>p===null?'abstain':p===r.tone?'correct':'incorrect';
 const key=outcome(r.baseline)+'->'+outcome(r.adapted);
 transitions[key]=(transitions[key]||0)+1;
}
console.log(JSON.stringify({calibration,baseline:evaluate(paired.map(r=>({...r,prediction:r.baseline}))),adapted:evaluate(paired.map(r=>({...r,prediction:r.adapted}))),transitions,warning:'Paired exploratory comparison on previously used voices, not independent release validation.'},null,2));
