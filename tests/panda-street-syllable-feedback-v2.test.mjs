import test from 'node:test';
import assert from 'node:assert/strict';
import {compareVoice, contourPath, describeMovement, soloVoice, trackVoice} from '../street-hsk2-lesson1-preview/assets/panda-street-syllable-feedback-v2.mjs';

const contour=fn=>Array.from({length:21},(_,i)=>({t:i*.01,st:fn(i)}));
test('movement describes rises, falls, low valleys and level movement, not a tone score',()=>{
 assert.equal(describeMovement(contour(i=>i*.27)),'rise');
 assert.equal(describeMovement(contour(i=>-i*.27)),'fall');
 assert.equal(describeMovement(contour(i=>Math.abs(i-10)*.34)),'dip');
 assert.equal(describeMovement(contour(i=>.2*Math.sin(i))),'level');
 assert.equal(describeMovement(contour(i=>i*.5).slice(0,6)),'unknown');
});
test('gaps and octave jumps are not bridged',()=>{
 const points=[{t:0,st:1},{t:.01,st:2},{t:.02,st:null},{t:.03,st:3},{t:.04,st:15}];
 const path=contourPath(points,0,.05);
 assert.equal((path.match(/M/g)||[]).length,3);
 assert.equal((path.match(/L/g)||[]).length,1);
});
test('silence and no reference never yield syllable feedback',()=>{
 const silent={sampleRate:16000,getChannelData:()=>new Float32Array(16000)};
 assert.deepEqual(compareVoice(null,trackVoice(silent)),{status:'no-voice',segments:[]});
 assert.deepEqual(compareVoice(null,{frames:[]}),{status:'unaligned',segments:[],frames:[]});
});
test('a solo recording is reduced to just the selected target and not a grade',()=>{
 for(const token of ['有','忙']){
  const rise=soloVoice({frames:contour(i=>i*.27),start:0,end:.2},token);
  assert.equal(rise.status,'solo');
  assert.equal(rise.segments.length,1);
  assert.equal(rise.segments[0].token,token);
  assert.equal(rise.segments[0].direction,'rise');
  const fall=soloVoice({frames:contour(i=>-i*.27),start:0,end:.2},token);
  assert.equal(fall.segments[0].direction,'fall');
  assert.equal(fall.segments[0].feedback,'falling');
 }
 const multi=[...contour(i=>i*.3),...contour(i=>i*.3).map(x=>({...x,t:x.t+.65}))];
 assert.equal(soloVoice({frames:multi,start:0,end:.85},'忙').status,'solo-repeat');
 assert.equal(soloVoice(null,'忙').status,'no-voice');
});
test('smoothing never connects missing voiced intervals',()=>{
 const frames=[...contour(i=>i*.2),{t:.21,st:null},...contour(i=>-i*.2).map(x=>({...x,t:x.t+.22}))];
 const result=contourPath(frames,0,.42,{smooth:true});
 assert.equal((result.match(/M/g)||[]).length,2);
 assert.ok(result.includes('Q'));
});
