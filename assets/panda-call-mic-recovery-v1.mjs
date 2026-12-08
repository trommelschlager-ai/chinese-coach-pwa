// UI fallback for the active call only; no audio is collected or retried here.
 const style=`
 .panda-recovery-card[hidden]{display:none!important}
 .panda-recovery-card{box-sizing:border-box;position:fixed;z-index:2147481000;bottom:clamp(86px,14dvh,120px);left:50%;transform:translateX(-50%);width:min(calc(100% - 32px),370px);padding:12px;border:1px solid #706044;border-radius:17px;background:#15202f;color:#fff6eb;font:14px/1.32 system-ui,sans-serif;box-shadow:0 7px 26px #0008}
 .panda-recovery-card h3{margin:0 0 9px;font:650 15px/1.25 system-ui,sans-serif;color:#fff2de;text-align:left}
 .panda-recovery-actions{display:flex;gap:7px}
 .panda-recovery-card .panda-recover-act{flex:1;min-height:42px;border-radius:10px;border:1px solid #9a784d;padding:6px 4px;font:650 13px/1.2 system-ui,sans-serif;background:#30291f;color:#ffdfac;box-shadow:none}
 .panda-recovery-card .panda-recover-act.primary-recover{background:#eed39a;color:#201b19;border-color:#ffe6b6}
 .active-screen[data-recover-open] .call-feedback,.pgc-active[data-recover-open] .pgc-status{visibility:hidden}
 .active-screen[data-recover-open] [data-call-local]{display:none!important}
 `;
 let card=null,root=null;
 function clear(){
  if(card)card.remove();card=null;
  if(root)root.removeAttribute('data-recover-open');root=null;
 }
 document.addEventListener('click',e=>{if(e.target.closest?.('.pgc-speak,.pgc-hangup,.pgc-back,[data-call-mic],[data-call-end],[data-call-back]'))clear()},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&card)clear()});
 window.addEventListener('pagehide',clear);
export function offerPandaMicRecovery(kind){
  clear();
  root=document.querySelector(kind==='street'?'.active-screen':'.pgc-active:not([hidden])');
  if(!root||!root.getClientRects().length)return;
  const street=root.classList.contains('active-screen');
  const plain=root.querySelector(street?'[data-call-write]':'.pgc-write-menu');
  const hints=root.querySelector(street?'[data-call-hint]':'.pgc-hint');
  if(!plain||!hints)return;
  if(!document.getElementById('panda-mic-recovery-style')){const s=document.createElement('style');s.id='panda-mic-recovery-style';s.textContent=style;document.head.append(s);}
  root.setAttribute('data-recover-open','1');
  card=document.createElement('section');card.className='panda-recovery-card';
  card.innerHTML='<h3 role="status">Не удалось разобрать ответ</h3><div class="panda-recovery-actions"><button type="button" class="panda-recover-act" data-recover-write>Написать</button><button type="button" class="panda-recover-act primary-recover" data-recover-pick>Выбрать фразу</button></div>';
  root.append(card);
  card.querySelector('[data-recover-write]').onclick=()=>{clear();plain.click()};
  card.querySelector('[data-recover-pick]').onclick=()=>{clear();hints.click()};
}

