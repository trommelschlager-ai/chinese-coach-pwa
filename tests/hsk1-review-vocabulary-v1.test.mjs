import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
function load(name){const module={exports:{}};runInNewContext(readFileSync(new URL('../assets/'+name,import.meta.url),'utf8'),{module});return module.exports;}
const r=load('hsk1-active-recall-v1.js'),s=load('hsk1-spaced-review-v1.js'),v=load('hsk1-review-vocabulary-v1.js');
const bank=v.expand(r.BANK);
test('all seven completed-topic gates and 141 unique cards',()=>{
 assert.equal(s.catalog(bank,0).length,0);
 assert.equal(s.catalog(bank,7).length,141);
 for(let i=1;i<=7;i++)assert.ok(s.catalog(bank,i).every(q=>q.lesson<=i));
});
test('all taught answer variants and homophone restrictions',()=>{
 for(const q of s.catalog(bank,7)){
  for(const z of q.zh)assert.equal(r.assess(q,z+'。'),'hanzi',z);
  for(const p of q.py)assert.equal(r.assess(q,p),q.hanziOnly?'retry':'pinyin',p);
  assert.equal(r.assess(q,'火星'),'retry',q.prompt);
 }
});
test('expansion preserves existing due dates and levels',()=>{
 const old=s.seed(s.normalize(null),s.catalog(r.BANK,7),1000);
 s.schedule(old,'你好','hanzi',1000);
 const restored=s.normalize(JSON.parse(JSON.stringify(old)));
 s.seed(restored,s.catalog(bank,7),2000);
 assert.equal(restored.cards['你好'].due,1000+s.DAY);
 assert.equal(restored.cards['你好'].level,1);
 assert.equal(s.dueEntries(restored,s.catalog(bank,7),2000).length,140);
 assert.equal(s.schedule(restored,'你好','hanzi',2000),false);
});
