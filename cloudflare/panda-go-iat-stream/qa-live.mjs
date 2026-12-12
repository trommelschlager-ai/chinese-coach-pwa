// Benchmarks only existing lesson clips, never learner recordings.
import http2 from 'node:http2';
import {execFileSync} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
const base='https://panda-chat-iat-stream-pilot.anton-tuchinn.workers.dev';
const auth=process.env.OWNER_ACCESS_CODE;
if(!auth||auth.length<32)throw Error('Missing owner configuration');
const fixtures=[["你好","../../assets/panda-live-voice-v2/hello.mp3"],["很好","../../assets/panda-live-voice-v2/good.mp3"],["谢谢","../../assets/panda-live-voice-v2/thanks.mp3"],["我是学生","../../assets/owner-clean-v237/044df5ff04779c7b.mp3"],["我是老师","../../assets/panda-lesson2-xiaoxiao-v261/woshilaoshi.mp3"],["你是学生吗","../../assets/panda-voice-clips-v365/p084.mp3"],["不是我是老师","../../assets/panda-voice-clips-v365/p085.mp3"],["我不忙","../../assets/panda-live-voice-bridge-v307/B05.mp3"]];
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
 if((await status.json()).remaining<fixtures.length*2)throw Error('Not enough requests in isolated test quota');
 const samples=fixtures.map(([expected,fixture],i)=>{
  const audio=execFileSync('ffmpeg',['-nostdin','-loglevel','error','-i',fixture,'-ar','16000','-ac','1','-t','5','-f','s16le','pipe:1']);
  if(audio.length<6400)throw Error('Test clip is too short: '+expected);
  // Mirror variation in leading and trailing pauses without using student audio.
  return [expected,Buffer.concat([Buffer.alloc(i%3*4800),audio,Buffer.alloc((i%2===0?1000:650)*32)])];
 });
 const rows=[];
 for(const [i,[expected,pcm]] of samples.entries()){
  let old,trial;
  const buffered=()=>measure('/api/transcribe',pcm,false);
  const streaming=()=>measure('/api/transcribe-stream',pcm,true);
  if(i%2===0){old=await buffered();trial=await streaming();}
  else{trial=await streaming();old=await buffered();}
  const row={expected,buffered:{exact:exact(old.text,expected),ms:old.ms},stream:{exact:exact(trial.text,expected),ms:trial.ms},savedMs:old.ms-trial.ms};
  console.log(JSON.stringify(row));rows.push(row);
 }
 const s=rows.map(row=>row.savedMs).sort((a,b)=>a-b);
 const summary={cases:rows.length,bufferedExact:rows.filter(r=>r.buffered.exact).length,streamExact:rows.filter(r=>r.stream.exact).length,noAccuracyRegression:rows.every(r=>!r.buffered.exact||r.stream.exact),medianSavedMs:(s[3]+s[4])/2,atLeast250MsFaster:s.filter(x=>x>=250).length,worstSavedMs:s[0]};
 summary.gatePassed=summary.noAccuracyRegression&&summary.streamExact>=7&&summary.medianSavedMs>=600&&summary.atLeast250MsFaster>=6&&summary.worstSavedMs>=-500;
 console.log(JSON.stringify({benchmarkSummary:summary}));
}finally{client.destroy();}
