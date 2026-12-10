class PandaCallPCM extends AudioWorkletProcessor {
 constructor(){super();this.pending=new Float32Array(2048);this.used=0;this.done=false;this.total=0;this.port.onmessage=({data})=>{if(data==='stop'&&!this.done){this.done=true;this.flush();this.port.postMessage({type:'end',total:this.total});}};}
 flush(){if(!this.used)return;const samples=this.pending.slice(0,this.used);this.port.postMessage({type:'pcm',samples},[samples.buffer]);this.used=0;}
 process(inputs,outputs){
  for(const channel of outputs[0]||[])channel.fill(0);
  if(this.done)return false;
  const input=inputs[0]?.[0];if(!input)return true;
  for(let i=0;i<input.length&&this.total<sampleRate*18;i++){this.pending[this.used++]=input[i];this.total++;if(this.used===this.pending.length)this.flush();}
  return true;
 }
}
registerProcessor('panda-call-pcm-v1',PandaCallPCM);
