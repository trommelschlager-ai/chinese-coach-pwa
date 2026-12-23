class LanternCapture extends AudioWorkletProcessor {
 constructor(){super();this.size=Math.round(sampleRate*.043);this.hop=Math.round(sampleRate*.012);this.ring=new Float32Array(this.size);this.pos=0;this.total=0;this.since=0;this.pcm=new Float32Array(Math.round(sampleRate*.02));this.used=0}
 process(inputs){
  const input=inputs[0]?.[0];if(!input)return true;
  for(let i=0;i<input.length;i++){
   const v=input[i];this.ring[this.pos]=v;this.pos=(this.pos+1)%this.size;this.total++;this.since++;
   this.pcm[this.used++]=v;
   if(this.used===this.pcm.length){const chunk=this.pcm;this.pcm=new Float32Array(chunk.length);this.used=0;this.port.postMessage({kind:'pcm',chunk,end:this.total/sampleRate},[chunk.buffer])}
   if(this.total>=this.size&&this.since>=this.hop){this.since=0;const frame=new Float32Array(this.size);frame.set(this.ring.subarray(this.pos));frame.set(this.ring.subarray(0,this.pos),this.size-this.pos);this.port.postMessage({kind:'pitch',frame,t:(this.total-this.size/2)/sampleRate},[frame.buffer])}
  }
  return true;
 }
}
registerProcessor('lantern-capture-v30',LanternCapture);
