// Local-only diagnostic and one bounded retry for empty Sherpa transcripts.
// Never substitute expected words; never modify the original pitch samples.
export function describeRecordedSignal(samples,rate,duration=samples.length/rate){
 let peak=0,sum=0;
 for(const x of samples){if(!Number.isFinite(x))return null;peak=Math.max(peak,Math.abs(x));sum+=x*x;}
 return {duration:Math.round(duration*10)/10,peakDb:Math.round(20*Math.log10(Math.max(peak,1e-8))),rmsDb:Math.round(10*Math.log10(Math.max(sum/Math.max(1,samples.length),1e-16)))};
}
export function quietRetryInput(raw,trimmed,rate){
 if(!Number.isFinite(rate)||rate<8000||rate>48000||raw.length>18*rate)return null;
 const n=Math.round(rate*.02),frames=[];
 let peak=0;
 for(let i=0;i<trimmed.length;i+=n){let e=0;const end=Math.min(i+n,trimmed.length);for(let j=i;j<end;j++){const x=trimmed[j];if(!Number.isFinite(x))return null;peak=Math.max(peak,Math.abs(x));e+=x*x;}frames.push(Math.sqrt(e/(end-i)));}
 const maxRms=Math.max(0,...frames);
 const voiced=frames.filter(x=>x>=Math.max(.0015,maxRms*.12)).length;
 // Avoid retries on silence, tiny isolated clicks or stationary low-level hiss.
 if(peak<.004||maxRms<.002||voiced<8)return null;
 const gain=peak<.09?Math.min(8,.12/peak):1;
 const restored=raw.length-trimmed.length>=rate*.2;
 if(gain===1&&!restored)return null;
 const input=restored?raw:trimmed;
 let fullPeak=0;for(const x of input){if(!Number.isFinite(x))return null;fullPeak=Math.max(fullPeak,Math.abs(x));}
 const safeGain=Math.min(gain,.95/Math.max(fullPeak,.000001));
 return {samples:Float32Array.from(input,x=>x*safeGain),gain:safeGain,restored};
}
