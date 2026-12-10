import test from 'node:test';
import assert from 'node:assert/strict';
import {callMeasuredCurve,callToneResult,callToneTarget} from '../assets/panda-ai-call-tone-targets-v1.mjs';
test('measured curve keeps actual time and relative pitch, including gaps',()=>{
 const points=[{t:.10,hz:100},{t:.11,hz:110},{t:.12,hz:120},{t:.19,hz:90},{t:.20,hz:80}];
 const curve=callMeasuredCurve(points,.10,.22,100);
 assert.equal(curve.length,5);
 assert.equal(curve[0][0],0);
 assert(curve[2][1]>curve[1][1]);
 assert(curve[4][1]<0);
 assert.equal(curve[3][2],true);
 assert.deepEqual(callMeasuredCurve([],0,1,100),[]);
});
test('known phrase retains independent guides and measured frames',()=>{
 const target=callToneTarget('晚上好');
 const points=Array.from({length:60},(_,i)=>({t:i*.01,hz:150+i%20}));
 const syllables=target.syllables.map((s,i)=>({token:s.han,start:i*.2,end:(i+1)*.2,contour:null}));
 const result=callToneResult(target,{status:'candidate',points,syllables});
 assert.equal(result.status,'measured');
 assert.deepEqual(result.syllables.map(s=>s.expected),[3,0,3]);
 assert(result.syllables.every(s=>s.curve.length>=19));
 assert.equal(result.syllables[1].guide,null);
 assert.equal(result.grade,null);
 const silent=callToneResult(target,{status:'insufficient-signal',points:[],syllables:[]});
 assert.equal(silent.status,'unavailable');
 assert(silent.syllables.every(s=>s.curve.length===0));
});
