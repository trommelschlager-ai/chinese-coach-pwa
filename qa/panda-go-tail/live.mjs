import {asrUploadSamples as oldTrim} from './panda-iat-tail-v1.mjs';
import {asrUploadSamples as trim} from './panda-iat-silence-v2.mjs';
// Benchmarks only existing lesson clips, never learner recordings.
import http2 from 'node:http2';
import {execFileSync} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
const base='https://panda-chat-iat-stream-pilot.anton-tuchinn.workers.dev';
const auth=process.env.OWNER_ACCESS_CODE;
if(!auth||auth.length<32)throw Error('Missing owner configuration');
const fixtures=[["你好","assets/panda-live-voice-v2/hello.mp3"]];
const exact=(s,t)=>String(s||'').normalize('NFKC').replace(/[\p{P}\s]/gu,'')===t;
const client=http2.connect(base);
client.on('error',()=>{});
async function measure(path, pcm, paced){
 let status, endAt, timer;
 const req=client.request({':path':path,':method':'POST',authorization:'Bearer '+auth,'content-type':'application/octet-stream','x-panda-consent':'yes',origin:'https://trommelschlager-ai.github.io'});
 const result=new Promise((resolve,reject)=>{
  const buf=[];
  req.on('response',h=>{status=h[':status']});
  req.on('data',x=>buf.push(x));
  req.on('error',reject);
  req.on('end',()=>{
   if(status!==200||!endAt)return reject(Error('Recognition HTTP '+status));
   try{resolve({text:JSON.parse(Buffer.concat(buf).toString()).text,ms:Math.round(performance.now()-endAt)});}catch(e){reject(e);}
  });
  timer=setTimeout(()=>{req.close();reject(Error('Timed out'));},20000);
 });
 result.catch(()=>{});
 try{
  if(paced){
   const start=performance.now();
   for(let i=0,frame=0;i<pcm.length&&!req.destroyed&&!req.closed;i+=1280,frame++){
    const due=start+frame*40-performance.now();if(due>0)await sleep(due);
    if(req.destroyed||req.closed)break;
    req.write(pcm.subarray(i,i+1280));
   }
   endAt=performance.now();if(!req.destroyed&&!req.closed)req.end();
  }else{endAt=performance.now();req.end(pcm);}
  return await result;
 }finally{clearTimeout(timer);}
}
try{
 const status=await fetch(base+'/api/status',{headers:{authorization:'Bearer '+auth},signal:AbortSignal.timeout(8000)});
 if(!status.ok)throw Error('Cannot read isolated quota: HTTP '+status.status);
 if((await status.json()).remaining<fixtures.length)throw Error('Not enough requests in isolated test quota');
 const samples=fixtures.map(([expected,fixture],i)=>{
  const audio=execFileSync('ffmpeg',['-nostdin','-loglevel','error','-i',fixture,'-ar','16000','-ac','1','-t','5','-f','s16le','pipe:1']);
  if(audio.length<6400)throw Error('Test clip is too short: '+expected);
  // Mirror variation in leading and trailing pauses without using student audio.
  return [expected,Buffer.concat([Buffer.alloc(38400),audio,Buffer.alloc((i%2===0?1000:650)*32)])];
 });
 for(const [expected,pcm] of samples){
  const float=Float32Array.from({length:pcm.length/2},(_,j)=>pcm.readInt16LE(j*2)/32768);
  const view=trim(float),start=(view.byteOffset-float.byteOffset)/Float32Array.BYTES_PER_ELEMENT;
  const cropped=pcm.subarray(start*2,(start+view.length)*2);
  const result=await measure('/api/transcribe',cropped,false);
  const ok=exact(result.text,expected);
  console.log(JSON.stringify({liveSmoke:ok,expected,trimHeadMs:start/16,bytes:cropped.length,elapsedMs:result.ms}));
  if(!ok)process.exitCode=1;
 }
}finally{client.destroy();}

