import test from 'node:test';
import assert from 'node:assert/strict';
import {REACTIONS,selectCallReaction} from '../assets/panda-ai-call-reactions-v1.mjs';
import {CLASSIC_HINTS} from '../assets/panda-ai-classic-hints-v2.mjs';
const cases=[
  [
    null,
    null,
    null
  ],
  [
    {
      "mode": "street",
      "level": 1,
      "kind": "correct",
      "confirmed": true
    },
    null,
    null
  ],
  [
    {
      "mode": "classic",
      "level": 3,
      "kind": "correct",
      "confirmed": true
    },
    null,
    null
  ],
  [
    {
      "mode": "classic",
      "level": 1,
      "kind": "correct"
    },
    null,
    null
  ],
  [
    {
      "mode": "classic",
      "level": 1,
      "kind": "correct",
      "confirmed": true
    },
    null,
    "good"
  ],
  [
    {
      "mode": "classic",
      "level": 2,
      "kind": "correct",
      "confirmed": true
    },
    "good",
    "very-good"
  ],
  [
    {
      "mode": "classic",
      "level": 2,
      "kind": "incorrect"
    },
    null,
    "retry"
  ],
  [
    {
      "mode": "classic",
      "level": 1,
      "kind": "unheard"
    },
    null,
    "not-heard"
  ],
  [
    {
      "mode": "classic",
      "level": 1,
      "kind": "understood",
      "confirmed": true
    },
    null,
    null
  ],
  [
    {
      "mode": "classic",
      "level": 2,
      "kind": "continue",
      "confirmed": true
    },
    null,
    "next"
  ],
  [
    {
      "mode": "classic",
      "level": 2,
      "kind": "finished"
    },
    null,
    "bye"
  ],
  [
    {
      "mode": "classic",
      "level": 1,
      "kind": "continue",
      "confirmed": true
    },
    "next",
    null
  ]
];
for(const [event,last,id] of cases) test(JSON.stringify([event,last,id]),()=>assert.equal(selectCallReaction(event,last)?.id??null,id));
test('new recording variants remain inactive pending actual import and listening review',()=>{const p=REACTIONS.filter(r=>r.sha256);assert.equal(p.length,15);assert.equal(new Set(p.map(x=>x.id)).size,15);assert.ok(p.every(x=>!x.approved));assert.notEqual(p.find(x=>x.id==='ah-question').sha256,p.find(x=>x.id==='ah-surprise').sha256);assert.equal(p.find(x=>x.id==='en-question').status,'intonation-review')});
test('classic HSK1/HSK2 hint bank retains 66 original choices and student practice',()=>{
 const all=Object.values(CLASSIC_HINTS).flat();assert.equal(all.length,67);
 assert.equal(CLASSIC_HINTS['你是学生吗']?.[0]?.zh,'我是学生。');
 assert.equal(Object.entries(CLASSIC_HINTS).filter(([q])=>q!=='你是学生吗').flatMap(([,rows])=>rows).length,66);
 assert.ok(all.every(x=>x.zh&&x.py&&x.ru&&x.level));
});
test('every configured spoken reaction has a complete Chinese, tone-marked pinyin, and Russian caption',()=>{
 assert.ok(REACTIONS.every(r=>r.zh&&r.pinyin&&r.ru));
});
