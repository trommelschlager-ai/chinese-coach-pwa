// Panda Voice Engine v1. Experimental; not wired into production.
// Provider-neutral. Never switch character voices or use browser TTS.
export const PROFILES=Object.freeze({
  classic:Object.freeze({voice:'zh-CN-XiaoxiaoNeural',rate:'-20%',volume:'+0%',pitch:'+0Hz',version:1}),
  street:Object.freeze({voice:'zh-CN-YunjianNeural',rate:'-15%',volume:'+10%',pitch:'+0Hz',version:1})
});
export const normalizeText=text=>String(text??'').normalize('NFC').trim();
export function createVoiceEngine({approved={},provider=null,cache=new Map(),enableGeneration=false,maxChars=300,maxCache=128}={}){
  const inflight=new Map();
  const validProfile=mode=>Object.hasOwn(PROFILES,mode)?PROFILES[mode]:null;
  const validAudio=blob=>blob instanceof Blob&&blob.size>0&&/^audio\/(mpeg|mp3|wav|ogg|webm|mp4)(;|$)/i.test(blob.type);
  const providerId=provider?.id||'none';
  const keyFor=(mode,text,profile)=>JSON.stringify([providerId,mode,profile.voice,profile.rate,profile.volume,profile.pitch,profile.version,text]);
  async function resolve({mode,text,allowCache=false}={}){
    const profile=validProfile(mode),phrase=normalizeText(text);
    if(!profile||!phrase)return {status:'invalid'};
    // Existing exact approved recordings always win. Adapters return the
    // approved clip for this character only, including any clip boundaries.
    const lookup=Object.hasOwn(approved,mode)?approved[mode]:null;
    const exact=typeof lookup==='function'?await lookup(phrase):null;
    if(exact?.src)return {...exact,status:'ready',origin:'approved',mode};
    if(!enableGeneration||!provider||typeof provider.synthesize!=='function')return {status:'missing',mode};
    if(Array.from(phrase).length>maxChars)return {status:'too-long',mode};
    const key=keyFor(mode,phrase,profile);
    if(allowCache){
      try{const saved=await cache.get(key);if(validAudio(saved))return {status:'ready',origin:'cache',blob:saved,mode};}catch{}
    }
    const pendingKey=JSON.stringify([key,allowCache===true]);
    if(inflight.has(pendingKey))return inflight.get(pendingKey);
    const task=Promise.resolve().then(async()=>{
      try{
        const blob=await provider.synthesize({text:phrase,profile,mode});
        if(!validAudio(blob))return {status:'unavailable',mode};
        if(allowCache){
          try{
            if(cache instanceof Map){
              if(maxCache>0){while(cache.size>=maxCache)cache.delete(cache.keys().next().value);cache.set(key,blob);}
            }else await cache.set(key,blob);
          }catch{}
        }
        return {status:'ready',origin:'generated',blob,mode};
      }catch{return {status:'unavailable',mode};}
    });
    inflight.set(pendingKey,task);
    try{return await task;}finally{inflight.delete(pendingKey);}
  }
  return Object.freeze({resolve,profile:validProfile});
}
