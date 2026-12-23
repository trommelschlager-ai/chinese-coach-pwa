export const median = a => {const s=[...a].sort((x,y)=>x-y);return s.length ? s[Math.floor(s.length/2)] : NaN};
export function pitch(samples,rate,minRms=.005){
 const step=Math.max(1,Math.floor(rate/12000)),sr=rate/step,N=Math.floor(samples.length/step),a=new Float32Array(N);
 let mean=0;for(let i=0;i<N;i++){let v=0;for(let j=0;j<step;j++)v+=samples[i*step+j];a[i]=v/step;mean+=a[i]}mean/=N;
 let e=0;for(let i=0;i<N;i++){a[i]-=mean;e+=a[i]**2}const rms=Math.sqrt(e/N);if(rms<minRms)return {hz:0,rms,confidence:0};
 const lo=Math.max(2,Math.floor(sr/500)),hi=Math.min(Math.floor(sr/65),N>>1),cor=new Float32Array(hi+2),len=N-hi;
 for(let lag=lo;lag<=hi;lag++){let ab=0,aa=0,bb=0;for(let i=0;i<len;i++){const x=a[i],y=a[i+lag];ab+=x*y;aa+=x*x;bb+=y*y}cor[lag]=ab/Math.sqrt(aa*bb+1e-12)}
 let best=0;for(let i=lo+1;i<hi;i++)if(cor[i]>cor[i-1]&&cor[i]>=cor[i+1]&&cor[i]>best)best=cor[i];
 const candidates=[];for(let i=lo+1;i<hi;i++)if(cor[i]>cor[i-1]&&cor[i]>=cor[i+1]&&cor[i]>=.55){const y1=cor[i-1],y2=cor[i],y3=cor[i+1],den=y1-2*y2+y3,d=Math.abs(den)>1e-9?.5*(y1-y3)/den:0;candidates.push({hz:sr/(i+Math.max(-.5,Math.min(.5,d))),confidence:y2});}
 if(best<.72)return {hz:0,rms,confidence:best,candidates};
 let lag=0;for(let i=lo+1;i<hi;i++)if(cor[i]>cor[i-1]&&cor[i]>=cor[i+1]&&cor[i]>=Math.max(.72,best*.91)){lag=i;break}
 if(!lag)return {hz:0,rms,confidence:0,candidates};const y1=cor[lag-1],y2=cor[lag],y3=cor[lag+1],den=y1-2*y2+y3,delta=Math.abs(den)>1e-9?.5*(y1-y3)/den:0;
 return {hz:sr/(lag+Math.max(-.5,Math.min(.5,delta))),rms,confidence:y2,candidates};
}
export function normalize(hz,base){return 12*Math.log2(hz/base)}
export function assess(points) {
 if(points.length<15 || points[points.length-1].t-points[0].t<.42)return {valid:false,gates:[false,false],message:'Мало звучащих участков. Произнеси 你好 чуть медленнее.'};
 const v=points.map(p=>p.st),smooth=v.map((x,i)=>median(v.slice(Math.max(0,i-2),i+3)));
 // Syllable boundary is an estimate; search only the central portion for a pitch reset.
 const n=smooth.length, from=Math.floor(n*.35),to=Math.ceil(n*.65);let split=Math.floor(n*.48),drop=-Infinity;
 for(let i=from;i<to;i++){let d=median(smooth.slice(Math.max(0,i-3),i))-median(smooth.slice(i,i+3));if(d>drop){drop=d;split=i}}
 const left=smooth.slice(0,split),right=smooth.slice(split);
 const first=median(left.slice(0,Math.max(2,Math.ceil(left.length*.25)))),peak=median([...left].sort((a,b)=>b-a).slice(0,Math.max(2,Math.ceil(left.length*.25)))),low=median([...right].sort((a,b)=>a-b).slice(0,Math.max(2,Math.ceil(right.length*.30))));
 const g1=peak-first>=2.0, g2=peak-low>=2.3&&low<=first+1.0;
 return {valid:true,gates:[g1,g2],split,first,peak,low,message:g1&&g2?'Оба участка пройдены!':!g1?'你: начни ниже и подними голос.':'好: опусти голос после подъёма.'};
}
