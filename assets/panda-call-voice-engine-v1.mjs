// Local test wiring only. Production remains approved-MP3-only.
// A staging host must explicitly provide a licensed, authenticated provider
// before this can be enabled outside localhost.
let engine=null;
export function enableLocalCallVoice(value){
 if(!['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname))throw new Error('LOCAL_TEST_ONLY');
 if(typeof value?.resolve!=='function')throw new TypeError('Voice engine required');
 engine=value;
}
export function disableLocalCallVoice(){engine=null;}
export function isLocalCallVoiceEnabled(){return !!engine;}
export async function resolveLocalCallAudio(mode,text,{isCurrent=()=>true,createUrl=b=>URL.createObjectURL(b),revokeUrl=u=>URL.revokeObjectURL(u)}={}){
 const current=engine;
 if(!current||!['classic','street'].includes(mode)||!isCurrent())return null;
 let result;
 try{result=await current.resolve({mode,text,allowCache:false});}catch{return null;}
 if(engine!==current||!isCurrent()||result?.status!=='ready'||result.mode!==mode)return null;
 if(result.origin==='approved'&&result.src)return {src:result.src,origin:'approved',release(){}};
 if(!(result.blob instanceof Blob)||!['generated','cache'].includes(result.origin))return null;
 const src=createUrl(result.blob);let released=false;
 return {src,origin:result.origin,release(){if(!released){released=true;revokeUrl(src);}}};
}
