// ASR-only preparation. The tone analyzer retains the original PCM.
export function prepareAsrSpeech(samples,rate){
 if(!(samples instanceof Float32Array)||!Number.isFinite(rate)||rate<8000||rate>48000||samples.length<rate*.18||samples.length>rate*18)return null;
 const hop=Math.max(1,Math.round(rate*.02)),frames=[];
 let peak=0;
 for(let i=0;i<samples.length;i+=hop){
  let sum=0,n=Math.min(hop,samples.length-i);
  for(let j=i;j<i+n;j++){const x=samples[j];if(!Number.isFinite(x))return null;sum+=x*x;peak=Math.max(peak,Math.abs(x));}
  frames.push(Math.sqrt(sum/n));
 }
 if(peak<.0006)return null;
 const sorted=[...frames].sort((a,b)=>a-b),noise=sorted[Math.floor(sorted.length*.2)]||0;
 const loud=sorted[Math.floor(sorted.length*.9)]||0;
 // Conservative energy gate; not a speech/noise classifier.
 const threshold=Math.max(.00012,Math.min(loud*.2,noise*3),Math.max(...frames)*.035);
 let first=-1,last=-1;
 for(let i=0;i<frames.length-1;i++)if(frames[i]>=threshold&&frames[i+1]>=threshold){if(first<0)first=i;last=i+1;}
 if(first<0||last-first<3)return null;
 // Keep consonants and final particles; do not cut internal pauses.
 const start=Math.max(0,first*hop-Math.round(rate*.24));
 const end=Math.min(samples.length,(last+1)*hop+Math.round(rate*.25));
 const clip=samples.slice(start,end);
 if(clip.length<rate*.18)return null;
 return clip;
}
