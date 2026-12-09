(() => {
  const screen=document.querySelector('#go-first-approved');
  const query=new URLSearchParams(location.search);
  if(query.get('level')!=='1'||Number(query.get('lesson'))!==1)return;
  document.body.classList.add('go-first');
  document.title='Panda Go · HSK 1 · Первые шаги';
  screen.hidden=false;
  screen.dataset.shadow=query.get('shadow')==='dense'?'dense':'soft';
  let clip, pressTimer, playID=0;
  const status=screen.querySelector('.gf-status');
  function stop(){++playID;if(clip){clip.pause();clip=null}}
  for(const btn of screen.querySelectorAll('[data-clip]'))btn.addEventListener('click',()=>{
    stop();status.textContent='';
    screen.querySelectorAll('.is-pressed').forEach(x=>x.classList.remove('is-pressed'));
    btn.classList.add('is-pressed');
    clearTimeout(pressTimer);pressTimer=setTimeout(()=>btn.classList.remove('is-pressed'),240);
    const id=playID;
    clip=new Audio('./assets/lesson1-xiaoxiao-v260/'+btn.dataset.clip+'.mp3');
    clip.play().catch(()=>{if(id===playID)status.textContent='Не удалось воспроизвести запись. Нажми ещё раз.';});
  });
  addEventListener('pagehide',stop);
})();
