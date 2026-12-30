import {resolveReplyVoice,luvvoicePilotAvailable} from './luvvoice-reply.mjs';
import {runIntegratedCall} from './integrated-call.mjs';
import {CALL_VOICE_BANK} from './call-voice-bank.mjs';
import {readContext,generateContext} from './context-turn.mjs';
import {openVendorSocket} from './vendor-upgrade.mjs';
import {attachOwnerSocket} from './owner-ws.mjs';
import {streamToVendor} from './stream.mjs';
const MAX=256000, CAP=40, CONTEXT_CAP=24, WHISPER_CAP=4, NOVA_CAP=2, WCONTEXT_CAP=6, INTEGRATED_CAP=9, enc=new TextEncoder();
const host='iat-api-sg.xf-yun.com', path='/v2/iat';
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const b64=a=>btoa(String.fromCharCode(...a));
const ready=e=>Boolean(e.PANDA_IAT_APP_ID&&e.PANDA_IAT_API_KEY&&e.PANDA_IAT_API_SECRET&&e.QUOTA&&e.OWNER_ACCESS_CODE?.length>=32);
async function equal(a,b){
 if(!a||!b||a.length>260)return false;
 const hashes=await Promise.all([a,b].map(v=>crypto.subtle.digest('SHA-256',enc.encode(v))));
 let x=0,A=new Uint8Array(hashes[0]),B=new Uint8Array(hashes[1]);for(let i=0;i<32;i++)x|=A[i]^B[i];return x===0;
}
export function collect(parts,result){
 if(!result||!Number.isInteger(result.sn)||result.sn<0||result.sn>500||!Array.isArray(result.ws))return;
 if(result.pgs==='rpl'&&Array.isArray(result.rg)){
  const [start,end]=result.rg; if(Number.isInteger(start)&&Number.isInteger(end))for(const k of parts.keys())if(k>=start&&k<=end)parts.delete(k);
 }
 parts.set(result.sn,result.ws.map(s=>typeof s.cw?.[0]?.w==='string'?s.cw[0].w:'').join(''));
}
async function signed(env){
 const date=new Date().toUTCString();
 const key=await crypto.subtle.importKey('raw',enc.encode(env.PANDA_IAT_API_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const sig=b64(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode('host: '+host+'\ndate: '+date+'\nGET '+path+' HTTP/1.1'))));
 const credentials='api_key="'+env.PANDA_IAT_API_KEY+'", algorithm="hmac-sha256", headers="host date request-line", signature="'+sig+'"';
 return 'https://'+host+path+'?'+new URLSearchParams({authorization:b64(enc.encode(credentials)),date,host});
}
async function recognize(env,pcm){
 const ws=await openVendorSocket(await signed(env));if(!ws)throw Error('VENDOR_CONNECTION');
 return new Promise((resolve,reject)=>{
  const parts=new Map();let finished=false,timer;
  const finish=(err,text)=>{if(finished)return;finished=true;clearTimeout(timer);try{ws.close(1000,'done')}catch{};if(err)reject(err);else resolve(text)};
  timer=setTimeout(()=>finish(Error('VENDOR_TIMEOUT')),15000);
  ws.addEventListener('error',()=>finish(Error('VENDOR_CONNECTION')));
  ws.addEventListener('close',()=>finish(Error('VENDOR_CLOSED')));
  ws.addEventListener('message',e=>{try{
   if(typeof e.data!=='string'||e.data.length>128000)throw Error();
   const frame=JSON.parse(e.data);
   if(frame.code!==0){finish(Error('VENDOR_REJECTED'));return;}
   collect(parts,frame.data?.result);
   if(frame.data?.status===2)finish(null,[...parts].sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('').trim().slice(0,500));
  }catch{finish(Error('VENDOR_RESPONSE'));}});
  try{ws.accept()}catch{finish(Error('VENDOR_CONNECTION'));return;}
  (async()=>{try{
   const format='audio/L16;rate=16000';
   for(let i=0;i<pcm.length&&!finished;i+=1280){
    const frame={data:{status:i===0?0:1,format,encoding:'raw',audio:b64(pcm.subarray(i,i+1280))}};
    if(i===0)Object.assign(frame,{common:{app_id:env.PANDA_IAT_APP_ID},business:{language:'zh_cn',domain:'iat',accent:'mandarin',dwa:'wpgs'}});
    ws.send(JSON.stringify(frame));await new Promise(r=>setTimeout(r,40));
   }
   if(!finished)ws.send(JSON.stringify({data:{status:2,format,encoding:'raw',audio:''}}));
  }catch{finish(Error('VENDOR_CONNECTION'));}})();
 });
}
export async function readPCM(req,max=MAX){
 const declared=req.headers.get('content-length');
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>max))return null;
 if(!req.body)return null;
 const rd=req.body.getReader(),pcm=new Uint8Array(max);let n=0;
 try{for(;;){const {done,value}=await rd.read();if(done)break;if(n+value.length>max){await rd.cancel();return null;}pcm.set(value,n);n+=value.length;}}
 catch{return null;}
 if(n<6400||n%2)return null;
 const dv=new DataView(pcm.buffer);let voiced=0;for(let i=0;i<n;i+=2)if(Math.abs(dv.getInt16(i,true))>=180)voiced++;
 return voiced>=160?pcm.subarray(0,n):null;
}
export class ChatQuota{
 constructor(state){this.sql=state.storage.sql;this.sql.exec('CREATE TABLE IF NOT EXISTS calls (id INTEGER PRIMARY KEY, used INTEGER NOT NULL)');this.sql.exec('INSERT OR IGNORE INTO calls(id,used) VALUES (1,0)');}
 async fetch(req){
  const quotaPath=new URL(req.url).pathname;
  const cap=quotaPath.startsWith('/integrated-')?INTEGRATED_CAP:quotaPath.startsWith('/wcontext-')?WCONTEXT_CAP:quotaPath.startsWith('/nova-')?NOVA_CAP:quotaPath.startsWith('/whisper-')?WHISPER_CAP:quotaPath.startsWith('/context-')?CONTEXT_CAP:CAP;
  if(req.method==='POST'){const row=this.sql.exec('UPDATE calls SET used=used+1 WHERE id=1 AND used<? RETURNING used',cap).toArray()[0];return row?json({remaining:cap-row.used}):json({error:'LIMIT'},429);}
  return json({remaining:Math.max(0,cap-this.sql.exec('SELECT used FROM calls WHERE id=1').one().used)});
 }}
