// Panda Voice Engine v1. Experimental; not wired into production.
// Provider-neutral. Never switch character voices or use browser TTS.
export const PROFILES=Object.freeze({
  classic:Object.freeze({voice:'zh-CN-XiaoxiaoNeural',rate:'-20%',volume:'+0%',pitch:'+0Hz',version:1}),
  street:Object.freeze({voice:'zh-CN-YunjianNeural',rate:'-15%',volume:'+10%',pitch:'+0Hz',version:1})
});
export const normalizeText=text=>String(text??'').normalize('NFC').trim();
export function createVoiceEngine({approved={},provider=null,cache=new Map(),enableGeneration=false,maxChars=300,maxCache=128,clock=Date.now,maxConcurrent=2}={}){
  const inflight=new Map();
  let blockedUntil=0,active=0,failures=0;
  const counts={approved:0,cached:0,generated:0,failed:0,blocked:0,coalesced:0};
  function fail(error){
    counts.failed++;failures++;
    const status=error?.status;
    const pause=status===403||status===401?300000:status===429?60000:status===503?30000:failures>=2?15000:0;
    const retry=Number.isFinite(error?.retryAfterMs)?Math.max(0,Math.min(900000,error.retryAfterMs)):0;
    blockedUntil=Math.max(blockedUntil,clock()+Math.max(pause,retry));
  }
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
    if(exact?.src){counts.approved++;return {...exact,status:'ready',origin:'approved',mode};}
    if(!enableGeneration||!provider||typeof provider.synthesize!=='function')return {status:'missing',mode};
    if(Array.from(phrase).length>maxChars)return {status:'too-long',mode};
    const key=keyFor(mode,phrase,profile);
    if(allowCache){
      try{const saved=await cache.get(key);if(validAudio(saved)){counts.cached++;return {status:'ready',origin:'cache',blob:saved,mode};}}catch{}
    }
    const pendingKey=JSON.stringify([key,allowCache===true]);
    if(inflight.has(pendingKey)){counts.coalesced++;return inflight.get(pendingKey);}
    if(clock()<blockedUntil||active>=maxConcurrent){counts.blocked++;return {status:'unavailable',mode,reason:clock()<blockedUntil?'cooldown':'busy'};}
    active++;
    const task=Promise.resolve().then(async()=>{
      try{
        const blob=await provider.synthesize({text:phrase,profile,mode});
        if(!validAudio(blob)){fail();return {status:'unavailable',mode};}
        failures=0;counts.generated++;
        if(allowCache){
          try{
            if(cache instanceof Map){
              if(maxCache>0){while(cache.size>=maxCache)cache.delete(cache.keys().next().value);cache.set(key,blob);}
            }else await cache.set(key,blob);
          }catch{}
        }
        return {status:'ready',origin:'generated',blob,mode};
      }catch(error){fail(error);return {status:'unavailable',mode};}
    });
    inflight.set(pendingKey,task);
    try{return await task;}finally{active--;inflight.delete(pendingKey);}
  }
  return Object.freeze({resolve,profile:validProfile,stats:()=>({...counts,active,cooldownMs:Math.max(0,blockedUntil-clock())})});
}
