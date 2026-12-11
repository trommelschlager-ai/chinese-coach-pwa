import test from 'node:test';
import assert from 'node:assert/strict';
import {createServerAsr} from '../assets/panda-call-server-asr-preview-v1.mjs';
const pcm=new Float32Array(3200).fill(.5);
const response=()=>({ok:true,json:async()=>({text:' 三口人 ',toneVerified:false,contentVerified:false})});
const options={endpoint:'https://example.invalid/recognize',getToken:async()=> 'student-session',decodePcm:async()=>pcm,consent:()=>true};
test('one bounded authenticated upload returns the actual transcript',async()=>{
 let n=0;
 const api=createServerAsr({...options,fetcher:async(url,req)=>{
  n++;assert.equal(url.href,options.endpoint);assert.equal(req.headers.Authorization,'Bearer student-session');
  assert.equal(req.body.length,6400);assert.equal(new DataView(req.body.buffer).getInt16(0,true),16384);
  assert.equal(req.cache,'no-store');assert.equal(req.redirect,'error');return response();
 }});
 assert.equal(await api.transcribe({}), '三口人');assert.equal(n,1);
});
test('no upload without consent or current login',async()=>{
 const fail=()=>{throw Error('unexpected upload');};
 for(const patch of [{consent:()=>false},{getToken:async()=>''}]){
  const api=createServerAsr({...options,...patch,fetcher:fail});
  await assert.rejects(api.transcribe({}),/consent|login/);
 }
});
test('reject oversized and short audio locally',async()=>{
 for(const length of [1,192001]){
  const api=createServerAsr({...options,decodePcm:async()=>new Float32Array(length),fetcher:()=>{throw Error('unexpected upload')}});
  assert.equal(await api.transcribe({}),'');
 }
});
test('reject fabricated tone verification and HTTP errors',async()=>{
 for(const result of [{ok:true,json:async()=>({text:'三口人',toneVerified:true,contentVerified:false})},{ok:false,status:429}]){
  const api=createServerAsr({...options,fetcher:async()=>result});
  await assert.rejects(api.transcribe({}),/Invalid ASR response|429/);
 }
});
test('cancel an in-flight request and forbid reuse after hangup',async()=>{
 let called;const ready=new Promise(r=>called=r);
 const api=createServerAsr({...options,fetcher:async(url,req)=>{called();return new Promise((resolve,reject)=>req.signal.addEventListener('abort',()=>reject(Error('cancelled')),{once:true}));}});
 const task=api.transcribe({});await ready;api.dispose();await assert.rejects(task,/cancelled/);await assert.rejects(api.transcribe({}),/consent/);
});
