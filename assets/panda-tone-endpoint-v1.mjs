// Energy-based endpoint for the one-microphone HSK1 experiment.
export function createToneEndpoint({silenceMs=850,minSpeechMs=180,initialThreshold=.004}={}){
 let noise=.001,voiceMs=0,lastVoice=null,firstVoice=null,finished=false,speechPeak=0;
 return (rms,now,dt=50)=>{
  if(finished||!Number.isFinite(rms)||!Number.isFinite(now))return false;
  // A quiet steady background must not keep recording alive after clear speech.
  // Decay the observed peak so subsequent quieter syllables can still be heard.
  speechPeak=Math.max(rms,speechPeak*.985);
  const gate=Math.max(initialThreshold,noise*3.2,Math.min(.018,speechPeak*.12));
  if(rms>=gate){voiceMs+=dt;if(firstVoice===null)firstVoice=now;lastVoice=now}
  else if(firstVoice===null)noise=.96*noise+.04*Math.max(.0001,rms);
  if(voiceMs>=minSpeechMs&&lastVoice!==null&&now-lastVoice>=silenceMs){finished=true;return true}
  return false;
 };
}
// Only remove long quiet margins; retain all intervening gaps and 180ms padding.
// If a voice region cannot be reliably isolated, use the original samples.
export function trimToneMargins(samples,rate){
 const n=Math.max(1,Math.round(rate*.02));let peak=0;const frames=[];
 for(let i=0;i<samples.length;i+=n){let e=0;const end=Math.min(samples.length,i+n);for(let j=i;j<end;j++)e+=samples[j]*samples[j];const rms=Math.sqrt(e/(end-i));frames.push(rms);peak=Math.max(peak,rms)}
 const gate=Math.max(.0015,peak*.055);let start=frames.findIndex(x=>x>=gate),end=frames.findLastIndex(x=>x>=gate);
 if(start<0||end-start<3)return samples;
 const pad=Math.round(.35*rate);return samples.slice(Math.max(0,start*n-pad),Math.min(samples.length,(end+1)*n+pad));
}
