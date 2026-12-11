import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareAsrSpeech} from '../assets/panda-ai-asr-preprocess-dec11-test.mjs';
import {callToneTarget} from '../assets/panda-ai-call-tone-targets-dec11-test.mjs';
import {readFileSync} from 'node:fs';
test('trim outer silence without deleting quiet consonants or internal pause',()=>{
 const rate=16000,clip=new Float32Array(rate*4);
 for(let i=rate;i<rate*1.1;i++)clip[i]=.003*Math.sin(i*.1);
 for(let i=Math.floor(rate*1.1);i<rate*1.6;i++)clip[i]=.1*Math.sin(i*.1);
 for(let i=rate*2;i<rate*2.5;i++)clip[i]=.08*Math.sin(i*.1);
 for(let i=rate*2.5;i<rate*2.6;i++)clip[i]=.003*Math.sin(i*.1);
 const original=clip.slice(),trimmed=prepareAsrSpeech(clip,rate);
 assert.ok(trimmed&&trimmed.length<clip.length);
 // Find the original retained voiced samples, without allowing a changed waveform.
 assert.ok(trimmed.includes(clip[rate+10]));
 assert.ok(trimmed.includes(clip[Math.round(rate*2.5)+10]));
 assert.ok(trimmed.some((v,i)=>v===0&&i>rate*.7&&i<rate*1.1));
 assert.deepEqual(clip,original);
});
test('reject digital silence and invalid samples',()=>{
 assert.equal(prepareAsrSpeech(new Float32Array(16000),16000),null);
 const bad=new Float32Array(16000);bad[42]=NaN;
 assert.equal(prepareAsrSpeech(bad,16000),null);
});
test('reviewed reply targets do not silently rewrite unexpected recognized text',()=>{
 assert.equal(callToneTarget('我很好，谢谢！').syllables.length,5);
 assert.equal(callToneTarget('我很好谢谢爷爷'),null);
 assert.equal(callToneTarget('我很好谢谢爷爷',{fallback:true}).rawOnly,true);
});
test('isolated call keeps original recording for tone pass and loads new speech module',()=>{
 const core=readFileSync(new URL('../assets/panda-hsk2-preview-core-dec11-test.mjs',import.meta.url),'utf8');
 const html=readFileSync(new URL('../panda-go-tone-dec11-test.html',import.meta.url),'utf8');
 assert.match(core,/panda-ai-beginner-speech-dec11-test\.mjs/);
 assert.match(core,/fromSamples\(recording,target\?\.syllables/);
 assert.match(html,/panda-hsk2-preview-core-dec11-test\.mjs\?v=5/);
});

test('fast call primes and consumes one worker without opening microphone',async()=>{
 const {createCallToneCapture}=await import('../assets/panda-ai-call-tone-capture-dec11-fast.mjs');
 const original=globalThis.Worker;
 const created=[];
 class FakeWorker{
  constructor(){created.push(this)}
  postMessage(data){this.data=data;this.onmessage?.({data:{status:'measured',syllables:[{han:'你',runs:[[[0,0],[.3,1],[.7,2]]]}]}})}
  terminate(){this.terminated=true}
 }
 globalThis.Worker=FakeWorker;
 try{
  const capture=createCallToneCapture();
  assert.equal(capture.warm(),true);
  assert.equal(capture.warm(),false);
  assert.equal(created.length,1);
  assert.equal(created[0].data,undefined);
  capture.fromSamples({samples:new Float32Array(16000),sampleRate:16000,duration:1},'你好');
  assert.equal(created.length,1);
  assert.equal(created[0].data.text,'你好');
  assert.equal(capture.snapshot().status,'measured');
  assert.equal(created[0].terminated,true);
  assert.equal(capture.warm(),true);
  capture.discardWarm();
  assert.equal(created[1].terminated,true);
 }finally{if(original===undefined)delete globalThis.Worker;else globalThis.Worker=original}
});
test('fast route is separate and reuses the confirmed tone UI',()=>{
 const fast=readFileSync(new URL('../panda-go-tone-dec11-fast.html',import.meta.url),'utf8');
 const stable=readFileSync(new URL('../panda-go-tone-dec11-test.html',import.meta.url),'utf8');
 assert.match(fast,/panda-hsk2-preview-core-dec11-fast\.mjs\?v=1/);
 assert.match(stable,/panda-hsk2-preview-core-dec11-test\.mjs\?v=5/);
 assert.match(fast,/panda-go-tone-ui-dec11-test\.mjs\?v=4/);
});

test('auto reply waits for tone preview and allows optional edit; sends raw text once',async()=>{
 const {nextAutoReply}=await import('../assets/panda-call-auto-reply-dec11.mjs');
 const raw='我很好谢谢爷爷';
 const step=(s,now,extra={})=>nextAutoReply(s,{draftId:12,text:raw,now,toneStatus:'measured',blocked:false,...extra});
 let state=step({},0,{toneStatus:'processing'});assert.equal(state.send,false);
 state=step(state,250);assert.equal(state.readyAt,250);
 state=step(state,900,{blocked:true});assert.equal(state.readyAt,null);
 state=step(state,1500);assert.equal(state.send,false);
 state=step(state,2500);assert.equal(state.send,true);
 state={...state,sent:true,send:false};
 assert.equal(step(state,3500).send,false);
 assert.equal(step(state,3500,{draftId:13}).send,false);
 assert.equal(step(state,3500,{draftId:null,text:''}).id,null);
});
test('auto reply route preserves fast v6 core and sends draft without replacing words',()=>{
 const html=readFileSync(new URL('../panda-go-tone-dec11-auto.html',import.meta.url),'utf8');
 const ui=readFileSync(new URL('../assets/panda-go-tone-ui-dec11-auto.mjs',import.meta.url),'utf8');
 assert.match(html,/panda-hsk2-preview-core-dec11-fast\.mjs\?v=1/);
 assert.match(html,/panda-go-tone-ui-dec11-auto\.mjs\?v=1/);
 assert.match(ui,/b\.send\(draft\.text\);afterAnswer\(\)/);
 assert.doesNotMatch(ui,/confirmVoice/);
});

test('last measured reply survives next question, listening and transient reset',async()=>{
 const {retainLastVoice}=await import('../assets/panda-call-last-voice-dec11.mjs');
 const first={id:1,status:'measured',phrase:'你好',syllables:[{han:'你',runs:[[[0,0],[.3,1],[.6,2]]]}]};
 const cached=retainLastVoice(null,first,'你好');
 assert.equal(cached.result,first);assert.equal(cached.heard,'你好');
 for(const status of ['idle','recording','processing','unavailable']){
  assert.equal(retainLastVoice(cached,{status},''),cached);
 }
 assert.equal(retainLastVoice(cached,first,'我很好'),cached);
 const next={...first,id:2,phrase:'我很好'};
 assert.equal(retainLastVoice(cached,next,'我很好').result,next);
 assert.equal(retainLastVoice(cached,next,'我很好',false),null);
 assert.equal(retainLastVoice(cached,{status:'off'},''),null);
});
test('retained route keeps fast core and last-voice snapshot instead of current question example',()=>{
 const html=readFileSync(new URL('../panda-go-tone-dec11-retain.html',import.meta.url),'utf8');
 const ui=readFileSync(new URL('../assets/panda-go-tone-ui-dec11-retain.mjs',import.meta.url),'utf8');
 assert.match(html,/panda-hsk2-preview-core-dec11-fast\.mjs\?v=1/);
 assert.match(html,/panda-go-tone-ui-dec11-retain\.mjs\?v=1/);
 assert.match(ui,/renderTone\(lastMeasuredVoice\.result,cs\.voiceBusy,lastMeasuredVoice\.heard/);
 assert.match(ui,/b\.send\(draft\.text\);afterAnswer\(\)/);
 assert.doesNotMatch(ui,/confirmVoice/);
});

test('hands-free microphone waits for each Panda reply, consumes queued turn and respects pause',async()=>{
 const {nextListenTurn}=await import('../assets/panda-call-listen-loop-dec11.mjs');
 const base={enabled:true,armed:true,queued:true,connected:true,done:false,blocked:false};
 const step=(state,now,extra={})=>nextListenTurn(state,{...base,now,...extra});
 let state=step({},0,{blocked:true});assert.equal(state.start,false);
 state=step(state,1000);assert.equal(state.start,false);
 state=step(state,1200);assert.equal(state.start,false);
 state=step(state,1400);assert.equal(state.start,true);
 for(const extra of [{queued:false},{armed:false},{enabled:false},{connected:false},{done:true},{blocked:true}]){
  assert.equal(step(state,2000,extra).start,false);
 }
 state=step({},3000);assert.equal(state.start,false);
 state=step(state,3400);assert.equal(state.start,true);
});
test('nonstop route enables listening by default and preserves retained voice feedback',()=>{
 const html=readFileSync(new URL('../panda-go-tone-dec11-nonstop.html',import.meta.url),'utf8');
 const ui=readFileSync(new URL('../assets/panda-go-tone-ui-dec11-nonstop.mjs',import.meta.url),'utf8');
 assert.match(html,/panda-hsk2-preview-core-dec11-fast\.mjs\?v=1/);
 assert.match(ui,/class="pgc-auto-listen" checked/);
 assert.match(ui,/renderTone\(lastMeasuredVoice\.result/);
 assert.match(ui,/b\.send\(draft\.text\);afterAnswer\(\)/);
 assert.match(ui,/autoQueued=false;autoIdleSince=null;\s*b\.mic\(\)/);
 assert.doesNotMatch(ui,/confirmVoice/);
});

test('headset lease reuses one open track across turns, then releases it',async()=>{
 const {createCallMicLease}=await import('../assets/panda-call-mic-lease-dec11.mjs');
 let opened=0,stops=0;
 const lease=createCallMicLease(async()=>{
  opened++;const track={readyState:'live',stop(){stops++;this.readyState='ended'}};
  return {getAudioTracks:()=>[track],getTracks:()=>[track]};
 });
 const [first,second]=await Promise.all([lease.acquire(),lease.acquire()]);
 assert.equal(first,second);assert.equal(await lease.acquire(),first);assert.equal(opened,1);assert.equal(stops,0);
 lease.release();assert.equal(stops,1);assert.notEqual(await lease.acquire(),first);assert.equal(opened,2);lease.release();assert.equal(stops,2);
});
test('headset lease closes microphone permission that resolves after hangup',async()=>{
 const {createCallMicLease}=await import('../assets/panda-call-mic-lease-dec11.mjs');
 let complete,stops=0;
 const lease=createCallMicLease(()=>new Promise(ok=>{complete=ok}));
 const opening=lease.acquire();await Promise.resolve();lease.release();
 const track={readyState:'live',stop(){stops++;this.readyState='ended'}};
 complete({getAudioTracks:()=>[track],getTracks:()=>[track]});
 await assert.rejects(opening,/cancelled/);assert.equal(stops,1);
});
test('headset route has release guards and keeps the previous nonstop route',()=>{
 const html=readFileSync(new URL('../panda-go-tone-dec11-headset.html',import.meta.url),'utf8');
 const core=readFileSync(new URL('../assets/panda-hsk2-preview-core-dec11-headset.mjs',import.meta.url),'utf8');
 const ui=readFileSync(new URL('../assets/panda-go-tone-ui-dec11-headset.mjs',import.meta.url),'utf8');
 assert.match(html,/panda-hsk2-preview-core-dec11-headset\.mjs\?v=1/);
 assert.match(core,/hangup:\(\)=>\{closeHeadsetMic\(\)/);
 assert.match(core,/micLease:auto&&keepHeadsetMic\?headsetMic:null/);
 assert.match(ui,/setContinuousMic\?\.\(false\)/);
 assert.match(ui,/renderTone\(lastMeasuredVoice\.result/);
});
