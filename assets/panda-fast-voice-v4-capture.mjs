// Experimental local streaming ASR. Raw PCM is retained separately for pitch.
import {localTranscript} from './panda-ai-beginner-speech-dec11-headset.mjs?v=1';
let worker=null,preparing=null,warm=false,active=null,serial=0;
const phase=value=>{document.documentElement.dataset.fastVoice=value};
function destroyEngine(){const w=worker;worker=null;warm=false;preparing=null;w?.terminate();phase('error');}
export function prepareFastVoice(){
 if(warm&&worker)return Promise.resolve(true);
 if(preparing)return preparing;
 phase('warming');
 const task=new Promise(resolve=>{
  let w, timer,settled=false;
  const done=ok=>{if(settled)return;settled=true;clearTimeout(timer);if(!ok&&worker===w)destroyEngine();resolve(ok)};
  try{
   w=new Worker(new URL('../panda-tone-lab-v35/assets/panda-fast-voice-v3-worker.js',import.meta.url));worker=w;
   timer=setTimeout(()=>done(false),120000);
   w.onmessage=({data:d})=>{
    if(w!==worker)return;
    if(d.type==='ready'){warm=true;phase('ready');done(true);return}
    if(d.type==='fatal'){if(active)active.fail();if(settled)destroyEngine();else done(false);return}
    if(active&&d.id===active.id)active.message(d);
   };
   w.onerror=()=>{if(active)active.fail();if(settled)destroyEngine();else done(false)};
  }catch{done(false)}
 });
 preparing=task;task.then(ok=>{if(!ok&&preparing===task)preparing=null});return task;
}
const worklet="class Capture extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(5120);this.n=0;this.done=false;this.port.onmessage=e=>{if(e.data==='flush'&&!this.done){this.done=true;this.emit();this.port.postMessage({done:true})}}}emit(){if(!this.n)return;const samples=this.b.slice(0,this.n);this.n=0;this.port.postMessage({samples},[samples.buffer])}process(inputs){if(this.done)return true;const a=inputs[0]?.[0];if(a)for(const x of a){this.b[this.n++]=x;if(this.n===this.b.length)this.emit()}return true}}registerProcessor('panda-stream-pcm',Capture)";
export function recordFastVoice({autoStop=true,micLease=null}={}){
 let readyResolve,resultResolve;
 const ready=new Promise(r=>readyResolve=r),result=new Promise(r=>resultResolve=r);
 if(active){readyResolve(false);resultResolve(null);return {ready,result,stop(){},cancel(){}}}
 const s={id:++serial,phase:'opening',parts:[],pre:[],pending:[],chunks:0,voice:false,silent:0,asrStarted:false};
 active=s;
 function cleanup(){clearTimeout(s.timer);clearTimeout(s.flushTimer);clearTimeout(s.resultTimer);clearTimeout(s.openTimer);try{s.node?.disconnect();s.source?.disconnect();s.mute?.disconnect()}catch{}if(!micLease)s.stream?.getTracks().forEach(t=>t.stop());s.context?.close().catch(()=>{});}
 function finish(value){if(active!==s)return;active=null;cleanup();readyResolve(false);resultResolve(value);}
 function fail(){if(active!==s)return;worker?.postMessage({type:'cancel',id:s.id});micLease?.release();finish(null);}
 s.fail=fail;
 function sendFrames(frames){
  const size=frames.reduce((n,x)=>n+x.length,0);if(!size)return;
  const pcm=new Float32Array(size);let at=0;for(const f of frames){pcm.set(f,at);at+=f.length}
  for(let i=0;i<size;i+=5120){const chunk=pcm.slice(i,i+5120);worker.postMessage({type:'chunk',id:s.id,samples:chunk},[chunk.buffer]);}
 }
 function feed(a){
  const out=[];
  for(let i=0;i<a.length;i+=320){
   const frame=a.slice(i,i+320);let sum=0;for(const x of frame)sum+=x*x;
   const voiced=Math.sqrt(sum/frame.length)>=.0012;
   if(!s.asrStarted){s.pre.push(frame);let count=s.pre.reduce((n,x)=>n+x.length,0);while(s.pre.length>1&&count-s.pre[0].length>=4160)count-=s.pre.shift().length;
    if(voiced){s.asrStarted=true;out.push(...s.pre);s.pre=[];}
   }else if(voiced){out.push(...s.pending,frame);s.pending=[];}else s.pending.push(frame);
  }
  sendFrames(out);
 }
 function stop(){if(active!==s||s.phase!=='listening')return;s.phase='flushing';clearTimeout(s.timer);s.node.port.postMessage('flush');s.flushTimer=setTimeout(fail,1200);}
 function end(){
  if(active!==s||s.phase!=='flushing')return;
  cleanup();s.phase='recognition';s.ended=performance.now();
  if(!s.asrStarted){fail();return}
  let remain=4000;const out=[];
  for(const f of s.pending){if(remain<=0)break;const n=Math.min(remain,f.length);out.push(f.subarray(0,n));remain-=n}
  sendFrames(out);s.pending=[];s.pre=[];
  worker.postMessage({type:'end',id:s.id});s.resultTimer=setTimeout(fail,12000);
 }
 s.message=d=>{
  if(d.type==='error'){fail();return}
  if(d.type!=='result'||s.phase!=='recognition')return;
  const size=s.parts.reduce((n,a)=>n+a.length,0),samples=new Float32Array(size);let at=0;
  for(const a of s.parts){samples.set(a,at);at+=a.length}
  const text=localTranscript(d.text);
  finish({text,recording:{samples,sampleRate:16000,duration:size/16000},stats:{chunks:s.chunks,recognitionMs:Math.round(performance.now()-s.ended),durationMs:Math.round(size/16)}});
 };
 (async()=>{
  try{
   const model=await Promise.race([prepareFastVoice(),new Promise(r=>{s.openTimer=setTimeout(()=>r(false),8000)})]);clearTimeout(s.openTimer);
   if(active!==s)return;if(!model){fail();return}
   const request=micLease?micLease.acquire():navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:false,autoGainControl:true}});
   request.then(stream=>{if(active!==s&&!micLease)stream.getTracks().forEach(t=>t.stop())}).catch(()=>{});
   const stream=await Promise.race([request,new Promise((_,r)=>{s.openTimer=setTimeout(()=>r(Error('microphone-timeout')),6500)})]);clearTimeout(s.openTimer);
   if(active!==s){if(!micLease)stream.getTracks().forEach(t=>t.stop());return}
   s.stream=stream;s.context=new AudioContext({sampleRate:16000});if(s.context.sampleRate!==16000)throw Error('sample-rate');
   const url=URL.createObjectURL(new Blob([worklet],{type:'text/javascript'}));try{await s.context.audioWorklet.addModule(url)}finally{URL.revokeObjectURL(url)}
   if(active!==s)return;
   s.source=s.context.createMediaStreamSource(stream);s.node=new AudioWorkletNode(s.context,'panda-stream-pcm');s.mute=s.context.createGain();s.mute.gain.value=0;
   s.node.port.onmessage=({data:d})=>{
    if(active!==s)return;try{
     if(d.done){end();return}
     if(!['listening','flushing'].includes(s.phase)||!d.samples?.length)return;
     const a=d.samples;s.parts.push(a);s.chunks++;feed(a);
     let sum=0;for(const x of a)sum+=x*x;const rms=Math.sqrt(sum/a.length);
     if(rms>=.004){s.voice=true;s.silent=0}else if(s.voice)s.silent+=a.length;
     if(autoStop&&s.voice&&s.silent>=17600)stop();
    }catch{fail()}
   };
   worker.postMessage({type:'start',id:s.id,rate:16000});
   s.phase='listening';s.source.connect(s.node);s.node.connect(s.mute);s.mute.connect(s.context.destination);await s.context.resume();
   if(active!==s)return;readyResolve(true);if(s.phase==='listening')s.timer=setTimeout(stop,9000);
  }catch{fail()}
 })();
 return Object.freeze({ready,result,stop,cancel:fail});
}
