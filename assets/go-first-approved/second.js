(() => {
  const screen=document.getElementById('go-second-approved');
  if(!screen)return;
  let clip,timer;
  const status=screen.querySelector('.gf-status');
  for(const btn of screen.querySelectorAll('[data-clip]'))btn.addEventListener('click',()=>{
    if(screen.hidden)return;
    clip?.pause();
    screen.querySelectorAll('.is-pressed').forEach(el=>el.classList.remove('is-pressed'));
    btn.classList.add('is-pressed');
    clearTimeout(timer);
    timer=setTimeout(()=>btn.classList.remove('is-pressed'),240);
    status.textContent='';
    const next=clip=new Audio(btn.dataset.clip);
    next.play().catch(()=>{if(clip===next)status.textContent='Не удалось воспроизвести запись. Нажми ещё раз.'});
  });
  addEventListener('pagehide',()=>{clip?.pause();clip=null;});
})();
