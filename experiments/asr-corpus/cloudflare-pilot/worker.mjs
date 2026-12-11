// Private speech pilot: disabled without a secret; not a public student endpoint.
// Only owner QA recordings are authorized by the short-lived test token.
// PCM16 mono 16 kHz -> WAV -> Cloudflare Workers AI. No logs or storage of audio.
export const MODEL='@cf/openai/whisper-large-v3-turbo';
const MAX=12*32000;
const origins=new Set(['https://trommelschlager-ai.github.io']);
const headersFor=origin=>({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin',...(origins.has(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type'}:{})});
function reply(origin,status,data){return new Response(JSON.stringify(data),{status,headers:headersFor(origin)})}
async function equalSecret(a,b){
 const enc=new TextEncoder();
 const [x,y]=await Promise.all([a,b].map(s=>crypto.subtle.digest('SHA-256',enc.encode(s))));
 const p=new Uint8Array(x),q=new Uint8Array(y);let diff=0;for(let i=0;i<p.length;i++)diff|=p[i]^q[i];return diff===0;
}
export function wave(pcm){
 const wav=new Uint8Array(44+pcm.byteLength),view=new DataView(wav.buffer);
 const put=(i,s)=>{for(let j=0;j<s.length;j++)wav[i+j]=s.charCodeAt(j)};
 put(0,'RIFF');view.setUint32(4,wav.length-8,true);put(8,'WAVE');put(12,'fmt ');
 view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
 view.setUint32(24,16000,true);view.setUint32(28,32000,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
 put(36,'data');view.setUint32(40,pcm.byteLength,true);wav.set(pcm,44);return wav;
}
function base64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
async function boundedBody(request){
 const declared=request.headers.get('Content-Length');
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>MAX))throw Error('length');
 if(!request.body)throw Error('length');
 const reader=request.body.getReader(),chunks=[];let n=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>MAX){await reader.cancel();throw Error('length')}chunks.push(value)}}
 finally{reader.releaseLock()}
 if(n<6400||n%2||(declared!==null&&Number(declared)!==n))throw Error('length');
 const pcm=new Uint8Array(n);let at=0;for(const chunk of chunks){pcm.set(chunk,at);at+=chunk.length}return pcm;
}
// Limit all owner pilot calls globally; storage contains only a UTC date and count.
// Atomic reservation BEFORE model invocation. Maximum 100 requests/day * 12 sec.
export class PilotQuota{
 constructor(ctx,env){this.ctx=ctx;}
 async fetch(request){
  if(request.method!=='POST')return new Response(null,{status:405});
  const date=new Date().toISOString().slice(0,10);
  const ok=await this.ctx.storage.transaction(async tx=>{
   const state=await tx.get('usage');
   const count=state?.date===date?state.count:0;
   if(count>=100)return false;
   await tx.put('usage',{date,count:count+1});return true;
  });
  return new Response(null,{status:ok?204:429});
 }
}
export default {async fetch(request,env){
 const origin=request.headers.get('Origin')||'';
 if(origin&&!origins.has(origin))return reply(origin,403,{error:'origin'});
 if(new URL(request.url).pathname!=='/recognize')return reply(origin,404,{error:'not_found'});
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:headersFor(origin)});
 if(request.method!=='POST')return reply(origin,405,{error:'method'});
 if(env.PANDA_ASR_PILOT_ENABLED!=='true'||typeof env.PANDA_ASR_PILOT_TOKEN!=='string'||env.PANDA_ASR_PILOT_TOKEN.length<32||!env.QUOTA||!env.AI)return reply(origin,503,{error:'disabled'});
 const auth=request.headers.get('Authorization')||'';
 if(auth.length>4096||!await equalSecret(auth,'Bearer '+env.PANDA_ASR_PILOT_TOKEN))return reply(origin,401,{error:'unauthorized'});
 if(request.headers.get('Content-Type')!=='application/octet-stream')return reply(origin,415,{error:'pcm16_required'});
 let pcm;try{pcm=await boundedBody(request)}catch{return reply(origin,400,{error:'invalid_length'})}
 const samples=new DataView(pcm.buffer);let peak=0;
 for(let i=0;i<pcm.length;i+=2)peak=Math.max(peak,Math.abs(samples.getInt16(i,true)));
 if(peak<16)return reply(origin,200,{text:'',toneVerified:false,contentVerified:false});
 try{
  const quota=await env.QUOTA.get(env.QUOTA.idFromName('global')).fetch('https://quota.invalid/reserve',{method:'POST'});
  if(quota.status!==204)return reply(origin,quota.status===429?429:503,{error:'quota'});
  const start=performance.now();
  // No expected answer prompt: measure raw recognition, not contextual guessing.
  const result=await env.AI.run(MODEL,{audio:base64(wave(pcm)),task:'transcribe',language:'zh',vad_filter:true});
  if(typeof result?.text!=='string')return reply(origin,502,{error:'invalid_result'});
  return reply(origin,200,{text:result.text.trim().slice(0,160),decodeMs:Math.round(performance.now()-start),toneVerified:false,contentVerified:false});
 }catch{return reply(origin,503,{error:'recognition_unavailable'})}
}};
