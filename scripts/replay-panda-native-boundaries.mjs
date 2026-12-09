// Offline replay against frozen MFA artifact and artificial clip-join controls.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {analyzePrompt,analyzeAlignedPrompt} from '../panda-tone-lab-v35/assets/panda-tone-validator-v6.mjs';
import {wordPitch} from '../panda-tone-lab-v35/assets/panda-pitch-v5-fusion.mjs';
import {inspectPitchQuality} from './panda-pitch-quality.mjs';
const [work,artifact,out]=process.argv.slice(2);
assert(work&&artifact&&out);
const manifest=JSON.parse(fs.readFileSync(path.join(work,'manifest.json'),'utf8'));
const source=JSON.parse(fs.readFileSync(path.join(artifact,'segments.json'),'utf8'));
const old=JSON.parse(fs.readFileSync(path.join(artifact,'summary.json'),'utf8'));
assert.equal(old.naturalPhrases,46);assert.equal(old.naturalSegments,167);
assert.equal(old.fixtureSegments,24);assert.equal(source.length,191);
function wave(file){
 const b=fs.readFileSync(file);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WAVE');
 let fmt=null,raw=null;
 for(let i=12;i+8<=b.length;){const size=b.readUInt32LE(i+4),start=i+8;assert(start+size<=b.length);const id=b.toString('ascii',i,i+4);if(id==='fmt ')fmt=b.subarray(start,start+size);if(id==='data')raw=b.subarray(start,start+size);i=start+size+(size%2);}
 assert(fmt&&raw&&raw.length%2===0);assert.equal(fmt.readUInt16LE(0),1);assert.equal(fmt.readUInt16LE(2),1);assert.equal(fmt.readUInt16LE(14),16);
 const sampleRate=fmt.readUInt32LE(4),x=Float32Array.from({length:raw.length/2},(_,i)=>raw.readInt16LE(i*2)/32768);
 assert.equal(sampleRate,24000);return {sampleRate,getChannelData:()=>x,duration:x.length/sampleRate};
}
const records=[], failures=[];
for(const [id,m] of Object.entries(manifest)){
 const seg=source.filter(r=>r.id===id).sort((a,b)=>a.index-b.index);
 assert.deepEqual(seg.map(r=>r.char),m.tokens,id);
 try{
  const audio=wave(path.join(work,'corpus','native',id+'.wav'));
  const intervals=seg.map(r=>({token:r.char,start:r.start,end:r.end}));
  const raw=wordPitch(audio),q=inspectPitchQuality(raw),p=analyzePrompt(audio,m.tokens,{precomputedPitch:raw}),a=analyzeAlignedPrompt(audio,m.tokens,intervals,{precomputedPitch:raw}),f=analyzeAlignedPrompt(audio,m.tokens,intervals,{precomputedPitch:q.display});
  assert.equal(p.grade,null);assert.equal(a.grade,null);assert.equal(f.grade,null);
  for(let i=0;i<seg.length;i++){
   const e=p.syllables[i],v=a.syllables[i],z=f.syllables[i],s=seg[i],truth=m.truth?.[i];
   const errors=(start,end,target)=>target?[Math.abs(start-target[0])*1000,Math.abs(end-target[1])*1000]:null;
   records.push({id,index:i,kind:m.truth?'fixture':'natural',char:s.char,energyAvailable:!!e,mfaAvailable:!!v,energyVsMfa:e?errors(e.start,e.end,[s.start,s.end]):null,energyVsJoin:e?errors(e.start,e.end,truth):null,mfaVsJoin:errors(s.start,s.end,truth),energyContour:!!e?.contour,mfaContour:!!v?.contour,guardContour:!!z?.contour,rawFrames:raw.length,flaggedFrames:q.flagged.length,grade:null});
  }
 }catch(err){failures.push({id,message:String(err)});}
}
function metrics(xs){if(!xs.length)return null;const a=xs.slice().sort((a,b)=>a-b);return {n:a.length,medianMs:a.length%2?a[a.length>>1]:(a[a.length/2-1]+a[a.length/2])/2,p90Ms:a[Math.ceil(.9*a.length)-1],within20:a.filter(v=>v<=20).length,within50:a.filter(v=>v<=50).length};}
const summary={scope:'MFA disagreement is not phonetic accuracy; fixture joins are artificial, not human-labeled phone intervals. No tone scores.',vendorRequests:0,expectedRows:191,observedRows:records.length,failures,groups:{}};
for(const kind of ['fixture','natural']){const r=records.filter(x=>x.kind===kind);summary.groups[kind]={segments:r.length,energyAvailable:r.filter(x=>x.energyAvailable).length,mfaAvailable:r.filter(x=>x.mfaAvailable).length,energyVsMfa:metrics(r.flatMap(x=>x.energyVsMfa??[])),energyVsJoin:metrics(r.flatMap(x=>x.energyVsJoin??[])),mfaVsJoin:metrics(r.flatMap(x=>x.mfaVsJoin??[])),energyContour:r.filter(x=>x.energyContour).length,mfaContour:r.filter(x=>x.mfaContour).length,guardContour:r.filter(x=>x.guardContour).length};}
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2));fs.writeFileSync(path.join(out,'segments.json'),JSON.stringify(records,null,2));
console.log('PANDA_MFA_REPLAY '+JSON.stringify(summary));assert.equal(records.length,191);assert.equal(failures.length,0);assert.equal(records.filter(r=>r.mfaAvailable).length,191);
