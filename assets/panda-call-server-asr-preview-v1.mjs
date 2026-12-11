// Experimental network transport. No local neural ASR model, no provider secret.
// Caller must supply authenticated course-gateway URL and current student token.
// Do not send a recording until explicit network speech consent is granted.
export function createServerAsr({endpoint,getToken,decodePcm,fetcher=globalThis.fetch,consent=()=>false,timeoutMs=8000}){
 const url=new URL(endpoint);
 if(url.protocol!=='https:'&&!(url.protocol==='http:'&&url.hostname==='127.0.0.1'))throw Error('Secure ASR endpoint required');
 if(url.username||url.password||url.hash||url.search)throw Error('Invalid ASR endpoint');
 let pending=null,closed=false;
 async function transcribe(blob){
  if(closed||!consent())throw Error('Speech consent required');
  if(pending)throw Error('ASR busy');
  const controller=new AbortController();pending=controller;
  const timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
   const token=await getToken();
   if(typeof token!=='string'||!token.trim())throw Error('Student login required');
   const pcm=await decodePcm(blob);
   if(!pcm||pcm.length<3200||pcm.length>192000)return '';
   const data=new Uint8Array(pcm.length*2),view=new DataView(data.buffer);
   for(let i=0;i<pcm.length;i++)view.setInt16(i*2,Math.round(Math.max(-1,Math.min(1,pcm[i]))*32767),true);
   if(closed||controller.signal.aborted||!consent())throw Error('Speech cancelled');
   const response=await fetcher(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/octet-stream'},body:data,cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});
   if(!response.ok)throw Error('ASR unavailable: '+response.status);
   const result=await response.json();
   if(closed||controller.signal.aborted||!consent())throw Error('Speech cancelled');
   if(typeof result.text!=='string'||result.toneVerified!==false||result.contentVerified!==false)throw Error('Invalid ASR response');
   return result.text.trim().slice(0,160);
  }finally{clearTimeout(timer);if(pending===controller)pending=null;}
 }
 return Object.freeze({prepare:async()=>{if(closed||!consent())throw Error('Speech consent required');return true;},transcribe,isReady:()=>!closed&&consent(),dispose:()=>{closed=true;pending?.abort();}});
}
