// Panda Street: HSK1 learning sequence and Sakura visual standard.
(()=>{
'use strict';
const DATA={"1":{"name":"Неформальное общение","zh":"哈喽！","py":"Hālou!","ru":"Привет!","words":[["哈喽！","Hālou!","Привет!","Дружеское приветствие, заимствованное из английского."],["嗨！","Hāi!","Хай!","Неформальное приветствие."],["早啊！","Zǎo a!","Утречко!","啊 — безударная частица."],["好久不见！","Hǎo jiǔ bú jiàn!","Давно не виделись!","不 перед четвёртым тоном произносится bú."],["最近忙啥呢？","Zuìjìn máng shá ne?","Чем занят в последнее время?","啥 — разговорный вариант 什么, особенно на севере."],["没啥。","Méi shá.","Да ничего особенного.","Неформальный ответ о делах."],["还行吧。","Hái xíng ba.","Да нормально вроде.","吧 смягчает оценку."],["挺好的！","Tǐng hǎo de!","Вполне хорошо!","В речи первый из двух третьих тонов звучит как второй."],["凑合吧。","Còuhe ba.","Более-менее.","Нейтральная или слегка отрицательная оценка."],["老样子。","Lǎo yàngzi.","Всё по-старому.","Краткий ответ о текущих делах."],["先走啦！","Xiān zǒu la!","Ну, я пошёл!","Дружеское прощание."],["回头聊！","Huítóu liáo!","Потом поболтаем!","Не обязательно буквально сегодня."]],"dialogs":[[0,3],[4,6],[10,11]],"builds":[[4,["呢","啥","最近","忙"],[2,3,1,0]],[6,["吧","还","行"],[1,2,0]],[7,["的","好","挺"],[2,1,0]]],"listen":[0,1,2,6,7],"records":[3,6,11]},"2":{"name":"Живое знакомство","zh":"认识一下！","py":"Rènshi yíxià!","ru":"Давай познакомимся!","words":[["怎么称呼你？","Zěnme chēnghu nǐ?","Как к тебе обращаться?","Подходит при знакомстве, не только в разговорном стиле."],["叫我小明就行。","Jiào wǒ Xiǎomíng jiù xíng.","Зови меня просто Сяомин.","就行 — этого достаточно."],["哪儿的呀？","Nǎr de ya?","Ты откуда?","Неформальное сокращение, характерное для северной речи; не для всех ситуаций."],["刚来没多久。","Gāng lái méi duōjiǔ.","Недавно приехал.","Ответ о времени приезда, а не о месте происхождения."],["我刚入门。","Wǒ gāng rùmén.","Я только начинаю.","Подходит, когда обсуждают новое занятие или навык."],["这么巧！","Zhème qiǎo!","Вот это совпадение!","Реакция на совпадение."],["真的假的？","Zhēn de jiǎ de?","Да ладно! Серьёзно?","Неформальное удивление."],["加个微信？","Jiā ge Wēixìn?","Добавимся в WeChat?","Предложение обменяться контактами."],["我扫你吧。","Wǒ sǎo nǐ ba.","Давай я отсканирую твой код.","В контексте обмена QR-кодами."],["行啊！","Xíng a!","Давай!","行 — второй тон."],["回头联系。","Huítóu liánxì.","Потом свяжемся.","Неформальное завершение общения."],["有空约。","Yǒu kòng yuē.","Как будет время, встретимся.","Неформальное предложение договориться позже."]],"dialogs":[[0,1],[5,6],[7,9,8,10]],"builds":[[1,["小明","就行","我","叫"],[3,2,0,1]],[0,["你","称呼","怎么"],[2,1,0]],[7,["微信","加","个"],[1,2,0]]],"listen":[0,2,7,9,11],"records":[0,2,7]}};
const lesson=Number(document.body.dataset.streetLesson),d=DATA[lesson]||globalThis.PandaStreetLesson3,words=d.words;
const cardCount=d.cardCount||words.length;
const course=window.PandaStreetCourseProgress;
if(!course.unlocked(lesson)){location.replace(course.map);return;}
const $=id=>document.getElementById(id),area=$('pg-content'),next=$('pg-next'),prev=$('pg-back');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Exact reviewed Street clips only. No system TTS or phrase substitution.
const clipFor=zh=>globalThis.PandaStreetVoiceV20261125?.byText(zh)||null;
const hasAudio=zh=>Boolean(clipFor(zh));
const key='panda-street-sakura-lesson-'+lesson+'-v1';
let index=0,answers={},builds={},attempts={},heard={},recorded={},seen={},failedAudio={},order=[],speed=1,voice=null,voiceSeq=0,recordUrl='',recorder=null,stream=null,recordEpoch=0;
try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved){index=Number(saved.index)||0;answers=saved.answers||{};builds=saved.builds||{};attempts=saved.attempts||{};heard=saved.heard||{};recorded=saved.recorded||{};seen=saved.seen||{};}}catch{}
let resume=index;
if(new URLSearchParams(location.search).get('welcome')==='1')index=0;
const msg=s=>{const e=$('street-status');if(e)e.textContent=s;$('pg-announcement').textContent=s};
function stopVoice(){voiceSeq++;if(voice){voice.pause();voice=null}}
function stopRecord(){if(recorder?.state==='recording')recorder.stop();stream?.getTracks().forEach(t=>t.stop());stream=null}
function clearRecord(){recordEpoch++;stopRecord();recorder=null;if(recordUrl)URL.revokeObjectURL(recordUrl);recordUrl=''}
const status=()=>'<p id="street-status" class="mini-desc" role="status"></p>';
const title=(k,t,s='')=>'<p class="screen-eyebrow">'+esc(k)+'</p><h1 class="screen-title">'+esc(t)+'</h1>'+(s?'<p class="screen-sub">'+esc(s)+'</p>':'');
const audio=(zh,label='Слушать')=>'<button class="audio" data-pg-control="audio" data-say="'+esc(zh)+'" '+(hasAudio(zh)?'':'disabled')+'>'+(hasAudio(zh)?'▶ '+esc(label):'Запись пока не готова')+'</button>';
const art='<img class="street-sakura-art" src="./assets/panda-street-sakura-existing-hero.webp" alt="Panda Street">';
const cover=()=>globalThis.renderPandaStreetCover(lesson);
const phrase=w=>'<div class="sheet soft street-phrase"><strong class="big-hanzi pg-v415-phrase" lang="zh-Hans">'+esc(w[0])+'</strong><p class="pinyin">'+esc(w[1])+'</p><p class="translation">'+esc(w[2])+'</p>'+audio(w[0])+status()+'<p class="pg-v414-word-foot">'+esc(w[3]||'')+'</p></div>';
const compact=lesson===3;
const compactVocabStyle=document.createElement('style');
compactVocabStyle.textContent='#app #pg-content .psc-phrase [data-street-vocab-detail][hidden]{display:none!important}';
document.head.append(compactVocabStyle);
let phraseObserver;
const phraseList=()=>title('Фразы · '+cardCount,'Живые выражения','Нажми на карточку: откроются пиньинь и перевод.')+'<div class="psc-phrases">'+words.slice(0,cardCount).map((w,i)=>'<article class="psc-phrase" data-phrase-index="'+i+'"><button type="button" class="psc-audio" data-street-vocab aria-expanded="false" data-say="'+esc(w[0])+'"><span class="psc-play" aria-hidden="true">'+(hasAudio(w[0])?'▶':'—')+'</span><span><strong lang="zh-Hans">'+esc(w[0])+'</strong><span class="psc-py" data-street-vocab-detail hidden>'+esc(w[1])+'</span><span class="psc-ru" data-street-vocab-detail hidden>'+esc(w[2])+'</span></span></button>'+(w[3]?'<p data-street-vocab-detail hidden>'+esc(w[3])+'</p>':'')+'</article>').join('')+'</div>'+status();
function watchPhrases(){
 if(!('IntersectionObserver' in window))return;
 phraseObserver=new IntersectionObserver(rows=>{
  for(const row of rows)if(row.isIntersecting){seen['phrase:'+row.target.dataset.phraseIndex]=true;phraseObserver?.unobserve(row.target);}
  save();
 },{root:area,threshold:.55});
 area.querySelectorAll('[data-phrase-index]').forEach(el=>phraseObserver.observe(el));
}
const card=i=>title('Фразы · '+(i+1)+'/'+cardCount,'Живое выражение')+phrase(words[i]);
const dialogue=i=>title('Мини-диалог '+(i+1)+'/'+d.dialogs.length,'Разговорная практика','Слушай отдельные реплики и повторяй.')+'<div class="sheet pg-v414-dialogue">'+d.dialogs[i].map((n,j)=>'<div class="pg-v414-line street-standard-line"><span class="street-standard-avatar">'+(j%2?'你':'熊猫')+'</span><div class="pg-v414-bubble"><strong lang="zh-Hans">'+esc(words[n][0])+'</strong><p class="pg-v414-py">'+esc(words[n][1])+'</p><p>'+esc(words[n][2])+'</p>'+audio(words[n][0])+'</div></div>').join('')+status()+'</div><div class="street-standard-speed"><label for="street-speed">Скорость</label><select id="street-speed"><option value=".85" '+(speed===.85?'selected':'')+'>0.85×</option><option value="1" '+(speed===1?'selected':'')+'>1.00×</option><option value="1.15" '+(speed===1.15?'selected':'')+'>1.15×</option></select></div>';
const tone=()=>title('Звуки и тоны',lesson===1?'Четыре тона':'Особенности произношения')+(lesson===1?'<div class="sheet street-tones">'+[['shī','ровный','M10 12 H86','诗'],['shí','восходящий','M10 42 L86 12','十'],['shǐ','низкий с подъёмом','M10 15 Q42 55 86 15','始'],['shì','нисходящий','M10 12 L86 45','是']].map(t=>'<div><strong>'+t[0]+'</strong><svg viewBox="0 0 96 56" aria-hidden="true"><path d="'+t[2]+'" fill="none" stroke="#e80088" stroke-width="4"/></svg><p>'+t[1]+'</p>'+audio(t[3])+'</div>').join('')+'</div>'+status()+'<p class="note">Прослушай четыре отдельных записи. В связной речи третий тон часто остаётся низким.</p>':lesson===3?'<div class="sheet"><p class="translation">呀 · ya / 吧 · ba</p><p>Конечные частицы обычно произносятся кратко и без фиксированного тона.</p>'+audio(words[0][0])+audio(words[2][0])+status()+'</div>':'<div class="sheet"><p class="translation">哪儿 · nǎr</p><p>儿化: звук r присоединяется к предыдущему слогу.</p><p class="translation">行 · xíng</p><p>В выражении 就行 — второй тон.</p>'+audio(words[2][0])+status()+'</div>');
const grammar=()=>title('Грамматика','Разговорные частицы и сокращения')+'<div class="sheet">'+(d.grammar?d.grammar.map(([label,note,i])=>[label,note,words[i][0]]):lesson===1?[['啥 · shá','Разговорное 什么; не частица.','最近忙啥呢？'],['吧 · ba','Смягчает оценку.','还行吧。'],['呢 · ne','Придаёт вопросу разговорный оттенок.','最近忙啥呢？']]:[['呀 · ya','Смягчает вопрос.','哪儿的呀？'],['就行 · jiù xíng','Этого достаточно.','叫我小明就行。'],['个 · ge','Разговорная форма в предложении обменяться контактами.','加个微信？']]).map(x=>'<div class="street-rule"><strong>'+esc(x[0])+'</strong><p>'+esc(x[1])+'</p><p class="pinyin">'+esc(x[2])+'</p>'+audio(x[2])+'</div>').join('')+status()+'</div>';
const build=i=>{const [n,tokens]=d.builds[i];return title('Сборка · '+(i+1)+'/3','Собери фразу')+'<div class="sheet"><p class="translation">'+esc(words[n][2])+'</p><div class="answer-space">'+(order.length?order.map((j,k)=>'<button class="sentence-word filled" data-remove="'+k+'">'+esc(tokens[j])+'</button>').join(''):'Выбери слова в правильном порядке')+'</div><div class="sentence-row">'+tokens.map((w,j)=>'<button class="sentence-word" data-add="'+j+'" '+(order.includes(j)?'disabled':'')+'>'+esc(w)+'</button>').join('')+'</div><button id="verify" class="validate" data-pg-control="primary">Проверить ✓</button><p id="street-status" role="status">'+(builds[i]?'✓ Верно!':'')+'</p></div>'};
const options=i=>{const n=d.listen[i];const a=[(n+3)%cardCount,(n+7)%cardCount];a.splice(i%3,0,n);return a};
const listen=i=>{const n=d.listen[i],ready=hasAudio(words[n][0]);return title('Аудирование · '+(i+1)+'/5','Что ты услышал?',ready?'Слушай и выбери правильную фразу.':'Запись ещё не загружена. Это задание можно пропустить.')+'<div class="sheet">'+audio(words[n][0],'Слушать запись')+status()+(ready?'<div class="street-standard-choices">'+options(i).map(j=>'<button class="secondary" data-answer="'+j+'" '+(!heard[i]?'disabled':'')+' aria-pressed="'+(answers[i]===j)+'">'+esc(words[j][0])+'</button>').join('')+'</div><p data-listen-instruction class="mini-desc">'+(answers[i]===undefined?(heard[i]?'Теперь выбери фразу.':'Сначала прослушай запись.'):answers[i]===n?'✓ Верно!':'Попробуй ещё раз.')+'</p>':'<p class="note">Не засчитывается как выполненное аудирование.</p>')+'</div>'};
const record=i=>title('Произношение · '+(i+1)+'/3','Запиши свой голос','Повтори фразу три раза и сравни себя с образцом.')+phrase(words[d.records[i]])+'<div class="sheet"><div class="recorder pg-v416-hello-recorder"><button id="record-start">🎙 Записать себя</button><button id="record-stop" hidden>■ Стоп</button><button id="record-listen" hidden>▶ Мой голос</button></div><p id="record-status" role="status">Автоматической оценки тонов пока нет.</p></div>';
const compactFinish=()=>{
 const counts=[
  ['Фразы',Object.keys(seen).filter(k=>k.startsWith('phrase:')).length,cardCount],
  ['Диалоги',Object.keys(seen).filter(k=>k.startsWith('dialogue:')).length,d.dialogs.length],
  ['Аудирование',d.listen.filter((n,i)=>answers[i]===n).length,d.listen.length],
  ['Сборка',Object.values(builds).filter(Boolean).length,d.builds.length],
  ['Записи голоса',Object.values(recorded).filter(Boolean).length,d.records.length]
 ];
 const review=Object.keys(attempts).filter(k=>attempts[k]>0&&/^[lb]\d+$/.test(k));
 return '<div class="psc-results"><div class="psc-banner"><span aria-hidden="true">✓</span><div><p>УРОК 3 · РАЗГОВОРНЫЕ ЧАСТИЦЫ</p><h1>Итоги урока</h1></div></div>'+
 '<div class="psc-stats">'+counts.map(([label,n,max])=>'<div><strong>'+n+'<small> / '+max+'</small></strong><span>'+esc(label)+'</span></div>').join('')+'<div><strong>'+Object.values(attempts).reduce((a,b)=>a+b,0)+'</strong><span>Ошибочные попытки</span></div></div>'+
 (review.length?'<section class="psc-review"><h2>Что повторить</h2>'+review.map(k=>'<button type="button" data-review="'+esc(k)+'">'+(k[0]==='l'?'Аудирование':'Сборка')+' · '+(Number(k.slice(1))+1)+' <span aria-hidden="true">›</span></button>').join('')+'</section>':'')+
 '<p class="psc-note">Тоны записей не оценивались.</p><div class="psc-actions"><button type="button" id="repeat-course">↻ Повторить урок</button><button type="button" class="audio" data-street-optional-call>🐼 Panda Street AI · по желанию</button></div></div>';
};
const finish=()=>compact?compactFinish():title('Итоги','Результаты урока')+'<div class="sheet">'+art+'<p class="translation">Фразы просмотрены: '+Object.keys(seen).filter(k=>k.startsWith('phrase:')).length+'/'+cardCount+'</p><p>Диалоги просмотрены: '+Object.keys(seen).filter(k=>k.startsWith('dialogue:')).length+'/3</p><p>Аудирование: '+d.listen.filter((n,i)=>answers[i]===n).length+'/5</p><p>Сборка: '+Object.values(builds).filter(Boolean).length+'/3</p><p>Записи себя: '+Object.values(recorded).filter(Boolean).length+'/3</p><p>Ошибочные попытки: '+Object.values(attempts).reduce((a,b)=>a+b,0)+'</p>'+(Object.keys(attempts).length?'<div class="street-review"><strong>Повтори сложные задания</strong>'+Object.keys(attempts).filter(k=>attempts[k]>0).map(k=>'<button class="secondary" data-review="'+k+'">'+(k[0]==='l'?'Аудирование ':'Сборка ')+(Number(k.slice(1))+1)+'</button>').join('')+'</div>':'')+(lesson===3?'<p class="note">Тоны твоих записей не оценены.</p>':'<p class="note">Не все записи доступны. Тоны не оценены.</p>')+'<button class="pg-end-repeat" id="repeat-course">↻ Повторить урок</button><button type="button" class="audio" data-street-optional-call>🐼 Panda Street AI · по желанию</button></div>';
const guided=course.conversation(lesson,d,esc,audio,status);
const ai=()=>title('Panda Street AI','Поговори с Пандой')+guided.render();
area.addEventListener('submit',event=>{
 if(!event.target.matches('[data-street-answer]'))return;
 event.preventDefault();
 if(guided.answer($('street-reply').value)){render();area.querySelector('input, a, button')?.focus();}
 else {area.querySelector('[data-street-model]').hidden=false;msg('Попробуй повторить фразу из подсказки.');$('street-reply').focus();}
});
const views=[{type:'cover',render:cover},...Array.from({length:4},(_,i)=>({type:'phrase',i,render:()=>card(i)})),{type:'dialogue',i:0,render:()=>dialogue(0)},{type:'tone',render:tone},...Array.from({length:4},(_,k)=>({type:'phrase',i:k+4,render:()=>card(k+4)})),{type:'grammar',render:grammar},...d.builds.map((_,i)=>({type:'build',i,render:()=>build(i)})),...Array.from({length:cardCount-8},(_,k)=>({type:'phrase',i:k+8,render:()=>card(k+8)})),... [1,2].map(i=>({type:'dialogue',i,render:()=>dialogue(i)})),...d.listen.map((_,i)=>({type:'listen',i,render:()=>listen(i)})),...d.records.map((_,i)=>({type:'record',i,render:()=>record(i)})),{type:'finish',render:finish},{type:'ai',render:ai}];
const phraseIndex=views.findIndex(v=>v.type==='phrase');
if(compact)views[phraseIndex]={type:'phrase',render:phraseList};
const visible=views.map((v,i)=>i).filter(i=>!compact||views[i].type!=='phrase'||i===phraseIndex);
const normalizeIndex=i=>{const n=Math.max(0,Math.min(views.length-1,i));return visible.includes(n)?n:phraseIndex;};
index=normalizeIndex(index);
resume=normalizeIndex(resume);
const params=new URLSearchParams(location.search),requestedStage=params.get('stage');
const finishIndex=views.findIndex(view=>view.type==='finish');
const directCall=requestedStage==='ai'&&params.get('welcome')!=='1';
if(views[index]?.type==='ai'||directCall)index=finishIndex;
if(views[resume]?.type==='ai')resume=finishIndex;
let skipNotice='';
function canSkipAndUnlock(){
 return d.builds.every((_,i)=>builds[i])&&d.listen.every((n,i)=>!hasAudio(words[n][0])||answers[i]===n||failedAudio[i]);
}
function continueFromResults(){
 if(!course.callGatePassed(lesson)){
  if(!canSkipAndUnlock()){
   skipNotice='Чтобы открыть следующий урок, закончи сборку фраз и аудирование. Звонок не обязателен.';
   render();return;
  }
  if(!course.skip(lesson)){skipNotice='Не удалось сохранить прогресс. Проверь, разрешено ли сохранение на сайте.';render();return;}
 }
 save();
 location.assign(lesson<7?course.lessonUrl(lesson+1):course.map);
}
function skipCall(){
 if(!course.completed(lesson)&&!course.skipped(lesson)){
  if(!canSkipAndUnlock()){
   skipNotice='Звонок можно пропустить. Для следующего урока закончи сборку фраз и аудирование.';
   render();
   return;
  }
  if(!course.skip(lesson)){skipNotice='Не удалось сохранить выбор. Проверь, разрешено ли сохранение на сайте.';render();return;}
 }
 skipNotice='';
 goTo(finishIndex);
}
guided.setSkipHandler(skipCall);
function goTo(target){
 if(views[target]?.type==='ai'){
  stopVoice();clearRecord();
  if(guided.openCall(null,skipCall))return;
 }
 skipNotice=''; order=[];index=target;render();
}
function save(){try{localStorage.setItem(key,JSON.stringify({index:index||resume,answers,builds,attempts,heard,recorded,seen}))}catch{}}
function markAudioFailure(){const v=views[index];if(v.type==='listen'){failedAudio[v.i]=true;next.disabled=false;msg('Не удалось загрузить запись. Задание можно пропустить; результат не засчитывается.')}else msg('Не удалось загрузить запись.')}
function render(keepScroll=false){phraseObserver?.disconnect();phraseObserver=null;const scroll=keepScroll?area.scrollTop:0,v=views[index];stopVoice();clearRecord();if((v.type==='phrase'&&!compact)||v.type==='dialogue')seen[v.type+':'+v.i]=true;area.dataset.stage=v.type;area.dataset.item=String(v.i??0);area.innerHTML=v.render()+(skipNotice?'<p class="note" role="status">'+esc(skipNotice)+'</p>':'');$('app').classList.toggle('street-cover-visible',v.type==='cover');area.scrollTop=scroll;if(compact&&v.type==='phrase')watchPhrases();const pos=visible.indexOf(index)+1;$('pg-counter').textContent=String(pos).padStart(2,'0')+' / '+visible.length;$('pg-progress').setAttribute('aria-valuemax',visible.length);$('pg-progress').setAttribute('aria-valuenow',pos);$('pg-progress-fill').style.width=100*pos/visible.length+'%';prev.disabled=index===0;next.hidden=v.type==='ai';next.textContent=v.type==='cover'?'Начать урок →':v.type==='finish'?(lesson<7?'Следующий урок →':'К карте курса →'):'Дальше →';next.disabled=(v.type==='build'&&!builds[v.i])||(v.type==='listen'&&hasAudio(words[d.listen[v.i]][0])&&answers[v.i]!==d.listen[v.i]&&!failedAudio[v.i]);save()}
function play(zh){stopVoice();const clip=clipFor(zh);if(!clip){msg('Для этой фразы нужна утверждённая запись.');return}const token=voiceSeq;const a=new Audio(clip.src);voice=a;a.playbackRate=speed;a.preload='auto';a.preservesPitch=true;const fail=()=>{if(token===voiceSeq&&voice===a)markAudioFailure()};a.addEventListener('error',fail,{once:true});try{a.play()?.catch(fail)}catch(_){fail()}}

