import test from 'node:test';
import assert from 'node:assert/strict';
import {callToneTarget, callToneResult} from '../assets/panda-ai-call-tone-targets-v1.mjs';
import {courseHintsFor} from '../assets/panda-go-call-hints-v1.mjs';
const prompts=['你是谁','你是老师吗','你有几个朋友','你有几本书','今天星期几','你星期几有空','明天几月几号','这个月有多少天','你家有几口人','你有妹妹吗','今天天气怎么样','今天有风吗'];
test('every reviewed HSK1 guided answer has a checked syllable reference',()=>{
 const hints=prompts.flatMap(p=>courseHintsFor(p,1));
 assert.equal(hints.length,69);
 for(const hint of hints){
  const t=callToneTarget(hint.zh,{fallback:true});
  assert.equal(t.rawOnly,undefined,hint.zh);
  assert.deepEqual(t.syllables.map(s=>s.han),hint.syllables.map(s=>s.han),hint.zh);
  assert.deepEqual(t.syllables.map(s=>s.py),hint.syllables.map(s=>s.py.toLowerCase()),hint.zh);
  assert.ok(t.syllables.every(s=>[0,1,2,3,4].includes(s.lexical)&&[0,1,2,3,4,null].includes(s.expected)),hint.zh);
  assert.ok(callToneResult(t,null).syllables.every(s=>s.shape===null&&s.grade==='uncertain'));
 }
});
test('surface tone is distinct from lexical tone and neutral syllables stay neutral',()=>{
 const tones=zh=>callToneTarget(zh)?.syllables.map(s=>[s.lexical,s.expected]);
 assert.deepEqual(tones('不是'),[[4,2],[4,4]]);
 assert.deepEqual(tones('一个'),[[1,2],[0,0]]);
 assert.deepEqual(tones('星期一'),[[1,1],[1,1],[1,1]]);
 assert.deepEqual(tones('两本'),[[3,2],[3,3]]);
 assert.deepEqual(tones('五口人'),[[3,2],[3,3],[2,2]]);
 assert.deepEqual(tones('有妹妹'),[[3,3],[4,4],[0,0]]);
 assert.deepEqual(tones('我来自上海'),[[3,3],[2,2],[4,4],[4,4],[3,3]]);
 assert.equal(callToneTarget('我来自上海浦东',{fallback:true}).rawOnly,true);
});
