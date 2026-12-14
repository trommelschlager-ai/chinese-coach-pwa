import test from 'node:test';
import assert from 'node:assert/strict';
import {createDiagnostics} from '../assets/panda-posthog-diagnostics-v1.mjs';
const settle=()=>new Promise(resolve=>setImmediate(resolve));
test('disabled or missing configuration does not send',async()=>{
 let calls=0;const send=()=>{calls++};
 createDiagnostics({send,token:'test',enabled:false,id:()=> 'test-visit'}).emit('ready','ui',10);
 createDiagnostics({send,enabled:true,id:()=> 'test-visit'}).emit('ready','ui',10);
 await settle();assert.equal(calls,0);
});
test('only allowlisted fields and anonymous visit are sent',async()=>{
 const calls=[];const d=createDiagnostics({enabled:true,token:'test',mode:'call',send:(url,opts)=>calls.push({url,opts}),id:()=> 'test-visit',now:()=>100});
 d.emit('asr_result','browser',123.4,'私人文本');d.emit('私人文本','browser',1);d.emit('ready','私人文本',1);
 await settle();assert.equal(calls.length,1);
 const {url,opts}=calls[0];assert.equal(url,'https://eu.i.posthog.com/i/v0/e');assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');
 assert.deepEqual(JSON.parse(opts.body),{api_key:'test',distinct_id:'test-visit',event:'panda_voice_diagnostic',properties:{$process_person_profile:false,$geoip_disable:true,stage:'asr_result',engine:'browser',surface:'call',duration_ms:123,reason:'unknown'}});
 assert.equal(d.elapsed(75),25);
});
test('network failures never propagate and concurrent events are bounded',async()=>{
 let calls=0;const d=createDiagnostics({enabled:true,token:'test',send:()=>{calls++;throw Error('offline')},id:()=> 'test-visit'});
 for(let i=0;i<20;i++)assert.doesNotThrow(()=>d.emit('audio_wait','mp3',10));
 await settle();assert.equal(calls,4);
 d.emit('ready','ui',10);await settle();assert.equal(calls,5);
});
test('event cap limits volume',async()=>{
 let calls=0;const d=createDiagnostics({enabled:true,token:'test',send:()=>{calls++},id:()=> 'test-visit'});
 for(let i=0;i<205;i++){d.emit('ready','ui',10);await settle();}
 assert.equal(calls,200);
});

test('recognize current work in both natural word orders without changing meaning',async()=>{
 const {respondToNaturalStatement}=await import('../assets/panda-natural-statements-v552.mjs');
 for(const input of ['现在我在工作','我现在在工作','我正在工作','我现在正在工作','我在工作']){
  const response=respondToNaturalStatement(input);
  assert.equal(response.spoken.known,true);
  assert.equal(response.domain,'work');
  assert.equal(response.reply.hanzi,'你今天忙吗？');
  assert.equal(response.spoken.toneVerified,false);
 }
});
