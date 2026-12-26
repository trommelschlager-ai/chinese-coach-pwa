import {isLocalCallVoiceEnabled,resolveLocalCallAudio} from './panda-call-voice-engine-v1.mjs';
// Reusable classic HSK1/2 call voice controller; never used by Panda Street.
import {lookupApprovedPandaVoice} from './panda-approved-voice-registry-v516.mjs?v=546';
import {selectCallReaction} from './panda-ai-call-reactions-v1.mjs?v=2';

export function createCallVoicePlayer({resolveLine,chooseReaction,audioFactory=src=>new Audio(src),stopMic=()=>{},onState=()=>{},onUtterance=()=>{},timeoutMs=12000,pilot=false}={}){
 if(typeof resolveLine!=="function"||typeof chooseReaction!=="function")throw TypeError("Exact voice resolver and context selector required");
 let generation=0,active=null,lastId=null,busy=false,muted=false,sinkId='';
 const clear=()=>{if(active){const item=active;active=null;item.finish("cancelled");}};
 function cancel(){generation++;clear();busy=false;onUtterance(null);onState("idle");}
 function playClip(src,rate,token,caption){return new Promise(resolve=>{
  if(token!==generation){resolve("cancelled");return}
  let a;try{a=audioFactory(src);a.playbackRate=rate;a.muted=muted;a.volume=1;if("preservesPitch" in a)a.preservesPitch=true;if(sinkId&&typeof a.setSinkId==='function')Promise.resolve(a.setSinkId(sinkId)).catch(()=>{});}catch{resolve("failed");return}
  let timer,finished=false;
  const finish=status=>{if(finished)return;finished=true;clearTimeout(timer);a.onplaying=a.onended=a.onerror=null;try{a.pause()}catch{}if(active?.audio===a)active=null;resolve(status);};
  active={audio:a,finish};
  a.onplaying=()=>{onUtterance(caption||null);if(pilot&&typeof window!=='undefined'&&typeof window.CustomEvent==='function')window.dispatchEvent(new CustomEvent('panda-ai-classic-voice-playing',{detail:a}));};a.onended=()=>finish("played");a.onerror=()=>finish("failed");
  timer=setTimeout(()=>finish("failed"),timeoutMs);
  const start=()=>{if(token!==generation){finish("cancelled");return}try{Promise.resolve(a.play()).catch(()=>finish("failed"))}catch{finish("failed")}};
  try{if(sinkId&&typeof a.setSinkId==='function')Promise.resolve(a.setSinkId(sinkId)).then(start,start);else start()}catch{start()}
 });}
 async function playTurn({event,line,rate}={}){
  if(event?.mode!=="classic"||![1,2].includes(event.level))return {status:"unsupported"};
  cancel();const token=generation;
  const text=typeof line==='string'?line:(line?.hanzi||line?.panda||line?.audioKey||'');
  let exact=text?resolveLine(text):null;
  let generated=null;
  const dynamic=!!text&&!exact?.src&&isLocalCallVoiceEnabled();
  if(dynamic){busy=true;stopMic();onState('preparing');generated=await resolveLocalCallAudio('classic',text,{isCurrent:()=>token===generation});if(token!==generation){generated?.release();return {status:'cancelled'};}if(generated)exact=generated;}
  const lineMissing=!!text&&!exact?.src;
  const reaction=chooseReaction(event,lastId,{pilot:pilot===true});
  if(lineMissing&&!reaction?.src){busy=false;onState("idle");return {status:"missing-line"};}
  if(!exact?.src&&!reaction?.src){busy=false;onState("idle");return {status:"missing-audio"};}
  const speed=[.6,.8,1,1.2].includes(rate)?rate:event.level===1?.8:1;
  busy=true;
  try{
   stopMic();onState("speaking");
   let reactionResult=null;
   if(reaction?.src&&reaction.src!==exact?.src){
    reactionResult=await playClip(reaction.src,speed,token,{hanzi:reaction.zh,pinyin:reaction.pinyin||'',ru:reaction.ru||''});
    if(token!==generation)return {status:"cancelled"};
    if(reactionResult==="played")lastId=reaction.id;
   }
   let lineResult=null;
   if(exact?.src){
    lineResult=await playClip(exact.src,["generated","cache"].includes(generated?.origin)?1:speed,token,{hanzi:typeof line==='string'?line:(line.hanzi||line.panda||text),pinyin:line?.pinyin||'',ru:line?.ru||''});
    if(token!==generation)return {status:"cancelled",reactionResult};
   }
   return {status:lineMissing?"missing-line":lineResult||reactionResult||"missing-audio",reactionResult,lineResult};
  }finally{generated?.release();if(token===generation){busy=false;onUtterance(null);onState("idle");}}
 }
 function setMuted(value){muted=!!value;if(active?.audio)active.audio.muted=muted;return muted;}
 async function selectAudioOutput(){
  const devices=globalThis.navigator?.mediaDevices;
  if(typeof devices?.selectAudioOutput!=='function')return false;
  const device=await devices.selectAudioOutput();if(!device?.deviceId)return false;sinkId=device.deviceId;
  if(active?.audio&&typeof active.audio.setSinkId==='function')await active.audio.setSinkId(sinkId);
  return sinkId;
 }
 return Object.freeze({playTurn,cancel,isBusy:()=>busy,isMuted:()=>muted,setMuted,canSelectAudioOutput:()=>typeof globalThis.navigator?.mediaDevices?.selectAudioOutput==='function'&&typeof globalThis.HTMLMediaElement?.prototype?.setSinkId==='function',selectAudioOutput});
}
export function createClassicCallVoice(options={}){
 // My Day is a released lesson, not a listening-QA pilot. Keep the exact
 // approved question and approved reactions, but never play pending clips.
 const dayLesson=new URLSearchParams(globalThis.location?.search||'').get('practice')==='day';
 return createCallVoicePlayer({...options,resolveLine:lookupApprovedPandaVoice,chooseReaction:(event,lastId,flags)=>selectCallReaction(event,lastId,dayLesson?{...flags,pilot:false}:flags)});
}

