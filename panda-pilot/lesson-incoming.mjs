// The Go lesson retains its own progress and navigation while the approved
// Panda AI screen is open. This is not the separate Street call shell.
let active;
function openCall(input,onClose){
 if(active)return;
 const url=new URL(input,location.href);
 if(url.origin!==location.origin||!url.pathname.endsWith('/panda-voice-pilot.html')||url.searchParams.get('call')!=='1')return;
 url.searchParams.set('embed','go-lesson-step');
 const dialog=document.createElement('dialog');
 dialog.setAttribute('aria-label','Входящий звонок Panda AI');
 dialog.style.cssText='position:fixed;inset:0;box-sizing:border-box;width:100%;height:100%;max-width:none;max-height:none;padding:0;margin:0;border:0;background:#10131c;overflow:hidden;color:white;';
 const iframe=document.createElement('iframe');
 iframe.title='Входящий звонок Panda AI';
 iframe.allow='microphone; autoplay';
 iframe.style.cssText='display:block;width:100%;height:100%;border:0;';
 const fallback=document.createElement('button');
 fallback.type='button';fallback.textContent='Пропустить и продолжить';
 fallback.style.cssText='position:absolute;bottom:max(14px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);min-height:44px;padding:6px 18px;border:1px solid #e4c784;border-radius:14px;background:#1b202d;color:white;font:600 14px system-ui;';
 const controls=document.createElement('div');
 controls.style.cssText='position:absolute;bottom:max(14px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);display:flex;gap:8px;max-width:95%;';
 const standalone=document.createElement('a');
 const standaloneUrl=new URL(url);
 standaloneUrl.searchParams.delete('embed');
 standalone.href=standaloneUrl.href;
 standalone.textContent='Открыть звонок';
 standalone.style.cssText=fallback.style.cssText.replace(/position:absolute;.*?min-height:/,'min-height:')+'display:grid;place-items:center;text-decoration:none;';
 fallback.style.position='static';
 fallback.style.transform='none';
 controls.append(standalone,fallback);
 dialog.append(iframe,controls);
 document.body.append(dialog);active=dialog;
 function finish(action){
  if(active!==dialog)return;
  window.removeEventListener('message',receive);
  dialog.close();dialog.remove();active=null;
  onClose?.(action);
 }
 function receive(e){
  if(e.origin!==url.origin||e.source!==iframe.contentWindow||e.data?.type!=='panda-go-lesson-call')return;
  if(e.data.action==='ready'){controls.hidden=true;controls.style.display='none';return}
  if(['back','skip','hangup'].includes(e.data.action))finish(e.data.action);
 }
 window.addEventListener('message',receive);
 fallback.onclick=()=>finish('skip');
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish('back')});
 iframe.src=url.href;
 dialog.showModal();
}
const HSK2={
 'hsk2-about-me.html':'?call=1&topic=1&from=hsk2-about-me',
 'hsk2-lesson1.html':'?call=1&practice=day&from=hsk2-lesson1',
 'hsk2-lesson3-work-study-preview.html':3,'hsk2-lesson4-hobby-preview.html':4,
 'hsk2-lesson5-friends-v2.html':5,'hsk2-lesson6-yesterday-preview.html':6,
 'hsk2-lesson7-future-preview.html':7,'hsk2-lesson8-shop-preview.html':8,
 'hsk2-lesson9-health-preview.html':9,'hsk2-lesson10-relationships-preview.html':10
};
export function mountHsk2(){
 const path=location.pathname.split('/').pop(),mapping=HSK2[path];
 const app=document.getElementById('app');
 if(!mapping||!app||!window.PandaGoHSK2Preview||app.dataset.goIncomingBound)return;
 const route='./panda-voice-pilot.html'+(typeof mapping==='number'?'?call=1&from=hsk2-course&unit='+mapping:mapping);
 app.dataset.goIncomingBound='1';
 let previous=Number(app.dataset.view),shown=previous===8;
 const update=()=>{
  const now=Number(app.dataset.view);
  if(now!==8){previous=now;shown=false;return}
  // Explicit result offer, not links on the cover or in genuine exercises.
  const link=app.querySelector('a[href*="panda-voice-pilot.html?call=1"]');
  if(shown||!link)return;
  shown=true;
  const origin=previous;
  openCall(route,action=>{
   if(action==='back'&&Number.isInteger(origin)&&origin>=1&&origin<8){
    window.PandaGoHSK2Preview.goToStep(origin);
   }
  });
 };
 new MutationObserver(update).observe(app,{attributes:true,attributeFilter:['data-view'],childList:true,subtree:true});
 app.addEventListener('click',event=>{
  const a=event.target.closest?.('a[href*="panda-voice-pilot.html?call=1"]');
  if(!a||Number(app.dataset.view)!==8||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();openCall(route);
 });
}
export function mountHsk1(shell,section,lesson){
 const resultsHash='#panda-ai-results';
 const route='./panda-voice-pilot.html?call=1&from=hsk1-course&lesson='+lesson+'&entry=lesson-call-step';
 let shown=location.hash===resultsHash;
 const update=()=>{
  const actions=section.querySelector('.pg-lesson-complete-actions');
  if(!actions){shown=false;return}
  let link=actions.querySelector('a[href*="panda-voice-pilot.html?call=1"]');
  if(!link){link=document.createElement('a');link.className='pg-end-back';link.textContent='🐼 Звонок с Panda AI';link.href=route;actions.prepend(link)}
  if(shown||location.hash===resultsHash)return;
  shown=true;
  openCall(route,action=>{
   if(action!=='back')return;
   const prev=shell.querySelector('#pg-back,#pg3-prev,#pg5-prev');
   if(prev&&!prev.disabled)prev.click();
  });
 };
 new MutationObserver(update).observe(section,{childList:true,subtree:true});
 section.addEventListener('click',event=>{
  const link=event.target.closest?.('.pg-lesson-complete-actions a[href*="panda-voice-pilot.html?call=1"]');
  if(!link||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();openCall(route);
 });
 update();
}
