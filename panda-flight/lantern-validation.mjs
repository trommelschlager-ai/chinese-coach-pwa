const bounded=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1;
export function validLocal(x){return !!x&&bounded(x.present)&&bounded(x.sounds)&&bounded(x.toneProb)&&Number.isInteger(x.expected)&&x.expected>=1&&x.expected<=4&&Number.isInteger(x.heard)&&x.heard>=0&&x.heard<=5}
export function judge(local,provider){
 if(!validLocal(local))return {pass:false,reason:'model'};
 if(!provider||provider.kind==='unavailable'||provider.kind==='busy'||provider.kind==='unauthorized')return {pass:false,reason:'server'};
 if(provider.kind==='silent')return {pass:false,reason:'silence'};
 if(local.present<.7||local.sounds<.7)return {pass:false,reason:'word'};
 if(provider.kind==='valid'){
  if(!Number.isFinite(provider.toneScore)||provider.toneScore<0||provider.toneScore>100||![0,1,2,3].includes(provider.error))return {pass:false,reason:'server'};
  return {pass:[0,1].includes(provider.error)&&provider.toneScore>=80,reason:[0,1].includes(provider.error)&&provider.toneScore>=80?'verified':'tone'};
 }
 if(provider.kind==='uncertain')return {pass:local.heard===local.expected&&local.toneProb>=.8,reason:local.heard===local.expected&&local.toneProb>=.8?'local':'uncertain'};
 return {pass:false,reason:'server'};
}
export function pcm16(samples){const bytes=new Uint8Array(samples.length*2),v=new DataView(bytes.buffer);for(let i=0;i<samples.length;i++){let x=Number.isFinite(samples[i])?Math.min(1,Math.max(-1,samples[i])):0;v.setInt16(i*2,x<0?Math.round(x*32768):Math.round(x*32767),true)}return bytes}
export function mergeChunks(chunks){let n=chunks.reduce((a,b)=>a+b.length,0),out=new Float32Array(n),p=0;for(let c of chunks){out.set(c,p);p+=c.length}return out}
export function hasSignal(x){return x.length>=3200&&Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length)>=.0003}
// Start both checks on the same immutable PCM; never accept one without the
// other. Abort the network request if the local word gate rejects the sound.
export async function verifyFast(samples,scoreLocal,scoreRemote){
 if(!hasSignal(samples))return {pass:false,reason:'silence'};
 const cancel=new AbortController();
 let remote;try{remote=Promise.resolve(scoreRemote(samples,cancel.signal)).catch(()=>({kind:'unavailable'}))}catch{remote=Promise.resolve({kind:'unavailable'})}
 let local;
 try{local=await scoreLocal(samples)}catch{cancel.abort();return {pass:false,reason:'model'}}
 if(!validLocal(local)){cancel.abort();return {pass:false,reason:'model'}}
 if(local.present<.7||local.sounds<.7){cancel.abort();return {pass:false,reason:'word'}}
 return judge(local,await remote);
}
