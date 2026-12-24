(()=>{
 const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
 // The listening dialogue has two speakers. Keep the original Panda question for practice.
 const pandaQuestion='./assets/hsk2-lesson6-voice/l6_22.mp3';
 const dialogue=['./assets/panda-travel-dialogue-yunjian.mp3','./assets/hsk2-lesson6-voice/l6_23.mp3'];
 const audioNote=q('[data-audio-note]'),dialogueButton=q('[data-play-dialogue]');
 const questionButton=q('[data-play-question]'),questionNote=q('[data-question-audio-note]');
 const cover=q('[data-travel-cover]'),lesson=q('main');
 let clip=null,playButton=null;
 function stop(){
  const last=clip;clip=null;
  if(last){last.onended=last.onerror=null;last.pause();}
  if(playButton){playButton.textContent=playButton.dataset.label;delete playButton.dataset.playing;playButton=null;}
 }
 function play(parts,button,i=0){
  const src=parts[i];
  if(!src){stop();return;}
  const item=new Audio(new URL(src,document.baseURI).href);clip=item;
  item.onended=()=>{if(clip===item)play(parts,button,i+1);};
  const failed=()=>{if(clip===item){stop();const note=button===questionButton?questionNote:audioNote;note.textContent=button===questionButton?'Озвучка вопроса не загрузилась.':'Аудио не загрузилось. Открой текст и перевод диалога.';}};
  item.onerror=failed;
  try{item.play().catch(failed);}catch{failed();}
 }
 function toggle(parts,button){
  const wasPlaying=playButton===button;stop();audioNote.textContent='';
  if(wasPlaying)return;
  button.dataset.label=button.textContent;button.textContent='Остановить';button.dataset.playing='true';playButton=button;play(parts,button);
 }
 dialogueButton.onclick=()=>toggle(dialogue,dialogueButton);
 if(questionButton)questionButton.onclick=()=>{questionNote.textContent='';toggle([pandaQuestion],questionButton);};
 const human=q('[data-human-recording]');
 if(human.dataset.src){
  human.hidden=false;human.onclick=()=>toggle([human.dataset.src],human);
 }
 function show(stage,focus=true){
  stop();audioNote.textContent='';if(questionNote)questionNote.textContent='';
  for(const section of qa('[data-stage]'))section.hidden=section.dataset.stage!==stage;
  for(const part of qa('[data-indicator]')){
   if(part.dataset.indicator===stage)part.setAttribute('aria-current','step');else part.removeAttribute('aria-current');
  }
  if(focus){q('[data-stage="'+stage+'"] h2').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
 }
 for(const b of qa('[data-open-travel-sheet]')){
  const dialog=q('[data-travel-sheet="'+b.dataset.openTravelSheet+'"]');
  b.onclick=()=>{if(dialog.showModal)dialog.showModal();else dialog.open=true;};
  dialog.querySelector('[data-close-travel-sheet]').onclick=()=>{if(dialog.close)dialog.close();else dialog.open=false;};
 }
 for(const b of qa('[data-go]'))b.onclick=()=>show(b.dataset.go);
 const explain={
  when:'Здесь не спрашивают про время поездки. Послушай ещё раз.',
  experience:'Верно. Это вопрос об опыте: бывала ли она там?',
  event:'Верно. 昨天 — «вчера», 去了 — конкретная поездка.',
  habit:'去过 — про опыт. Для вчерашней поездки выбери 去了.'
 };
 for(const b of qa('[data-answer]'))b.onclick=()=>{
  for(const choice of b.parentElement.querySelectorAll('button')){
   choice.setAttribute('aria-pressed',String(choice===b));
   if(choice===b)choice.dataset.check=['experience','event'].includes(b.dataset.answer)?'correct':'retry';
   else delete choice.dataset.check;
  }
  b.closest('section').querySelector('[role="status"].result:not([data-audio-note])').textContent=explain[b.dataset.answer];
 };
 q('[data-start-call]').addEventListener('click',stop);
 window.addEventListener('pagehide',stop);
 const returning=new URLSearchParams(location.search).get('step');
 if(returning==='practice')show('practice',false);
 else if(cover){
  cover.hidden=false;lesson.hidden=true;
  q('[data-begin-travel]').onclick=()=>{cover.hidden=true;lesson.hidden=false;show('listen');};
 }
})();
