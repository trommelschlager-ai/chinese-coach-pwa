import assert from 'node:assert/strict';
import {describeContourEvidence} from './panda-tone-evidence-gate.mjs';
const make=(freqs,contour={shape:[0,0,0,0,0]})=>({status:'candidate',points:freqs.map((hz,i)=>({t:i*.01,hz})),syllables:[{token:'马',start:0,end:.3,contour}]});
const stable=make(Array(30).fill(160));
assert.equal(describeContourEvidence(stable).syllables[0].state,'contour-only');
const octave=make(Array.from({length:30},(_,i)=>i===15?80:160));
const saved=JSON.stringify(octave),a=describeContourEvidence(octave);
assert.equal(a.syllables[0].state,'review');assert.equal(a.syllables[0].jumps,2);
assert.equal(JSON.stringify(octave),saved);
assert.equal(describeContourEvidence(make(Array(30).fill(160),null)).syllables[0].state,'insufficient');
assert.equal(describeContourEvidence(make(Array(8).fill(160))).syllables[0].state,'review');
assert.equal(describeContourEvidence({status:'candidate',points:[{t:0,hz:0}],syllables:stable.syllables}).status,'unavailable');
const unsorted=make(Array(30).fill(160));unsorted.points[1].t=0;
assert.equal(describeContourEvidence(unsorted).status,'unavailable');
for(const x of [stable,octave,make(Array(30).fill(160),null),null]){
 const q=describeContourEvidence(x);assert.equal(q.grade,null);assert.equal(q.canAffectProgress,false);
 for(const s of q.syllables){assert.equal(s.grade,null);assert.equal(s.isToneGrade,false);assert.equal(s.canAffectProgress,false);}
}
console.log('PANDA_EVIDENCE_GATE_OK');
