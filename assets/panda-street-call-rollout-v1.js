/* Shared call shell for the published Street lessons. Lesson prompts and answers stay in their own engines. */
(()=>{
'use strict';
const base=new URL('./',document.currentScript.src);
const images=['panda-street-call-incoming-approved.webp','panda-street-call-active-approved.webp'].map(p=>new URL(p,base).href);
const icon=(d,view='0 0 64 64',fill='currentColor')=>'<svg aria-hidden="true" viewBox="'+view+'" fill="'+fill+'"><path '+(fill==='none'?'stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" ':'')+'d="'+d+'"/></svg>';
const hang=icon('M5 33C18 16 46 16 59 33l-7 12-11-3-2-9c-5-2-9-2-14 0l-2 9-11 3z');
const answer=icon('M22 8h-9a5 5 0 0 0-5 5c0 23 19 43 43 43a5 5 0 0 0 5-5v-9l-14-6-5 6c-7-3-12-8-15-15l6-5z');
const hintIcon=icon('M11 23h10m-9 4h8m-6 3h4m-6-10c0-3.1-4-4.1-4-9a8 8 0 1 1 16 0c0 4.9-4 5.9-4 9Z','0 0 32 32','none');
const esc=s=>String(s??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x]));
let node, clockId, rec, session=0, settings, playing, behind, returnFocus;
function cancelMic(){const old=rec;rec=null;try{old?.abort()}catch{}}
function silence(){if(playing){playing.pause();playing=null}window.PandaStreetCallVisual?.stop()}
function dispose(){cancelMic();silence();clearInterval(clockId);if(node){window.PandaStreetCallVisual?.mount(null);node.remove();node=null}if(behind){behind.inert=false;behind=null}if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});returnFocus=null}
function start(){dispose();session=Date.now();settings={py:true,ru:true,rate:1,sound:true}}
function ownAudio(a){if(!settings?.sound)return false;silence();playing=a;a.playbackRate=settings.rate;window.PandaStreetCallVisual?.track(a);return true}
const option=(id,label,mark,pressed='')=>'<button type="button" class="call-tool" data-ui="'+id+'" '+pressed+'><span class="tool-icon">'+mark+'</span><span>'+label+'</span></button>';
function mount(s){
 if(!settings)start();
 cancelMic();silence();clearInterval(clockId);node?.remove();
 const root=node=document.createElement('section');
 root.className='app street-shared-call';
 root.dataset.step='9';root.dataset.callPhase=s.phase;
 root.setAttribute('aria-label','Звонок Panda AI Street');root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');
 const baseContent='<button type="button" class="call-back" data-ui="close">← К уроку</button><div class="call-brand"><strong>Panda AI Street</strong></div>';
 if(s.phase==='incoming'){
  root.innerHTML='<div class="call-screen incoming-screen">'+baseContent+'<div class="incoming-art"><img alt="Panda Street" src="'+images[0]+'"></div><h2 lang="zh-Hans">熊猫来电</h2><p>Panda Street звонит...</p><p>Входящий видеозвонок</p><div class="call-ringing-actions"><button type="button" class="call-action decline" data-ui="close" aria-label="Отклонить звонок">'+hang+'</button><button type="button" class="call-action answer" data-ui="accept" aria-label="Ответить на звонок">'+answer+'</button><small>Отклонить</small><small>Ответить</small></div></div>';
 }else if(s.phase==='ended'){
  root.innerHTML='<div class="call-screen ended-screen">'+baseContent+'<div class="call-end-state"><h2>Разговор завершён</h2><p>'+esc(s.feedback)+'</p><button type="button" data-ui="close">Продолжить урок →</button></div></div>';
 }else{
  const q=s.question??[];const h=s.hint??[];
  const previous=s.reciprocal?('<div class="call-phrase street-previous-line"><strong lang="zh-Hans">'+esc(s.reciprocal[0])+'</strong><span data-copy="py" '+(settings.py?'':'hidden')+'>'+esc(s.reciprocal[1])+'</span><span data-copy="ru" '+(settings.ru?'':'hidden')+'>'+esc(s.reciprocal[2])+'</span></div>'):'';
  root.innerHTML='<div class="call-screen active-screen">'+baseContent+'<div class="active-art"><img alt="Panda Street" src="'+images[1]+'"><canvas class="street-call-motion" aria-hidden="true"></canvas></div><div class="active-call-title"><strong>Panda Street</strong><small>Разговор · <time></time></small></div>'+previous+'<div class="call-phrase"><strong lang="zh-Hans">'+esc(q[0])+'</strong><span data-copy="py" '+(settings.py?'':'hidden')+'>'+esc(q[1])+'</span><span data-copy="ru" '+(settings.ru?'':'hidden')+'>'+esc(q[2])+'</span></div><div class="street-call-middle"><button type="button" class="street-call-menu-button" data-ui="menu" aria-label="Меню звонка" aria-expanded="false">⋯</button><div class="street-call-tool-pane" hidden><div class="call-tools">'+option('py','Пиньинь','ā','aria-pressed="'+settings.py+'"')+option('ru','Перевод','文','aria-pressed="'+settings.ru+'"')+option('write','Написать','✎')+option('speed','Скорость '+settings.rate+'×','◷')+option('repeat','Повторить','⟳')+option('sound','Звук','♪','aria-pressed="'+settings.sound+'"')+'</div></div><div class="call-cue" hidden><b>Можно ответить: <span lang="zh-Hans">'+esc(h[0])+'</span></b><small>'+esc(h.slice(1).join(' · '))+'</small></div><form class="call-compose" hidden><label class="call-answer-label"><textarea rows="1" autocomplete="off" placeholder="Напиши по-китайски…" aria-label="Ответ панде"></textarea></label><button class="call-send" type="submit">Отправить</button></form><p class="call-feedback" id="street-shared-feedback" role="status">'+esc(s.feedback)+'</p></div><div class="call-bottom-controls"><button type="button" class="call-bottom" data-call-mic data-ui="mic" aria-pressed="false" aria-label="Говорить"><span>Говорить</span></button><button type="button" class="call-bottom" data-call-hint data-ui="hint" aria-expanded="false">'+hintIcon+'<span>Подсказка</span></button><button type="button" class="call-bottom" data-call-end data-ui="close"><span>Завершить</span></button></div></div>';
 }
 if(!behind){const main=document.querySelector('main');if(main&&!main.inert){returnFocus=document.activeElement;behind=main;main.inert=true}}
 document.body.append(root);
 root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();dispose();s.close()}});
 root.querySelector('[data-ui=accept], [data-ui=close]')?.focus({preventScroll:true});
 const $=sel=>root.querySelector(sel);
 const tell=text=>{const el=$('[role=status]');if(el)el.textContent=text};
 const showWrite=()=>{const f=$('form');f.hidden=false;$('.street-call-tool-pane').hidden=true;$('[data-ui=menu]').setAttribute('aria-expanded','false');return f.elements[0]};
 if(s.phase==='active'){
  const time=$('time');
  function clock(){const n=Math.max(0,Math.floor((Date.now()-session)/1000));time.textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
  clock();clockId=setInterval(clock,1000);
  window.PandaStreetCallVisual?.mount($('.active-art'),session,true);
  $('form').onsubmit=e=>{e.preventDefault();const text=e.target.elements[0].value.trim();if(text)s.reply?.(text,tell);else tell('Сначала введи ответ.')};
 }else window.PandaStreetCallVisual?.mount(null);
 root.addEventListener('click',e=>{
  const b=e.target.closest('button[data-ui]');if(!b)return;
  switch(b.dataset.ui){
   case 'close': dispose();s.close();break;
   case 'accept': s.accept();break;
   case 'hint': {const c=$('.call-cue');c.hidden=!c.hidden;b.setAttribute('aria-expanded',!c.hidden);break}
   case 'menu':{const c=$('.street-call-tool-pane');c.hidden=!c.hidden;b.setAttribute('aria-expanded',!c.hidden);break}
   case 'write':showWrite().focus();break;
   case 'py':case 'ru':{const k=b.dataset.ui;settings[k]=!settings[k];root.querySelectorAll('[data-copy='+k+']').forEach(el=>{el.hidden=!settings[k]});b.setAttribute('aria-pressed',settings[k]);break}
   case 'repeat':s.repeat?.(tell);break;
   case 'speed':{const opts=[1,.85,1.15];settings.rate=opts[(opts.indexOf(settings.rate)+1)%opts.length];b.lastElementChild.textContent='Скорость '+settings.rate+'×';if(playing)playing.playbackRate=settings.rate;break}
   case 'sound':settings.sound=!settings.sound;b.setAttribute('aria-pressed',settings.sound);if(!settings.sound)silence();break;
   case 'mic':{
    if(rec){try{rec.stop()}catch{cancelMic()}return}
    const R=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!R){showWrite().focus();tell('Микрофон недоступен. Можно написать ответ.');return}
    silence();const r=rec=new R();r.lang='zh-CN';r.interimResults=false;
    const finish=()=>{if(rec!==r)return false;rec=null;b.setAttribute('aria-pressed','false');b.setAttribute('aria-label','Говорить');b.firstElementChild.textContent='Говорить';return true};
    r.onresult=ev=>{if(!finish())return;const text=ev.results[ev.resultIndex]?.[0]?.transcript?.trim();if(text){showWrite().value=text;tell('Проверь распознанный текст и нажми «Отправить».')}else tell('Речь не распознана. Попробуй ещё раз.')};
    r.onerror=r.onend=()=>{if(finish())tell('Речь не распознана. Попробуй ещё раз или напиши ответ.')};
    try{r.start();b.setAttribute('aria-pressed','true');b.setAttribute('aria-label','Стоп');b.firstElementChild.textContent='Стоп';tell('Слушаю…')}catch{if(finish())tell('Не удалось включить микрофон.')}
    break;
   }
  }
 });
}
window.PandaStreetSharedCall=Object.freeze({mount,start,dispose,ownAudio,running:()=>!!node});
})();
