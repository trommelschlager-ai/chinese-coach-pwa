export function callYinPitch(buffer){
 const rate=buffer.sampleRate,source=buffer.getChannelData(0);
 if(!Number.isFinite(rate)||rate<8000||rate>192000||!source?.length||source.length/rate>18)return [];
 const factor=Math.max(1,Math.round(rate/12000)),r=rate/factor,n=Math.floor(source.length/factor),x=new Float32Array(n);
 for(let i=0;i<n;i++){let sum=0;for(let k=0;k<factor;k++)sum+=source[i*factor+k];x[i]=sum/factor;}
 const min=Math.floor(r/550),max=Math.ceil(r/65),w=Math.round(.027*r),size=w+max+1,hop=Math.round(.01*r);
 if(n<size)return [];
 const d=new Float64Array(max+2),points=[];let peak=0;
 for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(x[i]));
 if(peak<.001)return [];
 for(let offset=0;offset+size<=n;offset+=hop){
  let sum=0,ss=0;for(let i=0;i<size;i++){const v=x[offset+i];sum+=v;ss+=v*v}
  const rms=Math.sqrt(Math.max(0,ss/size-(sum/size)**2));
  if(rms<Math.max(.0008,peak*.025))continue;
  let cumulative=0;d[0]=1;
  for(let lag=1;lag<=max+1;lag++){let value=0;for(let j=0;j<w;j++){const delta=x[offset+j]-x[offset+j+lag];value+=delta*delta}cumulative+=value;d[lag]=cumulative>1e-12?value*lag/cumulative:1;}
  let lag=0;
  for(let k=min;k<=max;k++){if(d[k]<.17&&d[k]<=d[k-1]&&d[k]<=d[k+1]){lag=k;break}}
  if(!lag)continue;
  const denom=d[lag-1]-2*d[lag]+d[lag+1],delta=Math.abs(denom)>1e-9?Math.max(-.5,Math.min(.5,.5*(d[lag-1]-d[lag+1])/denom)):0;
  const hz=r/(lag+delta),t=(offset+size/2)/r;
  if(hz<65||hz>550)continue;
  const previous=points.at(-1);
  points.push({t,hz,confidence:1-d[lag],break:!previous||t-previous.t>.025||Math.abs(12*Math.log2(hz/previous.hz))>6});
 }
 return points;
}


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
  const raw = callYinPitch({sampleRate:rate,getChannelData:()=>input})
    .filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.hz)&&p.hz>=65&&p.hz<=550);
  if (!strength(raw)) return {reason:'unclear'};
  const base = median(raw.map(p=>p.hz));
  const tracks = points => {
    const start=points[0].t, length=points.at(-1).t-start;
    return points.map((p,i)=>[(p.t-start)/length,12*Math.log2(p.hz/base),
      i===0||p.break===true||p.t-points[i-1].t>.025]);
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
