// Research-only regression of explicit context expectations and no-grade guards.
// These are pedagogical expectations and synthetic diagnostic frames, not audio labels.
import assert from 'node:assert/strict';
import {toneTarget,reviewAlignedSyllables} from '../panda-tone-lab-v35/assets/panda-tone-validator-context-v01.mjs';
const known=[
 ['你好',[3,3],[2,3]],
 ['一天',[1,1],[4,1]],
 ['一个',[1,4],[2,null]],
 ['不是',[4,4],[2,4]],
 ['不来',[4,2],[4,2]],
 ['妈妈',[1,0],[1,0]],
 ['我每天学习中文',[3,3,1,2,2,1,2],[null,3,1,2,2,1,2]],
 ['你来自哪里',[3,2,4,3,3],[3,2,4,2,3]],
 ['你现在住在哪里',[3,4,4,4,4,3,3],[3,4,4,4,4,2,3]],
 ['很烫',[3,4],[3,4]],
 ['躺下',[3,4],[3,4]],
 ['我的爱好是听音乐',[3,0,4,4,4,1,1,4],[3,0,4,4,4,1,1,4]],
 ['你的爱好是什么',[3,0,4,4,4,2,0],[3,0,4,4,4,2,0]]
];
const rows=[];
for(const [text,lexical,expected] of known){
 const t=toneTarget(text);
 assert(t,text);assert.equal(t.grade,null);
 assert.deepEqual(t.syllables.map(s=>s.lexical),lexical,text);
 assert.deepEqual(t.syllables.map(s=>s.expected),expected,text);
 for(const s of t.syllables){
  if(s.expected===0) assert.equal(s.note,'neutral-context-dependent');
  if(s.expected===null) assert.equal(s.note,'context-review');
  if(s.expected===3) assert.equal(s.note,'third-tone-context-dependent');
  if(s.expected!==null&&s.expected!==0&&s.expected!==s.lexical) assert.equal(s.note,'sandhi');
 }
 const duration=expected.length*.3;
 const intervals=expected.map((_,i)=>[i*.3,(i+1)*.3]);
 const points=Array.from({length:expected.length*30},(_,i)=>[i*.01,180+Math.sin(i/10)*10,180+Math.sin(i/10)*10]);
 for(const [verified,boundarySource] of [[true,'reviewed'],[true,'energy'],[false,'reviewed']]){
  const r=reviewAlignedSyllables({text,points,duration,intervals,textVerified:verified,boundarySource});
  assert.equal(r.status,verified&&boundarySource==='reviewed'?'diagnostic-only':'needs-review');
  assert.equal(r.grade,null);assert.equal(r.canAffectProgress,false);
  for(const s of r.syllables){assert.equal(s.grade,null);assert.equal(s.canAffectProgress,false);assert.equal(s.isToneGrade,false);}
 }
 rows.push({text,lexical,expected,notes:t.syllables.map(s=>s.note),guard:'pass'});
}
// Unknown contexts must not inherit a lexical grade or invent boundaries.
const unknown=['不对','一起','一看','一二三','想买','我很好','谢谢','朋友','东西'];
for(const text of unknown){
 assert.equal(toneTarget(text),null,text);
 const r=reviewAlignedSyllables({text});
 assert.equal(r.status,'unknown-target');assert.equal(r.grade,null);assert.equal(r.canAffectProgress,false);
}
assert.deepEqual(toneTarget('你，好！'),toneTarget('你好'));
const missing=reviewAlignedSyllables({text:'你好'});
assert.equal(missing.status,'manual-boundaries-required');assert.equal(missing.grade,null);
assert.throws(()=>reviewAlignedSyllables({text:'你好',duration:1,points:[],intervals:[[0,.7],[.5,1]]}),TypeError);
console.log('PANDA_CONTEXT_CONTRACT '+JSON.stringify({scope:'Explicit table and no-grade contract only; no acoustic evaluation',known:rows,unknown,guardCases:known.length*3,vendorRequests:0}));
