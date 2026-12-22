export function createLocalCapture(context,Worklet,maxSeconds=4){
 let node,source,sink,closed=false,blocks=[],size=0;
 // Resume while the record-button gesture is still active.
 void Promise.resolve(context.resume()).catch(()=>{});
 const close=()=>{
  if(closed)return;
  closed=true;
  if(node){node.port.onmessage=null;node.port.close();}
  for(const n of [source,node,sink]){try{n?.disconnect();}catch{}}
  void context.close().catch(()=>{});
  blocks=[];size=0;
 };
 async function bind(stream){
  try{
   if(!context.audioWorklet||!Worklet){close();return false;}
   await context.audioWorklet.addModule(new URL('./panda-grammar-16-pcm-worklet.js',import.meta.url).href);
   if(closed)return false;
   node=new Worklet(context,'panda-grammar-local-mic');
   node.port.onmessage=({data})=>{
    if(closed||!(data instanceof Float32Array)||size+data.length>context.sampleRate*maxSeconds)return;
    blocks.push(data);size+=data.length;
   };
   source=context.createMediaStreamSource(stream);
   sink=context.createGain();sink.gain.value=0;
   source.connect(node);node.connect(sink);sink.connect(context.destination);
   return true;
  }catch{close();return false;}
 }
 function take(){
  let out=null;
  if(size>=context.sampleRate*.065){
   const samples=new Float32Array(size);
   let i=0;for(const block of blocks){samples.set(block,i);i+=block.length;}
   out={sampleRate:context.sampleRate,getChannelData:()=>samples};
  }
  close();return out;
 }
 return {bind,take,close};
}
export function audioWav(audio){
 const x=audio.getChannelData(0), bytes=new ArrayBuffer(44+x.length*2), v=new DataView(bytes);
 const four=(offset,tag)=>{for(let i=0;i<tag.length;i++)v.setUint8(offset+i,tag.charCodeAt(i));};
 four(0,'RIFF');v.setUint32(4,36+x.length*2,true);four(8,'WAVE');four(12,'fmt ');
 v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
 v.setUint32(24,audio.sampleRate,true);v.setUint32(28,audio.sampleRate*2,true);
 v.setUint16(32,2,true);v.setUint16(34,16,true);four(36,'data');v.setUint32(40,x.length*2,true);
 for(let i=0;i<x.length;i++)v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,x[i]))*32767),true);
 return new Blob([bytes],{type:'audio/wav'});
}
export function peakDb(audio){
 let peak=0;for(const sample of audio.getChannelData(0))peak=Math.max(peak,Math.abs(sample));
 return Math.round(20*Math.log10(Math.max(peak,1e-8)));
}
