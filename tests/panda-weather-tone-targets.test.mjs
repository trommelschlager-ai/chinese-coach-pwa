import test from 'node:test';
import assert from 'node:assert/strict';
import {callToneTarget,callToneGuide,callToneResult} from '../assets/panda-ai-call-tone-targets-v1.mjs';
import {courseHintsFor} from '../assets/panda-go-call-hints-v1.mjs';

test('both weather questions have tone guides for every reviewed answer',()=>{
 for(const question of ['今天天气怎么样？','今天有风吗？']){
  const answers=courseHintsFor(question,1);
  assert.equal(answers.length,6);
  for(const a of answers){
   const t=callToneTarget(a.zh,{fallback:true});
   assert.equal(t.rawOnly,undefined,a.zh);
   assert.equal(t.syllables.length,[...t.zh].length);
   assert.equal(t.syllables.map(x=>x.py).join(' '),a.py.toLowerCase().replace(/[.!?]/g,''));
  }
 }
});
test('没 is rising, 有 has a final third tone, and 很 changes before 冷',()=>{
 const no=callToneTarget('没有。');
 assert.deepEqual(no.syllables.map(x=>x.expected),[2,3]);
 assert.deepEqual(no.syllables.map((x,i)=>callToneGuide(x,i,2)),[[-3,-2,0,2,3],[1,-2,-3,-1,2]]);
 assert.deepEqual(callToneTarget('很冷').syllables.map(x=>[x.lexical,x.expected]),[[3,2],[3,3]]);
});
test('a guide does not invent syllable measurements or a grade',()=>{
 const no=callToneTarget('没有');
 for(const analysis of [null,{status:'candidate',syllables:[{token:'没',contour:{shape:[1,0,-1,0,1]}},{token:'风'}]}]){
  const result=callToneResult(no,analysis);
  assert.equal(result.status,'unavailable');
  assert.ok(result.syllables.every(x=>x.shape===null&&x.grade==='uncertain'));
 }
 assert.equal(callToneTarget('一个未审核的答案',{fallback:true}).rawOnly,true);
});
