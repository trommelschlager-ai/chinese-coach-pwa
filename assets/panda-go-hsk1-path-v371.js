/* Panda Go HSK1 sequential journey v371.
   New gate record, independent from all historical lesson progress.
   Never erase original learning data, recordings or completed tasks. */
(function(){
 'use strict';
 const KEY='pg-hsk1-path-v371';
 function completed(){
   try{const n=Number(localStorage.getItem(KEY)||0);return Number.isInteger(n)?Math.min(7,Math.max(0,n)):0}catch{return 0}
 }
 function markComplete(n){
   n=Number(n);
   if(!Number.isInteger(n)||n<1||n>7)return false;
   const current=completed();
   if(n===current+1){
     try{localStorage.setItem(KEY,String(n))}catch{return false}
     return true;
   }
   return n<=current;
 }
 window.PandaGoPathV371=Object.freeze({key:KEY,completed,markComplete,canOpen:n=>Number(n)<=Math.min(7,completed()+1)});
 // Existing students keep their original completed work. When they revisit a
 // previously finished lesson in sequential order, honour that achievement
 // without unlocking skipped lessons or resetting saved exercises.
 function acknowledgeHistoricalCompletion(){
   const name=(location.pathname||'').split('/').pop();
   const lessonByPage={
     'hsk1-first-v189.html':1,'hsk1-second-v203.html':2,
     'hsk1-third-v212.html':3,'hsk1-fourth-v214.html':4,
     'hsk1-fifth-v227.html':5,'hsk1-family-v231.html':6,
     'hsk1-weather-v231.html':7
   };
   const n=lessonByPage[name];
   if(!n||n!==completed()+1)return;
   const ids=['foundations','pronouns','numbers','weekdays','dates','family','weather'];
   try{
     const history=JSON.parse(localStorage.getItem('pg-hsk1-v3-complete')||'[]');
     if(Array.isArray(history)&&history.includes(ids[n-1]))markComplete(n);
   }catch{}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',acknowledgeHistoricalCompletion,{once:true});
 else acknowledgeHistoricalCompletion();
 // Offer the optional call at the completion boundary, before showing the
 // original recap. The lesson itself still owns its exercise state and unlocks.
 const current=Number(document.body?.dataset.pgHsk1);
 if(Number.isInteger(current)&&current>=1&&current<=7&&!new URLSearchParams(location.search).has('preview')){
   const section=document.querySelector('#pg-content,#pg3-scroll,#pg5-scroll');
   const shell=section?.closest('main');
   const footer=shell?.querySelector('footer');
   if(section&&shell&&footer)mountCallStep(shell,section,footer,current);
 }
 function mountCallStep(shell,section,footer,lesson){
   const resultsHash='#panda-ai-results';
   let dismissed=location.hash===resultsHash,hadResults=false;
   const count=shell.querySelector('.pg-hsk1-count');
   const progress=shell.querySelector('.pg-hsk1-progress');
   const theme=['Знакомство','Местоимения','Числа','Дни недели','Месяцы и даты','Моя семья','Погода'][lesson-1];
   const style=document.createElement('style');
   style.textContent=`
     [data-pg-call-step-open] [data-pg-call-step-background]{display:none!important}
     .pg-lesson-call-step[hidden]{display:none!important}
     .pg-lesson-call-step{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:clamp(8px,2.3dvh,22px) clamp(12px,4vw,30px) max(12px,env(safe-area-inset-bottom));display:grid;place-items:center}
     .pg-lesson-call-step article{width:min(100%,420px);margin:auto;text-align:center;color:#fff;border-radius:24px;overflow:hidden;background:#101723;box-shadow:0 14px 35px #62486e33}
     .pg-lesson-call-step img{display:block;width:100%;height:clamp(125px,36dvh,340px);object-fit:contain;background:#101723;margin:0}
     .pg-lesson-call-step .pg-call-copy{padding:10px 13px 14px}
     .pg-lesson-call-step .pg-call-kicker{margin:0 0 4px;color:#dbc5eb;font-size:11px;font-weight:750;letter-spacing:.06em}
     .pg-lesson-call-step h1{margin:0;font-size:clamp(22px,5.8vw,33px);line-height:1.1;color:#fff}
     .pg-lesson-call-step h1:focus{outline:none}
     .pg-lesson-call-step .pg-call-caption{margin:6px 0 10px;font-size:14px;color:#eddfed;line-height:1.35}
     .pg-lesson-call-step a,.pg-lesson-call-step button{display:grid;place-items:center;margin:0 auto;width:min(100%,300px);min-height:44px;border-radius:15px;font:inherit;font-weight:750;cursor:pointer;text-decoration:none}
     .pg-lesson-call-step a{background:linear-gradient(#8151b9,#653c9d);color:white;border:1px solid #9e75cd;box-shadow:0 4px 0 #4c2b78}
     .pg-lesson-call-step button{color:#f9eaff;background:transparent;border:0;margin-top:4px}
     .pg-lesson-call-step a:focus-visible,.pg-lesson-call-step button:focus-visible{outline:3px solid #ffe398;outline-offset:2px}
     .pg-lesson-call-step a:active,.pg-lesson-call-step button:active{box-shadow:inset 0 2px 5px #1b112f77}
     @media(max-height:580px){.pg-lesson-call-step img{height:clamp(110px,30dvh,170px)}.pg-lesson-call-step .pg-call-copy{padding-top:7px}}
   `;
   document.head.append(style);
   const pane=document.createElement('section');
   pane.className='pg-lesson-call-step';pane.hidden=true;
   pane.setAttribute('aria-labelledby','pg-lesson-call-title');
   pane.innerHTML='<article><img width="694" height="685" loading="lazy" decoding="async" src="./assets/panda-ai-call-portrait-20261207.webp" alt="Panda AI в розовых наушниках">'+
      '<div class="pg-call-copy"><p class="pg-call-kicker">HSK1 · УРОК '+lesson+' · ПЕРЕД ИТОГАМИ</p>'+
      '<h1 id="pg-lesson-call-title" tabindex="-1">Поговори с Panda AI</h1>'+
      '<p class="pg-call-caption">Ответь на вопросы по теме «'+theme+'». Если нужно, открой подсказку.</p>'+
      '<a href="./panda-voice-pilot.html?call=1&amp;from=hsk1-course&amp;lesson='+lesson+'&amp;entry=lesson-call-step">Начать звонок</a>'+
      '<button type="button">К итогам без звонка →</button></div></article>';
   section.before(pane);
   [section,footer,count,progress].filter(Boolean).forEach(el=>el.setAttribute('data-pg-call-step-background',''));
   function toggle(open){
     if(open===!pane.hidden)return;
     pane.hidden=!open;
     shell.toggleAttribute('data-pg-call-step-open',open);
     if(open){pane.scrollTop=0;pane.querySelector('h1').focus({preventScroll:true});}
   }
   pane.querySelector('button').onclick=()=>{
     dismissed=true;toggle(false);
     section.scrollTop=0;
     const heading=section.querySelector('h1,h2')||section;
     heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});
   };
   // The header arrow continues to go to the map. From the results, the
   // lesson's own footer still handles reviews, repeat, and next lessons.
   const render=()=>{
     const actions=section.querySelector('.pg-lesson-complete-actions');
     if(!actions){
       if(!pane.hidden)toggle(false);
       if(!hadResults)return;
       hadResults=false;dismissed=false;
       if(location.hash===resultsHash)history.replaceState(history.state,'',location.pathname+location.search);
       return;
     }
     hadResults=true;
     actions.querySelector('a[href*="panda-voice-pilot.html?call=1"]')?.remove();
     toggle(!dismissed);
   };
   new MutationObserver(render).observe(section,{childList:true,subtree:true});
   // Respect the result fragment both on direct navigation and on returning
   // from the call through browser history without reloading the completed lesson.
   window.addEventListener('hashchange',()=>{dismissed=location.hash===resultsHash;render()});
   pane.querySelector('a').addEventListener('click',()=>{dismissed=true});
   window.addEventListener('pageshow',()=>{if(location.hash===resultsHash)dismissed=true;render()});
   if(section.querySelector('.pg-lesson-complete-actions'))render();
 }

})();
