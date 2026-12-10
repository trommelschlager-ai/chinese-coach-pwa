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

import {callYinPitch,guardCallBoundaries,callPitchShape,compareCallPitchShape} from '../assets/panda-ai-call-tone-worker-v1.mjs';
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

test('all four acoustic shapes remain independent of the displayed third-tone target',()=>{
 const shapes=[
  t=>180,
  t=>110+110*t,
  t=>110+400*(t-.4)**2,
  t=>230-130*t
 ];
 const target=callToneTarget('你好');
 const curves=shapes.map(shape=>callYinPitch(synthetic(16000,shape)));
 const median=points=>{const hz=points.map(p=>p.hz).sort((a,b)=>a-b);return hz[Math.floor(hz.length/2)];};
 const levels=curves.map(p=>[median(p.filter(x=>x.t<.2)),median(p.filter(x=>x.t>.3&&x.t<.5)),median(p.filter(x=>x.t>.6))]);
 assert(Math.max(...levels[0])-Math.min(...levels[0])<3);
 assert(levels[1][2]-levels[1][0]>35);
 assert(levels[2][0]-levels[2][1]>15&&levels[2][2]-levels[2][1]>15);
 assert(levels[3][0]-levels[3][2]>40);
 for(const shape of shapes){
  const buffer=synthetic(16000,shape);
  const analysis=analyzePrompt(buffer,target.syllables.map(s=>s.han),callYinPitch);
  const result=callToneResult(target,analysis);
  assert.deepEqual(result.syllables.map(s=>s.expected),[2,3]);
  assert.equal(result.grade,null);
  assert.equal(result.canAffectProgress,false);
 }
});
test('silence inside a recording creates a break rather than a fabricated pitch bridge',()=>{
 const buffer=synthetic(16000,()=>180);
 const samples=buffer.getChannelData(0);
 samples.fill(0,Math.floor(.29*16000),Math.floor(.51*16000));
 const points=callYinPitch(buffer);
 assert(points.some(p=>p.t<.25)&&points.some(p=>p.t>.55));
 assert(!points.some(p=>p.t>.35&&p.t<.45));
 const after=points.findIndex(p=>p.t>.45);
 assert(after>0&&points[after].break);
 const curve=callMeasuredCurve(points,0,.8,180);
 assert(curve.some((p,i)=>i>0&&p[2]&&p[0]-curve[i-1][0]>.1));
});

test('call boundary gate preserves raw pitch but rejects arbitrary splits in continuous voicing',()=>{
 const buffer=synthetic(16000,()=>180);
 const points=callYinPitch(buffer);
 const analysis={status:'candidate',points,grade:null,syllables:[{token:'你',start:0,end:.4},{token:'好',start:.4,end:.8}]};
 const guarded=guardCallBoundaries(buffer,analysis);
 assert.equal(guarded.status,'insufficient-boundary-evidence');
 assert.deepEqual(guarded.syllables,[]);
 assert.strictEqual(guarded.points,points);
 const result=callToneResult(callToneTarget('你好'),guarded);
 assert(result.syllables.every(s=>s.curve.length===0));
 assert.equal(result.grade,null);
});
test('call boundary gate retains candidate only with local valley and voiced support on both sides',()=>{
 const buffer=synthetic(16000,()=>180);
 buffer.getChannelData(0).fill(0,Math.floor(.365*16000),Math.floor(.435*16000));
 const points=callYinPitch(buffer);
 const analysis={status:'candidate',points,syllables:[{token:'你',start:0,end:.4},{token:'好',start:.4,end:.8}],grade:null};
 assert.strictEqual(guardCallBoundaries(buffer,analysis),analysis);
 const missing={...analysis,points:points.filter(p=>p.t<.4)};
 assert.equal(guardCallBoundaries(buffer,missing).status,'insufficient-boundary-evidence');
});

test('research shape classification distinguishes four synthetic contours across registers',()=>{
 const shapes=[
 ['level',t=>180],
 ['rising',t=>110+130*t],
 ['dip-rise',t=>110+800*(t-.4)**2],
 ['falling',t=>240-150*t]
 ];
 for(const factor of [.8,1,1.3])for(const [expected,shape] of shapes){
  const points=callYinPitch(synthetic(16000,t=>factor*shape(t)));
  const result=callPitchShape(points);
  assert.equal(result.shape,expected,expected+' at register '+factor);
  assert.equal(result.grade,null);
  assert.equal(result.canAffectProgress,false);
 }
});
test('research comparison abstains on unverified boundaries, neutral tones and uncertain signals',()=>{
 const falling=callYinPitch(synthetic(16000,t=>240-150*t));
 const rising=callYinPitch(synthetic(16000,t=>110+130*t));
 const flat=callYinPitch(synthetic(16000,()=>180));
 assert.equal(compareCallPitchShape(falling,2).comparison,'not-assessed');
 assert.equal(compareCallPitchShape(falling,0,{alignmentVerified:true}).comparison,'not-assessed');
 assert.equal(compareCallPitchShape(falling,3,{alignmentVerified:true}).comparison,'shape-compatible');
 assert.equal(compareCallPitchShape(falling,2,{alignmentVerified:true}).comparison,'review-needed');
 assert.equal(compareCallPitchShape(rising,2,{alignmentVerified:true}).comparison,'shape-compatible');
 assert.equal(compareCallPitchShape(flat,1,{alignmentVerified:true}).grade,null);
 assert.equal(callPitchShape([]).shape,'undetermined');
 assert.equal(callPitchShape(rising.slice(0,8)).shape,'undetermined');
 const gap=rising.filter(p=>p.t<.3||p.t>.45);
 assert.equal(callPitchShape(gap).shape,'undetermined');
 assert.equal(compareCallPitchShape(gap,2,{alignmentVerified:true}).comparison,'not-assessed');
});
