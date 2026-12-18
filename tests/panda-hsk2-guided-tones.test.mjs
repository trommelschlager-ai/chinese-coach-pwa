import test from 'node:test';
import assert from 'node:assert/strict';
import {callToneTarget,callToneResult} from '../assets/panda-ai-call-tone-targets-v1.mjs';
import {courseHintsFor} from '../assets/panda-go-call-hints-v1.mjs';
import {lessonCallQuestions} from '../assets/panda-ai-lesson-call-v1.mjs';

test('busy answers respect word order and third-tone sandhi',()=>{
 const a=callToneTarget('今天，我很忙！');
 assert.deepEqual(a.syllables.map(s=>s.expected),[1,1,2,3,2]);
 assert.deepEqual(a.syllables.map(s=>s.lexical),[1,1,3,3,2]);
 assert.deepEqual(callToneTarget('我今天很忙').syllables.map(s=>s.expected),[3,1,1,3,2]);
 assert.deepEqual(callToneTarget('我今天不太忙').syllables.map(s=>s.expected),[3,1,1,2,4,2]);
 assert.equal(callToneResult(a,{status:'silent'}).status,'unavailable');
 assert.equal(callToneTarget('今天我很忙啊啊啊'),null);
});
test('all HSK2 guided answers have one reference per syllable',()=>{
 const answers=new Set();
 for(let group=2;group<=13;group++){
  for(const q of lessonCallQuestions({level:2,group,about:group===13})){
   for(const a of [q.example,...courseHintsFor(q.hanzi,2)])answers.add(a.zh);
  }
 }
 assert.ok(answers.size>=153);
 for(const zh of answers){
  const ref=callToneTarget(zh);
  assert.ok(ref,zh);
  assert.equal(ref.syllables.map(s=>s.han).join(''),zh.replace(/[\p{P}\s]/gu,''));
  for(const {py,expected,lexical} of ref.syllables){
   assert.ok(py&&[0,1,2,3,4].includes(lexical),zh);
   if(expected===null)continue;
   const tone=['','̄','́','̌','̀'].findIndex((m,i)=>i>0&&py.normalize('NFD').includes(m));
   assert.equal(Math.max(0,tone),expected,zh+' '+py);
  }
 }
});
