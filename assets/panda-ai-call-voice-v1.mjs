import {createCallClipMeter} from './panda-call-animation-meter-v1.mjs';
// Reusable classic HSK1/2 call voice controller; never used by Panda Street.
import {lookupApprovedPandaVoice} from './panda-approved-voice-registry-v516.mjs?v=546';
import {selectCallReaction} from './panda-ai-call-reactions-v1.mjs?v=2';

export function createCallVoicePlayer({resolveLine,chooseReaction,audioFactory=src=>new Audio(src),stopMic=()=>{},onState=()=>{},onUtterance=()=>{},timeoutMs=12000,pilot=false,animateCharacter=false}={}){
 if(typeof resolveLine!=="function"||typeof chooseReaction!=="function")throw TypeError("Exact voice resolver and context selector required");
 let generation=0,active=null,lastId=null,busy=false,muted=false,sinkId='';
 const clear=()=>{if(active){const item=active;active=null;item.finish("cancelled");}};
 function cancel(){generation++;clear();busy=false;onUtterance(null);onState("idle");}
 function playClip(src,rate,token,caption){return new Promise(resolve=>{
  if(token!==generation){resolve("cancelled");return}
  let a;try{a=audioFactory(src);a.playbackRate=rate;a.muted=muted;a.volume=1;if("preservesPitch" in a)a.preservesPitch=true;if(sinkId&&typeof a.setSinkId==='function')Promise.resolve(a.setSinkId(sinkId)).catch(()=>{});}catch{resolve("failed");return}
  const meter=animateCharacter?createCallClipMeter(a,src):null;
  let timer,finished=false;
  const finish=status=>{if(finished)return;finished=true;meter?.dispose();clearTimeout(timer);a.onplaying=a.onended=a.onerror=null;try{a.pause()}catch{}if(active?.audio===a)active=null;resolve(status);};
  active={audio:a,finish,meter};
  a.onplaying=()=>onUtterance(caption||null);a.onended=()=>finish("played");a.onerror=()=>finish("failed");
  timer=setTimeout(()=>finish("failed"),timeoutMs);
  const start=()=>{if(token!==generation){finish("cancelled");return}try{Promise.resolve(a.play()).catch(()=>finish("failed"))}catch{finish("failed")}};
  try{if(sinkId&&typeof a.setSinkId==='function')Promise.resolve(a.setSinkId(sinkId)).then(start,start);else start()}catch{start()}
 });}
 async function playTurn({event,line,rate}={}){
  if(event?.mode!=="classic"||![1,2].includes(event.level))return {status:"unsupported"};
  cancel();const token=generation;
  const text=typeof line==='string'?line:(line?.hanzi||line?.panda||line?.audioKey||'');
  const exact=text?resolveLine(text):null;
  const lineMissing=!!text&&!exact?.src;
  const reaction=chooseReaction(event,lastId,{pilot:pilot===true});
  if(lineMissing&&!reaction?.src)return {status:"missing-line"};
  if(!exact?.src&&!reaction?.src)return {status:"missing-audio"};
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
    lineResult=await playClip(exact.src,speed,token,{hanzi:typeof line==='string'?line:(line.hanzi||line.panda||text),pinyin:line?.pinyin||'',ru:line?.ru||''});
    if(token!==generation)return {status:"cancelled",reactionResult};
   }
   return {status:lineMissing?"missing-line":lineResult||reactionResult||"missing-audio",reactionResult,lineResult};
  }finally{if(token===generation){busy=false;onUtterance(null);onState("idle");}}
 }
 function setMuted(value){muted=!!value;if(active?.audio)active.audio.muted=muted;return muted;}
 async function selectAudioOutput(){
  const devices=globalThis.navigator?.mediaDevices;
  if(typeof devices?.selectAudioOutput!=='function')return false;
  const device=await devices.selectAudioOutput();if(!device?.deviceId)return false;sinkId=device.deviceId;
  if(active?.audio&&typeof active.audio.setSinkId==='function')await active.audio.setSinkId(sinkId);
  return sinkId;
 }
 return Object.freeze({playTurn,cancel,isBusy:()=>busy,animationLevel:()=>active?.meter?.level()??0,isMuted:()=>muted,setMuted,canSelectAudioOutput:()=>typeof globalThis.navigator?.mediaDevices?.selectAudioOutput==='function'&&typeof globalThis.HTMLMediaElement?.prototype?.setSinkId==='function',selectAudioOutput});
}
export function createClassicCallVoice(options={}){return createCallVoicePlayer({...options,resolveLine:lookupApprovedPandaVoice,chooseReaction:selectCallReaction})}
