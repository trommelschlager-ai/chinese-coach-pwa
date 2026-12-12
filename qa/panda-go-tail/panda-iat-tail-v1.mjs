// Crop only a demonstrably quiet trailing run for the ASR upload.
// Keep the original PCM for the on-device tone graph and local fallback.
export function asrUploadSamples(samples, rate=16000) {
 if (rate!==16000 || !(samples instanceof Float32Array) || samples.length<12800) return samples;
 const frame=160, maxTail=rate*1.2, keep=rate*.32;
 let tail=0;
 for(let end=samples.length; end>=frame && tail+frame<=maxTail; end-=frame) {
  let sum=0, peak=0;
  for(let i=end-frame;i<end;i++){const x=samples[i];if(!Number.isFinite(x))return samples;sum+=x*x;peak=Math.max(peak,Math.abs(x));}
  // More conservative than the recorder's voice gate; keep quiet consonants.
  if(Math.sqrt(sum/frame)>.0008 || peak>.003)break;
  tail+=frame;
 }
 const cut=tail-keep;
 if(cut<rate*.24 || samples.length-cut<rate*.48)return samples;
 // Never crop an entirely quiet recording or clip an incomplete detector run.
 let voiced=false;
 for(let i=0;i<samples.length-tail;i++){if(Math.abs(samples[i])>.006){voiced=true;break;}}
 return voiced?samples.subarray(0,samples.length-cut):samples;
}
