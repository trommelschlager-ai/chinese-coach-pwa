// Opt-in, personless technical telemetry. No SDK, cookies, replay or raw speech.
const EVENT='panda_voice_diagnostic';
const stages=new Set(['ready','mic_start','mic_ready','speech_end','asr_result','asr_failure','audio_start','audio_playing','audio_wait','audio_end','audio_failure','audio_turn_end','tone_start','tone_ready','tone_failure','tone_cancelled','dialog_submit','dialog_failure','intro_accepted']);
const engines=new Set(['browser','local','mp3','classic','ui','tone_raw','tone_syllables']);
const reasons=new Set(['not-allowed','service-not-allowed','network','no-speech','audio-capture','language-not-supported','aborted','empty','timeout','failed','missing','unknown']);
export function createDiagnostics({token='',enabled=false,mode='chat',send=globalThis.fetch?.bind(globalThis),now=()=>performance.now(),id=()=>globalThis.crypto.randomUUID()}={}){
 let visit='',count=0,pending=0;
 try{if(enabled&&token&&send)visit=id()}catch{}
 const surface=mode==='call'?'call':'chat';
 function emit(stage,engine,elapsed,reason){
  try{
   if(!visit||!stages.has(stage)||!engines.has(engine)||count>=200||pending>=4)return;
   const properties={$process_person_profile:false,$geoip_disable:true,stage,engine,surface};
   if(Number.isFinite(elapsed)&&elapsed>=0)properties.duration_ms=Math.min(120000,Math.round(elapsed));
   if(reason!==undefined)properties.reason=reasons.has(reason)?reason:'unknown';
   const body=JSON.stringify({api_key:token,distinct_id:visit,event:EVENT,properties});
   count++;pending++;
   Promise.resolve().then(()=>send('https://eu.i.posthog.com/i/v0/e',{method:'POST',body,headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',keepalive:true})).catch(()=>{}).finally(()=>{pending--});
  }catch{}
 }
 return Object.freeze({emit,mark:()=>{try{return now()}catch{return NaN}},elapsed:start=>{try{return now()-start}catch{return NaN}}});
}
export function pageDiagnostics(mode){
 try{
  const cfg=globalThis.PANDA_DIAGNOSTICS;
  return createDiagnostics({mode,enabled:cfg?.enabled===true,token:typeof cfg?.projectToken==='string'?cfg.projectToken:''});
 }catch{return createDiagnostics()}
}
