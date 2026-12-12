import {createClassicCallVoice as create} from './panda-ai-call-voice-v1.mjs?v=3&base=1';
import {lookupApprovedPandaVoice} from './panda-approved-voice-registry-v516.mjs?v=546';
import {selectCallReaction} from './panda-ai-call-reactions-v1.mjs?v=2';
const ready=new Map(),cancel=new AbortController();
const absolute=src=>new URL(src,document.baseURI).href;
let started=false;
function warm(){
 if(started||navigator.connection?.saveData||document.hidden)return;
 started=true;
 const reaction=selectCallReaction({mode:'classic',level:1,kind:'correct',confirmed:true},null,{pilot:true});
 const line=lookupApprovedPandaVoice('你好吗？');
 for(const src of new Set([reaction?.src,line?.src].filter(Boolean))){
  const url=absolute(src);
  fetch(url,{cache:'default',priority:'low',credentials:'same-origin',signal:cancel.signal}).then(async r=>{
   const size=Number(r.headers.get('Content-Length'));
   if(!r.ok||size>256000)return;
   const blob=await r.blob();
   if(cancel.signal.aborted||blob.size<100||blob.size>256000||!/^audio\//i.test(blob.type))return;
   ready.set(url,URL.createObjectURL(blob));
  }).catch(()=>{});
 }
}
window.addEventListener('panda-ai-classic-voice-playing',warm,{once:true});
window.addEventListener('pagehide',event=>{if(event.persisted)return;cancel.abort();for(const url of ready.values())URL.revokeObjectURL(url);ready.clear();},{once:true});
export function createClassicCallVoice(options={}){
 return create({...options,audioFactory:src=>new Audio(ready.get(absolute(src))||src)});
}
