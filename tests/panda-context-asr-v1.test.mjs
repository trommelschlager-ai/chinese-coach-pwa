import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveContextSpeech} from '../assets/panda-context-asr-v1.mjs';
const job='你做什么工作？';
const cases=[
 ['profession typo','我式老式',job,'我是老师','recovered'],
 ['same-tone typo','我式老师',job,'我是老师','recovered'],
 ['no context','我式老式','','我式老式','uncertain'],
 ['unrelated context','我式老式','你喜欢吃什么？','我式老式','uncertain'],
 ['valid teacher','我是老师',job,'我是老师','unchanged'],
 ['student preserved','我是学生',job,'我是学生','unchanged'],
 ['negative preserved','我不是老师',job,'我不是老师','unchanged'],
 ['valid different meaning','我是老实人',job,'我是老实人','unchanged'],
 ['greeting','泥好','你好！','你好','recovered'],
 ['greeting outside context','泥好',job,'泥好','uncertain'],
 ['question preserved','你是老师吗',job,'你是老师吗','unchanged'],
 ['ambiguous buy/sell','卖',job,'卖','unchanged'],
 ['teacher yes/no','我式老式','你是老师吗？','我是老师','recovered'],
 ['empty','','','','unchanged'],
 ['typed not rewritten','我式老式',job,'我式老式','unchanged','text']
];
for(const [name,raw,previous,text,status,source='speech'] of cases)test(name,()=>{
 const r=resolveContextSpeech(raw,{previous,source});
 assert.equal(r.raw,raw);assert.equal(r.text,text);assert.equal(r.status,status);assert.equal(r.toneVerified,false);
});
test('high confidence contradictory transcription remains uncertain',()=>{
 const r=resolveContextSpeech('我式老式',{previous:job,confidence:.95});assert.equal(r.status,'uncertain');assert.equal(r.text,'我式老式');
});

test('reviewed greeting after wellbeing question and teacher reply to student question',()=>{
 assert.equal(resolveContextSpeech('泥好',{previous:'你好吗？'}).text,'你好');
 assert.equal(resolveContextSpeech('我式老式',{previous:'你是学生吗？'}).text,'我是老师');
 assert.equal(resolveContextSpeech('不是',{previous:'你是学生吗？'}).text,'不是');
});

const study='你学习中文吗？';
test('observed Android transcript recovers in the matching question only, without grading',()=>{
 assert.deepEqual(resolveContextSpeech('我学习中问',{previous:study}),{
  raw:'我学习中问',text:'我学习中文',status:'recovered',toneVerified:false
 });
});
test('same transcript is not inferred outside the exact question, or when typed',()=>{
 for(const previous of ['', '你为什么学习中文？','你做什么工作？']){
  const r=resolveContextSpeech('我学习中问',{previous});
  assert.equal(r.status,'uncertain');assert.equal(r.text,'我学习中问');
 }
 const typed=resolveContextSpeech('我学习中问',{previous:study,source:'text'});
 assert.equal(typed.status,'unchanged');assert.equal(typed.text,'我学习中问');
});
test('negative, clean and unrelated study answers keep their exact text',()=>{
 for(const raw of ['我不学习中文','我不学习中问','我学习中文','我学习英文','我学习中文吗']){
  const r=resolveContextSpeech(raw,{previous:study});assert.equal(r.status,'unchanged');assert.equal(r.text,raw);
 }
});
test('high-confidence conflicting study transcript is not silently rewritten',()=>{
 const r=resolveContextSpeech('我学习中问',{previous:study,confidence:.95});
 assert.equal(r.status,'uncertain');assert.equal(r.text,'我学习中问');
});
