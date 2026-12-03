import test from 'node:test';
import assert from 'node:assert/strict';
import {CLASSIC_HINTS,classicHintsFor,matchClassicHint} from '../assets/panda-ai-classic-hints-v2.mjs';
import {dailyQuestions,checkDayAnswer} from '../assets/panda-hsk2-day-coach-v1.mjs';
import {GREETINGS} from '../assets/panda-live-greetings.mjs';
import {PILOT_LINES} from '../assets/panda-voice-pilot-engine.mjs';
import {createCallRinger} from '../assets/panda-ai-call-ringer-v1.mjs';
test('all eleven supported prompts have six distinct fully translated graded examples',()=>{
 assert.equal(Object.keys(CLASSIC_HINTS).length,11);
 for(const rows of Object.values(CLASSIC_HINTS)){
  assert.equal(rows.length,6);assert.equal(new Set(rows.map(r=>r.zh)).size,6);
  assert.deepEqual(rows.map(r=>r.level),['Простой','Простой','Средний','Средний','Сложный','Сложный']);
  for(const row of rows){assert.match(row.zh,/\p{Script=Han}/u);assert.match(row.py,/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/u);assert.match(row.ru,/\p{Script=Cyrillic}/u)}
 }
});
for(const [i,q] of dailyQuestions(2).entries())test('day examples accepted by existing coach: '+q.hanzi,()=>{
 for(const r of classicHintsFor(q.hanzi))assert.ok(checkDayAnswer(r.zh,i,2).ok,r.zh);
});
test('HSK1 examples are matched only to their own current question',()=>{
 for(const q of [...PILOT_LINES,...GREETINGS]){
  const rows=classicHintsFor(q.panda);assert.equal(rows.length,6);
  for(const r of rows)assert.equal(matchClassicHint(q.panda,r.zh)?.zh,r.zh);
 }
 assert.equal(matchClassicHint('你好吗？','你好！'),null);
 assert.equal(matchClassicHint('早上好！','晚上好！'),null);
 assert.deepEqual(classicHintsFor('未知问题？'),[]);
});
test('ringer stops vibration and does not create sound context if disabled',()=>{
 const patterns=[];
 const r=createCallRinger({soundEnabled:()=>false,AudioContextClass:class{constructor(){throw Error('disabled')}},vibrate:p=>patterns.push(p)});
 try{r.start();assert.equal(r.isActive(),true);assert.ok(patterns.some(Array.isArray))}
 finally{r.stop()}
 assert.equal(r.isActive(),false);assert.equal(patterns.at(-1),0);
});