async function route(req,env){
 const u=new URL(req.url);
 if(u.pathname==='/health'&&req.method==='GET')return json({pilot:'panda-chat-iat-v1',configured:ready(env),speechVersion:'v6-diagnostics'});
 if(u.pathname!=='/api/status'&&u.pathname!=='/api/transcribe'&&u.pathname!=='/api/transcribe-stream')return env.ASSETS.fetch(req);
 if(!ready(env))return json({error:'NOT_CONFIGURED'},503);
 if(!(await equal(req.headers.get('Authorization'),'Bearer '+env.OWNER_ACCESS_CODE)))return json({error:'UNAUTHORIZED'},403);
 const quota=env.QUOTA.get(env.QUOTA.idFromName('panda-iat-owner-v1'));
 if(u.pathname==='/api/status'&&req.method==='GET')return quota.fetch('https://quota.internal/status');
 const streaming=u.pathname==='/api/transcribe-stream';
 if((u.pathname!=='/api/transcribe'&&!streaming)||req.method!=='POST')return json({error:'METHOD'},405);
 if(req.headers.get('content-type')!=='application/octet-stream'||req.headers.get('x-panda-consent')!=='yes')return json({error:'CONSENT_OR_FORMAT'},400);
 const pcm=streaming?null:await readPCM(req);if(!streaming&&!pcm)return json({error:'AUDIO_TOO_SHORT_OR_QUIET'},400);
 const reserve=await quota.fetch('https://quota.internal/reserve',{method:'POST'});
 if(!reserve.ok)return json({error:reserve.status===429?'LIMIT':'QUOTA'},reserve.status===429?429:503);
 const {remaining}=await reserve.json();
 try{
  const text=streaming?await streamToVendor(req,env,{collect,open:async signal=>{
   return openVendorSocket(await signed(env),signal);
  }}):await recognize(env,pcm);
  return json({text,remaining,engine:'iflytek'});
 }
 catch(e){const code=String(e.message);if(code.startsWith('AUDIO_'))return json({error:code,remaining},400);return json({error:code.startsWith('VENDOR_')?code:'VENDOR_CONNECTION',remaining},502);}
}
const chatOrigin='https://trommelschlager-ai.github.io';
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(url.pathname==='/api/integrated-call-turn'||url.pathname==='/api/integrated-call-status'){
  if(req.headers.get('Origin')&&req.headers.get('Origin')!==url.origin)return json({error:'ORIGIN'},403);
  if(!ready(env)||!env.AI?.run)return json({error:'NOT_CONFIGURED'},503);
  if(!(await equal(req.headers.get('Authorization'),'Bearer '+env.OWNER_ACCESS_CODE)))return json({error:'UNAUTHORIZED'},403);
  const quota=env.QUOTA.get(env.QUOTA.idFromName('panda-integrated-call-owner-v1'));
  if(url.pathname.endsWith('-status')){
   if(req.method!=='GET')return json({error:'METHOD'},405);
   const r=await quota.fetch('https://quota.internal/integrated-status');if(!r.ok)return json({error:'QUOTA'},503);
   const {remaining}=await r.json();return json({remaining,intro:CALL_VOICE_BANK.find(x=>x.id==='day03'),ttsAvailable:luvvoicePilotAvailable(env)});
  }
  if(req.method!=='POST')return json({error:'METHOD'},405);
  if(req.headers.get('Content-Type')!=='application/octet-stream'||req.headers.get('X-Panda-Consent')!=='yes')return json({error:'CONSENT_OR_FORMAT'},400);
  let data;try{
   const header=req.headers.get('X-Panda-Call-Context');if(!header||header.length>24000)throw Error('missing');
   const {question,history}=JSON.parse(decodeURIComponent(header));
   data=await readContext(new Request('https://invalid.example/',{method:'POST',headers:{'Content-Type':'application/json','X-Panda-Text-Consent':'yes'},body:JSON.stringify({question,history,heard:'placeholder'})}));
  }catch{}
  if(!data)return json({error:'INVALID_CONTEXT'},400);
  const pcm=await readPCM(req,512000);if(!pcm)return json({error:'AUDIO_TOO_SHORT_OR_QUIET'},400);
  const reserve=await quota.fetch('https://quota.internal/integrated-reserve',{method:'POST'});
  if(!reserve.ok)return json({error:reserve.status===429?'LIMIT':'QUOTA'},reserve.status===429?429:503);
  const {remaining}=await reserve.json();
  try{const result=await runIntegratedCall(env.AI,pcm,data,CALL_VOICE_BANK);return json({...await resolveReplyVoice(result,env,{consent:req.headers.get('X-Panda-TTS-Consent')==='yes'}),remaining});}
  catch(e){return json({error:e?.message==='ASR_EMPTY'?'ASR_EMPTY':'ASR_UNAVAILABLE',remaining},502);}
 }
 if(url.pathname==='/api/nova-benchmark'||url.pathname==='/api/nova-benchmark-status'){
  if(req.headers.get('Origin')&&req.headers.get('Origin')!==url.origin)return json({error:'ORIGIN'},403);
  if(!ready(env)||!env.AI?.run)return json({error:'NOT_CONFIGURED'},503);
  if(!(await equal(req.headers.get('Authorization'),'Bearer '+env.OWNER_ACCESS_CODE)))return json({error:'UNAUTHORIZED'},403);
  const quota=env.QUOTA.get(env.QUOTA.idFromName('panda-nova-bench-owner-v1'));
  if(url.pathname.endsWith('-status'))return req.method==='GET'?quota.fetch('https://quota.internal/nova-status'):json({error:'METHOD'},405);
  if(req.method!=='POST')return json({error:'METHOD'},405);
  if(req.headers.get('Content-Type')!=='application/octet-stream'||req.headers.get('X-Panda-Consent')!=='yes')return json({error:'CONSENT_OR_FORMAT'},400);
  const pcm=await readPCM(req);if(!pcm)return json({error:'AUDIO_TOO_SHORT_OR_QUIET'},400);
  const reserved=await quota.fetch('https://quota.internal/nova-reserve',{method:'POST'});
  if(!reserved.ok)return json({error:reserved.status===429?'LIMIT':'QUOTA'},reserved.status===429?429:503);
  const {remaining}=await reserved.json(),start=Date.now();
  try{
    const wav=new Uint8Array(pcm.length+44),v=new DataView(wav.buffer);
    wav.set(enc.encode('RIFF'),0);v.setUint32(4,wav.length-8,true);wav.set(enc.encode('WAVEfmt '),8);
    v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);wav.set(enc.encode('data'),36);v.setUint32(40,pcm.length,true);wav.set(pcm,44);
    let result=await env.AI.run('@cf/deepgram/nova-3',{audio:{body:new Response(wav).body,contentType:'audio/wav'},language:'zh',punctuate:true},{returnRawResponse:true});
    if(result instanceof Response){const status=result.status;result=await result.json();if(status>=400){const e=result?.errors?.[0];throw Error(String(e?.code||status)+': '+String(e?.message||result?.message||''));}}
    const first=result?.results?.channels?.[0]?.alternatives?.[0];
    const text=typeof first?.transcript==='string'?first.transcript.trim().slice(0,500):'';
    if(!text)return json({error:'AI_RESPONSE',remaining},502);
    const confidence=Number.isFinite(first.confidence)?first.confidence:null;
    return json({text,confidence,remaining,modelMs:Date.now()-start});
  }catch(e){
    const msg=String(e?.message||'');
    const vendorCode=msg.match(/^\s*(\d{3,5})\s*:/)?.[1]||null;
    const error=/language.*(?:unsupported|not supported|not available|invalid|not allowed)|(?:unsupported|not supported|not available|invalid|not allowed).*language/i.test(msg)?'LANGUAGE_UNSUPPORTED':/quota|rate.limit|neuron/i.test(msg)?'AI_LIMIT':/schema|validation|invalid input|invalid type/i.test(msg)?'AI_INPUT':/permission|not authorized|forbidden/i.test(msg)?'AI_PERMISSION':'AI_UNAVAILABLE';
    return json({error,remaining,vendorCode},502);
  }
 }
 const isWhisperContext=url.pathname==='/api/whisper-context-benchmark'||url.pathname==='/api/whisper-context-benchmark-status';
 if(isWhisperContext||url.pathname==='/api/whisper-benchmark'||url.pathname==='/api/whisper-benchmark-status'){
  if(req.headers.get('Origin')&&req.headers.get('Origin')!==url.origin)return json({error:'ORIGIN'},403);
  if(!ready(env)||!env.AI?.run)return json({error:'NOT_CONFIGURED'},503);
  if(!(await equal(req.headers.get('Authorization'),'Bearer '+env.OWNER_ACCESS_CODE)))return json({error:'UNAUTHORIZED'},403);
  const quota=env.QUOTA.get(env.QUOTA.idFromName(isWhisperContext?'panda-whisper-context-owner-v1':'panda-whisper-bench-owner-v1'));
  const qp=isWhisperContext?'wcontext':'whisper';
  if(url.pathname.endsWith('-status'))return req.method==='GET'?quota.fetch('https://quota.internal/'+qp+'-status'):json({error:'METHOD'},405);
  if(req.method!=='POST')return json({error:'METHOD'},405);
  if(req.headers.get('Content-Type')!=='application/octet-stream'||req.headers.get('X-Panda-Consent')!=='yes')return json({error:'CONSENT_OR_FORMAT'},400);
  const mode=isWhisperContext?url.searchParams.get('mode'):'plain';
  if(mode!=='plain'&&mode!=='topic')return json({error:'INVALID_MODE'},400);
  const pcm=await readPCM(req,512000);if(!pcm)return json({error:'AUDIO_TOO_SHORT_OR_QUIET'},400);
  const reserved=await quota.fetch('https://quota.internal/'+qp+'-reserve',{method:'POST'});
  if(!reserved.ok)return json({error:reserved.status===429?'LIMIT':'QUOTA'},reserved.status===429?429:503);
  const {remaining}=await reserved.json(),start=Date.now();
  try{
    const wav=new Uint8Array(pcm.length+44),v=new DataView(wav.buffer);
    wav.set(enc.encode('RIFF'),0);v.setUint32(4,wav.length-8,true);wav.set(enc.encode('WAVEfmt '),8);
    v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);wav.set(enc.encode('data'),36);v.setUint32(40,pcm.length,true);wav.set(pcm,44);
    let binary='';for(let i=0;i<wav.length;i+=8192)binary+=String.fromCharCode(...wav.subarray(i,i+8192));
    const prompt=mode==='topic'?{initial_prompt:'普通话日常生活对话。话题词汇：起床、刷牙、洗脸、洗澡、早饭、咖啡、出门、上班、回家、休息、睡觉、学习。'}:{};
    const result=await env.AI.run('@cf/openai/whisper-large-v3-turbo',{audio:btoa(binary),language:'zh',task:'transcribe',vad_filter:false,...prompt});
    const text=typeof result?.text==='string'?result.text.trim().slice(0,500):'';
    if(!text)return json({error:'AI_RESPONSE',remaining},502);
    return json({text,remaining,modelMs:Date.now()-start});
  }catch{return json({error:'AI_UNAVAILABLE',remaining},502);}
 }
 if(url.pathname==='/api/context-turn'||url.pathname==='/api/context-status'){
  if(req.headers.get('Origin')&&req.headers.get('Origin')!==url.origin)return json({error:'ORIGIN'},403);
  if(!ready(env)||!env.AI?.run)return json({error:'NOT_CONFIGURED'},503);
  if(!(await equal(req.headers.get('Authorization'),'Bearer '+env.OWNER_ACCESS_CODE)))return json({error:'UNAUTHORIZED'},403);
  const quota=env.QUOTA.get(env.QUOTA.idFromName('panda-context-owner-v1'));
  if(url.pathname==='/api/context-status')return req.method==='GET'?quota.fetch('https://quota.internal/context-status'):json({error:'METHOD'},405);
  if(req.method!=='POST')return json({error:'METHOD'},405);
  const data=await readContext(req);if(!data)return json({error:'INVALID_TEXT_OR_CONSENT'},400);
  const r=await quota.fetch('https://quota.internal/context-reserve',{method:'POST'});
  if(!r.ok)return json({error:r.status===429?'LIMIT':'QUOTA'},r.status===429?429:503);
  const {remaining}=await r.json();const start=Date.now();
  try{const answer=await generateContext(env.AI,data);if(!answer)return json({error:'AI_RESPONSE',heard:data.heard,remaining},502);
   return json({heard:data.heard,...answer,remaining,modelMs:Date.now()-start});
  }catch{return json({error:'AI_UNAVAILABLE',heard:data.heard,remaining},502);}
 }
 if(url.pathname==='/api/owner-ws'){
  if(req.method!=='GET'||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({error:'METHOD'},405);
  if(req.headers.get('Origin')!==chatOrigin&&req.headers.get('Origin')!==url.origin)return json({error:'ORIGIN'},403);
  if(!ready(env))return json({error:'NOT_CONFIGURED'},503);
  const pair=new WebSocketPair(),client=pair[0],server=pair[1];
  // Workers compatibility date defaults binary messages to Blob; PCM handler requires ArrayBuffer.
  server.binaryType='arraybuffer';
  server.accept();
  attachOwnerSocket(server,env,{
   authorize:code=>equal('Bearer '+code,'Bearer '+env.OWNER_ACCESS_CODE),
   reserve:async()=>{
    const quota=env.QUOTA.get(env.QUOTA.idFromName('panda-iat-owner-v1'));
    const res=await quota.fetch('https://quota.internal/reserve',{method:'POST'});
    if(!res.ok)throw Error(res.status===429?'LIMIT':'QUOTA');
    return (await res.json()).remaining;
   },
   open:async signal=>{
    return openVendorSocket(await signed(env),signal);
   },collect
  });
  return new Response(null,{status:101,webSocket:client});
 }
 const u=new URL(req.url),api=u.pathname==='/api/status'||u.pathname==='/api/transcribe'||u.pathname==='/api/transcribe-stream';
 const origin=req.headers.get('origin');
 if(!api||!origin||origin===u.origin)return route(req,env);
 if(origin!==chatOrigin)return json({error:'ORIGIN'},403);
 const cors={'Access-Control-Allow-Origin':chatOrigin,'Vary':'Origin'};
 if(req.method==='OPTIONS'){
  const requested=req.headers.get('Access-Control-Request-Method');
  if(requested!==(u.pathname==='/api/status'?'GET':'POST'))return json({error:'METHOD'},405);
  return new Response(null,{status:204,headers:{...cors,'Access-Control-Allow-Methods':requested,'Access-Control-Allow-Headers':'Authorization, Content-Type, X-Panda-Consent','Access-Control-Max-Age':'600'}});
 }
 const out=await route(req,env),h=new Headers(out.headers);
 for(const [k,v] of Object.entries(cors))h.set(k,v);
 return new Response(out.body,{status:out.status,headers:h});
}};
