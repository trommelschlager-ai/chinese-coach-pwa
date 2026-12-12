// Benchmarks only two existing lesson clips, never learner recordings.
import http2 from 'node:http2';
import {execFileSync} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
const base='https://panda-chat-iat-stream-pilot.anton-tuchinn.workers.dev';
const auth=process.env.OWNER_ACCESS_CODE;
if(!auth||auth.length<32)throw Error('Missing owner configuration');
const fixtures=[['你好','../../assets/panda-live-voice-v2/hello.mp3'],['我是学生','../../assets/owner-clean-v237/044df5ff04779c7b.mp3']];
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
 let ok=true;
 for(const [expected,fixture] of fixtures){
  const pcm=execFileSync('ffmpeg',['-nostdin','-loglevel','error','-i',fixture,'-ar','16000','-ac','1','-t','5','-f','s16le','pipe:1']);
  if(pcm.length<6400)throw Error('Test clip is too short');
  const old=await measure('/api/transcribe',pcm,false);
  const trial=await measure('/api/transcribe-stream',pcm,true);
  const a=exact(old.text,expected),b=exact(trial.text,expected);
  console.log(JSON.stringify({expected,buffered:{exact:a,ms:old.ms},stream:{exact:b,ms:trial.ms},savedMs:old.ms-trial.ms}));
  ok&&=a&&b&&old.ms>trial.ms;
 }
 if(!ok)throw Error('Accuracy or latency gate did not pass; do not publish');
}finally{client.destroy();}
