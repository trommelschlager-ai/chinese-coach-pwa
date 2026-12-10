import {wordPitch} from './panda-pitch-v5-fusion.mjs';

const median = values => {
  const a = [...values].sort((x, y) => x-y);
  return (a[(a.length-1)>>1] + a[a.length>>1])/2;
};
const strength = part => part.length >= 9 && part.at(-1).t-part[0].t >= .075;
export function measure(samples, rate, count) {
  if (!(samples instanceof Float32Array) || !Number.isFinite(rate) || rate < 8000 || rate > 96000 ||
      samples.length / rate < .15 || samples.length / rate > 12) return {reason:'duration'};
  let peak = 0;
  for (const x of samples) {
    if (!Number.isFinite(x)) return {reason:'invalid'};
    peak = Math.max(peak,Math.abs(x));
  }
  if (peak < .003) return {reason:'quiet'};
  const gain=Math.max(1,Math.min(8,.11/peak));
  const input=gain===1?samples:Float32Array.from(samples,x=>x*gain);
  const raw = wordPitch({sampleRate:rate,getChannelData:()=>input})
    .filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.hz)&&p.hz>=65&&p.hz<=550);
  if (!strength(raw)) return {reason:'unclear'};
  const base = median(raw.map(p=>p.hz));
  const tracks = points => {
    const start=points[0].t, length=points.at(-1).t-start;
    return points.map((p,i)=>[(p.t-start)/length,12*Math.log2(p.hz/base),
      i===0||p.break===true||p.t-points[i-1].t>.044]);
  };
  const runs=[];
  let current=[];
  for(const p of raw){
    if(current.length && p.t-current.at(-1).t>.060){runs.push(current);current=[];}
    current.push(p);
  }
  if(current.length)runs.push(current);
  // Gaps are acoustic only: never force the recording into N fake syllables.
  const groups = runs.filter(strength);
  const split = groups.length===count && (count===1 || groups.reduce((n,r)=>n+r.length,0)/raw.length >= .84)
    ? groups.map(tracks):null;
  return {pitch:tracks(raw),parts:split};
}
if(typeof self!=='undefined') self.onmessage=({data})=>{
  try { self.postMessage(measure(data.samples,data.rate,data.count)); }
  catch { self.postMessage({reason:'analysis'}); }
};
