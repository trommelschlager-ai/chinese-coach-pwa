// Local test wiring only. Production remains approved-MP3-only.
// A staging host must explicitly provide a licensed, authenticated provider
// before this can be enabled outside localhost.
// Load experimental dependencies only when requested; ordinary offline calls need no new imports.
let catalogPromise;
const getCatalog=()=>catalogPromise??=import('./panda-voice-reusable-catalog-v1.mjs').catch(()=>{catalogPromise=null;return null;});
let engine=null,cacheReusable=false;
export async function enableLocalCachedCallVoice({provider,cache}={}){
 if(!['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname))throw new Error('LOCAL_TEST_ONLY');
 const [{createVoiceEngine},{createPersistentVoiceCache}]=await Promise.all([import('./panda-voice-engine-v1.mjs'),import('./panda-voice-cache-v1.mjs')]);
 cache??=createPersistentVoiceCache();
 const value=createVoiceEngine({provider,cache,enableGeneration:true});
 enableLocalCallVoice(value,{cacheReusable:true});
 return Object.freeze({stats:value.stats,cacheStats:()=>cache.stats?.(),clearCache:()=>cache.clear?.()});
}
export function enableLocalCallVoice(value,{cacheReusable:allow=false}={}){
 if(!['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname))throw new Error('LOCAL_TEST_ONLY');
 if(typeof value?.resolve!=='function')throw new TypeError('Voice engine required');
 engine=value;cacheReusable=allow===true;
}
export function disableLocalCallVoice(){engine=null;cacheReusable=false;}
export function isLocalCallVoiceEnabled(){return !!engine;}
export async function resolveLocalCallAudio(mode,text,{isCurrent=()=>true,createUrl=b=>URL.createObjectURL(b),revokeUrl=u=>URL.revokeObjectURL(u)}={}){
 const current=engine;
 if(!current||!['classic','street'].includes(mode)||!isCurrent())return null;
 let result;
 try{
  const catalog=cacheReusable?await getCatalog():null;
  if(engine!==current||!isCurrent())return null;
  result=await current.resolve({mode,text,allowCache:cacheReusable&&catalog?.isReusableVoiceText?.(text)===true});
 }catch{return null;}
 if(engine!==current||!isCurrent()||result?.status!=='ready'||result.mode!==mode)return null;
 if(result.origin==='approved'&&result.src)return {src:result.src,origin:'approved',release(){}};
 if(!(result.blob instanceof Blob)||!['generated','cache'].includes(result.origin))return null;
 const src=createUrl(result.blob);let released=false;
 return {src,origin:result.origin,release(){if(!released){released=true;revokeUrl(src);}}};
}
