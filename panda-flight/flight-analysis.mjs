import {pitch,median,normalize} from './pitch.mjs?v=6';
export const HOP_SECONDS=.012;
export const FRAME_SECONDS=.043;
export function measure(samples,rate,t) {
 const f=pitch(samples,rate,.0003);
 return {t,hz:f.hz,rms:f.rms,confidence:f.confidence,candidates:f.candidates||[]};
}
export function contour(frames){
 if(!frames.length)return [];
 const rms=frames.map(f=>f.rms).sort((a,b)=>a-b);
 const peak=rms[Math.floor((rms.length-1)*.95)]||0;
 const floor=rms[Math.floor((rms.length-1)*.12)]||0;
 // Use signal-relative conditions, not loudness as a tone criterion.
 const min=Math.max(.0003,peak*.018,Math.min(floor*2.4,peak*.13));
 const raw=frames.filter(f=>f.hz>0&&f.rms>=min&&f.confidence>=.72);
 if(!raw.length)return [];
 let p=raw.filter((f,i)=> (i>0&&f.t-raw[i-1].t<=.045)||(i+1<raw.length&&raw[i+1].t-f.t<=.045));
 if(!p.length)return [];
 // Correct isolated octave excursions only when neighbours agree. Preserve a sustained low tone.
 p=p.map((f,i)=>{
  const near=p.slice(Math.max(0,i-2),i+3).filter(g=>Math.abs(g.t-f.t)<=.03&&g!==f);
  if(near.length<2)return f;
  const m=median(near.map(g=>g.hz));const diff=normalize(f.hz,m);
  if(Math.abs(diff)>8 && Math.abs(Math.abs(diff)-12)<3 && near.every(g=>Math.abs(normalize(g.hz,m))<3))return {...f,hz:f.hz*(diff>0?.5:2)};
  return f;
 });
 // Leading isolated octave errors: trim up to 3 frames if the following voiced run agrees.
 if(p.length>=9){const anchor=median(p.slice(3,9).map(f=>f.hz));let cut=0;while(cut<3&&Math.abs(normalize(p[cut].hz,anchor))>8)cut++;if(cut)p=p.slice(cut);}
 const base=median(p.slice(0,Math.min(4,p.length)).map(f=>f.hz));
 return p.map(f=>({...f,st:normalize(f.hz,base)}));
}
export function evaluate(points) {
 const insufficient={valid:false,gates:[false,false],message:'Не удалось выделить оба слога. Повтори 你好 спокойно.'};
 if(points.length<12||points.at(-1).t-points[0].t<.25)return insufficient;
 const n=points.length;let sm=points.map((f,i)=>median(points.slice(Math.max(0,i-2),i+3).filter(g=>Math.abs(g.t-f.t)<=.045).map(g=>g.st)));
 const lo=Math.max(5,Math.floor(n*.26)),hi=Math.min(n-5,Math.ceil(n*.9));
 let split=-1,best=-Infinity;
 // Prefer the real brief break or falling transition, allowing different syllable lengths.
 for(let i=lo;i<=hi;i++){
  let before=median(sm.slice(Math.max(0,i-4),i)),after=median(sm.slice(i,i+4));
  const gap=points[i].t-points[i-1].t;
  const score=before-after+Math.min(2,gap*12);
  if(score>best){best=score;split=i}
 }
 if(split<5)return insufficient;
 const left=sm.slice(0,split),right=sm.slice(split);
 const begin=median(left.slice(0,Math.max(2,Math.ceil(left.length*.28))));
 const high=median([...left].sort((a,b)=>b-a).slice(0,Math.max(2,Math.ceil(left.length*.22))));
 const low=median([...right].sort((a,b)=>a-b).slice(0,Math.max(2,Math.ceil(right.length*.30))));
 const rise=high-begin,fall=high-low;
 const g1=rise>=1.7,g2=fall>=2.2&&low<=begin+1.3;
 return {valid:true,gates:[g1,g2],split,first:begin,peak:high,low,rise,fall,message:g1&&g2?'Оба участка пройдены!':!g1?'你: начни ниже и подними голос.':'好: опусти голос после подъёма.'};
}
export function analyzePCM(samples,rate,offset=0){
 const size=Math.round(rate*FRAME_SECONDS),hop=Math.round(rate*HOP_SECONDS),frames=[];
 for(let end=size+Math.round(offset*rate);end<samples.length+size;end+=hop){
  const a=new Float32Array(size);for(let j=0;j<size;j++)a[j]=samples[end-size+j]||0;
  frames.push(measure(a,rate,(end-size/2)/rate));
 }
 const points=contour(frames);return {points,result:evaluate(points),frames};
}
