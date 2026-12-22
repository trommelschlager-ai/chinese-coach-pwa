import {wordPitch} from './panda-pitch-v5-fusion.mjs';

// A narrow training view, not a phoneme recognizer or a tone grade.
export function singleContour(audio){
 const rate=audio?.sampleRate, samples=audio?.getChannelData(0);
 if(!rate||!samples?.length||samples.length/rate>4)return null;
 let loudest=0;
 const block=Math.round(rate*.025);
 for(let i=0;i+block<=samples.length;i+=block){
  let total=0;for(let j=i;j<i+block;j+=2)total+=samples[j]**2;
  loudest=Math.max(loudest,Math.sqrt(total/Math.ceil(block/2)));
 }
 if(loudest<.00075)return null;
 const gain=Math.min(6,Math.max(1,.024/loudest));
 const signal=gain===1?audio:{sampleRate:rate,getChannelData:()=>Float32Array.from(samples,x=>x*gain)};
 const p=wordPitch(signal), runs=[];
 for(const point of p){
  if(point.break||runs.length===0)runs.push([]);
  runs.at(-1).push(point);
 }
 const steady=runs.filter(run=>run.length>=3);
 const points=steady.flat();
 const span=(points.at(-1)?.t??0)-(points[0]?.t??0);
 if(points.length<7||span<.06||span>.90)return null;
 const voiced=steady.reduce((sum,run)=>sum+run.at(-1).t-run[0].t,0);
 if(voiced/span<.53)return null;
 for(let i=1;i<steady.length;i++){
  const left=steady[i-1].at(-1),right=steady[i][0];
  if(right.t-left.t>.078||Math.abs(12*Math.log2(right.hz/left.hz))>6)return null;
 }
 const ordered=points.map(x=>x.hz).sort((a,b)=>a-b);
 const mid=(ordered[Math.floor((ordered.length-1)/2)]+ordered[Math.floor(ordered.length/2)])/2;
 return points.map(x=>({...x,x:(x.t-points[0].t)/span,y:12*Math.log2(x.hz/mid)}));
}
export function plotPath(points){
 return points?.map(({x,y,break:b},i)=>
  (b||!i?'M':'L')+(12+x*216).toFixed(1)+' '+(40-Math.max(-8,Math.min(8,y))*3.9).toFixed(1)
 ).join(' ')??'';
}

// Measured from 打 in the approved Xiaoxiao question, not a drawn template.
export const referencePath="M12.0 27.6 L28.6 28.2 L45.2 28.8 L61.8 29.7 L78.5 32.2 L95.1 35.6 L111.7 38.4 L128.3 41.6 L144.9 45.3 L161.5 49.4 L178.2 52.4 L194.8 57.0 L211.4 60.1 L228.0 62.0";
