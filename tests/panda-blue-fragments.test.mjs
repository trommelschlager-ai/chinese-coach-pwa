import test from 'node:test';
import assert from 'node:assert/strict';
import {callToneResult,callToneTarget} from '../assets/panda-ai-call-tone-targets-v1.mjs';

const target=callToneTarget('我是学生');
const bands=target.syllables.map(({han},i)=>({token:han,start:i*.18,end:(i+1)*.18,contour:{shape:[null,null,0,1,null]}}));
const last=[{t:.57,hz:186},{t:.58,hz:190},{t:.59,hz:199},{t:.60,hz:195}];
const analysis=(points,syllables=bands)=>({status:'candidate',points,syllables});
test('a short measured vowel survives even when five bins are incomplete',()=>{
 const r=callToneResult(target,analysis(last));
 assert.equal(r.status,'measured');
 assert.ok(r.syllables[3].trace?.length>=3);
 assert.ok(r.syllables.slice(0,3).every(s=>!s.trace));
 assert.equal(r.syllables[3].grade,'uncertain');
});
test('silence, disconnected pitch and text mismatch never summon fragments',()=>{
 const separated=[{t:.545,hz:186},{t:.595,hz:190},{t:.645,hz:199}];
 const broken=[{t:.57,hz:190},{t:.58,hz:300},{t:.59,hz:190},{t:.60,hz:300}];
 const other=bands.map((x,i)=>i===3?{...x,token:'声'}:x);
 for(const a of [analysis([]),analysis(separated),analysis(broken),analysis(last,other)])assert.equal(callToneResult(target,a).status,'unavailable');
});
