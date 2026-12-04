import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const module = {exports:{}};
runInNewContext(readFileSync(new URL('../assets/hsk1-active-recall-v1.js',import.meta.url),'utf8'),{module});
const {BANK,assess,restore,record}=module.exports;
test('two exercises for every HSK1 lesson',()=>{
 assert.equal(Object.keys(BANK).length,7);
 for(const questions of Object.values(BANK))assert.equal(questions.length,2);
});
for(const [lesson,questions] of Object.entries(BANK)){
 test('lesson '+lesson+' accepts taught variants and rejects unrelated answers',()=>{
  for(const q of questions){
   for(const z of q.zh)assert.equal(assess(q,z+'。'),'hanzi');
   for(const p of q.py)assert.equal(assess(q,p),'pinyin');
   assert.equal(assess(q,''),'empty');
   assert.equal(assess(q,'火星'),'retry');
  }
 });
}
test('restoring and recording keep revealed answers distinct from independent answers',()=>{
 const state=restore({results:['hanzi','bad','pinyin']},2);
 assert.equal(state.results.length,1);
 assert.equal(record(state,'revealed',2),true);
 assert.equal(record(state,'hanzi',2),false);
 assert.equal(state.results[1],'revealed');
});
test('pinyin with missing tone marks is lexical feedback only',()=>{
 assert.equal(assess(BANK[1][0],'ni hao'),'pinyin');
});
