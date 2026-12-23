/* HSK1 lesson 1: visible bonus flight stage and exact approved greeting video.
   The 16 core lesson steps, progress and existing actions are not rewritten. */
(()=>{
 'use strict';
 const prefix='./panda-flight/';
 const css=document.createElement('style');
 css.textContent=`
 #go-first-approved .gf-art-frame{position:relative}
 .pg-flight-welcome-play{position:absolute;z-index:4;left:50%;top:50%;transform:translate(-50%,-50%);border:1px solid #fff8;border-radius:999px;padding:12px 17px;background:#25123dcc;color:#fff;font:800 15px system-ui;box-shadow:0 5px 18px #0c061c80;white-space:nowrap;cursor:pointer}
 .pg-flight-v35-dialog{border:0;padding:0;margin:0;width:100vw;height:100dvh;max-width:none;max-height:none;overflow:hidden;background:#0c1931;color:white}
 .pg-flight-v35-dialog[open]{display:flex;flex-direction:column}
 .pg-flight-v35-dialog::backdrop{background:#071021cc}
 .pg-flight-v35-head{display:flex;align-items:center;justify-content:space-between;gap:10px;height:40px;padding:4px 10px;flex:none;background:#143354;font:800 14px system-ui}
 .pg-flight-v35-head button{border:1px solid #80bedc66;border-radius:10px;background:#204869;color:#fff;padding:5px 10px;font:700 13px system-ui;cursor:pointer}
 .pg-flight-v35-dialog iframe{border:0;display:block;width:100%;flex:1;min-height:0}
 .pg-flight-v35-dialog video{width:100%;flex:1;min-height:0;object-fit:contain;background:#0b1320}
 .pg-flight-v35-recap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:5px}
 .pg-flight-v35-recap .pg-go-recap-optional{width:100%;min-width:0;margin:0;padding:9px 7px;justify-content:center;gap:4px;text-align:center;font-size:clamp(12px,3.5vw,15px)}
 .pg-flight-v35-recap [data-flight-recap]{background:linear-gradient(#d9efff,#bcdcf8);color:#174b76;border-color:#a5cde9}
 `;
 document.head.append(css);
 const dialog=document.createElement('dialog');dialog.className='pg-flight-v35-dialog';
 dialog.setAttribute('aria-label','Практика Panda Go');
 const header=document.createElement('header');header.className='pg-flight-v35-head';
 const label=document.createElement('strong');const exit=document.createElement('button');exit.type='button';
 header.append(label,exit);dialog.append(header);document.body.append(dialog);
 let frame=null,video=null,advanceAfter=false,bypass=false,lastNextAt=0,advanceTimer=null;
 const cleanup=()=>{if(frame){frame.remove();frame=null}if(video){video.pause();video.remove();video=null}};
 dialog.addEventListener('close',()=>{cleanup();advanceAfter=false});
 function closeAndContinue(continueLesson){
   const go=continueLesson&&advanceAfter;
   cleanup();advanceAfter=false;if(dialog.open)dialog.close();
   if(go){clearTimeout(advanceTimer);advanceTimer=setTimeout(()=>{const button=document.querySelector('#pg-next');if(button&&!button.disabled&&inTones()){bypass=true;try{button.click()}finally{bypass=false}}},Math.max(40,320-(performance.now()-lastNextAt)))}
 }
 exit.addEventListener('click',()=>closeAndContinue(advanceAfter));
 function openFlight(advance){
  if(dialog.open)return;advanceAfter=advance;
  label.textContent='Полёт тонов';exit.textContent=advance?'Пропустить':'Закрыть';
  frame=document.createElement('iframe');frame.allow='microphone; autoplay';frame.title='Полёт тонов';
  frame.src=prefix+'validated-lanterns.html?from=lesson&v=35';
  dialog.append(frame);dialog.showModal();
 }
 window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==frame?.contentWindow)return;
  if(e.data==='panda-flight-complete')closeAndContinue(true);
  else if(e.data==='panda-flight-return')closeAndContinue(false);
 });
 function openWelcome(){
  if(dialog.open)return;advanceAfter=false;label.textContent='Приветствие Панды';exit.textContent='Закрыть';
  video=document.createElement('video');video.controls=true;video.playsInline=true;video.preload='metadata';
  video.src=prefix+'panda-go-lesson1-welcome-voice-original.mp4';
  video.poster=prefix+'panda-go-lesson1-welcome-frame.webp';
  dialog.append(video);dialog.showModal();video.play().catch(()=>{});
 }
 function mountCover(){
   const cover=document.querySelector('#go-first-approved'),art=cover?.querySelector('.gf-art-frame');
   if(!art||art.querySelector('[data-flight-welcome]'))return;
   // If the approved player already exists, do not add a second one.
   if(cover.querySelector('#go-welcome-open'))return;
   const b=document.createElement('button');b.type='button';b.className='pg-flight-welcome-play';b.dataset.flightWelcome='';
   b.textContent='▶ Смотреть приветствие';b.addEventListener('click',openWelcome);art.append(b);
 }
 const lesson=document.body.dataset.pgHsk1==='1';
 function inTones(){return !!document.querySelector('#pg-content .tone-list [data-tone-play]')}
 function mountLesson(){
   if(!lesson)return;
   const next=document.querySelector('#pg-next');
   if(next&&inTones()&&!next.hidden&&!next.disabled&&next.textContent.trim()!=='Полёт тонов →')next.textContent='Полёт тонов →';
   const recap=document.querySelector('#pg-content .pg-go-recap-card');
   if(recap&&!recap.querySelector('[data-flight-recap]')){
    const b=document.createElement('button');b.type='button';b.className='pg-go-recap-optional';b.dataset.flightRecap='';b.textContent='Полёт тонов';
    b.addEventListener('click',()=>openFlight(false));
    const extra=recap.querySelector('[data-go-extra-open]');
    const row=document.createElement('div');row.className='pg-flight-v35-recap';
    if(extra){extra.before(row);extra.setAttribute('aria-label','Дополнительная практика');extra.firstChild.textContent='Доп. практика ';row.append(extra,b)}
    else{recap.querySelector('.pg-go-recap-tip')?.before(row);row.append(b)}
   }
 }
 if(lesson){
  // Capture only the normal Next click on the existing four-tone screen.
  // Completing or skipping the bonus opens the original following screen.
  document.addEventListener('click',e=>{
   if(bypass||dialog.open||!inTones())return;
   const b=e.target.closest?.('#pg-next');
   if(!b||b.disabled)return;
   lastNextAt=performance.now();e.preventDefault();e.stopImmediatePropagation();openFlight(true);
  },true);
 }
 let queued=false;
 const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;mountCover();mountLesson()})};
 const observer=new MutationObserver(schedule);
 observer.observe(document.body,{childList:true,subtree:true});schedule();
 window.addEventListener('pagehide',()=>{clearTimeout(advanceTimer);observer.disconnect();cleanup();if(dialog.open)dialog.close()});
})();
