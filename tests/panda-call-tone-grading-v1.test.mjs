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
 assert.equal(classify('你好',1,shapeFor(4,1,2)),'error');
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
