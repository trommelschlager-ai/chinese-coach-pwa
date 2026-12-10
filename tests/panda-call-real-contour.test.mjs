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

import {callYinPitch} from '../assets/panda-ai-call-tone-worker-v1.mjs';
import {analyzePrompt} from '../assets/panda-tone-validator-v6.mjs';
function synthetic(rate,curve,duration=.8){
 const samples=new Float32Array(Math.floor(rate*duration));let phase=0;
 for(let i=0;i<samples.length;i++){const t=i/rate;phase+=2*Math.PI*curve(t)/rate;samples[i]=.17*(Math.sin(phase)+.23*Math.sin(2*phase))*Math.min(1,t/.025,(duration-t)/.025);}
 return {sampleRate:rate,getChannelData:()=>samples};
}
test('YIN measures real pitch for low and high voices, independent of expected tone',()=>{
 for(const rate of [16000,44100,48000])for(const hz of [95,175,300]){
  const points=callYinPitch(synthetic(rate,()=>hz));
  assert(points.length>60);
  assert(points.every(p=>Math.abs(p.hz-hz)<3));
 }
 const rise=callYinPitch(synthetic(16000,t=>100+100*t));
 const fall=callYinPitch(synthetic(16000,t=>220-100*t));
 assert(rise.at(-1).hz-rise[0].hz>60);
 assert(fall[0].hz-fall.at(-1).hz>60);
});
test('silence and unvoiced noise are not converted into a tone',()=>{
 const silent=new Float32Array(16000),noise=new Float32Array(16000);
 let seed=42;for(let i=0;i<noise.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise[i]=(seed/4294967296-.5)*.12;}
 for(const samples of [silent,noise])assert.equal(callYinPitch({sampleRate:16000,getChannelData:()=>samples}).length,0);
});
test('same synthetic voice stays the same even if text changes',()=>{
 const buffer=synthetic(16000,t=>150+60*t);
 const one=analyzePrompt(buffer,['好'],callYinPitch);
 const two=analyzePrompt(buffer,['晚','上','好'],callYinPitch);
 assert.deepEqual(one.points,two.points);
});
