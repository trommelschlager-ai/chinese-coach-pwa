export function createQuietVoiceGate(){
 let floor=.0005,run=0,voice=false,last=0;
 return (rms,now,endSilenceMs)=>{
  const threshold=Math.max(.0012,Math.min(.012,floor*3));
  if(rms>threshold){last=now;if(++run>=2)voice=true;}
  else{run=0;floor=.95*floor+.05*Math.min(rms,.004);}
  return voice&&now-last>endSilenceMs;
 };
}

export const worklet=`class PandaPcm extends AudioWorkletProcessor {
 constructor(){super();this.buf=new Float32Array(2048);this.used=0;this.done=false;this.port.onmessage=e=>{if(e.data!=='flush'||this.done)return;this.done=true;if(this.used){const tail=this.buf.slice(0,this.used);this.port.postMessage(tail,[tail.buffer]);this.used=0;}this.port.postMessage({done:true});};}
 process(inputs){if(this.done)return true;const x=inputs[0]?.[0];if(x){let i=0;while(i<x.length){
  const n=Math.min(this.buf.length-this.used,x.length-i); this.buf.set(x.subarray(i,i+n),this.used);i+=n;this.used+=n;
  if(this.used===this.buf.length){this.port.postMessage(this.buf,[this.buf.buffer]);this.buf=new Float32Array(2048);this.used=0;}
 }}return true;}
}registerProcessor('panda-iflytek-pcm',PandaPcm);`;
export function recordCloudPcm({autoStop=true,endSilenceMs=2600,micLease=null,onChunk=null}={}){
 let stream,ctx,node,input,mute,timer,flushTimer,closed=false,flushing=false,serial=0,parts=[],sampleCount=0,complete;
 const result=new Promise(r=>{complete=r});
 function cleanup(){clearTimeout(timer);clearTimeout(flushTimer);try{node?.disconnect();input?.disconnect();mute?.disconnect();}catch{}if(node)node.port.onmessage=null;ctx?.close().catch(()=>{});if(!micLease)stream?.getTracks().forEach(t=>t.stop());}
 const finish=discard=>{if(closed)return;closed=true;serial++;const chunks=parts,rate=ctx?.sampleRate;parts=[];cleanup();
  if(discard||!rate||sampleCount<.18*rate){complete(null);return;}
  (async()=>{
   const data=new Float32Array(sampleCount);let pos=0;
   for(const block of chunks){data.set(block,pos);pos+=block.length;}
   const n=Math.min(256000,Math.floor(sampleCount*16000/rate));
   if(rate===16000)return {samples:data.slice(0,n),sampleRate:16000,duration:n/16000};
   const c=new OfflineAudioContext(1,n,16000),source=c.createBufferSource(),buf=c.createBuffer(1,sampleCount,rate);
   buf.copyToChannel(data,0);source.buffer=buf;source.connect(c.destination);source.start();
   const out=await c.startRendering();return {samples:Float32Array.from(out.getChannelData(0)),sampleRate:16000,duration:out.duration};
  })().then(complete,()=>complete(null));
 };
 function stop(){if(closed||flushing)return;if(!node){finish(false);return;}flushing=true;clearTimeout(timer);try{node.port.postMessage('flush');flushTimer=setTimeout(()=>finish(false),600);}catch{finish(false);}}
 const ready=(async()=>{
  let deadline=0;
  try{
   const C=window.AudioContext||window.webkitAudioContext;
   if(!C||!window.AudioWorkletNode||!navigator.mediaDevices?.getUserMedia)return false;
   const seq=serial;
   ctx=new C(onChunk?{sampleRate:16000}:undefined);
   if(onChunk&&ctx.sampleRate!==16000)throw Error('unsupported-stream-rate');
   const resume=ctx.resume();
   resume.catch(()=>{});
   const media=micLease?micLease.acquire():navigator.mediaDevices.getUserMedia({audio:{channelCount:{ideal:1},echoCancellation:{ideal:true},autoGainControl:{ideal:true},noiseSuppression:{ideal:false}}});
   media.then(s=>{if(closed&&!micLease)s.getTracks().forEach(t=>t.stop());}).catch(()=>{});
   const u=URL.createObjectURL(new Blob([worklet],{type:'text/javascript'}));
   let setup;
   try{setup=ctx.audioWorklet.addModule(u).finally(()=>URL.revokeObjectURL(u));}catch(e){URL.revokeObjectURL(u);throw e;}
   const pending=Promise.all([media.then(s=>{stream=s;return s;}),setup,resume]);
   await Promise.race([pending,new Promise((_,reject)=>{deadline=setTimeout(()=>reject(Error('microphone-timeout')),6500);})]);
   if(closed||seq!==serial)return false;
   const gate=createQuietVoiceGate();
   node=new AudioWorkletNode(ctx,'panda-iflytek-pcm',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:1,channelCountMode:'explicit'});
   input=ctx.createMediaStreamSource(stream);mute=ctx.createGain();mute.gain.value=0;
   node.port.onmessage=e=>{
    if(closed)return;
    if(e.data?.done===true){if(flushing)finish(false);return;}
    if(!(e.data instanceof Float32Array)||!e.data.length)return;
    parts.push(e.data);sampleCount+=e.data.length;
    if(onChunk)onChunk(e.data);
    let sum=0;for(const x of e.data)sum+=x*x;
    const elapsed=sampleCount/ctx.sampleRate*1000;
    if(!flushing&&(elapsed>=15900||(autoStop&&gate(Math.sqrt(sum/e.data.length),elapsed,Math.max(2600,endSilenceMs)))))stop();
   };
   input.connect(node);node.connect(mute);mute.connect(ctx.destination);
   timer=setTimeout(stop,16000);
   return true;
  }catch{finish(true);return false;}finally{clearTimeout(deadline);}
 })();
 return Object.freeze({ready,result,stop,cancel:()=>finish(true)});
}
