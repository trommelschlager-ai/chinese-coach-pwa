import {test} from 'node:test';
import assert from 'node:assert/strict';
import {wordPitch} from '../assets/panda-pitch-v5-fusion.mjs';
import * as pitch from '../assets/panda-call-pitch-path.mjs';
import * as travel from '../assets/panda-travel-voice-v1.mjs';
import {callToneTarget} from '../assets/panda-ai-call-tone-targets-v1.mjs';
test('pitch plot keeps valid rises and falls, but breaks at an octave glitch and silence',()=>{
 const records=[
  ...[180,185,194,200,191].map((hz,i)=>({t:.01+i*.01,hz})),
  {t:.06,hz:400,break:true},
  ...[193,186,178,170,166].map((hz,i)=>({t:.07+i*.01,hz,break:i===0})),
  ...[168,173,179,187,200].map((hz,i)=>({t:.25+i*.01,hz,break:i===0}))
 ];
 const trace=pitch.callVoicePitchTrace(records);
 assert.equal(trace.filter(([,p])=>p===null).length,2);
 assert.equal(trace.filter(([,p])=>Number.isFinite(p)).length,15);
 assert.ok(Math.max(...trace.map(([,p])=>p??0))<3);
 assert.equal((pitch.callVoicePitchSvg(trace).match(/M/g)||[]).length,3);
 assert.match(pitch.callVoicePitchSvg(trace),/L/);
 assert.deepEqual(pitch.callVoicePitchTrace(records.slice(0,2)),[]);
});
test('real speech detector output preserves useful measurements without connecting pauses',()=>{
 const sampleRate=16000,duration=.9,samples=new Float32Array(sampleRate*duration);
 let phase=0;
 for(let i=0;i<samples.length;i++){
  const t=i/sampleRate,hz=162+52*t;
  phase+=2*Math.PI*hz/sampleRate;
  if(t>.1&&t<.35||t>.48&&t<.81)samples[i]=.16*(Math.sin(phase)+.48*Math.sin(2*phase));
 }
 const detected=wordPitch({sampleRate,getChannelData:()=>samples});
 const trace=pitch.callVoicePitchTrace(detected);
 assert.ok(trace.filter(([,v])=>Number.isFinite(v)).length>=10);
 assert.ok(trace.some(([,v])=>v===null));
});
test('travel never compares a different transcript or sparse voice fragments to the sample',()=>{
 const trace=Array.from({length:26},(_,i)=>[i/25,3*Math.sin(i/9)]);
 const exact={status:'measured',phrase:'我去过上海',pitch:trace};
 const check=(result,heard)=>travel.travelPitchComparison(result,heard,callToneTarget(heard));
 assert.equal(check(exact,'我听过伤害').status,'unmatched');
 assert.equal(check({...exact,phrase:'我去过北京'},'我去过北京').status,'unmatched');
 assert.equal(check({...exact,phrase:'我去过上海'},'我没去过上海').status,'unmatched');
 assert.equal(check({...exact,pitch:[[0,0],[.01,0],[.02,0],[.06,null],[.06,0],[.065,0],[.07,0],[.93,null],[.93,0],[.94,1],[.95,1]]},'我去过上海').status,'sparse');
 assert.equal(check(exact,'我去过上海。').status,'ready');
 assert.equal(check({...exact,provisional:true},'我去过上海').status,'unavailable');
});
