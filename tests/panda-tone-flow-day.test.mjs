import test from 'node:test';
import assert from 'node:assert/strict';
import {toneFlowDay as rows} from '../assets/panda-tone-flow-day-v1.mjs';
import {readFileSync} from 'node:fs';
test('all tone flow records have matching characters and syllable metadata',()=>{for(const r of rows){assert.equal(Array.from(r.zh).length,r.py.length);assert.equal(r.py.length,r.lex.length);assert.equal(r.lex.length,r.spoken.length);assert(r.lex.every(t=>[0,1,2,3,4].includes(t)));if(r.group<5)assert(r.lex.every(t=>t===r.group));}});
test('third tone sandhi and contextual ambiguity are preserved',()=>{assert.deepEqual(rows.find(r=>r.zh==='洗脸').spoken,[2,3]);assert.deepEqual(rows.find(r=>r.zh==='我洗脸').spoken,[null,2,3]);});
test('lesson entry is optional and restricted to lesson two',()=>{const s=readFileSync(new URL('../assets/panda-go-hsk2-sequential-v1.js',import.meta.url),'utf8');assert(s.includes("if(id===2&&p.t==='speak')"));assert(s.includes("link.href='./panda-tone-flow-day.html'"));});
