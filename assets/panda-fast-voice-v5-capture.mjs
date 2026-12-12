// V5: accuracy-first direct PCM, one prewarmed recognizer, adaptive gain and trimming.
import {prepareBeginnerReserve,transcribeBeginnerSamples,createQuietVoiceGate} from './panda-ai-beginner-speech-dec11-headset.mjs?v=1';
let preparing=null,warm=false,active=null,serial=0;
const phase=value=>{document.documentElement.dataset.fastVoice=value};
export function prepareFastVoice(){
 if(warm)return Promise.resolve(true);
 if(preparing)return preparing;
 phase('warming');
 preparing=prepareBeginnerReserve().then(()=>{warm=true;phase('ready');return true},()=>{phase('error');return false}).finally(()=>{preparing=null});
 return preparing;
}
const worklet="class Capture extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(5120);this.n=0;this.done=false;this.port.onmessage=e=>{if(e.data==='flush'&&!this.done){this.done=true;this.emit();this.port.postMessage({done:true})}}}emit(){if(!this.n)return;const samples=this.b.slice(0,this.n);this.n=0;this.port.postMessage({samples},[samples.buffer])}process(inputs){if(this.done)return true;const a=inputs[0]?.[0];if(a)for(const x of a){this.b[this.n++]=x;if(this.n===this.b.length)this.emit()}return true}}registerProcessor('panda-stream-pcm',Capture)";
export function recordFastVoice({autoStop=true,micLease=null}={}){
 let readyResolve,resultResolve;
 const ready=new Promise(r=>readyResolve=r),result=new Promise(r=>resultResolve=r);
 if(active){readyResolve(false);resultResolve(null);return {ready,result,stop(){},cancel(){}}}
 const s={id:++serial,phase:'opening',parts:[],chunks:0,gate:createQuietVoiceGate()};
 active=s;
 function cleanup(){clearTimeout(s.timer);clearTimeout(s.flushTimer);clearTimeout(s.resultTimer);clearTimeout(s.openTimer);try{s.node?.disconnect();s.source?.disconnect();s.mute?.disconnect()}catch{}if(!micLease)s.stream?.getTracks().forEach(t=>t.stop());s.context?.close().catch(()=>{});}
 function finish(value){if(active!==s)return;active=null;cleanup();readyResolve(false);resultResolve(value);}
 function fail(){if(active!==s)return;micLease?.release();finish(null);}
 s.fail=fail;
 function stop(){if(active!==s||s.phase!=='listening')return;s.phase='flushing';clearTimeout(s.timer);s.node.port.postMessage('flush');s.flushTimer=setTimeout(fail,1200);}
 async function end(){
  if(active!==s||s.phase!=='flushing')return;
  cleanup();s.phase='recognition';s.ended=performance.now();
  const size=s.parts.reduce((n,a)=>n+a.length,0),samples=new Float32Array(size);let at=0;
  for(const a of s.parts){samples.set(a,at);at+=a.length}
  const recording={samples,sampleRate:16000,duration:size/16000};
  s.resultTimer=setTimeout(fail,12000);
  try{
   const text=await transcribeBeginnerSamples(recording);
   if(active!==s)return;
   finish({text,recording,stats:{chunks:s.chunks,recognitionMs:Math.round(performance.now()-s.ended),durationMs:Math.round(size/16),method:'adaptive-pcm'}});
  }catch{fail()}
 }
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
     const a=d.samples;s.parts.push(a);s.chunks++;
     for(let i=0;i<a.length;i+=320){
     const frame=a.subarray(i,i+320);let sum=0;for(const x of frame)sum+=x*x;
     const rms=Math.sqrt(sum/frame.length);
     s.audioMs=(s.audioMs||0)+frame.length/16;
     if(autoStop&&s.gate(rms,s.audioMs,1100)){stop();break}
    }
    }catch{fail()}
   };
   s.phase='listening';s.source.connect(s.node);s.node.connect(s.mute);s.mute.connect(s.context.destination);await s.context.resume();
   if(active!==s)return;readyResolve(true);if(s.phase==='listening')s.timer=setTimeout(stop,9000);
  }catch{fail()}
 })();
 return Object.freeze({ready,result,stop,cancel:fail});
}
