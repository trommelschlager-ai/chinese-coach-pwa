// Local test wiring only. Production remains approved-MP3-only.
// A staging host must explicitly provide a licensed, authenticated provider
// before this can be enabled outside localhost.
// Load experimental dependencies only when requested; ordinary offline calls need no new imports.
let catalogPromise;
const getCatalog=()=>catalogPromise??=import('./panda-voice-reusable-catalog-v1.mjs').catch(()=>{catalogPromise=null;return null;});
let engine=null,cacheReusable=false,publicOnly=false;
export async function enableLocalCachedCallVoice({provider,cache}={}){
 if(!['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname))throw new Error('LOCAL_TEST_ONLY');
 const [{createVoiceEngine},{createPersistentVoiceCache}]=await Promise.all([import('./panda-voice-engine-v1.mjs'),import('./panda-voice-cache-v1.mjs')]);
 cache??=createPersistentVoiceCache();
 const value=createVoiceEngine({provider,cache,enableGeneration:true});
 enableLocalCallVoice(value,{cacheReusable:true});
 return Object.freeze({stats:value.stats,cacheStats:()=>cache.stats?.(),clearCache:()=>cache.clear?.()});
}
// Dedicated HTTPS staging origin only; no embedded or stored access credentials.
export async function connectStagingCallVoice({getAccessToken,providerId,cache,request=globalThis.fetch}={}){
 const loc=globalThis.location;
 if(!globalThis.isSecureContext||loc?.protocol!=='https:'||/(^|\.)github\.io$/i.test(loc.hostname))throw new Error('PRIVATE_HTTPS_STAGE_REQUIRED');
 if(typeof getAccessToken!=='function'||!/^azure-speech-stage-v1$/.test(providerId||''))throw new Error('AUTHENTICATED_STAGE_REQUIRED');
 const [{createVoiceEngine},{createPersistentVoiceCache},{createVoiceHttpProvider}]=await Promise.all([
  import('./panda-voice-engine-v1.mjs'),import('./panda-voice-cache-v1.mjs'),import('./panda-voice-http-provider-v1.mjs')
 ]);
 const provider=createVoiceHttpProvider({endpoint:new URL('/v1/tts',loc.origin).href,getAccessToken,request,id:providerId});
 cache??=createPersistentVoiceCache({name:'panda-voice-cache-azure-stage-v1'});
 const value=createVoiceEngine({provider,cache,enableGeneration:true});
 engine=value;cacheReusable=true;publicOnly=true;
 return Object.freeze({stats:value.stats,disconnect:()=>{if(engine===value)disableLocalCallVoice();}});
}
export function enableLocalCallVoice(value,{cacheReusable:allow=false}={}){
 if(!['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname))throw new Error('LOCAL_TEST_ONLY');
 if(typeof value?.resolve!=='function')throw new TypeError('Voice engine required');
 engine=value;cacheReusable=allow===true;publicOnly=false;
}
export function disableLocalCallVoice(){engine=null;cacheReusable=false;publicOnly=false;}
export function isLocalCallVoiceEnabled(){return !!engine;}
export async function resolveLocalCallAudio(mode,text,{isCurrent=()=>true,createUrl=b=>URL.createObjectURL(b),revokeUrl=u=>URL.revokeObjectURL(u)}={}){
 const current=engine;
 if(!current||!['classic','street'].includes(mode)||!isCurrent())return null;
 let result;
 try{
  const catalog=cacheReusable?await getCatalog():null;
  if(engine!==current||!isCurrent())return null;
  const reusable=catalog?.isReusableVoiceText?.(text)===true;
  if(publicOnly&&!reusable)return null;
  result=await current.resolve({mode,text,allowCache:cacheReusable&&reusable});
 }catch{return null;}
 if(engine!==current||!isCurrent()||result?.status!=='ready'||result.mode!==mode)return null;
 if(result.origin==='approved'&&result.src)return {src:result.src,origin:'approved',release(){}};
 if(!(result.blob instanceof Blob)||!['generated','cache'].includes(result.origin))return null;
 const src=createUrl(result.blob);let released=false;
 return {src,origin:result.origin,release(){if(!released){released=true;revokeUrl(src);}}};
}
