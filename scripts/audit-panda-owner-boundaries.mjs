// Run privately: node scripts/audit-panda-owner-boundaries.mjs /path/to/report.json
// No network or vendor calls; do not commit private inputs or generated raw traces.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {alignFromReference as v4} from '../assets/panda-sentence-align-v4.mjs';
import {alignFromReference as v2} from '../street-hsk2-lesson1-preview/assets/panda-street-spectral-align-v2.mjs';
const d=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
assert.equal(d.schema,'panda-local-tone-pairs-v1');
assert.equal(d.records.length,6);
function prepare(r){
 assert.equal(r.audio.encoding,'pcm_s16le');assert.equal(r.audio.channels,1);assert.equal(r.audio.sampleRate,16000);
 const data=Buffer.from(r.audio.base64,'base64');assert(data.length>0&&data.length<=256000&&data.length%2===0);
 const x=Float32Array.from({length:data.length/2},(_,i)=>data.readInt16LE(i*2)/32768);
 const s=r.measurement.syllables;assert(s.length>=2);
 const tokens=Array.from(r.prompt.matchAll(/\p{Script=Han}/gu),m=>m[0]);
 assert.deepEqual(s.map(q=>q.token),tokens);
 const bounds=[s[0].start,...s.map(q=>q.end)];
 assert(bounds.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=x.length/16000&&(!i||v>bounds[i-1])));
 assert(s.every((q,i)=>i===0||Math.abs(q.start-s[i-1].end)<1e-6));
 return {audio:{sampleRate:16000,getChannelData:()=>x},bounds};
}
const rows=[];
for(let i=0;i<6;i+=2){
 const a=d.records[i],b=d.records[i+1];assert.equal(a.prompt,b.prompt);
 assert.equal(a.index,i+1);assert.equal(b.index,i+2);
 for(const [r,u] of [[a,b],[b,a]]){
  const A=prepare(r),B=prepare(u);
  const p=v4(A.audio,B.audio,A.bounds,B.bounds),q=v2(A.audio,B.audio,A.bounds,B.bounds,{centered:true});
  if(!p.ok||!q.ok){rows.push({from:r.index,to:u.index,status:'unavailable'});continue;}
  const delta=(x,y)=>x.slice(1,-1).map((v,k)=>Math.round(Math.abs(v-y[k+1])*1000));
  rows.push({from:r.index,to:u.index,status:'candidate',variantDifferenceMs:delta(p.bounds,q.bounds),energyDifferenceMs:delta(p.bounds,B.bounds),boundaryVerified:false,grade:null,canAffectProgress:false});
 }
}
console.log(JSON.stringify({schema:'panda-boundary-sensitivity-v1',vendorRequests:0,rows},null,2));
