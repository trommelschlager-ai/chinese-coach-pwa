// Local test wiring only. Production remains approved-MP3-only.
// A staging host must explicitly provide a licensed, authenticated provider
// before this can be enabled outside localhost.
import {createPersistentVoiceCache} from './panda-voice-cache-v1.mjs';
import {createVoiceEngine,normalizeText} from './panda-voice-engine-v1.mjs';
// Reviewed, context-independent utterances only. Never infer cache consent from free text.
const reusable=new Set(['今天我们一起练习三个新句子吧。','好，那你先忙吧！','我还没理解。你能换个说法吗？','太好了！你今天有什么计划？','我们慢慢来。','请再说一遍。']);
let engine=null,cacheReusable=false;
export function enableLocalCachedCallVoice({provider,cache=createPersistentVoiceCache()}={}){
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
 try{result=await current.resolve({mode,text,allowCache:cacheReusable&&reusable.has(normalizeText(text))});}catch{return null;}
 if(engine!==current||!isCurrent()||result?.status!=='ready'||result.mode!==mode)return null;
 if(result.origin==='approved'&&result.src)return {src:result.src,origin:'approved',release(){}};
 if(!(result.blob instanceof Blob)||!['generated','cache'].includes(result.origin))return null;
 const src=createUrl(result.blob);let released=false;
 return {src,origin:result.origin,release(){if(!released){released=true;revokeUrl(src);}}};
}
