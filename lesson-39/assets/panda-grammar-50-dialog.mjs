const normHan=s=>String(s??'').normalize('NFKC').replace(/[\p{P}\p{Z}\s]/gu,'');
const normPy=s=>normHan(String(s??'').toLowerCase().replace(/u:/g,'ü').replace(/v/g,'ü').normalize('NFD').replace(/\p{M}/gu,'')).replace(/[1-5]/g,'');
const make=(tag,text='',cls='')=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
function button(label,fn){const b=make('button',label);b.type='button';b.onclick=fn;return b;}
function pair(zh,ru,py=''){
 const article=make('article',null,'dialog-bubble');
 const chars=make('strong',zh,'dialog-zh');chars.lang='zh-CN';article.append(chars);
 if(py){const line=make('span',py,'dialog-py');line.lang='zh-Latn';article.append(line);}
 article.append(make('span',ru,'dialog-ru'));return article;
}

export function mountDialogue(box,lesson,dialog,{openRule=null}={}){
 const clips=lesson.n===39?{question:'./assets/panda-grammar-39-audio/question.mp3'}:lesson.n===16?{question:'./assets/panda-grammar-16-xiaoxiao-question.mp3',reply:'./assets/panda-grammar-16-xiaoxiao-reply.mp3'}:lesson.n===1?{question:'./assets/panda-intro-audio/nishilaoshima.mp3'}:{};
 const audio=clips.question?new Audio():null;
 if(audio)audio.preload='none';
 let playSeq=0;
 function stopAudio(){
  playSeq++;if(audio)audio.pause();
 }
 function listenButton(role,label){
  return button(label,()=>{
   stop();stopAudio();show('');
   const seq=playSeq;
   audio.src=clips[role];
   audio.play().catch(()=>{if(seq===playSeq)show('Звук не загрузился. Реплика доступна текстом.');});
  });
 }
 const spokenQuestion=pair(dialog.q,dialog.ru,dialog.py);
 const tapQuestion=lesson.n===39&&audio;
 const q=tapQuestion?listenButton('question',''):spokenQuestion;
 if(tapQuestion){
  q.className='dialog-bubble dialog-question-audio';
  q.setAttribute('aria-label','Слушать вопрос Панды: '+dialog.q);
  q.append(...spokenQuestion.childNodes);
 }
 q.id='dialog-question';
 const qhead=make('div',null,'dialog-top');
 const portrait=make('img');portrait.alt='';portrait.src='./assets/panda-ai-call-portrait-20261207.webp';
 qhead.append(portrait,make('b','Панда'));
 if(tapQuestion)qhead.append(make('span','→','dialog-audio-arrow'));
 else if(audio)qhead.append(listenButton('question','Слушать вопрос'));
 q.prepend(qhead);
 const task=make('p',lesson.task,'dialog-task');
 const form=make('form',null,'dialog-form');
 const field=make('input');field.id='dialog-answer';field.name='answer';field.placeholder=lesson.n===39?'Ответ или пиньинь':'Иероглифы или пиньинь';field.setAttribute('aria-label','Твой ответ');field.setAttribute('autocomplete','off');field.maxLength=118;
 const send=make('button',lesson.n===39?'Проверить ответ':'Отправить');send.type='submit';
 form.append(field,send);
 const reply=pair(dialog.reply,dialog.replyRu);reply.id='dialog-reply';reply.hidden=true;
 const badge=make('div',null,'dialog-top');badge.append(make('b','Панда'));if(clips.reply)badge.append(listenButton('reply','Слушать ответ'));reply.prepend(badge);
 const message=make('p',null,'dialog-feedback');message.id='dialog-feedback';message.setAttribute('role','status');
 const actions=make('div',null,'dialog-actions');
 const hint=make('dialog',null,'dialog-hint');
 hint.append(make('h2','Подсказка'),make('p',lesson.rule),pair(lesson.answer[0],lesson.answer[2],lesson.answer[1]),button('Закрыть',()=>hint.close()));
 let active=null,timer,finished=false,mandatoryText=false;
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 const voice=button('Говорить',listen);
 const repeat=button('Повторить диалог',clear);repeat.hidden=true;
 const help=button(openRule?'К объяснению':'Подсказка',()=>{stop();stopAudio();if(openRule)openRule();else hint.showModal();});
 actions.append(voice,help,repeat);
 const style=make('p',Speech?'Голос распознаёт браузер. Можно ответить текстом.':'Здесь голос недоступен. Ответь иероглифами или пиньинем.','dialog-caption');
 if(!Speech)voice.hidden=true;
 box.append(q,task,actions,form,message,reply,style,hint);
 const forms=new Set([lesson.answer[0],...dialog.variants].map(normHan));
 const py=normPy(lesson.answer[1]);
 function show(text){message.textContent=text;}
 function toggleRecording(v){
  voice.textContent=v?'Стоп':'Говорить';
  voice.setAttribute('aria-pressed',String(v));
 }
 function stop(){
  clearTimeout(timer);const rec=active;active=null;toggleRecording(false);
  try{rec?.abort();}catch{}
 }
 function clear(){
  stop();stopAudio();finished=false;field.value='';field.disabled=false;task.hidden=false;send.disabled=false;
  voice.hidden=!Speech||mandatoryText;help.hidden=false;repeat.hidden=true;reply.hidden=true;show('');
 }
 function classify(raw,spoken=false){
  if(finished)return;
  const value=String(raw??'').trim();
  if(!value){show(openRule?'Введи короткую реплику. Пример есть в объяснении.':'Нужна короткая реплика. При необходимости открой подсказку.');return;}
  if(!forms.has(normHan(value))&&!(py&&normPy(value)===py)){
   if(lesson.n===1&&!spoken){
    const han=normHan(value);
    if(han==='我老师'){show('Добавь 是 между 我 и 老师.');return;}
    if(han==='是我老师'){show('Порядок: 我 → 是 → 老师.');return;}
    if(han==='我是学生'){show('Грамматика верна. Здесь нужно представиться преподавателем, 老师.');return;}
   }
   show(openRule?(spoken?'Проверь, что распозналось, или ответь текстом.':'Попробуй ответить по ситуации. Пример есть в объяснении.'):(spoken?'Проверь распознанный текст. Попробуй ещё раз или открой подсказку.':'Попробуй ответить по ситуации. Подсказка покажет пример.'));
   return;
  }
  stop();stopAudio();finished=true;field.disabled=true;send.disabled=true;task.hidden=true;
  voice.hidden=true;help.hidden=true;repeat.hidden=false;show('');reply.hidden=false;
 }
 form.onsubmit=e=>{e.preventDefault();classify(field.value);};
 function listen(){
  if(!Speech||finished)return;
  if(active){
   const rec=active;try{rec.stop()}catch{stop()}
   return;
  }
  stopAudio();show('Скажи реплику по-китайски…');
  let rec;
  try{rec=new Speech();}catch{show('Голос недоступен. Ответь текстом.');return;}
  active=rec;rec.lang='zh-CN';rec.interimResults=false;rec.continuous=false;rec.maxAlternatives=1;toggleRecording(true);
  let heard=false;
  rec.onresult=e=>{
   if(active!==rec)return;
   const out=e.results?.[e.resultIndex||0]?.[0]?.transcript;
   if(!out)return;
   heard=true;field.value=out;classify(out,true);
  };
  rec.onerror=e=>{
   if(active!==rec)return;
   if(['not-allowed','service-not-allowed','audio-capture','network'].includes(e.error)){
    mandatoryText=true;voice.hidden=true;
    show('Голос в этом браузере недоступен. Ответь текстом.');
   }else{
    show('Панда не расслышала. Повтори или напиши ответ.');
   }
   heard=true;stop();
  };
  rec.onend=()=>{
   if(active!==rec)return;
   clearTimeout(timer);active=null;toggleRecording(false);
   if(!heard)show('Панда не расслышала. Повтори или напиши ответ.');
  };
  try{rec.start();timer=setTimeout(()=>{if(active===rec){stop();show('Не удалось распознать речь. Можно ответить текстом.');}},12500);}
  catch{stop();show('Голос не запустился. Ответь текстом.');}
 }
 return ()=>{stop();stopAudio();if(hint.open)hint.close();};
}
