import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
function load(name){const module={exports:{}};runInNewContext(readFileSync(new URL('../assets/'+name,import.meta.url),'utf8'),{module});return module.exports;}
const a=load('hsk1-spaced-review-v1.js'),{BANK}=load('hsk1-active-recall-v1.js');
test('only completed lessons, duplicate phrases are merged',()=>{
 assert.equal(a.catalog(BANK,0).length,0);
 assert.equal(a.catalog(BANK,1).length,2);
 const all=a.catalog(BANK,7);
 assert.equal(all.length, new Set(all.map(q=>q.id)).size);
 assert.ok(all.length<14);
});
test('success increases intervals and early answers cannot advance them',()=>{
 const s=a.seed(a.normalize(null),a.catalog(BANK,1),1000),id='你好';
 let now=1000;
 for(const days of [1,3,7,14,30,30]){
  assert.equal(a.schedule(s,id,'hanzi',now),true);
  assert.equal(s.cards[id].due,now+days*a.DAY);
  assert.equal(a.schedule(s,id,'pinyin',now+1),false);
  now=s.cards[id].due;
 }
});
test('errors and reveals reset the interval and are not counted as success',()=>{
 const s=a.seed(a.normalize(null),a.catalog(BANK,1),1000),id='你好';
 a.schedule(s,id,'hanzi',1000);
 assert.equal(a.schedule(s,id,'retry',2000),true);
 assert.equal(s.cards[id].level,0);
 assert.equal(s.cards[id].due,2000+a.RETRY);
 assert.equal(a.schedule(s,id,'revealed',3000),true);
 assert.equal(s.cards[id].due,2000+a.RETRY);
 assert.equal(a.schedule(s,id,'hanzi',3000),false);
});
test('stored dates survive reload and unlearned cards cannot advance',()=>{
 const s=a.seed(a.normalize(null),a.catalog(BANK,1),1000);
 a.schedule(s,'你好','hanzi',1000);
 const restored=a.normalize(JSON.parse(JSON.stringify(s)));
 assert.equal(restored.cards['你好'].due,1000+a.DAY);
 assert.equal(a.dueEntries(restored,a.catalog(BANK,1),1000).length,1);
 assert.equal(a.schedule(restored,'今天天气','hanzi',1000),false);
});
