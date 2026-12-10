import {analyzePrompt} from './panda-tone-validator-v6.mjs?v=call-yin-1';
// Call-only YIN pitch tracking. No expected tone enters the estimator.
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

import {callToneTarget,callToneResult,prepareCallToneAudio} from './panda-ai-call-tone-targets-v1.mjs?v=4';

// Conservative call-only evidence gate: a guessed partition is not acoustic alignment.
// A local energy valley supports a possible boundary, never proves syllable identity.
export function guardCallBoundaries(buffer,analysis){
 const segments=analysis?.syllables;
 if(analysis?.status!=='candidate'||!Array.isArray(segments)||segments.length<2)return analysis;
 const samples=buffer.getChannelData(0),rate=buffer.sampleRate;
 function rms(t){
  const a=Math.max(0,Math.round((t-.005)*rate)),b=Math.min(samples.length,Math.round((t+.005)*rate));
  if(b<=a)return 0;
  let sum=0;for(let i=a;i<b;i++)sum+=samples[i]*samples[i];
  return Math.sqrt(sum/(b-a));
 }
 const points=analysis.points||[];
 const adequate=segments.every(s=>points.filter(p=>p.t>=s.start&&p.t<s.end&&Number.isFinite(p.hz)&&p.hz>0).length>=4);
 const supported=adequate&&segments.slice(0,-1).every((s,i)=>{
  const t=s.end,next=segments[i+1];
  if(!Number.isFinite(t)||Math.abs(t-next.start)>.011)return false;
  const left=[.035,.045,.055,.065,.075].filter(d=>t-d>=s.start+.005).map(d=>rms(t-d));
  const right=[.035,.045,.055,.065,.075].filter(d=>t+d<=next.end-.005).map(d=>rms(t+d));
  if(!left.length||!right.length)return false;
  const shoulder=Math.min(Math.max(...left),Math.max(...right));
  const valley=Math.min(...[-.02,-.01,0,.01,.02].map(d=>rms(t+d)));
  return shoulder>.001&&valley<=shoulder*.60;
 });
 return supported?analysis:{...analysis,status:'insufficient-boundary-evidence',syllables:[],grade:null};
}

const noGrade={grade:null,canAffectProgress:false};
function rawPitch(points){
 const p=points?.filter(x=>Number.isFinite(x.t)&&Number.isFinite(x.hz)&&x.hz>0)||[];
 if(p.length<10||p.at(-1).t-p[0].t<.12)return [];
 const level=p.map(x=>12*Math.log2(x.hz)).sort((a,b)=>a-b),mid=level[Math.floor(level.length/2)];
 const start=p[0].t,width=p.at(-1).t-start;
 return p.map((x,i)=>[(x.t-start)/width,12*Math.log2(x.hz)-mid,i===0||!!x.break||x.t-p[i-1].t>.025]);
}
if(typeof self!=='undefined')self.onmessage=({data})=>{
 try{
  const target=data.rawOnly?{rawOnly:true}:callToneTarget(data.text,{fallback:true});
  if(!target||!Number.isFinite(data.sampleRate)||!(data.samples instanceof Float32Array))throw Error('unsupported-input');
  const prepared=prepareCallToneAudio(data.samples);
  const buffer={sampleRate:data.sampleRate,getChannelData:()=>prepared.samples};
  const analysis=guardCallBoundaries(buffer,analyzePrompt(buffer,target.rawOnly?['声']:target.syllables.map(s=>s.han),callYinPitch));
  const result=target.rawOnly?{status:'unavailable',reason:analysis.status,syllables:[],voicedFrames:analysis.points?.length??0,...noGrade}:callToneResult(target,analysis);
  if(result.status!=='measured'||result.syllables?.some(s=>!s.curve?.length)){
   const pitch=rawPitch(analysis.points);
   if(pitch.length){self.postMessage({...result,status:'measured',pitch,gain:prepared.gain});return;}
  }
  self.postMessage({...result,gain:prepared.gain});
 }catch{self.postMessage({status:'unavailable',reason:'worker-error',...noGrade});}
};


// Research-only acoustic shape classifier, deliberately not connected to grading.
// Pitch shape is independent of the expected text; a flat shape alone cannot
// distinguish a high first tone from a low or neutral realization.
export function callPitchShape(points){
 const unknown=()=>({shape:'undetermined',grade:null,canAffectProgress:false});
 if(!Array.isArray(points)||points.length<20||points.some((p,i)=>!Number.isFinite(p.t)||!Number.isFinite(p.hz)||p.hz<=0||(i>0&&(p.t<=points[i-1].t||p.t-points[i-1].t>.035||p.break))))return unknown();
 const start=points[0].t,span=points.at(-1).t-start;
 if(span<.19)return unknown();
 const bins=Array.from({length:5},()=>[]);
 for(const p of points)bins[Math.min(4,Math.floor(5*(p.t-start)/span))].push(12*Math.log2(p.hz));
 if(bins.some(b=>b.length<3))return unknown();
 const mid=b=>{const a=[...b].sort((x,y)=>x-y);return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2};
 const levels=bins.map(mid),relative=levels.map(x=>x-levels[0]);
 const delta=relative.at(-1),range=Math.max(...levels)-Math.min(...levels);
 const steps=levels.slice(1).map((v,i)=>v-levels[i]);
 const down=steps.reduce((s,v)=>s+Math.max(0,-v),0),up=steps.reduce((s,v)=>s+Math.max(0,v),0);
 const low=levels.indexOf(Math.min(...levels));
 let shape='undetermined';
 if(range<=1.4)shape='level';
 else if(low>0&&low<4&&levels[0]-levels[low]>=2.5&&levels[4]-levels[low]>=2.5)shape='dip-rise';
 else if(delta>=3&&down<=1.5)shape='rising';
 else if(delta<=-3&&up<=1.5)shape='falling';
 return {shape,levels:relative,grade:null,canAffectProgress:false};
}
// A diagnostic comparison only, and only for independently reviewed alignment.
// Neutral tones and falling third tones are never declared incorrect by shape.
export function compareCallPitchShape(points,expected,{alignmentVerified=false}={}){
 const measured=callPitchShape(points);
 const base={...measured,expected,comparison:'not-assessed'};
 if(!alignmentVerified||![1,2,3,4].includes(expected)||measured.shape==='undetermined')return base;
 const compatible={1:['level'],2:['rising'],3:['dip-rise','falling','level'],4:['falling']}[expected];
 return {...base,comparison:compatible.includes(measured.shape)?'shape-compatible':'review-needed'};
}
