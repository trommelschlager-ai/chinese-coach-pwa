import test from 'node:test';
import assert from 'node:assert/strict';
import {callToneGuide,callToneResult,callToneTarget,classifyCallTone} from '../assets/panda-ai-call-tone-targets-v1.mjs';

const shapeFor=(tone,index,count)=>callToneGuide({expected:tone},index,count);
const classify=(phrase,index,shape)=>{
 const target=callToneTarget(phrase);
 return classifyCallTone({...target.syllables[index],shape},index,target.syllables.length);
};

test('clear contour errors are marked only when a different tone is a strong fit',()=>{
 assert.equal(classify('你好',0,shapeFor(4,0,2)),'error');
 assert.equal(classify('你好',1,shapeFor(4,1,2)),'uncertain');
});

test('surface third tone in 你好 uses the rising second-tone target',()=>{
 assert.equal(callToneTarget('你好').syllables[0].expected,2);
 assert.equal(classify('你好',0,shapeFor(2,0,2)),'ok');
 // A low/falling third-tone contour overlaps other falling contours here, so
 // the first-lesson pilot must withhold red instead of guessing.
 assert.equal(classify('你好',0,shapeFor(3,0,2)),'uncertain');
});

test('neutral tones and flat or incomplete contours never produce errors',()=>{
 assert.equal(classify('谢谢',1,shapeFor(4,1,2)),'uncertain');
 assert.equal(classify('你好',0,[0,0,0,0,0]),'uncertain');
 assert.equal(classify('你好',0,[3,2,0,-2,NaN]),'uncertain');
});

test('unverified recognition cannot grade a otherwise clear mismatch',()=>{
 const target=callToneTarget('你好');
 const result=callToneResult(target,{status:'candidate',syllables:target.syllables.map((s,i)=>({token:s.han,contour:{shape:shapeFor(4,i,2)}}))},{gradeEligible:false});
 assert.deepEqual(result.syllables.map(s=>s.grade),['uncertain','uncertain']);
});

test('a missing or mismatched syllable boundary disables the comparison',()=>{
 const target=callToneTarget('你好');
 const result=callToneResult(target,{status:'candidate',syllables:[{token:'你',contour:{shape:shapeFor(4,0,2)}}]},{gradeEligible:true});
 assert.equal(result.status,'unavailable');
 assert.deepEqual(result.syllables.map(s=>s.grade),['uncertain','uncertain']);
});

test('canonical falling fourth is a strong candidate mismatch for first-tone shi',()=>{
 assert.equal(classify('我是老师',3,[3,2,0,-2,-3]),'error');
 assert.equal(classify('我是老师',3,[1,.5,0,-.5,-1]),'uncertain');
});
const teacherMeasurement=boundarySource=>{
 const target=callToneTarget('我是老师');
 return {target,analysis:{status:'candidate',boundarySource,syllables:target.syllables.map((s,i)=>({token:s.han,start:i*.3,end:(i+1)*.3,contour:{shape:shapeFor(i===3?4:s.expected,i,4)}}))}};
};
test('estimated syllables retain candidate without marking a confirmed error',()=>{
 const {target,analysis}=teacherMeasurement('energy');
 const r=callToneResult(target,analysis,{gradeEligible:true});
 assert.equal(r.syllables[3].candidateGrade,'error');
 assert.equal(r.syllables[3].grade,'uncertain');
 assert.equal(r.boundaries,'estimated');
});
test('independently verified alignment and verified content permit a clear mismatch',()=>{
 const {target,analysis}=teacherMeasurement('external-acoustic');
 assert.equal(callToneResult(target,analysis,{gradeEligible:true,alignmentVerified:true}).syllables[3].grade,'error');
 assert.equal(callToneResult(target,analysis,{gradeEligible:true}).syllables[3].grade,'uncertain');
 assert.equal(callToneResult(target,analysis,{gradeEligible:false,alignmentVerified:true}).syllables[3].grade,'uncertain');
});
test('energy partition cannot be promoted by an alignment flag alone',()=>{
 const {target,analysis}=teacherMeasurement('energy');
 assert.equal(callToneResult(target,analysis,{gradeEligible:true,alignmentVerified:true}).syllables[3].grade,'uncertain');
});
test('correct third-tone sandhi target and neutral tone are preserved',()=>{
 assert.equal(callToneTarget('你好').syllables[0].expected,2);
 assert.equal(classify('谢谢',1,[3,2,0,-2,-3]),'uncertain');
});

test('a falling third tone in an approved recording is not a reliable fourth-tone error',()=>{
 assert.equal(classify('很好',1,[4.352825248049598,1.8028926394285492,0,-1.352762208385613,-2.6492479461583684]),'uncertain');
 assert.equal(classify('我是老师',3,[3,2,0,-2,-3]),'error');
});

test('short continuous single-syllable pitch is displayed without relaxing unbound audio',async()=>{
 const previous=globalThis.self;
 globalThis.self={};
 try{
  const {rawPitch}=await import('../assets/panda-ai-call-tone-worker-v1.mjs');
  const falling=Array.from({length:12},(_,i)=>({t:.512+i*.010,hz:357-i*13}));
  assert.deepEqual(rawPitch(falling),[]);
  const trace=rawPitch(falling,true);
  assert.equal(trace.length,12);
  assert(trace[0][1]>trace.at(-1)[1]);
  assert.deepEqual(rawPitch(falling.filter((_,i)=>i!==5&&i!==6),true),[]);
  assert.deepEqual(rawPitch(falling.slice(0,10),true),[]);
  assert.deepEqual(rawPitch([],true),[]);
 }finally{
  if(previous===undefined)delete globalThis.self;
  else globalThis.self=previous;
 }
});

import './panda-manual-tone-trace.test.mjs';
