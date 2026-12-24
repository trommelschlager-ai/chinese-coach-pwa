(() => {
 const root=document.querySelector('main'),cover=document.querySelector('[data-travel-cover]');
 let audio,active,token=0;
 const stop=()=>{token++;if(audio){audio.pause();audio.onended=audio.onerror=null;audio=null;}if(active){delete active.dataset.playing;active.setAttribute('aria-pressed','false');active.textContent=active.dataset.label;active=null;}};
 const show=(id)=>{const section=root.querySelector('[data-stage="'+id+'"]');if(!section)return;stop();cover.hidden=true;root.hidden=false;
 for(const el of root.querySelectorAll('[data-stage]'))el.hidden=el!==section;
 for(const el of root.querySelectorAll('[data-indicator]'))if(el.dataset.indicator===id)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
 section.querySelector('h2').focus({preventScroll:true});window.scrollTo(0,0);};
 cover.querySelector('[data-begin-travel]').onclick=()=>show('listen');
 root.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>show(b.dataset.go));
 root.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{
  for(const choice of b.parentElement.children){choice.setAttribute('aria-pressed',String(choice===b));if(choice!==b)delete choice.dataset.check;}
  b.dataset.check=b.dataset.answer==='1'?'correct':'retry';
  b.closest('section').querySelector('[data-feedback-box]').textContent=b.dataset.feedback;
 });
 root.querySelectorAll('[data-sheet]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.sheet).showModal());
 root.querySelectorAll('[data-audio]').forEach(b=>{
  b.dataset.label=b.textContent;b.setAttribute('aria-pressed','false');
  b.onclick=()=>{const was=active===b;stop();if(was)return;
   const sources=b.dataset.audio.split(' '),run=token;
   const feedback=b.closest('section').querySelector('[data-feedback-box]');
   feedback.textContent='';active=b;b.dataset.playing='true';b.setAttribute('aria-pressed','true');
   if(b.dataset.label)b.textContent='Остановить';
   const play=i=>{if(run!==token)return;if(i===sources.length){stop();return;}
    audio=new Audio(new URL(sources[i],document.baseURI));audio.onended=()=>play(i+1);
    const failed=()=>{if(run===token){stop();feedback.textContent='Аудио не загрузилось. Попробуй ещё раз.';}};
    audio.onerror=failed;try{audio.play().catch(failed);}catch{failed();}
   };play(0);
  };
 });
 root.querySelector('[data-start-call]').addEventListener('click',stop);
 window.addEventListener('pagehide',stop);
 const stage=new URLSearchParams(location.search).get('step');if(stage==='writing'&&document.body.classList.contains('family-recipient-page')){location.replace('./panda-grammar-family-writing.html');return;}
 if(['listen','rule','practice'].includes(stage))show(stage);
})();
