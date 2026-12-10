import {readFileSync} from 'node:fs';
import {isolatedTone,evaluate} from './benchmark.mjs';
const rows=JSON.parse(readFileSync(process.argv[2],'utf8'));
if(rows.length!==120)throw Error('Expected 120 fixed held-out clips');
const median=xs=>{const a=[...xs].sort((x,y)=>x-y);return(a[(a.length-1)>>1]+a[a.length>>1])/2};
function classify(raw){
 if(raw.length<2)return null;
 const start=raw[0].t,duration=raw.at(-1).t-start,base=median(raw.map(x=>x.hz));
 if(duration<=0)return null;
 return isolatedTone([raw.map((x,i)=>[(x.t-start)/duration,12*Math.log2(x.hz/base),!i||x.t-raw[i-1].t>.025||Math.abs(12*Math.log2(x.hz/raw[i-1].hz))>6])]);
}
const combined=rows.map(r=>{
 const a=classify(r.tracks.ac),b=classify(r.tracks.cc);
 return {...r,prediction:a===null?b:b===null?a:a===b?a:null};
});
console.log(JSON.stringify({result:evaluate(combined),warning:'Context-extracted speech from one new speaker. Tone 3 is half-third; tone 1 excluded because pitch-edited. This is not learner error assessment.'},null,2));
