import assert from 'node:assert/strict';
import {inspectPitchQuality} from './panda-pitch-quality.mjs';
import fs from 'node:fs';
const raw=Array.from({length:30},(_,i)=>({t:i*.01,hz:i===15?500:110,break:false}));
const q=inspectPitchQuality(raw,[{token:'妈',start:0,end:.3}]);
assert.equal(q.flagged.length,1);assert.equal(q.display.length,29);assert.equal(q.display[15].break,true);
assert.equal(q.intervals[0].status,'review-register');assert.equal(q.grade,null);assert.equal(q.canAffectProgress,false);
assert.equal(inspectPitchQuality(raw.slice(0,10)).display.length,0);
assert.equal(raw[15].hz,500);
if(process.argv[2]){
 const d=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
 for(const r of d.records){const m=r.measurement,v=inspectPitchQuality(m.points,m.syllables);assert.equal(v.grade,null);assert(v.intervals.every(s=>!s.alignmentVerified));console.log(r.index,m.points.length,v.flagged.length);}
}
console.log('QUALITY_GUARD_OK');
