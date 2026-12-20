(()=>{
 const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
 const dialogue=['./assets/hsk2-lesson6-voice/l6_22.mp3','./assets/hsk2-lesson6-voice/l6_23.mp3'];
 const audioNote=q('[data-audio-note]'),dialogueButton=q('[data-play-dialogue]');
 let clip=null,playButton=null;
 function stop(){
  const last=clip;clip=null;
  if(last){last.onended=last.onerror=null;last.pause();}
  if(playButton){playButton.textContent=playButton.dataset.label;playButton=null;}
 }
 function play(parts,button,i=0){
  const src=parts[i];
  if(!src){stop();return;}
  const item=new Audio(new URL(src,document.baseURI).href);clip=item;
  item.onended=()=>{if(clip===item)play(parts,button,i+1);};
  const failed=()=>{if(clip===item){stop();audioNote.textContent='Аудио не загрузилось. Открой текст и перевод диалога.';}};
  item.onerror=failed;
  try{item.play().catch(failed);}catch{failed();}
 }
 function toggle(parts,button){
  const wasPlaying=playButton===button;stop();audioNote.textContent='';
  if(wasPlaying)return;
  button.dataset.label=button.textContent;button.textContent='Остановить';playButton=button;play(parts,button);
 }
 dialogueButton.onclick=()=>toggle(dialogue,dialogueButton);
 const human=q('[data-human-recording]');
 if(human.dataset.src){
  human.hidden=false;human.onclick=()=>toggle([human.dataset.src],human);
 }
 function show(stage,focus=true){
  stop();audioNote.textContent='';
  for(const section of qa('[data-stage]'))section.hidden=section.dataset.stage!==stage;
  for(const part of qa('[data-indicator]')){
   if(part.dataset.indicator===stage)part.setAttribute('aria-current','step');else part.removeAttribute('aria-current');
  }
  if(focus){q('[data-stage="'+stage+'"] h2').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
 }
 for(const b of qa('[data-go]'))b.onclick=()=>show(b.dataset.go);
 const explain={
  when:'Послушай ещё раз: здесь не спрашивают про время, а спрашивают, был ли такой опыт.',
  experience:'Верно. Это вопрос об опыте: бывала ли она там раньше?',
  event:'Верно. 昨天 значит «вчера», а 去了 здесь сообщает о конкретной поездке.',
  habit:'В этой фразе речь только об опыте. О вчерашней поездке скажи 我昨天去了上海。'
 };
 for(const b of qa('[data-answer]'))b.onclick=()=>{
  for(const choice of b.parentElement.querySelectorAll('button'))choice.setAttribute('aria-pressed',String(choice===b));
  b.closest('section').querySelector('[role="status"].result:not([data-audio-note])').textContent=explain[b.dataset.answer];
 };
 q('[data-start-call]').addEventListener('click',stop);
 window.addEventListener('pagehide',stop);
 if(new URLSearchParams(location.search).get('step')==='practice')show('practice',false);
})();
