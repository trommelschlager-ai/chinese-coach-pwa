import test from 'node:test';import assert from 'node:assert/strict';import {createSocket} from './public/speech-v5-client.mjs';
test('client sends a complete 12-second stream before end',async()=>{
 let socket;class TestWebSocket{
  constructor(){socket=this;this.bufferedAmount=0;this.sent=[];queueMicrotask(()=>this.onopen())}
  send(x){this.sent.push(x);if(typeof x==='string'&&x.startsWith('{'))queueMicrotask(()=>this.onmessage({data:'{"type":"ready"}'}));if(x==='end')queueMicrotask(()=>this.onmessage({data:'{"type":"result","text":"我很好。","remaining":2}'}))}
  close(){}
 }
 const ws=createSocket('fixture',{WebSocketImpl:TestWebSocket});await ws.ready;
 const speech=new Float32Array(192000).fill(.02);
 for(let i=0;i<speech.length;i+=2048)ws.chunk(speech.slice(i,i+2048));
 ws.end();const result=await ws.result;assert.equal(result.text,'我很好。');assert.equal(socket.sent.filter(x=>x instanceof ArrayBuffer).reduce((s,b)=>s+b.byteLength,0),384000);assert.equal(socket.sent.at(-1),'end');assert.equal(ws.bytes,384000);
});