next.onclick=()=>{if(next.disabled)return;if(views[index]?.type==='finish'){continueFromResults();return}const n=visible[visible.indexOf(index)+1];if(n!==undefined)goTo(n)};prev.onclick=()=>{const n=visible[visible.indexOf(index)-1];if(n!==undefined)goTo(n)};
area.addEventListener('change',e=>{if(e.target.id==='street-speed'){speed=Number(e.target.value);if(voice)voice.playbackRate=speed}});
area.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const v=views[index],i=v.i;
if(v.type==='cover'&&(b.hasAttribute('data-start')||b.dataset.stageJump)){
 const target=b.hasAttribute('data-start')?(resume||1):views.findIndex(view=>view.type===b.dataset.stageJump);
 if(target>0)goTo(target)
 return;
}
if(b.hasAttribute('data-street-hint')){area.querySelector('[data-street-model]').hidden=false;return}
if(b.hasAttribute('data-street-save')){if(course.complete(lesson))render();else msg('Не удалось сохранить прогресс.');return}
if(b.hasAttribute('data-street-vocab')&&v.type==='phrase'){
 const card=b.closest('[data-phrase-index]');
 const open=b.getAttribute('aria-expanded')!=='true';
 area.querySelectorAll('[data-street-vocab][aria-expanded="true"]').forEach(other=>{
  other.setAttribute('aria-expanded','false');
  other.closest('[data-phrase-index]')?.querySelectorAll('[data-street-vocab-detail]').forEach(detail=>detail.hidden=true);
 });
 b.setAttribute('aria-expanded',String(open));
 card?.querySelectorAll('[data-street-vocab-detail]').forEach(detail=>detail.hidden=!open);
 const n=card?.dataset.phraseIndex;if(n!==undefined){seen['phrase:'+n]=true;save();}
 if(open&&hasAudio(b.dataset.say))play(b.dataset.say);
 return;
}
if(b.dataset.say){play(b.dataset.say);if(v.type==='listen'){const a=voice;if(a)a.addEventListener('playing',()=>{if(views[index]!==v)return;heard[i]=true;const instruction=area.querySelector('[data-listen-instruction]');if(instruction&&answers[i]===undefined)instruction.textContent='Теперь выбери фразу.';area.querySelectorAll('[data-answer]').forEach(x=>x.disabled=false);save()},{once:true})}return}
if(b.dataset.answer!==undefined){answers[i]=Number(b.dataset.answer);if(answers[i]!==d.listen[i])attempts['l'+i]=(attempts['l'+i]||0)+1;render(true);return}
if(b.dataset.add!==undefined){const j=Number(b.dataset.add);if(!order.includes(j))order.push(j);builds[i]=false;render(true);return}
if(b.dataset.remove!==undefined){order.splice(Number(b.dataset.remove),1);builds[i]=false;render(true);return}
if(v.type==='build'&&b.id==='retry-build'){order=[];render(true);area.querySelector('button[data-add]')?.focus();return}
if(v.type==='build'&&b.id==='verify'){builds[i]=order.join(',')===d.builds[i][2].join(',')||(lesson===2&&i===1&&order.join(',')==='0,2,1');if(!builds[i])attempts['b'+i]=(attempts['b'+i]||0)+1;render(true);msg(builds[i]?'✓ Правильно!':'Проверь порядок слов.');
 if(!builds[i]){
  const verify=area.querySelector('#verify');
  verify.insertAdjacentHTML('afterend','<button id="retry-build" class="street-retry" type="button">↻ Повторить</button>');
  area.querySelector('#retry-build').focus();
 }
 return}
