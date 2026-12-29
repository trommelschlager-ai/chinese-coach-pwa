
const endpoint='wss://panda-chat-iat-stream-pilot.anton-tuchinn.workers.dev/api/owner-ws';
export function createVoiceLead(send){
 let started=false,pre=[];
 return {push(x){if(started){send(x);return}
 let energy=0,peak=0;for(const v of x){if(!Number.isFinite(v))return;energy+=v*v;peak=Math.max(peak,Math.abs(v))}
 if(Math.sqrt(energy/x.length)>.0008||peak>.003){started=true;for(const p of pre)send(p);pre=[];send(x)}
 else {pre.push(x);if(pre.length>3)pre.shift()}
 },get started(){return started}};
}
export function encodeWav(samples){
 const buffer=new ArrayBuffer(44+samples.length*2),v=new DataView(buffer);
 const tag=(offset,str)=>{for(let i=0;i<str.length;i++)v.setUint8(offset+i,str.charCodeAt(i))};
 tag(0,'RIFF');v.setUint32(4,buffer.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ');
 v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,samples.length*2,true);
 for(let i=0;i<samples.length;i++)v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);
 return buffer;
}
export function createSocket(key,{WebSocketImpl=WebSocket,alternatives=false}={}){
 const start=performance.now(),ms=()=>Math.round(performance.now()-start),diagnostics={sentBytes:0,maxQueuedBytes:0,maxBufferedBytes:0};let queuedBytes=0;
 let ws,ack=false,ended=false,closed=false,queue=[],bytes=0,timer,resolveReady,rejectReady,resolve,reject;
 const ready=new Promise((r,j)=>{resolveReady=r;rejectReady=j});ready.catch(()=>{});
 const result=new Promise((r,j)=>{resolve=r;reject=j});result.catch(()=>{});
 function fail(code){if(closed)return;closed=true;clearTimeout(timer);queue=[];try{ws?.close()}catch{}const e=Error(code);rejectReady(e);reject(e)}
 function flush(){if(!ack||closed)return;try{for(const p of queue){if(ws.bufferedAmount>512000)throw Error();ws.send(p);diagnostics.sentBytes+=p.byteLength;diagnostics.maxBufferedBytes=Math.max(diagnostics.maxBufferedBytes,ws.bufferedAmount||0)}queue=[];queuedBytes=0;if(ended)ws.send('end')}catch{fail('VENDOR_CONNECTION')}}
 try{
  ws=new WebSocketImpl(endpoint);timer=setTimeout(()=>fail('TIMEOUT'),38000);
  ws.onopen=()=>{diagnostics.openMs=ms();try{ws.send(JSON.stringify({type:'start',consent:true,code:key,diagnostics:true,...(alternatives?{alternatives:true}:{})}))}catch{fail('VENDOR_CONNECTION')}};
  ws.onmessage=e=>{if(closed)return;try{const m=JSON.parse(e.data);if(m.type==='ready'&&!ack){ack=true;diagnostics.ackMs=ms();resolveReady();flush()}
    else if(m.type==='result'&&ended&&ack){closed=true;diagnostics.resultMs=ms();clearTimeout(timer);queue=[];resolve({text:String(m.text||'').trim(),remaining:m.remaining,diagnostics:m.diagnostics,...(alternatives?{alternatives:Array.isArray(m.alternatives)?m.alternatives.filter(x=>typeof x==='string'&&x.length<=320).slice(0,4):[]}:{})});try{ws.close()}catch{}}
    else if(m.type==='error'){diagnostics.server=m.diagnostics;fail(m.code||'VENDOR_CONNECTION')}else fail('PROTOCOL')}catch{fail('PROTOCOL')}};
  ws.onerror=()=>fail('VENDOR_CONNECTION');ws.onclose=()=>fail('VENDOR_CLOSED');
 }catch{fail('VENDOR_CONNECTION')}
 return {ready,result,chunk(samples){if(closed||ended||!samples?.length)return;const n=Math.min(samples.length,Math.floor((512000-bytes)/2));if(n<=0)return;
  const pcm=new ArrayBuffer(n*2),v=new DataView(pcm);for(let i=0;i<n;i++)v.setInt16(i*2,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);bytes+=pcm.byteLength;queue.push(pcm);queuedBytes+=pcm.byteLength;diagnostics.maxQueuedBytes=Math.max(diagnostics.maxQueuedBytes,queuedBytes);flush()},
  end(){if(!ended&&!closed){ended=true;diagnostics.endMs=ms();flush()}},cancel(){fail('CANCELLED')},get bytes(){return bytes},get diagnostics(){return {...diagnostics}}};
}
