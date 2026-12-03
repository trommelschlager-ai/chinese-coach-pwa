// Reusable classic HSK1/2 call voice controller; no live screen wiring yet.
// Exact prerecorded audio only. Pilot-only reactions require explicit opt-in.
import {lookupApprovedPandaVoice} from './panda-approved-voice-registry-v516.mjs?v=546';
import {selectCallReaction} from './panda-ai-call-reactions-v1.mjs';
export function createCallVoicePlayer({resolveLine,chooseReaction,audioFactory=src=>new Audio(src),stopMic=()=>{},onState=()=>{},timeoutMs=12000,pilot=false}={}){
 if(typeof resolveLine!=="function"||typeof chooseReaction!=="function")throw TypeError("Exact voice resolver and context selector required");
 let generation=0,active=null,lastId=null,busy=false;
 const clear=()=>{if(active){const item=active;active=null;item.finish("cancelled");}};
 function cancel(){generation++;clear();busy=false;onState("idle");}
 function playClip(src,rate,token){return new Promise(resolve=>{
  if(token!==generation){resolve("cancelled");return}
  let a;try{a=audioFactory(src);a.playbackRate=rate;if("preservesPitch" in a)a.preservesPitch=true;}catch{resolve("failed");return}
  let timer,finished=false;
  const finish=status=>{if(finished)return;finished=true;clearTimeout(timer);a.onended=a.onerror=null;try{a.pause()}catch{}if(active?.audio===a)active=null;resolve(status);};
  active={audio:a,finish};
  a.onended=()=>finish("played");a.onerror=()=>finish("failed");
  timer=setTimeout(()=>finish("failed"),timeoutMs);
  try{Promise.resolve(a.play()).catch(()=>finish("failed"))}catch{finish("failed")}
 });}
 async function playTurn({event,line,rate}={}){
  if(event?.mode!=="classic"||![1,2].includes(event.level))return {status:"unsupported"};
  cancel();const token=generation;
  const exact=typeof line==="string"&&line.trim()?resolveLine(line):null;
  if(line&&!exact?.src)return {status:"missing-line"};
  const reaction=chooseReaction(event,lastId,{pilot:pilot===true});
  if(!exact?.src&&!reaction?.src)return {status:"missing-audio"};
  const speed=[.6,.8,1,1.2].includes(rate)?rate:event.level===1?.8:1;
  busy=true;
  try{
   stopMic();onState("speaking");
   let reactionResult=null;
   if(reaction?.src&&reaction.src!==exact?.src){reactionResult=await playClip(reaction.src,speed,token);if(token!==generation)return {status:"cancelled"};if(reactionResult==="played")lastId=reaction.id;}
   if(exact?.src){const result=await playClip(exact.src,speed,token);if(token!==generation)return {status:"cancelled"};return {status:result,reactionResult};}
   return {status:reactionResult||"missing-audio",reactionResult};
  }finally{if(token===generation){busy=false;onState("idle");}}
 }
 return Object.freeze({playTurn,cancel,isBusy:()=>busy});
}
export function createClassicCallVoice(options={}){return createCallVoicePlayer({...options,resolveLine:lookupApprovedPandaVoice,chooseReaction:selectCallReaction})}
