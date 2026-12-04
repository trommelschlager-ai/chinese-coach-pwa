// Independent window-corrected autocorrelation, no tone labels.
export function hannPitch(buffer,{windowSeconds=.045,minHz=65}={}){
 if(!Number.isFinite(windowSeconds)||windowSeconds<.025||windowSeconds>.06||!Number.isFinite(minHz)||minHz<65||minHz>150)return [];
 const rate=buffer.sampleRate,s=buffer.getChannelData(0),factor=Math.max(1,Math.round(rate/12000)),r=rate/factor;
 if(!Number.isFinite(rate)||rate<8000||s.length/rate>12)return [];
 const n=Math.floor(s.length/factor),x=new Float64Array(n);for(let i=0;i<n;i++){for(let j=0;j<factor;j++)x[i]+=s[i*factor+j]/factor;}
 const w=Math.round(windowSeconds*r),hop=Math.round(.01*r),lo=Math.ceil(r/550),hi=Math.floor(r/minHz);if(n<w||hi>=w-1)return [];
 const win=Float64Array.from({length:w},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(w-1))),bias=new Float64Array(hi+2);
 for(let k=0;k<bias.length;k++)for(let i=0;i<w-k;i++)bias[k]+=win[i]*win[i+k];
 const windows=[];for(let i=0;i+w<=n;i+=hop){let e=0;for(let j=0;j<w;j++)e+=x[i+j]**2;windows.push({i,rms:Math.sqrt(e/w)});}
 const gate=Math.max(.0006,Math.max(...windows.map(q=>q.rms))*.035),groups=[];let group=[];
 for(const q of windows){const {i,rms}=q;const ps=[];
 if(rms>=gate){let mean=0;for(let j=0;j<w;j++)mean+=x[i+j]/w;const z=Float64Array.from(win,(a,j)=>a*(x[i+j]-mean));let power=0;for(const a of z)power+=a*a;
 if(power>1e-12){const ac=new Float64Array(hi+2);for(let k=lo-1;k<=hi+1;k++){let sum=0;for(let j=0;j<w-k;j++)sum+=z[j]*z[j+k];ac[k]=sum/power/Math.max(.05,bias[k]/bias[0]);}
 for(let k=lo;k<=hi;k++){if(ac[k]<.60||ac[k]<ac[k-1]||ac[k]<ac[k+1])continue;const d=ac[k-1]-2*ac[k]+ac[k+1],off=Math.abs(d)>1e-8?Math.max(-.5,Math.min(.5,.5*(ac[k-1]-ac[k+1])/d)):0;ps.push({hz:r/(k+off),q:Math.min(1,ac[k])});}}}
 if(ps.length){group.push({t:(i+w/2)/r,ps});}else if(group.length){groups.push(group);group=[];}}
 if(group.length)groups.push(group);const out=[];
 for(const g of groups){if(g.length<4)continue;const layers=[];
 for(let i=0;i<g.length;i++){const layer=g[i].ps.map(p=>{const base=-p.q+.015*Math.log2(550/p.hz);let cost=base,prev=-1;if(i){cost=Infinity;layers[i-1].forEach((q,j)=>{const c=q.cost+base+.30*Math.abs(Math.log2(q.hz/p.hz));if(c<cost){cost=c;prev=j;}});}return {...p,cost,prev};});layers.push(layer);}
 let j=layers.at(-1).reduce((a,p,i,arr)=>p.cost<arr[a].cost?i:a,0);const run=[];for(let i=g.length-1;i>=0;i--){const p=layers[i][j];run.push({t:g[i].t,hz:p.hz,break:i===0});j=p.prev;}out.push(...run.reverse());}
 return out;
}
