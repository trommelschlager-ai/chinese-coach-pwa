import assert from 'node:assert/strict';
import {describeContourEvidence} from '../assets/panda-tone-evidence-gate-v1.mjs';
import {resolveLessonCall} from '../assets/panda-ai-lesson-call-v1.mjs';
import {callToneTarget,callToneGuide} from '../assets/panda-ai-call-tone-targets-v1.mjs?v=2';
const q={status:'candidate',points:Array.from({length:30},(_,i)=>({t:i*.01,hz:i===15?80:160})),syllables:[{token:'马',start:0,end:.3,contour:{shape:[0,0,0,0,0]}}]};
const saved=JSON.stringify(q),e=describeContourEvidence(q);
assert.equal(e.syllables[0].state,'review');assert.equal(e.grade,null);assert.equal(e.canAffectProgress,false);assert.equal(JSON.stringify(q),saved);
assert.equal(resolveLessonCall('?call=1&lesson=1&from=hsk1-first&toneEvidence=1').level,1);
assert.equal(resolveLessonCall('?call=1&from=hsk2-lesson1&practice=day&toneEvidence=1').level,2);
const cases={'你好':[2,3],'早上好':[3,0,3],'中午好':[1,2,3],'下午好':[4,2,3],'晚上好':[3,0,3],'谢谢':[4,0],'我很好':[null,2,3]};
for(const [phrase,expected] of Object.entries(cases)){const target=callToneTarget(phrase);assert.ok(target,`missing phrase target ${phrase}`);assert.deepEqual(target.syllables.map(s=>s.expected),expected,`context tone mismatch for ${phrase}`);}
assert.deepEqual(callToneGuide({expected:0},0,1),[-1,-1,-2,-2,-2]);
assert.deepEqual(callToneGuide({expected:2},0,2),[-3,-2,0,2,3]);
assert.deepEqual(callToneGuide({expected:3},0,2),[0,-1,-2,-3,-3]);
let out;globalThis.self={postMessage:r=>out=r};
await import('../assets/panda-ai-call-tone-worker-v1.mjs');
const sampleRate=16000,samples=Float32Array.from({length:sampleRate*2},(_,i)=>.15*Math.sin(2*Math.PI*170*i/sampleRate));
self.onmessage({data:{text:'你好',sampleRate,samples,evidencePilot:true}});
const pilot=out;assert.equal(pilot.evidencePilot,true);assert.equal(pilot.grade,null);assert.equal(pilot.canAffectProgress,false);
assert.equal(pilot.syllables.length,2);
for(const s of pilot.syllables){assert.equal(s.grade,null);assert.ok(['contour-only','review','insufficient'].includes(s.evidenceState))}
self.onmessage({data:{text:'你好',sampleRate,samples,evidencePilot:false}});
assert.equal(out.grade,null);assert.equal(out.evidencePilot,undefined);
assert.deepEqual(out.syllables.map(s=>s.shape),pilot.syllables.map(s=>s.shape));
self.onmessage({data:{text:'你好',sampleRate,samples:new Float32Array(sampleRate),evidencePilot:true}});
assert.equal(out.grade,null);assert.equal(out.canAffectProgress,false);
console.log('PANDA_CALL_EVIDENCE_INTEGRATION_OK: 7 contextual phrases, no grading');
