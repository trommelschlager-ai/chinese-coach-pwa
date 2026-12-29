import test from 'node:test';
import assert from 'node:assert/strict';
import {streamToVendor} from './stream.mjs';
import {attachOwnerSocket} from './owner-ws.mjs';
import {createSocket} from './public/speech-v6-client.mjs';
import * as clientModule from './public/speech-v6-client.mjs';
class Vendor extends EventTarget{
  accept(){} close(){}
  send(raw){const m=JSON.parse(raw);if(m.data.status===2)queueMicrotask(()=>this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({code:0,data:{status:2}})})))}
}
test('offline stream records byte count and vendor timeline',async()=>{
  const a=new Int16Array(3200).fill(800);
  const body=new ReadableStream({start(c){c.enqueue(new Uint8Array(a.buffer));c.close()}});
  const diagnostics={};
  await streamToVendor({body,signal:new AbortController().signal},{},{open:async()=>new Vendor(),collect:()=>{},interval:0,diagnostics});
  assert.equal(diagnostics.vendorBytes,6400);
  assert.ok(diagnostics.vendorConnectedMs>=0);
  assert.ok(diagnostics.vendorFirstFrameMs>=diagnostics.vendorConnectedMs);
  assert.ok(diagnostics.vendorEndMs>=diagnostics.vendorFirstFrameMs);
  assert.ok(diagnostics.vendorFinalMs>=diagnostics.vendorEndMs);
});
test('local WAV retains exactly the sent PCM, without remote transfer',()=>{
 const samples=new Float32Array([0,.2,-.2,1,-1]);
 assert.equal(typeof clientModule.encodeWav,'function');const wav=clientModule.encodeWav(samples);const b=new DataView(wav);
 assert.equal(b.getUint32(24,true),16000);
 assert.equal(b.getUint32(40,true),10);
 assert.equal(wav.byteLength,54);
 assert.equal(b.getInt16(48,true),-6553);
});
test('client records ack, queued bytes and end time independently of result',async()=>{
 class WS{
  constructor(){this.bufferedAmount=0;queueMicrotask(()=>this.onopen())}
  send(x){if(typeof x==='string'&&x.startsWith('{'))setTimeout(()=>this.onmessage({data:'{"type":"ready"}'}),12);if(x==='end')queueMicrotask(()=>this.onmessage({data:'{"type":"result","text":"我刷牙","remaining":0,"diagnostics":{"vendorBytes":4096}}'}))}
  close(){}
 }
 const client=createSocket('fixture',{WebSocketImpl:WS});client.chunk(new Float32Array(2048).fill(.02));await client.ready;client.end();
 const result=await client.result;const d=client.diagnostics;
 assert.equal(d.maxQueuedBytes,4096);
 assert.equal(d.sentBytes,4096);
 assert.ok(d.ackMs>=d.openMs);
 assert.ok(d.resultMs>=d.endMs);
 assert.equal(result.diagnostics.vendorBytes,4096);
});
test('trace opt-in yields full owner-side byte counts and reserve/receipt milestones without changing quotas',async()=>{
 class Owner extends EventTarget{
  sent=[];close(){} send(s){this.sent.push(JSON.parse(s))}
  async message(data){this.dispatchEvent(new MessageEvent('message',{data}));await new Promise(r=>setImmediate(r))}
 }
 const owner=new Owner();let reserved=0;
 const session=attachOwnerSocket(owner,{PANDA_IAT_APP_ID:'test'},{authorize:async()=>true,reserve:async()=>{reserved++;return 0},open:async()=>new Vendor(),collect:()=>{},stream:(req,env,opts)=>streamToVendor(req,env,{...opts,interval:0})});
 await owner.message(JSON.stringify({type:'start',consent:true,code:'owner',diagnostics:true}));
 await owner.message(new Int16Array(3200).fill(900).buffer);await owner.message('end');
 for(let i=0;i<30&&owner.sent.at(-1)?.type!=='result';i++)await new Promise(r=>setImmediate(r));
 const result=owner.sent.at(-1),d=result.diagnostics;
 assert.equal(result.type,'result');assert.equal(reserved,1);
 assert.equal(d.receivedBytes,d.vendorBytes);assert.equal(d.vendorBytes,6400);
 assert.ok(d.receivedEndMs>=d.receivedFirstMs);assert.ok(d.streamStartMs>=d.reserveStartMs);
 assert.ok(d.vendorFinalMs>=d.vendorEndMs);
 session.cancel();
});
