// Isolated-word/explicit-pause diagnostics only. Never infer correct text or tone.
// Port of the November energy-island experiment, using identical frame/gap rules.
export function pauseSeparatedRegions(samples,rate,count){
 if(!(samples instanceof Float32Array)||!Number.isFinite(rate)||rate<8000||rate>48000||
    !Number.isInteger(count)||count<1||count>20||samples.length>rate*12)return null;
 const frame=Math.round(rate*.01),n=Math.floor(samples.length/frame);
 if(n<2)return null;
 const rms=new Float64Array(n);let peak=0;
 for(let j=0;j<n;j++){let sum=0;for(let i=j*frame;i<(j+1)*frame;i++){
   const v=samples[i];if(!Number.isFinite(v))return null;sum+=v*v;}
   rms[j]=Math.sqrt(sum/frame);peak=Math.max(peak,rms[j]);}
 if(peak<.0005)return null;
 const threshold=Math.max(peak*.035,.00015),groups=[];let group=[];
 for(let i=0;i<n;i++)if(rms[i]>=threshold){
  if(group.length&&i-group.at(-1)>5){if(group.length>=4)groups.push(group);group=[];}
  group.push(i);
 }
 if(group.length>=4)groups.push(group);
 if(groups.length!==count)return null;
 const spans=[];
 for(const g of groups){
  let start=Math.max(0,(g[0]-2)*frame/rate);
  const end=Math.min(samples.length/rate,(g.at(-1)+3)*frame/rate);
  if(spans.length)start=Math.max(start,spans.at(-1).end);
  if(end-start<.08)return null;
  spans.push({start,end});
 }
 return spans;
}
