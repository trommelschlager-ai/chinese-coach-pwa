import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleClipEnvelope,measureClipEnvelope,createCallClipMeter} from '../assets/panda-call-animation-meter-v1.mjs';
import {FACE_CROP,facePose,blinkScale,warpFace} from '../assets/panda-call-character-v1.mjs';
test('Measured audio envelope interpolates, respects silence and end of clip',()=>{
 const env={binSeconds:.025,levels:[0,.8,.4,0]};
 assert.equal(sampleClipEnvelope(env,0),0);
 assert.ok(Math.abs(sampleClipEnvelope(env,.0125)-.4)<1e-8);
 assert.equal(sampleClipEnvelope(env,.025),.8);
 assert.equal(sampleClipEnvelope(env,2),0);
 assert.equal(sampleClipEnvelope(null,1),0);
 const pcm=new Float32Array(1600);for(let i=400;i<800;i++)pcm[i]=.08*Math.sin(i*.1);
 const result=measureClipEnvelope(pcm,16000);
 assert.equal(result.levels.length,4);assert.equal(result.levels[0],0);
 assert.ok(result.levels[1]>.8);assert.equal(result.levels[2],0);
});
test('Actual approved hello envelope follows playback and stops when muted or paused',()=>{
 const audio={paused:false,ended:false,muted:false,seeking:false,readyState:4,playbackRate:.8,currentTime:.15};
 const meter=createCallClipMeter(audio,'./assets/panda-live-voice-v2/hello.mp3');
 assert.ok(meter.level()>.8);
 audio.currentTime=0;assert.equal(meter.level(),0);
 audio.currentTime=.15;audio.paused=true;assert.equal(meter.level(),0);
 audio.paused=false;audio.muted=true;assert.equal(meter.level(),0);
 audio.muted=false;audio.ended=true;assert.equal(meter.level(),0);
 audio.ended=false;meter.dispose();assert.equal(meter.level(),0);
});
test('Missing clip data does not synthesize mouth movement',async()=>{
 const audio={paused:false,ended:false,muted:false,readyState:4,playbackRate:1,currentTime:.025};
 let resolve;const pending=new Promise(r=>resolve=r);
 const meter=createCallClipMeter(audio,'./assets/test-missing.mp3',{resolveEnvelope:()=>pending});
 assert.equal(meter.level(),0);
 resolve({binSeconds:.025,levels:[0,.9,0]});
 await new Promise(r=>setImmediate(r));assert.equal(meter.level(),.9);
 meter.dispose();assert.equal(meter.level(),0);
});
test('Only bounded face pixels change; crop edges and original open expression stay unchanged',()=>{
 const {width:w,height:h}=FACE_CROP;
 const src=Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%4===3?255:(i*17+Math.floor(i/(w*4))*37)%256);
 const original=src.slice(),out=new Uint8ClampedArray(src.length);
 warpFace(src,out,facePose(1,1));assert.deepEqual(out,src);
 warpFace(src,out,facePose(0,.12));assert.deepEqual(src,original);
 assert.notDeepEqual(out,src);
 for(let y=0;y<h;y++)for(const x of [0,w-1]){const k=(y*w+x)*4;assert.deepEqual(out.slice(k,k+4),src.slice(k,k+4));}
 assert.deepEqual(out.slice(0,w*4),src.slice(0,w*4));
 assert.deepEqual(out.slice(-w*4),src.slice(-w*4));
 assert.equal(blinkScale(0),1);assert.ok(blinkScale(6220)<.13);assert.equal(blinkScale(6400),1);
});
