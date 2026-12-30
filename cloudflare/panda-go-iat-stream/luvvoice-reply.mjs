// Optional owner-only experiment; never put the vendor token in a browser.
const endpoint='https://luvvoice.com/api/v1/text-to-speech';
const MAX_AUDIO=1024*1024, MAX_JSON=MAX_AUDIO*2;
function settings(env){
 if(env?.PANDA_LUVVOICE_PILOT!=='yes'||typeof env.PANDA_LUVVOICE_API_TOKEN!=='string'||!env.PANDA_LUVVOICE_API_TOKEN.trim())return null;
 const v={};
 for(const key of ['rate','pitch','volume']){
  const raw=env['PANDA_LUVVOICE_'+key.toUpperCase()];
  if(typeof raw!=='string'||!/^[-+]?\d+$/.test(raw)||Math.abs(Number(raw))>50)return null;
  v[key]=Number(raw);
 }
 return v;
}
export const luvvoicePilotAvailable=env=>!!settings(env);
async function readBounded(res,max){
 if(Number(res.headers.get('content-length'))>max)throw Error('TTS_LIMIT');
 const reader=res.body?.getReader();if(!reader)throw Error('TTS_EMPTY');
 let n=0,parts=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max){await reader.cancel();throw Error('TTS_LIMIT')}parts.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(n);let i=0;for(const part of parts){bytes.set(part,i);i+=part.byteLength}return bytes;
}
function validMP3(bytes){
 return bytes.length>=100&&bytes.length<=MAX_AUDIO&&((bytes[0]===73&&bytes[1]===68&&bytes[2]===51)||(bytes[0]===255&&(bytes[1]&224)===224));
}
function encode(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
export async function resolveReplyVoice(result,env,{consent=false,request=globalThis.fetch}={}){
 const config=settings(env);
 if(result.voice||!consent||!config||typeof result.reply!=='string'||result.reply.length>160||!result.reply.trim())return result;
 const start=Date.now(),ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),5500);
 try{
  const res=await request(endpoint,{method:'POST',headers:{Authorization:'Bearer '+env.PANDA_LUVVOICE_API_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({text:result.reply,voice_id:'voice-093',voice_type:'standard',rate:config.rate,pitch:config.pitch,volume:config.volume}),redirect:'error',signal:ctl.signal});
  if(!res.ok)throw Error('TTS_UNAVAILABLE');
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await readBounded(res,MAX_JSON)));
  if(data?.success!==true)throw Error('TTS_UNAVAILABLE');
  let bytes;
  if(typeof data.audio_data==='string'){
   if(data.audio_data.length>Math.ceil(MAX_AUDIO/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(data.audio_data))throw Error('BAD_AUDIO');
   bytes=Uint8Array.from(atob(data.audio_data),c=>c.charCodeAt(0));
  }else if(typeof data.audio_url==='string'){
   const url=new URL(data.audio_url);
   if(url.protocol!=='https:'||url.hostname!=='cdn.luvvoice.com'||url.port||url.username||url.password||url.hash)throw Error('TTS_HOST');
   const audio=await request(url.href,{method:'GET',redirect:'error',signal:ctl.signal});
   if(!audio.ok||!/^audio\/(?:mpeg|mp3)(?:;|$)/i.test(audio.headers.get('Content-Type')||''))throw Error('BAD_AUDIO');
   bytes=await readBounded(audio,MAX_AUDIO);
  }else throw Error('BAD_AUDIO');
  if(!validMP3(bytes))throw Error('BAD_AUDIO');
  return {...result,voice:{zh:result.reply,audioBase64:encode(bytes),origin:'luvvoice-pilot'},ttsMs:Date.now()-start};
 }catch{return {...result,ttsUnavailable:true,ttsMs:Date.now()-start}}
 finally{clearTimeout(timer)}
}
