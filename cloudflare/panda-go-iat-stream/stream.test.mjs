import {test} from 'node:test';
import assert from 'node:assert/strict';
import {streamToVendor} from './stream.mjs';
import app,{collect} from './worker.mjs';
const delay=n=>new Promise(r=>setTimeout(r,n));
const payload=new Uint8Array(1280);
for(let j=0;j<1280;j+=2)new DataView(payload.buffer).setInt16(j,800,true);
class Socket extends EventTarget{
 sent=[]; accept(){this.accepted=true;}
 close(){this.closed=true;}
 send(s){
  const m=JSON.parse(s);this.sent.push([performance.now(),m.data.status,atob(m.data.audio).length]);
  if(m.data.status===2)queueMicrotask(()=>this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({code:0,data:{status:2,result:{sn:0,ws:[{cw:[{w:'我很好。'}]}]}}})})));
 }
}
const request=(body,signal)=>new Request('https://test.example/api/transcribe-stream',{method:'POST',duplex:'half',body,signal});
test('voice goes upstream before upload ends, correct bytes and frame order',async()=>{
 let write;const input=new ReadableStream({start(c){write=c;}});
 const sock=new Socket(),started=performance.now();
 const result=streamToVendor(request(input),{PANDA_IAT_APP_ID:'test'},{open:async()=>sock,collect,interval:10});
 for(let i=0;i<7;i++){write.enqueue(payload.slice(0,173));write.enqueue(payload.slice(173));await delay(12);}
 assert.ok(sock.sent.length>=4);assert.equal(sock.sent[0][1],0);
 const end=performance.now();write.close();assert.equal(await result,'我很好。');
 assert.ok(sock.sent[0][0]<end);assert.equal(sock.sent.at(-1)[1],2);assert.deepEqual(sock.sent.map(s=>s[2]),[1280,1280,1280,1280,1280,1280,1280,0]);assert.ok(sock.closed);
 console.log('first frame before end by',Math.round(end-sock.sent[0][0]),'ms in 7-frame test');
});
test('aborted request stops forwarding and closes vendor socket',async()=>{
 let write;const input=new ReadableStream({start(c){write=c;}}),ctrl=new AbortController(),sock=new Socket();
 const result=streamToVendor(request(input,ctrl.signal),{},{open:async()=>sock,collect,interval:5});
 result.catch(()=>{});write.enqueue(payload);await delay(10);ctrl.abort();
 await assert.rejects(result,/CANCELLED/);assert.ok(sock.closed);assert.equal(sock.sent.length,1);
});
test('silence cannot produce a completed transcript',async()=>{
 const body=new ReadableStream({start(c){c.enqueue(new Uint8Array(6400));c.close();}}),sock=new Socket();
 await assert.rejects(streamToVendor(request(body),{},{open:async()=>sock,collect,interval:1}),/AUDIO_TOO_SHORT_OR_QUIET/);
 assert.equal(sock.sent.some(s=>s[1]===2),false);
});
test('new route rejects missing consent before quota and bad origin',async()=>{
 let quotaCalls=0;const owner='a'.repeat(32); const env={PANDA_IAT_APP_ID:'app',PANDA_IAT_API_KEY:'key',PANDA_IAT_API_SECRET:'secret',OWNER_ACCESS_CODE:owner,QUOTA:{idFromName:()=>1,get:()=>({fetch:()=>{quotaCalls++;return new Response('{}');}})}};
 const route=(headers)=>app.fetch(new Request('https://test.example/api/transcribe-stream',{method:'POST',body:payload,headers}),env);
 assert.equal((await route({'Content-Type':'application/octet-stream'})).status,403);
 assert.equal((await route({Authorization:'Bearer '+owner,'Content-Type':'application/octet-stream'})).status,400);
 assert.equal((await route({Origin:'https://other.example'})).status,403);
 assert.equal(quotaCalls,0);
});
test('vendor silence endpoint cannot cut a bounded eight-second utterance before client end',async()=>{
 class EndpointSocket extends Socket {
  silenceMs=0; heard=false; endpointMs=2000; finalized=false;
  send(raw){
   const m=JSON.parse(raw);
   if(m.data.status===0)this.endpointMs=m.business.vad_eos??2000;
   if(m.data.status===2){super.send(raw);return;}
   const bytes=Uint8Array.from(atob(m.data.audio),c=>c.charCodeAt(0));
   const quiet=!bytes.some(x=>x!==0);if(quiet&&this.heard)this.silenceMs+=bytes.length/32;else if(!quiet){this.heard=true;this.silenceMs=0}
   if(!this.finalized&&this.silenceMs>=this.endpointMs){
    this.finalized=true;
    this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({code:0,data:{status:2,result:{sn:0,ws:[{cw:[{w:'我很好。'}]}]}}})}));
   }
   super.send(raw);
  }
 }
 const frames=new Uint8Array(254720);frames.set(payload,0);frames.set(payload,1280);frames.set(payload,2560);frames.set(payload,3840);frames.set(payload,5120);
 const body=new ReadableStream({start(c){c.enqueue(frames);c.close();}});
 const sock=new EndpointSocket();
 const result=await streamToVendor(request(body),{PANDA_IAT_APP_ID:'test'},{open:async()=>sock,collect,interval:0});
 assert.equal(result,'我很好。');assert.equal(sock.finalized,false);assert.ok(sock.endpointMs>=8000);
});
