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
  const analysis=analyzePrompt(buffer,target.rawOnly?['声']:target.syllables.map(s=>s.han),callYinPitch);
  const result=target.rawOnly?{status:'unavailable',reason:analysis.status,syllables:[],voicedFrames:analysis.points?.length??0,...noGrade}:callToneResult(target,analysis);
  if(result.status!=='measured'||result.syllables?.some(s=>!s.curve?.length)){
   const pitch=rawPitch(analysis.points);
   if(pitch.length){self.postMessage({...result,status:'measured',pitch,gain:prepared.gain});return;}
  }
  self.postMessage({...result,gain:prepared.gain});
 }catch{self.postMessage({status:'unavailable',reason:'worker-error',...noGrade});}
};
