
const endpoint='wss://panda-chat-iat-stream-pilot.anton-tuchinn.workers.dev/api/owner-ws';
export function createVoiceLead(send){
 let started=false,pre=[];
 return {push(x){if(started){send(x);return}
 let energy=0,peak=0;for(const v of x){if(!Number.isFinite(v))return;energy+=v*v;peak=Math.max(peak,Math.abs(v))}
 if(Math.sqrt(energy/x.length)>.0008||peak>.003){started=true;for(const p of pre)send(p);pre=[];send(x)}
 else {pre.push(x);if(pre.length>3)pre.shift()}
 },get started(){return started}};
}
export function createSocket(key,{WebSocketImpl=WebSocket}={}){
 let ws,ack=false,ended=false,closed=false,queue=[],bytes=0,timer,resolveReady,rejectReady,resolve,reject;
 const ready=new Promise((r,j)=>{resolveReady=r;rejectReady=j});ready.catch(()=>{});
 const result=new Promise((r,j)=>{resolve=r;reject=j});result.catch(()=>{});
 function fail(code){if(closed)return;closed=true;clearTimeout(timer);queue=[];try{ws?.close()}catch{}const e=Error(code);rejectReady(e);reject(e)}
 function flush(){if(!ack||closed)return;try{for(const p of queue){if(ws.bufferedAmount>512000)throw Error();ws.send(p)}queue=[];if(ended)ws.send('end')}catch{fail('VENDOR_CONNECTION')}}
 try{
  ws=new WebSocketImpl(endpoint);timer=setTimeout(()=>fail('TIMEOUT'),38000);
  ws.onopen=()=>{try{ws.send(JSON.stringify({type:'start',consent:true,code:key}))}catch{fail('VENDOR_CONNECTION')}};
  ws.onmessage=e=>{if(closed)return;try{const m=JSON.parse(e.data);if(m.type==='ready'&&!ack){ack=true;resolveReady();flush()}
    else if(m.type==='result'&&ended&&ack){closed=true;clearTimeout(timer);queue=[];resolve({text:String(m.text||'').trim(),remaining:m.remaining});try{ws.close()}catch{}}
    else if(m.type==='error')fail(m.code||'VENDOR_CONNECTION');else fail('PROTOCOL')}catch{fail('PROTOCOL')}};
  ws.onerror=()=>fail('VENDOR_CONNECTION');ws.onclose=()=>fail('VENDOR_CLOSED');
 }catch{fail('VENDOR_CONNECTION')}
 return {ready,result,chunk(samples){if(closed||ended||!samples?.length)return;const n=Math.min(samples.length,Math.floor((512000-bytes)/2));if(n<=0)return;
  const pcm=new ArrayBuffer(n*2),v=new DataView(pcm);for(let i=0;i<n;i++)v.setInt16(i*2,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);bytes+=pcm.byteLength;queue.push(pcm);flush()},
  end(){if(!ended&&!closed){ended=true;flush()}},cancel(){fail('CANCELLED')},get bytes(){return bytes}};
}
