import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {analyzeAlignedPrompt} from '../panda-tone-lab-v35/assets/panda-tone-validator-v6.mjs';
import {wordPitch} from '../panda-tone-lab-v35/assets/panda-pitch-v5-fusion.mjs';
import {describeContourEvidence} from './panda-tone-evidence-gate.mjs';
const [work,artifact,out]=process.argv.slice(2);assert(work&&artifact&&out);
const manifest=JSON.parse(fs.readFileSync(path.join(work,'manifest.json')));
const source=JSON.parse(fs.readFileSync(path.join(artifact,'segments.json')));
assert.equal(source.length,191);
function wave(file){
 const b=fs.readFileSync(file);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WAVE');
 let fmt=null,raw=null;
 for(let i=12;i+8<=b.length;){const size=b.readUInt32LE(i+4),start=i+8;assert(start+size<=b.length);const id=b.toString('ascii',i,i+4);if(id==='fmt ')fmt=b.subarray(start,start+size);if(id==='data')raw=b.subarray(start,start+size);i=start+size+(size%2);}
 assert(fmt&&raw&&raw.length%2===0);assert.equal(fmt.readUInt16LE(0),1);assert.equal(fmt.readUInt16LE(2),1);assert.equal(fmt.readUInt16LE(14),16);
 const sampleRate=fmt.readUInt32LE(4),x=Float32Array.from({length:raw.length/2},(_,i)=>raw.readInt16LE(i*2)/32768);
 assert.equal(sampleRate,24000);return {sampleRate,getChannelData:()=>x,duration:x.length/sampleRate};
}

const rows=[];
for(const [id,m] of Object.entries(manifest)){
 const seg=source.filter(r=>r.id===id).sort((a,b)=>a.index-b.index);
 assert.deepEqual(seg.map(s=>s.char),m.tokens);
 const audio=wave(path.join(work,'corpus','native',id+'.wav'));
 const raw=wordPitch(audio), intervals=seg.map(s=>({token:s.char,start:s.start,end:Math.min(s.end,audio.duration)}));
 const a=analyzeAlignedPrompt(audio,m.tokens,intervals,{precomputedPitch:raw});
 assert.equal(a.syllables.length,seg.length);
 const before=JSON.stringify(a),g=describeContourEvidence(a);
 assert.equal(JSON.stringify(a),before);assert.equal(g.grade,null);assert.equal(g.canAffectProgress,false);
 assert.equal(g.syllables.length,seg.length);
 for(let i=0;i<seg.length;i++){
  const s=g.syllables[i];assert.equal(s.grade,null);assert.equal(s.isToneGrade,false);
  rows.push({id,index:i,char:seg[i].char,kind:m.truth?'fixture':'natural',dictionaryTone:seg[i].expected,rawContour:!!a.syllables[i].contour,...s});
 }
}
assert.equal(rows.length,191);assert.equal(new Set(rows.map(r=>r.id+':'+r.index)).size,191);
function stats(r){return {n:r.length,rawContours:r.filter(x=>x.rawContour).length,contourOnly:r.filter(x=>x.state==='contour-only').length,review:r.filter(x=>x.state==='review').length,insufficient:r.filter(x=>x.state==='insufficient').length,flaggedFrames:r.reduce((s,x)=>s+x.flaggedFrames,0),jumps:r.reduce((s,x)=>s+x.jumps,0)};}
const natural=rows.filter(r=>r.kind==='natural');assert.equal(natural.length,167);
const report={scope:'Evidence flags only, not tone classification or grade. Existing lab V6 and existing register guard; adjacent octave discontinuities flag review. No ground truth for flags.',vendorRequests:0,natural:stats(natural),fixture:stats(rows.filter(r=>r.kind==='fixture')),dictionaryThird:stats(natural.filter(r=>r.dictionaryTone===3))};
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(out,'rows.json'),JSON.stringify(rows,null,2));
console.log('EVIDENCE_GATE_SUMMARY '+JSON.stringify(report));
