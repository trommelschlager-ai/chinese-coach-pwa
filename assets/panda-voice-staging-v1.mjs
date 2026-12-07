// Explicit, private, per-page consent. No secrets in URL, browser storage or logs.
import {connectStagingCallVoice} from './panda-call-voice-engine-v1.mjs';
export async function offerStagingVoice(){
 if(!isSecureContext||location.protocol!=='https:'||/(^|\.)github\.io$/i.test(location.hostname))return;
 let config;
 try{
  const r=await fetch('/v1/voice-pilot-config',{cache:'no-store',redirect:'error',credentials:'omit'});
  if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))return;
  config=await r.json();
 }catch{return;}
 if(config?.enabled!==true||config.providerId!=='azure-speech-stage-v1')return;
 const dialog=document.createElement('dialog');
 dialog.style.cssText='max-width:min(90vw,340px);border:0;border-radius:16px;padding:20px;font:16px system-ui;z-index:2147483647';
 const title=document.createElement('h2');title.textContent='Тест озвучки Panda';
 const info=document.createElement('p');info.textContent='Только общие учебные реплики отправляются на тестовый сервер. Личные фразы не отправляются. Голос Azure ещё требует проверки на слух.';
 const form=document.createElement('form');
 const input=document.createElement('input');input.type='password';input.autocomplete='off';input.required=true;input.placeholder='Временный код доступа';input.setAttribute('aria-label','Временный код доступа');input.style.cssText='width:100%;box-sizing:border-box;padding:12px';
 const status=document.createElement('p');status.setAttribute('role','status');
 const button=document.createElement('button');button.type='submit';button.textContent='Подключить тест';
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Отмена';cancel.onclick=()=>dialog.close();
 form.append(input,status,button,cancel);dialog.append(title,info,form);document.body.append(dialog);
 dialog.addEventListener('close',()=>{input.value='';dialog.remove();},{once:true});
 form.onsubmit=async e=>{
  e.preventDefault();button.disabled=true;const code=input.value.trim();input.value='';
  if(code.length<32){status.textContent='Неверный формат кода.';button.disabled=false;return;}
  try{
   const response=await fetch('/v1/voice-pilot-auth',{method:'POST',headers:{authorization:'Bearer '+code},cache:'no-store',redirect:'error',credentials:'omit'});
   if(!response.ok)throw Error('AUTH');
   await connectStagingCallVoice({providerId:config.providerId,getAccessToken:async()=>code});
   dialog.close();
  }catch{status.textContent='Тестовый сервер или код недоступен.';button.disabled=false;}
 };
 dialog.showModal();
}
