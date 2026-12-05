// Experimental isolated-tone features. Not a contextual tone classifier.
const median=a=>{const b=[...a].sort((a,b)=>a-b);return b.length?(b[(b.length-1)>>1]+b[b.length>>1])/2:null};
export function toneFeatures(points){
 const pts=points.filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.hz)&&p.hz>0);
 if(pts.length<8)return null;
 const first=pts[0].t,span=pts.at(-1).t-first;
 if(span<.07||pts.some((p,i)=>i&&p.t<=pts[i-1].t))return null;
 const bins=Array.from({length:5},()=>[]);
 for(const p of pts)bins[Math.min(4,Math.floor(5*(p.t-first)/span))].push(12*Math.log2(p.hz));
 const a=bins.map(median),known=a.filter(Number.isFinite);
 if(a[0]===null||a[4]===null||known.length<4)return null;
 const center=median(known),shape=a.map(x=>x===null?null:x-center);
 const low=Math.min(...known),high=Math.max(...known);
 const valley=median(a.flatMap((x,i)=>x===low?[i/4]:[]));
 const gaps=pts.slice(1).map((p,i)=>p.t-pts[i].t);
 const missing=gaps.reduce((sum,g)=>sum+Math.max(0,g-.025),0)/span;
 return {shape,span,drop:a[0]-low,rise:a[4]-low,net:a[4]-a[0],range:high-low,valley,missing};
}
export function featureDistance(a,b,method='shape'){
 if(!a||!b)return Infinity;
 const pairs=a.shape.flatMap((v,i)=>v===null||b.shape[i]===null?[]:[(v-b.shape[i])**2]);
 if(pairs.length<4)return Infinity;
 const base=pairs.reduce((x,y)=>x+y,0)/pairs.length;
 if(method==='shape')return Math.sqrt(base);
 const diff=k=>(a[k]-b[k])**2;
 const trajectory=.25*diff('drop')+.25*diff('rise')+.12*diff('net')+.1*diff('range')+.6*diff('valley');
 if(method==='trajectory')return Math.sqrt(.55*base+trajectory);
 if(method==='trajectory-duration')return Math.sqrt(.55*base+trajectory+4*Math.log(a.span/b.span)**2+4*diff('missing'));
 throw Error('unknown distance');
}
