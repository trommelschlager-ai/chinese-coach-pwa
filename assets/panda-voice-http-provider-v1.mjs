// Experimental authenticated TTS transport. No credentials persisted.
export function createVoiceHttpProvider({endpoint,getAccessToken,request=globalThis.fetch,timeoutMs=12000,maxBytes=2*1024*1024,id='panda-tts-http-v1'}={}){
 const url=new URL(endpoint);
 const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
 if((url.protocol!=='https:'&&!(local&&url.protocol==='http:'))||url.username||url.password||url.search||url.hash||url.pathname!=='/v1/tts')throw new TypeError('Invalid TTS endpoint');
 if(typeof getAccessToken!=='function'||typeof request!=='function')throw new TypeError('Authenticated transport required');
 return Object.freeze({id,async synthesize({mode,text}){
  if(!['classic','street'].includes(mode)||typeof text!=='string'||!text.trim()||[...text].length>300)throw new TypeError('Invalid utterance');
  const token=await getAccessToken();
  if(typeof token!=='string'||!token.trim())throw new Error('AUTH_REQUIRED');
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),timeoutMs);
  try{
   const response=await request(url.href,{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({mode,text}),signal:ctl.signal,cache:'no-store',redirect:'error',credentials:'omit'});
   if(!response.ok){
    const error=new Error('TTS_UNAVAILABLE');error.status=response.status;
    const retry=response.headers.get('retry-after');
    if(retry!==null){const seconds=Number(retry);if(Number.isFinite(seconds))error.retryAfterMs=Math.max(0,seconds*1000);else{const date=Date.parse(retry);if(Number.isFinite(date))error.retryAfterMs=Math.max(0,date-Date.now());}}
    throw error;
   }
   if(response.headers.get('x-panda-voice')!==(mode==='classic'?'zh-CN-XiaoxiaoNeural':'zh-CN-YunjianNeural'))throw new Error('VOICE_MISMATCH');
   if(!/^audio\/mpeg(?:;|$)/i.test(response.headers.get('content-type')||''))throw new Error('BAD_AUDIO');
   const size=Number(response.headers.get('content-length'));
   if(size>maxBytes)throw new Error('AUDIO_LIMIT');
   const reader=response.body?.getReader();
   if(!reader)throw new Error('BAD_AUDIO');
   const chunks=[];let total=0;
   try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>maxBytes){await reader.cancel();throw new Error('AUDIO_LIMIT');}chunks.push(value);}}finally{reader.releaseLock();}
   if(!total)throw new Error('BAD_AUDIO');
   return new Blob(chunks,{type:'audio/mpeg'});
  }finally{clearTimeout(timer);}
 }});
}
