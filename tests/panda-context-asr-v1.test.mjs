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
