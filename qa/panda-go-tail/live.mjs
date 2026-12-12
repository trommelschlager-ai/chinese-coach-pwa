import http2 from 'node:http2';
import {execFileSync} from 'node:child_process';
import {asrUploadSamples} from './panda-iat-silence-v2.mjs';
const base='https://panda-chat-iat-pilot.anton-tuchinn.workers.dev';
const key=process.env.OWNER_ACCESS_CODE;
if(!key||key.length<32)throw Error('Missing approved pilot configuration');
const client=http2.connect(base);client.on('error',()=>{});
function send(path,body=null){
 return new Promise((resolve,reject)=>{
  const start=performance.now();
  const req=client.request({':path':path,':method':body?'POST':'GET',authorization:'Bearer '+key,origin:'https://trommelschlager-ai.github.io',...(body?{'content-type':'application/octet-stream','x-panda-consent':'yes'}:{})});
  const timer=setTimeout(()=>{req.close();reject(Error('timeout'))},11000);let status,headersAt,chunks=[];
  req.on('response',h=>{status=h[':status'];headersAt=performance.now()});
  req.on('data',x=>chunks.push(x));req.on('error',e=>{clearTimeout(timer);reject(e);});
  req.on('end',()=>{clearTimeout(timer);let data={};try{data=JSON.parse(Buffer.concat(chunks));}catch{}resolve({status,data,ms:Math.round(performance.now()-start),headersMs:Math.round(headersAt-start)});});
  req.end(body);
 });
}
try{
 const ready=await send('/api/status');
 if(ready.status!==200||ready.data.remaining<2){console.log(JSON.stringify({blocked:true,http:ready.status,enoughQuota:ready.data.remaining>=2}));process.exitCode=2;}
 else{
  const pcm=execFileSync('ffmpeg',['-nostdin','-loglevel','error','-i','assets/panda-live-voice-v2/hello.mp3','-ar','16000','-ac','1','-f','s16le','pipe:1']);
  const padded=Buffer.concat([Buffer.alloc(24000),pcm,Buffer.alloc(32000)]);
  const floats=Float32Array.from({length:padded.length/2},(_,i)=>padded.readInt16LE(i*2)/32768);
  const view=asrUploadSamples(floats),offset=view.byteOffset/4;
  const payload=padded.subarray(offset*2,(offset+view.length)*2);
  for(let n=1;n<=2;n++){
   const turn=await send('/api/transcribe',payload);
   const exact=String(turn.data.text??'').normalize('NFKC').replace(/[\p{P}\s]/gu,'')==='你好';
   console.log(JSON.stringify({turn:n,ms:turn.ms,headersMs:turn.headersMs,http:turn.status,exact,bytes:payload.length,error:turn.data.error||null}));
   if(turn.status!==200||!exact)process.exitCode=1;
  }
 }
}finally{client.destroy();}
