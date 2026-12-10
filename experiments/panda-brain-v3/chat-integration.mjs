// Private integration adapter; only explicit unsupported HSK2 free chat is eligible.
import {createUnknownPhraseBridge,createTutorTransport} from './unknown-phrase-bridge.mjs';
import {createPendingPhraseQueue} from './phrase-memory.mjs';

export function createChatIntegration({enabled=false,requestTutor,askOnline=()=>false,askSave=()=>false,
 storage,ownerId,online=()=>true,timeoutMs=5000}={}){
 let consent=null,save=false,queue=null;
 const bridge=createUnknownPhraseBridge({requestTutor,timeoutMs,onCandidate:(item,options)=>queue?.stage(item,options)});
 function cancel(){bridge.cancel()}
 function start({unsupported,mode,source,confidence,text,history=[],isCurrent,apply,fallback,loading}={}){
  if(!enabled||!unsupported||mode!=='free-chat'||!['typed','speech'].includes(source))return false;
  if(source==='speech'&&(!Number.isFinite(confidence)||confidence<.85))return false;
  if(!online())return false;
  if(consent===null){
   consent=askOnline()===true;
   if(consent&&storage&&ownerId){
    save=askSave()===true;
    if(save)try{queue=createPendingPhraseQueue({storage,ownerId,hasConsent:()=>save})}catch{save=false}
   }
  }
  if(!consent)return false;
  const turns=history.slice(-6).filter(x=>['you','panda'].includes(x.who)&&typeof x.hanzi==='string'&&x.hanzi.length<=200).map(x=>({role:x.who==='you'?'learner':'panda',text:x.hanzi}));
  loading?.();
  void bridge.resolve({local:{kind:'unsupported'},input:{text,source,confidence:source==='typed'?null:confidence,level:2,history:turns},mode,onlineConsent:consent,saveConsent:save,online:online()})
   .then(result=>{if(!isCurrent())return;if(result.kind==='model'||result.kind==='reviewed')apply(result);else if(result.reason!=='cancelled')fallback();})
   .catch(()=>{if(isCurrent())fallback()});
  return true;
 }
 return {start,cancel,disable(){consent=false;save=false;cancel()},clear(){queue?.clear();}};
}
export function createBrowserChatIntegration(){
 // GitHub Pages has no backend. Keep this disabled there and on ordinary routes.
 const url=new URL(location.href);
 const enabled=url.searchParams.get('brainPilot')==='1'&&url.protocol==='https:'&&!/(^|\.)github\.io$/i.test(url.hostname);
 let storage=null,ownerId=null;
 if(enabled)try{storage=localStorage;const key='panda-brain-v3-local-owner';ownerId=storage.getItem(key)||'device-'+crypto.randomUUID();storage.setItem(key,ownerId)}catch{storage=null;ownerId=null}
 return createChatIntegration({enabled,requestTutor:createTutorTransport(),storage,ownerId,online:()=>navigator.onLine!==false,
  askOnline:()=>confirm('Эксперимент Panda Brain: отправлять неизвестную фразу и до шести последних текстовых реплик внешнему ИИ? Аудио не передаётся. Ответы не проверены редактором. Согласие только до закрытия страницы.'),
  // Keep persistence disabled until a visible deletion control is wired to the chat.
  askSave:()=>false});
}
