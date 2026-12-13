import * as base from './panda-iflytek-v4-capture-dec13.mjs';
import {localTranscript} from './panda-ai-beginner-speech-dec11-headset.mjs?v=1';
const url='wss://panda-chat-iat-stream-pilot.anton-tuchinn.workers.dev/api/owner-ws';
export const checkCloudPilot=base.checkCloudPilot;
const sessions=new WeakMap();
export function createSocketCapture(key,{WebSocketImpl=WebSocket}={}){
 let ws,ready=false,ended=false,closed=false,queue=[],bytes=0,resolve,reject,timer;
 const result=new Promise((r,j)=>{resolve=r;reject=j});result.catch(()=>{});
 function fail(code){if(closed)return;closed=true;clearTimeout(timer);queue=[];try{ws?.close()}catch{};reject(Object.assign(Error(code),{pilotCode:code,pilotReason:code}));}
 function flush(){if(!ready||closed)return;try{for(const p of queue)ws.send(p);queue=[];if(ended)ws.send('end');}catch{fail('VENDOR_CONNECTION')}}
 try{
  ws=new WebSocketImpl(url);
  timer=setTimeout(()=>fail('VENDOR_TIMEOUT'),22000);
  ws.onopen=()=>{try{ws.send(JSON.stringify({type:'start',consent:true,code:key}))}catch{fail('VENDOR_CONNECTION')}};
  ws.onmessage=e=>{try{const m=JSON.parse(e.data);if(m.type==='ready'&&!ready){ready=true;flush()}else if(m.type==='result'&&ended&&!closed){closed=true;clearTimeout(timer);queue=[];resolve(localTranscript(m.text));ws.close()}else if(m.type==='error')fail(m.code||'VENDOR_CONNECTION');else fail('PROTOCOL')}catch{fail('PROTOCOL')}};
  ws.onerror=()=>fail('VENDOR_CONNECTION');ws.onclose=()=>fail('VENDOR_CLOSED');
 }catch{fail('VENDOR_CONNECTION')}
 return {result,chunk(samples){if(closed||ended)return;const pcm=new ArrayBuffer(samples.length*2),v=new DataView(pcm);for(let i=0;i<samples.length;i++)v.setInt16(i*2,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);bytes+=pcm.byteLength;if(bytes>256000){fail('AUDIO_LIMIT');return}queue.push(pcm);flush()},end(){if(!ended){ended=true;flush()}},cancel(){fail('CANCELLED')}};
}
export function recordCloudPcm(options){
 const stream=createSocketCapture(options.cloudKey);
 const capture=base.recordCloudPcm({...options,onChunk:stream.chunk});
 const result=capture.result.then(pcm=>{if(!pcm){stream.cancel();return null}if(pcm.samples.every(x=>x===0)){stream.cancel();return pcm}sessions.set(pcm,stream);stream.end();return pcm});
 return {...capture,result,cancel:()=>{stream.cancel();capture.cancel()}};
}
export async function cloudPilotTranscript(pcm,key,signal){
 const stream=sessions.get(pcm);if(!stream)throw Error('NO_STREAM');
 const abort=()=>stream.cancel();if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 try{return await stream.result}finally{signal?.removeEventListener('abort',abort);sessions.delete(pcm)}
}
