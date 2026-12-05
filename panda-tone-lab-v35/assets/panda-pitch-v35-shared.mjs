// V35 research: share only identical preprocessing/correlation computations.
// The two candidate policies, Hann analysis, track selection and fusion stay unchanged.
import {hannPitch} from './panda-pitch-v5-hann.mjs';
const median=a=>{const s=[...a].sort((x,y)=>x-y);return (s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2;};

function rawBoth(input,rate){
 const factor=Math.max(1,Math.round(rate/12000)),n=Math.floor(input.length/factor),sr=rate/factor;
 if(n<240)return [null,null];
 const v=new Float64Array(n);let mean=0;
 for(let i=0;i<n;i++){let sum=0;for(let j=0;j<factor;j++)sum+=input[i*factor+j];v[i]=sum/factor;mean+=v[i];}mean/=n;
 const power=new Float64Array(n+1);for(let i=0;i<n;i++){v[i]-=mean;power[i+1]=power[i]+v[i]*v[i];}
 if(power[n]/n<.000015)return [null,null];
 const lo=Math.max(2,Math.floor(sr/550)),hi=Math.min(Math.ceil(sr/65),Math.floor(n/2));
 const corr=new Float64Array(hi+1);
 for(let lag=lo;lag<=hi;lag++){let sum=0;for(let j=0;j<n-lag;j++)sum+=v[j]*v[j+lag];const den=Math.sqrt(power[n-lag]*(power[n]-power[lag]));corr[lag]=den?sum/den:0;}
 const peaks=[];for(let k=lo+1;k<hi;k++)if(corr[k]>=corr[k-1]&&corr[k]>=corr[k+1]&&corr[k]>=.65)peaks.push(k);
 if(!peaks.length)return [null,null];
 const best=Math.max(...peaks.map(k=>corr[k]));
 const refine=k=>{const d=corr[k-1]-2*corr[k]+corr[k+1],offset=Math.abs(d)>1e-8?Math.max(-.5,Math.min(.5,.5*(corr[k-1]-corr[k+1])/d)):0;return {hz:sr/(k+offset),clarity:corr[k]};};
 const k=peaks.find(k=>corr[k]>=Math.max(.67,best*.89));
 const a=k===undefined?null:refine(k);
 const b=[];for(const k of peaks){if(corr[k]<Math.max(.70,best-.10))continue;const p=refine(k);if(p.hz>=65&&p.hz<=550)b.push(p);}
 return [a,b];
}
function lowpass(input,rate,cutoff){
 let out=Float64Array.from(input);const w=2*Math.PI*cutoff/rate,alpha=Math.sin(w)/(2*Math.SQRT1_2),a0=1+alpha;
 const b0=(1-Math.cos(w))/2/a0,b1=2*b0,b2=b0,a1=-2*Math.cos(w)/a0,a2=(1-alpha)/a0;
 for(let pass=0;pass<4;pass++){let x1=out[0],x2=x1,y1=x1,y2=x1;for(let i=0;i<out.length;i++){let x=out[i],y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;out[i]=y;x2=x1;x1=x;y2=y1;y1=y;}out.reverse();}return out;
}
const distance=(a,b)=>Math.abs(12*Math.log2(a/b));
function harmonicCandidates(all){
 all=all.filter(p=>p&&Number.isFinite(p.hz)&&p.hz>=65&&p.hz<=550);
 const groups=[];for(const p of all){let g=groups.find(g=>distance(g[0].hz,p.hz)<=1.4);if(!g)groups.push(g=[]);g.push(p);}
 return groups.map(g=>({hz:median(g.map(p=>p.hz)),score:g.reduce((s,p)=>s+p.clarity,0),n:g.length}));
}
function strictCandidates(all){
 const groups=[];all.forEach((list,band)=>{for(const p of list||[]){let g=groups.find(g=>distance(g[0].hz,p.hz)<=1.2);if(!g)groups.push(g=[]);if(!g.some(q=>q.band===band))g.push({...p,band});}});
 return groups.filter(g=>g.some(p=>p.band===0)&&g.length>=2).map(g=>({hz:median(g.map(p=>p.hz)),score:g.reduce((s,p)=>s+p.clarity,0)/all.length,n:g.length,raw:g.find(p=>p.band===0).clarity}));
}
function pick(all){
 const cs=strictCandidates(all).sort((a,b)=>b.score-a.score);if(!cs.length)return null;
 const a=cs[0]; const rival=cs.find(b=>distance(a.hz,b.hz)>6&&b.score>=a.score-.16&&b.raw>=a.raw-.055);
 if(rival)return null;
 return a;
}
function chooseTrack(rows){
 const result=[];let run=[];
 const finish=()=>{if(!run.length)return;let last=run[0].p.map(p=>({p,cost:-p.score,prev:-1})),layers=[last];
 for(let i=1;i<run.length;i++){const layer=run[i].p.map(p=>{let best=Infinity,prev=-1;last.forEach((q,j)=>{const d=distance(p.hz,q.p.hz),cost=q.cost+Math.min(5,d*.45)-p.score;if(cost<best){best=cost;prev=j;}});return {p,cost:best,prev};});layers.push(layer);last=layer;}
 let j=last.reduce((a,b,i)=>b.cost<last[a].cost?i:a,0);const path=[];for(let i=run.length-1;i>=0;i--){const a=layers[i][j];path.push({t:run[i].t,hz:a.p.hz});j=a.prev;}result.push(...path.reverse());run=[];};
 for(const row of rows){if(run.length&&row.t-run.at(-1).t>.065)finish();if(row.p.length)run.push(row);}finish();return result;
}
function sharedTracks(buffer){
 const rate=buffer.sampleRate,samples=buffer.getChannelData(0),width=Math.round(rate*.05),hop=Math.max(1,Math.round(rate*.01));
 if(!Number.isFinite(rate)||rate<8000||samples.length/rate>12||width<320)return [[],[]];
 const windows=[];for(let i=0;i+width<=samples.length;i+=hop){let e=0;for(let j=i;j<i+width;j+=2)e+=samples[j]**2;windows.push({i,rms:Math.sqrt(e/Math.ceil(width/2))});}
 if(!windows.length)return [[],[]];
 const peak=Math.max(...windows.map(w=>w.rms));if(peak<.0015)return [[],[]];
 const sorted=windows.map(w=>w.rms).sort((a,b)=>a-b),floor=sorted[Math.floor(sorted.length*.15)];
 const gate=Math.max(.001,Math.min(peak*.16,Math.max(floor*2,peak*.035)));
 const gain=Math.max(1,Math.min(12,.08/peak)),harmonicRows=[],strictRows=[],low=lowpass(samples,rate,250),mid=lowpass(samples,rate,300),high=lowpass(samples,rate,400),higher=lowpass(samples,rate,600);

 for(const w of windows){if(w.rms<gate)continue;
  const input=Float32Array.from(samples.subarray(w.i,w.i+width),v=>v*gain);
  const pairs=[rawBoth(input,rate),...[low,mid,high,higher].map(b=>rawBoth(Float32Array.from(b.subarray(w.i,w.i+width),v=>v*gain),rate))];
  const t=(w.i+width/2)/rate;
  const pp=harmonicCandidates(pairs.map(p=>p[0]));if(pp.length)harmonicRows.push({t,p:pp});
  const st=pick(pairs.map(p=>p[1]));if(st)strictRows.push({t,p:[st]});
 }
 return [finishTrack(harmonicRows),finishTrack(strictRows)];
}
function finishTrack(rows){
 const frames=chooseTrack(rows);
 if(frames.length<6)return [];
 const clean=frames.filter((p,i)=>{const a=frames[i-1],b=frames[i+1];if(!a||!b||p.t-a.t>.035||b.t-p.t>.035)return true;
 return !(Math.abs(12*Math.log2(p.hz/a.hz))>5&&Math.abs(12*Math.log2(p.hz/b.hz))>5&&Math.abs(12*Math.log2(a.hz/b.hz))<2);});
 const runs=[];let run=[];
 for(const p of clean){const prev=run.at(-1);if(prev&&(p.t-prev.t>.07||Math.abs(12*Math.log2(p.hz/prev.hz))>6)){if(run.length>=4)runs.push(run);run=[];}run.push(p);}if(run.length>=4)runs.push(run);
 const usable=runs.flat();if(usable.length<6||usable.at(-1).t-usable[0].t<.08)return [];
 const base=median(usable.map(p=>p.hz)),start=usable[0].t,span=usable.at(-1).t-start;
 return runs.flatMap(run=>run.map((p,i)=>({x:(p.t-start)/span,y:12*Math.log2(p.hz/base),break:i===0,t:p.t,hz:p.hz})));
}
function near(points,t){let best=null;for(const p of points)if(Math.abs(p.t-t)<=.008&&(!best||Math.abs(p.t-t)<Math.abs(best.t-t)))best=p;return best;}
export function wordPitchShared(buffer){
 const h=hannPitch(buffer),[v,s]=sharedTracks(buffer),accepted=[];
 for(const p of h){const a=near(v,p.t),b=near(s,p.t);if(a&&distance(a.hz,p.hz)<=1.5&&(!b||distance(b.hz,p.hz)<=2))accepted.push(p);else if((!a||distance(a.hz,p.hz)>1.5)&&b&&distance(b.hz,p.hz)<=1.5)accepted.push(p);}
 if(accepted.length<2)return [];
 const f=accepted.map(p=>p.hz).sort((a,b)=>a-b),base=(f[Math.floor((f.length-1)/2)]+f[Math.floor(f.length/2)])/2,start=accepted[0].t,span=accepted.at(-1).t-start;
 return accepted.map((p,i)=>({...p,x:(p.t-start)/span,y:12*Math.log2(p.hz/base),break:i===0||p.break||p.t-accepted[i-1].t>.025||distance(p.hz,accepted[i-1].hz)>6}));
}

