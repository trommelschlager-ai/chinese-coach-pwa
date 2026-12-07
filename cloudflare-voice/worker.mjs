import {isReusableVoiceText} from '../assets/panda-voice-reusable-catalog-v1.mjs';
import {PROFILES} from '../assets/panda-voice-engine-v1.mjs';
const APP='https://trommelschlager-ai.github.io/chinese-coach-pwa/';
const MAX=2*1024*1024;
const providerId='azure-speech-stage-v1';
const reply=(status,data,headers={})=>new Response(data==null?null:JSON.stringify(data),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff',...headers}});
const error=(status,reason,headers={})=>reply(status,{error:reason},headers);
const valid=(env,now=Date.now())=>env.PANDA_STAGE_ENABLED==='1'&&env.PANDA_STAGE_PROVIDER_RIGHTS_CONFIRMED==='1'&&env.PANDA_STAGE_AZURE_F0_CONFIRMED==='1'&&typeof env.PANDA_STAGE_TOKEN==='string'&&env.PANDA_STAGE_TOKEN.length>=32&&/^[a-z0-9]{2,40}$/.test(env.AZURE_SPEECH_REGION||'')&&!!env.AZURE_SPEECH_KEY&&Number.isFinite(Number(env.PANDA_STAGE_EXPIRES_AT))&&now<Number(env.PANDA_STAGE_EXPIRES_AT)*1000&&Number(env.PANDA_STAGE_EXPIRES_AT)*1000-now<=8*3600000;
function equal(a,b){const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);let diff=x.length^y.length;for(let i=0;i<y.length;i++)diff|=(x[i]||0)^y[i];return diff===0;}
async function bytes(body,max){if(!body)throw Error('EMPTY');const reader=body.getReader(),parts=[];let n=0;try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max){await reader.cancel();throw Error('LIMIT');}parts.push(value);}}finally{reader.releaseLock();}const out=new Uint8Array(n);let i=0;for(const p of parts){out.set(p,i);i+=p.length;}return out;}
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function staticTarget(path,search=''){const decoded=decodeURIComponent(path);if(!path.startsWith('/')||decoded.includes('\\')||decoded.split('/').some(x=>x==='..'||x==='.')||decoded.includes('\0'))throw Error('PATH');const result=new URL(APP+path.replace(/^\/+/,''));if(!result.href.startsWith(APP))throw Error('PATH');result.search=search;return result;}
export function reserveBudget(previous,now,expiry){const state=previous?.expiry===expiry?previous:{expiry,count:0,recent:[]};const recent=state.recent.filter(t=>now-t<60000);if(state.count>=50)return {allowed:false,retry:900};if(recent.length>=10)return {allowed:false,retry:60};return {allowed:true,state:{expiry,count:state.count+1,recent:[...recent,now]}};}
export class VoiceBudget{
 constructor(ctx,env){this.ctx=ctx;this.env=env;this.busy=false;}
 async fetch(request){if(request.method!=='POST'||!valid(this.env))return error(403,'PILOT_DISABLED');if(this.busy)return error(429,'BUSY',{'retry-after':'2'});this.busy=true;try{
 const {mode,text}=await request.json();if(!Object.hasOwn(PROFILES,mode)||typeof text!=='string'||[...text].length>300||!isReusableVoiceText(text)||text!==text.trim())return error(403,'PUBLIC_TEACHING_ONLY');
 const expiry=Number(this.env.PANDA_STAGE_EXPIRES_AT);
 const reserved=await this.ctx.storage.transaction(async tx=>{const outcome=reserveBudget(await tx.get('budget'),Date.now(),expiry);if(outcome.allowed)await tx.put('budget',outcome.state);return outcome;});
 if(!reserved.allowed)return error(429,'PILOT_LIMIT',{'retry-after':String(reserved.retry)});
 const p=PROFILES[mode];const ssml='<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="zh-CN"><voice name="'+p.voice+'"><prosody rate="'+p.rate+'" volume="'+p.volume+'">'+esc(text)+'</prosody></voice></speak>';
 const response=await fetch('https://'+this.env.AZURE_SPEECH_REGION+'.tts.speech.microsoft.com/cognitiveservices/v1',{method:'POST',headers:{'Ocp-Apim-Subscription-Key':this.env.AZURE_SPEECH_KEY,'content-type':'application/ssml+xml','X-Microsoft-OutputFormat':'audio-24khz-48kbitrate-mono-mp3'},body:ssml,redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!response.ok)return error([401,403,429,503].includes(response.status)?response.status:503,'UPSTREAM_UNAVAILABLE',{'retry-after':'60'});
 if(!/^audio\/(mpeg|mp3)(;|$)/i.test(response.headers.get('content-type')||''))return error(503,'BAD_AUDIO');
 const audio=await bytes(response.body,MAX);if(!audio.length)return error(503,'BAD_AUDIO');
 return new Response(audio,{headers:{'content-type':'audio/mpeg','content-length':String(audio.length),'cache-control':'no-store','x-panda-voice':p.voice,'x-content-type-options':'nosniff'}});
 }catch{return error(503,'UPSTREAM_UNAVAILABLE');}finally{this.busy=false;}}
}
export default {async fetch(request,env){
 const u=new URL(request.url),path=u.pathname;
 if(path.startsWith('/v1/')){
  if(path==='/v1/voice-pilot-config'&&request.method==='GET')return reply(200,{enabled:valid(env),providerId});
  if(!['/v1/tts','/v1/voice-pilot-auth'].includes(path))return error(404,'NOT_FOUND');
  if(request.method!=='POST')return error(405,'METHOD');
  if(!valid(env)||!equal(request.headers.get('authorization')||'','Bearer '+env.PANDA_STAGE_TOKEN))return error(401,'AUTH_REQUIRED');
  if(request.headers.get('origin')!==u.origin)return error(403,'ORIGIN_DENIED');
  if(path.endsWith('-auth'))return reply(204,null);
  if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return error(415,'CONTENT_TYPE');
  let data;try{data=JSON.parse(new TextDecoder().decode(await bytes(request.body,8192)));}catch{return error(400,'INVALID_REQUEST');}
  if(!data||Object.keys(data).sort().join(',')!=='mode,text'||!Object.hasOwn(PROFILES,data.mode)||typeof data.text!=='string'||data.text!==data.text.trim()||[...data.text].length>300||!isReusableVoiceText(data.text))return error(403,'PUBLIC_TEACHING_ONLY');
  try{return await env.VOICE_BUDGET.get(env.VOICE_BUDGET.idFromName('pilot-global')).fetch('https://internal.invalid/tts',{method:'POST',body:JSON.stringify(data)});}catch{return error(503,'BUDGET_UNAVAILABLE');}
 }
 if(!['GET','HEAD'].includes(request.method))return error(405,'METHOD');
 try{const target=staticTarget(path,u.search);const headers=new Headers();for(const name of ['range','if-none-match','if-modified-since','accept']){const v=request.headers.get(name);if(v)headers.set(name,v);}
 const upstream=await fetch(target,{method:request.method,headers,redirect:'manual'});
 if(upstream.status>=300&&upstream.status<400&&upstream.status!==304)return error(502,'STATIC_REDIRECT');
 const out=new Headers(upstream.headers);out.delete('set-cookie');out.delete('location');out.set('x-content-type-options','nosniff');return new Response(upstream.body,{status:upstream.status,headers:out});
 }catch{return error(502,'STATIC_UNAVAILABLE');}
}};