if(b.dataset.review){const k=b.dataset.review,j=Number(k.slice(1));const p=views.findIndex(x=>x.type===(k[0]==='l'?'listen':'build')&&x.i===j);if(p>=0){index=p;order=[];if(k[0]==='l'){delete answers[j];delete heard[j]}else delete builds[j];render()}return}
if(v.type==='finish'&&b.hasAttribute('data-street-optional-call')){goTo(views.findIndex(view=>view.type==='ai'));return}
if(b.id==='repeat-course'){index=0;resume=0;answers={};builds={};attempts={};heard={};recorded={};seen={};order=[];render();return}
if(b.id==='record-start'){stopVoice();b.disabled=true;const epoch=++recordEpoch;try{const input=await navigator.mediaDevices.getUserMedia({audio:true});if(epoch!==recordEpoch){input.getTracks().forEach(t=>t.stop());return}stream=input;recorder=new MediaRecorder(stream);const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onstop=()=>{if(epoch!==recordEpoch)return;if(recordUrl)URL.revokeObjectURL(recordUrl);const blob=new Blob(chunks,{type:recorder.mimeType});if(!blob.size){$('record-status').textContent='Запись пуста. Попробуй ещё раз.';return}recordUrl=URL.createObjectURL(blob);recorded[i]=true;save();$('record-listen').hidden=false;$('record-status').textContent='Запись готова. Тоны не оценены.'};recorder.start();b.hidden=true;$('record-stop').hidden=false;$('record-status').textContent='Идёт запись…'}catch{stream?.getTracks().forEach(t=>t.stop());stream=null;const s=$('record-status');if(s)s.textContent='Микрофон недоступен. Проверь разрешения браузера.'}finally{b.disabled=false}return}
if(b.id==='record-stop'){stopRecord();b.hidden=true;$('record-start').hidden=false;return}
if(b.id==='record-listen'&&recordUrl){stopVoice();voice=new Audio(recordUrl);voice.play().catch(()=>msg('Не удалось воспроизвести твою запись.'))}});
window.addEventListener('pagehide',()=>{stopVoice();clearRecord()});document.addEventListener('visibilitychange',()=>{if(document.hidden){stopVoice();stopRecord()}});
render();
if(directCall){
 const open=()=>goTo(views.findIndex(view=>view.type==='ai'));
 if(window.PandaStreetSharedCall)open();
 else document.addEventListener('DOMContentLoaded',open,{once:true});
}
})();