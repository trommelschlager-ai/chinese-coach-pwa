// Isolated free-chat bridge. No browser secrets, persistent learner storage or automatic audio.
import {validateInput,validateOutput} from './teacher.mjs';

export function createUnknownPhraseBridge({requestTutor, lookupReviewed, onCandidate, timeoutMs=5000}={}){
 let active=null;
 function cancel(){if(active)active.abort();active=null;}
 async function resolve({local,input,onlineConsent=false,online=true,saveConsent=false,mode='free-chat'}={}){
  cancel();
  const fallback=(reason)=>({kind:'local',value:local,reason});
  // Explicit unsupported result only; never intercept lesson scoring, silence, or uncertain recognition.
  if(mode!=='free-chat'||local?.kind!=='unsupported')return fallback('local-handled');
  const checked=validateInput(input);
  if(!checked)return fallback('invalid-input');
  if(checked.source==='speech'&&(checked.confidence===null||checked.confidence<.85))return fallback('confirm-transcript');
  const controller=new AbortController();active=controller;
  let timer;
  try{
   const work=async()=>{
    // The catalog adapter must use an editor-reviewed, context-compatible entry, not raw model output.
    const entry=typeof lookupReviewed==='function'?await lookupReviewed(checked,{signal:controller.signal}):null;
    if(controller.signal.aborted)return fallback('cancelled');
    if(entry?.reviewed===true){
     const answer=validateOutput(entry.answer,checked);
     if(answer)return {kind:'reviewed',answer:{...answer,origin:'reviewed-library'},audioPolicy:'approved-exact-only'};
    }
    if(!onlineConsent||!online||typeof requestTutor!=='function')return fallback('online-unavailable');
    const result=await requestTutor(checked,{signal:controller.signal});
    if(controller.signal.aborted)return fallback('cancelled');
    const answer=result?.ok===true?validateOutput(result.answer,checked):null;
    if(!answer)return fallback('model-unavailable');
    // Stage only upon explicit consent; no automatic promotion or publication.
    // The host must keep this private, obtain editorial/privacy review and discard personal content.
    if(saveConsent&&answer.status==='correct'&&typeof onCandidate==='function'){
     try{await onCandidate({learner:answer.learner,construction:answer.construction,reviewStatus:'pending'},{signal:controller.signal});}catch{/* conversation remains available */}
    }
    return controller.signal.aborted?fallback('cancelled'):{kind:'model',answer,reviewStatus:'unreviewed',audioPolicy:'approved-exact-only'};
   };
   const stopped=new Promise(resolve=>controller.signal.addEventListener('abort',()=>resolve(fallback('cancelled')),{once:true}));
   const timed=new Promise(resolve=>{timer=setTimeout(()=>{resolve(fallback('timeout'));controller.abort()},Math.max(1,timeoutMs))});
   return await Promise.race([work(),stopped,timed]);
  }catch{return fallback('model-unavailable')}
  finally{clearTimeout(timer);if(active===controller)active=null;}
 }
 return {resolve,cancel};
}

// Use a same-origin authenticated backend proxy only. Pilot token belongs on server.
export function createTutorTransport({fetchImpl=globalThis.fetch,path='/api/panda/tutor'}={}){
 if(!/^\/api\/[a-zA-Z0-9/_-]+$/.test(path))throw new Error('same-origin API path required');
 return async(input,{signal}={})=>{
  const response=await fetchImpl(path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal,cache:'no-store'});
  return response.ok?response.json():{ok:false,reason:'http-error'};
 };
}
