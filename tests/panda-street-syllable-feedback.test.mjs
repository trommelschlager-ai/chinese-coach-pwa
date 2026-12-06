import test from 'node:test';
import assert from 'node:assert/strict';
import {compareVoice, contourPath, describeMovement, trackVoice} from '../street-hsk2-lesson1-preview/assets/panda-street-syllable-feedback-v1.mjs';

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
