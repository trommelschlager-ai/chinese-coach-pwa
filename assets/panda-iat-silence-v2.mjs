import {asrUploadSamples as trimTail} from './panda-iat-tail-v1.mjs?v=1';
// Shorten quiet edges only in the cloud upload. Keep full PCM for tones and
// local fallback. Always keep 200 ms before the first non-quiet window.
export function asrUploadSamples(samples, rate=16000) {
 const tail=trimTail(samples,rate);
 if(rate!==16000||!(tail instanceof Float32Array)||tail.length<12800)return tail;
 const frame=160;
 let head=0;
 for(;head+frame<=Math.min(rate*2.5,tail.length-rate*.48);head+=frame){
  let square=0,peak=0;
  for(let i=head;i<head+frame;i++){
   const x=tail[i];if(!Number.isFinite(x))return samples;
   square+=x*x;peak=Math.max(peak,Math.abs(x));
  }
  if(Math.sqrt(square/frame)>.0008||peak>.003)break;
 }
 const crop=head-rate*.2;
 if(crop<rate*.18)return tail;
 // Quiet/unsupported clips are left to regular recognition and diagnostics.
 if(!tail.subarray(head).some(v=>Math.abs(v)>.006))return tail;
 return tail.subarray(crop);
}
