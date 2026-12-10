// Temporary mono PCM, shared microphone and sample clock. No upload or persistence.
const metadata=new WeakMap();
export const callPCMData=blob=>metadata.get(blob)||null;
export const callPCMConstraints={channelCount:1,echoCancellation:true,noiseSuppression:false,autoGainControl:false};
export function pcmWave(samples,sampleRate){
 if(!(samples instanceof Float32Array)||!Number.isInteger(sampleRate)||sampleRate<8000||sampleRate>192000||samples.length>sampleRate*18)throw Error('invalid-pcm');
 const bytes=new ArrayBuffer(44+samples.length*2),v=new DataView(bytes);
 const tag=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i))};
 tag(0,'RIFF');v.setUint32(4,bytes.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sampleRate,true);v.setUint32(28,sampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,samples.length*2,true);
 for(let i=0;i<samples.length;i++){const x=Math.max(-1,Math.min(1,Number.isFinite(samples[i])?samples[i]:0));v.setInt16(44+i*2,Math.round(x*(x<0?32768:32767)),true);}
 const blob=new Blob([bytes],{type:'audio/wav'});metadata.set(blob,{samples,sampleRate});return blob;
}
export async function openCallPCM(stream){
 const C=globalThis.AudioContext||globalThis.webkitAudioContext;
 if(!C||!globalThis.AudioWorkletNode)throw Error('worklet-unavailable');
 const ctx=new C();let input,node,sink,closed=false,stopping=false,timer=0,finish=null,parts=[],total=0,failed=false;
 const cleanup=()=>{if(closed)return;closed=true;clearTimeout(timer);try{input?.disconnect();node?.disconnect();sink?.disconnect();node?.port.close()}catch{};try{ctx.close().catch(()=>{})}catch{};parts=[];};
 const fail=()=>{failed=true;const resolve=finish;cleanup();resolve?.(null);};
 const settings=stream.getAudioTracks()[0]?.getSettings?.()||{};
 try{
  if(!ctx.audioWorklet)throw Error('worklet-unavailable');
  let startup=0;try{await Promise.race([Promise.all([ctx.audioWorklet.addModule(new URL('./panda-call-pcm-processor-v1.js',import.meta.url).href),ctx.resume()]),new Promise((_,reject)=>{startup=setTimeout(()=>reject(Error('worklet-timeout')),1800)})]);}finally{clearTimeout(startup);}
  if(ctx.state!=='running'||!stream.active)throw Error('worklet-not-running');
  input=ctx.createMediaStreamSource(stream);node=new AudioWorkletNode(ctx,'panda-call-pcm-v1',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:1,channelCountMode:'explicit'});
  sink=ctx.createGain();sink.gain.value=0;node.connect(sink);sink.connect(ctx.destination);
  node.port.onmessage=({data})=>{
   if(closed)return;
   if(data?.type==='pcm'&&data.samples instanceof Float32Array){if(total+data.samples.length>ctx.sampleRate*18){fail();return;}parts.push(data.samples);total+=data.samples.length;}
   else if(data?.type==='end'&&stopping){
    const resolve=finish;let blob=null;
    try{if(total===data.total&&total){const samples=new Float32Array(total);let offset=0;for(const part of parts){samples.set(part,offset);offset+=part.length;}blob=pcmWave(samples,ctx.sampleRate);metadata.get(blob).settings={sampleRate:settings.sampleRate,channelCount:settings.channelCount,echoCancellation:settings.echoCancellation,noiseSuppression:settings.noiseSuppression,autoGainControl:settings.autoGainControl};}}catch{}
    cleanup();resolve?.(blob);
   }
  };
  node.onprocessorerror=fail;input.connect(node);
  return Object.freeze({stop(){if(closed||failed||stopping)return Promise.resolve(null);stopping=true;return new Promise(resolve=>{finish=resolve;timer=setTimeout(fail,1000);try{node.port.postMessage('stop')}catch{fail()}});},cancel:fail});
 }catch(e){cleanup();throw e;}
}
