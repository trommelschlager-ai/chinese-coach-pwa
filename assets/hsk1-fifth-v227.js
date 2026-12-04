/* Panda Go HSK1 lesson 5 · 14-screen months and dates v227.
 * Reuses existing unchanged voice libraries and HSK1 dates curriculum.
 * Isolated saved state; legacy 7-step records remain untouched.
 */
(()=>{
'use strict';
const topic=(window.PANDA_HSK1_FOUNDATIONS||[]).find(x=>x.id==='dates');
const app=document.getElementById('pg5-stage');
const kicker=document.getElementById('pg5-kicker'),title=document.getElementById('pg5-title'),sub=document.getElementById('pg5-subtitle');
const counter=document.getElementById('pg5-count'),bar=document.getElementById('pg5-fill');
const forward=document.getElementById('pg5-next'),back=document.getElementById('pg5-prev');
const scroll=document.getElementById('pg5-scroll'),notice=document.getElementById('pg5-status');
if(!topic||!app||!forward||!back)return;
const KEY='pg-hsk1-l5-v227',OLD_DONE='pg-hsk1-v3-complete',TOTAL=14;
const titles=[
 ['УРОК 5 · HSK1','Месяцы и даты','Научимся читать китайские месяцы и календарные даты'],
 ['НОВЫЕ СЛОВА','Месяцы 1–4','Январь, февраль, март, апрель'],
 ['НОВЫЕ СЛОВА','Месяцы 5–8','Май, июнь, июль, август'],
 ['НОВЫЕ СЛОВА','Месяцы 9–12','Сентябрь, октябрь, ноябрь, декабрь'],
 ['ОСНОВНЫЕ СЛОВА','Год, месяц и число','Четыре иероглифа, без которых не прочитать дату'],
 ['ПРАВИЛО','Как сказать месяц','Номер месяца + 月 yuè'],
 ['ПРАВИЛО','Как устроена дата','Сначала год, затем месяц и число'],
 ['ПРОИЗНОШЕНИЕ','Слушай и сравнивай','Не перепутай месяцы и даты'],
 ['ДИАЛОГ','Какое сегодня число?','Три короткие реплики в естественном порядке'],
 ['АУДИОПРАКТИКА','Угадай месяц','Послушай запись и выбери правильный месяц'],
 ['КОНСТРУКТОР','Собери месяц','Создай слово из китайских иероглифов'],
 ['ПРОПИСЬ','Напиши 月','Четыре черты и порядок написания'],
 ['ГОВОРИ САМ','Назови дату','Послушай, произнеси и сравни себя с записью'],
 ['ПОВТОРЕНИЕ','Урок 5 · итог','Повтори месяцы и закрепи порядок даты']
];
const months=topic.words.filter(w=>/^(?:一|二|三|四|五|六|七|八|九|十|十一|十二)月$/.test(w[0]));
const monthGroups=[months.slice(0,4),months.slice(4,8),months.slice(8,12)];
const keywords=topic.words.slice(0,4);
const questions=[
 {sound:'四月',correct:'四月',choices:['二月','四月','十月'],hint:'四月 sì yuè — апрель'},
 {sound:'十一月',correct:'十一月',choices:['十二月','十一月','十月'],hint:'十一月 shíyī yuè — ноябрь'},
 {sound:'十二月',correct:'十二月',choices:['二月','十月','十二月'],hint:'十二月 shíèr yuè — декабрь'}
];
const builds=[
 {parts:['十','一','月'],word:'十一月',ru:'ноябрь'},
 {parts:['十','二','月'],word:'十二月',ru:'декабрь'},
 {parts:['三','月'],word:'三月',ru:'март'}
];

/* Five meaningful final checks; old one-question completions stay valid. */
const finalChecks=[
 {q:topic.quiz.question,choices:topic.quiz.choices,correct:topic.quiz.correct,explain:topic.quiz.explain},
 {q:'Как написать «ноябрь»?',choices:['十一月','十二月','十月'],correct:0,explain:'十一 (11) + 月 — 十一月.'},
 {q:'Как написать «декабрь»?',choices:['十月','十二月','二月'],correct:1,explain:'十二 (12) + 月 — 十二月.'},
 {q:'В чём разница между 号 и 年?',choices:['号 — число месяца, 年 — год','号 — месяц, 年 — день','Оба обозначают год'],correct:0,explain:'号 часто употребляется при разговоре о дне месяца; 年 — год.'},
 {q:'Как читают 2026年?',choices:['Как одно обычное четырёхзначное число','По цифрам: èr líng èr liù nián','Как название месяца'],correct:1,explain:'Год обычно читают по отдельным цифрам: 二零二六年.'}
];
const dateHanzi=['零','一','二','三','四','五','六','七','八','九'];
const datePinyin=['líng','yī','èr','sān','sì','wǔ','liù','qī','bā','jiǔ'];
const dateMonthRu=['','января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
function dateNumber(n){
 if(n===10)return '十';
 if(n<10)return dateHanzi[n];
 if(n<20)return '十'+dateHanzi[n%10];
 const tens=Math.floor(n/10),unit=n%10;
 return dateHanzi[tens]+'十'+(unit?dateHanzi[unit]:'');
}
function datePinyinNumber(n){
 if(n===10)return 'shí';
 if(n<10)return datePinyin[n];
 const suffix=i=>i===2?"'èr":datePinyin[i];
 if(n<20)return 'shí'+suffix(n%10);
 const tens=Math.floor(n/10),unit=n%10;
 return datePinyin[tens]+'shí'+(unit?suffix(unit):'');
}
function personalDateResult(){
 const month=Math.min(12,Math.max(1,Number(state.personal?.month)||11));
 const day=Math.min(31,Math.max(1,Number(state.personal?.day)||6));
 return '<div class="pg-personal-line"><strong lang="zh-Hans">'+dateNumber(month)+'月'+dateNumber(day)+'号</strong>'+
  '<span>'+datePinyinNumber(month)+' yuè '+datePinyinNumber(day)+' hào</span>'+
  '<small>'+day+' '+dateMonthRu[month]+'</small></div>';
}
function personalDateMarkup(){
 const month=Math.min(12,Math.max(1,Number(state.personal?.month)||11));
 const day=Math.min(31,Math.max(1,Number(state.personal?.day)||6));
 const choices=(id,max,val,formatter)=>'<label class="pg-personal-field">'+(id==='month'?'Месяц':'Число месяца')+
  '<select data-personal="'+id+'" aria-label="'+(id==='month'?'Выбери месяц':'Выбери число месяца')+'">'+
  Array.from({length:max},(_,i)=>'<option value="'+(i+1)+'"'+(i+1===val?' selected':'')+'>'+
  formatter(i+1)+'</option>').join('')+'</select></label>';
 return '<section class="card pg-personal"><h2>📅 Назови свою дату</h2>'+
  '<p class="small">Выбери месяц и число. Это твой пример для практики, а не автоматически определённая сегодняшняя дата.</p>'+
  '<div class="pg-personal-options">'+choices('month',12,month,i=>dateMonthRu[i])+choices('day',31,day,i=>String(i))+'</div>'+
  '<div class="pg-personal-result" aria-live="polite">'+personalDateResult()+'</div>'+
  '<p class="small">Прочитай самостоятельно и сравни составляющие с аудиозаписями урока. Для созданной даты отдельной MP3 нет; тоны не проверяются автоматически.</p></section>';
}
function missedFinalQuestions(){
 return finalChecks.map((_,i)=>i).filter(i=>state.finalErrors[i]===true);
}
function pendingFinalReview(){
 const missed=missedFinalQuestions();
 return state.finalStep>=finalChecks.length&&state.finalReviewIndex<missed.length;
}
function finalReviewQuestion(){
 const missed=missedFinalQuestions(),q=finalChecks[missed[state.finalReviewIndex]];
 if(!q)return '';
 // Rotate the choices so recalling the previous button position does not suffice.
 const choices=q.choices.map((answer,i)=>({answer,i}));
 choices.push(choices.shift());
 return card('<h2>Работа над ошибками · '+(state.finalReviewIndex+1)+' / '+missed.length+'</h2>'+
  '<p>'+esc(q.q)+'</p><div class="grid pg-final-answers">'+choices.map(({answer,i})=>
  '<button type="button" class="card-choice" data-final-review="'+i+'">'+esc(answer)+'</button>').join('')+'</div>'+
  '<p class="small">Вспомни правило и ответь ещё раз. Балл первой попытки не изменится.</p>');
}
function checkFinalReview(choice){
 if(!pendingFinalReview())return null;
 const q=finalChecks[missedFinalQuestions()[state.finalReviewIndex]];
 if(choice!==q.correct)return {correct:false,explain:q.explain,complete:false};
 state.finalReviewIndex++;
 return {correct:true,explain:q.explain,complete:!pendingFinalReview()};
}
function finalQuizCard(){
 if(pendingFinalReview())return finalReviewQuestion();
 const i=Math.min(finalChecks.length,Math.max(0,Number(state.finalStep)||0));
 if(i>=finalChecks.length)return card('<h2>🎯 Проверка: '+(state.finalLegacy?'прежний результат сохранён':state.finalFirstTry+' / '+finalChecks.length+' с первой попытки')+'</h2>'+
  '<p class="small">'+(state.finalLegacy?'Раньше этот урок завершался одним вопросом. Результат сохранён; новый тест из пяти вопросов доступен отдельно.':'Ты ответил на все пять вопросов. При желании повтори их.')+'</p>'+
  '<div class="buttons"><button type="button" class="soft primary" data-final-retry>↻ Пройти 5 вопросов ещё раз</button></div>');
 const q=finalChecks[i];
 return card('<h2>🎯 Итоговая проверка · '+(i+1)+' / '+finalChecks.length+'</h2>'+
  '<p>'+esc(q.q)+'</p><div class="grid pg-final-answers">'+q.choices.map((answer,j)=>
  '<button type="button" class="card-choice" data-final="'+j+'">'+esc(answer)+'</button>').join('')+'</div>'+
  '<p class="small">Ответы с первой попытки учитываются отдельно. После ошибки можно исправиться.</p>');
}

const defaultState=()=>({step:0,maxStep:0,heard:{},listen:0,built:0,chosen:[],used:[],quizPassed:false,done:false,finalStep:0,finalFirstTry:0,finalErrors:{},finalReviewIndex:0,finalLegacy:false,personal:{month:11,day:6},audioReadFallbacks:{}});
let state=defaultState();
try{
 const raw=JSON.parse(localStorage.getItem(KEY)||'null');
 if(raw&&typeof raw==='object'){
  state.step=Number.isInteger(raw.step)?Math.min(13,Math.max(0,raw.step)):0;
  state.maxStep=Number.isInteger(raw.maxStep)?Math.min(13,Math.max(state.step,raw.maxStep)):state.step;
  state.listen=Number.isInteger(raw.listen)?Math.min(questions.length,Math.max(0,raw.listen)):0;
  state.built=Number.isInteger(raw.built)?Math.min(builds.length,Math.max(0,raw.built)):0;
  state.chosen=Array.isArray(raw.chosen)?raw.chosen.filter(x=>typeof x==='string').slice(0,3):[];
  state.used=Array.isArray(raw.used)?raw.used.filter(Number.isInteger).slice(0,3):[];
  state.heard=raw.heard&&typeof raw.heard==='object'?raw.heard:{};
  state.quizPassed=raw.quizPassed===true;state.done=raw.done===true;
  state.finalStep=Number.isInteger(raw.finalStep)?Math.max(0,Math.min(finalChecks.length,raw.finalStep)):state.quizPassed?finalChecks.length:0;
  state.finalLegacy=state.quizPassed&&!Number.isInteger(raw.finalStep)||raw.finalLegacy===true;
  state.finalFirstTry=Number.isInteger(raw.finalFirstTry)?Math.max(0,Math.min(5,raw.finalFirstTry)):0;
  state.finalErrors=raw.finalErrors&&typeof raw.finalErrors==='object'?raw.finalErrors:{};
   state.finalReviewIndex=Number.isInteger(raw.finalReviewIndex)?Math.max(0,Math.min(missedFinalQuestions().length,raw.finalReviewIndex)):(state.quizPassed?missedFinalQuestions().length:0);
   if(pendingFinalReview())state.quizPassed=false;
  state.personal=raw.personal&&typeof raw.personal==='object'?{month:Number(raw.personal.month)||11,day:Number(raw.personal.day)||6}:{month:11,day:6};
  state.audioReadFallbacks=raw.audioReadFallbacks&&typeof raw.audioReadFallbacks==='object'?raw.audioReadFallbacks:{};
 }
}catch{}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let audio=null,playId=0,writer=null,writerId=0,stream=null,recorder=null,micUrl=null,recordParts=[],listenReady=false,micRequest=0;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
function markDone(){
  if(pendingFinalReview())return;
 state.done=true;
 try{const k='pg-hsk1-path-v371';const v=Number(localStorage.getItem(k)||'0');if(v===4)localStorage.setItem(k,'5');}catch{}state.quizPassed=true;save();
 try{
  const old=JSON.parse(localStorage.getItem(OLD_DONE)||'[]');
  const all=Array.isArray(old)?old:[];
  if(!all.includes('dates'))all.push('dates');
  localStorage.setItem(OLD_DONE,JSON.stringify(all));
 }catch{}
  window.PandaGoPathV371?.markComplete(5);
}
function say(message,kind=''){notice.textContent=message;notice.className='result '+kind;notice.hidden=!message}
function stopAudio(){
 ++playId;
 if(audio){try{audio.pause();audio.currentTime=0}catch{}audio=null}
 app.querySelectorAll('[aria-busy="true"]').forEach(el=>el.removeAttribute('aria-busy'));
}
function voice(hz,role='female'){
 // Male lines in the date dialogue must never be silently replaced by the female narrator.
 if(role==='male')return hz==='今天几月几号？'?'./assets/lesson5-male-clean-v290.mp3':(window.PANDA_HSK1_VOICES?.male?.[hz]||null);
 const xiaoxiao=window.PandaLesson5XiaoxiaoV272?.lookup(hz);
 if(xiaoxiao)return xiaoxiao;
 // Only for future new words without a Xiaoxiao clip: retain the existing recorded fallback.
 return window.PandaCleanAudioV249?.lookup(hz)||
  window.PandaNativeRecoveredV246?.lookup(hz)||
  window.PandaOwnerAudio?.lookup(hz)||
  window.PANDA_HSK1_VOICES?.female?.[hz]||null;
}
function play(hz,role='female',onComplete=null){
 if(recorder?.state==='recording'){say('Останови запись перед прослушиванием образца.','bad');onComplete?.(false);return}
 const path=voice(hz,role);if(!path){say('Для этой фразы пока нет проверенной записи.','bad');onComplete?.(false);return}
 stopAudio();const serial=playId;
 try{
  const a=new Audio(window.PandaAudioLevel?.[path]||path);audio=a;a.preload='auto';
  a.preservesPitch=true;
  a.playbackRate=(path.includes('lesson5-xiaoxiao-v272/')||path.includes('lesson4-xiaoxiao-v265/'))?1:0.86; // Xiaoxiao was already slowed 20% in Luvvoice; avoid double slowing
  // Owner-clean files are already balanced; gently level only inline originals.
  if(!path.includes('panda-native-clean-v249/')&&(path.startsWith('data:audio/')||window.PandaLessonAudioV240?.isPriority?.(hz)))window.PandaLessonAudioV240?.improve?.(a,'dates',hz);
  const pressed=[...app.querySelectorAll('[data-play]')].find(el=>el.dataset.play===hz);
  pressed?.setAttribute('aria-busy','true');
  a.onended=()=>{if(serial!==playId)return;audio=null;pressed?.removeAttribute('aria-busy');onComplete?.(true)};
  a.onerror=()=>{if(serial!==playId)return;audio=null;pressed?.removeAttribute('aria-busy');say('Ошибка загрузки аудио. Проверь интернет.','bad');onComplete?.(false)};
  Promise.resolve(a.play()).catch(()=>{if(serial===playId){audio=null;pressed?.removeAttribute('aria-busy');say('Нажми «Слушать» ещё раз.','bad');onComplete?.(false)}});
 }catch{say('Не удалось воспроизвести запись.','bad');onComplete?.(false)}
}
function audioButton(hz,role='female'){
 const exists=!!voice(hz,role);
 return '<button type="button" class="audio" data-play="'+esc(hz)+'" data-role="'+role+'"'+(exists?'':' disabled title="Запись пока отсутствует"')+
 ' aria-label="'+(exists?'Послушать ':'Запись недоступна: ')+esc(hz)+'">🔊</button>';
}
function word(w){return '<div class="word"><div><strong lang="zh-Hans">'+esc(w[0])+'</strong><span class="py">'+esc(w[1])+'</span><span class="ru">'+esc(w[2])+'</span></div>'+audioButton(w[0])+'</div>'}
function card(body,extra=''){return '<section class="card '+extra+'">'+body+'</section>'}
function example(hz,py,ru){return '<div class="example"><strong lang="zh-Hans">'+esc(hz)+'</strong><span class="py">'+esc(py)+'</span><span class="ru">'+esc(ru)+'</span><div class="buttons">'+audioButton(hz)+'</div></div>'}
function intro(){return '<div class="intro"><div class="intro-copy"><span class="pg5-kicker">HSK1 · УРОК 5</span><strong>Месяцы, год и даты</strong><p>Научись читать календарь и называть числа на китайском!</p></div><div class="intro-art" role="img" aria-label="Панда Panda Go в фиолетовых наушниках"></div></div>'+
 '<div class="cover-milestones"><div><strong>一月</strong><small>yī yuè · январь</small></div><div><strong>五月</strong><small>wǔ yuè · май</small></div><div><strong>十二月</strong><small>shí\'èr yuè · декабрь</small></div></div>'+
 '<p class="cover-caption">12 месяцев · порядок даты · разговор и практика</p>'+
 '<div class="cover-note">🌸 <strong>年 · 月 · 日 · 号</strong> — год, месяц и число</div>';}
function groupWords(group){return card('<div class="grid two">'+group.map(word).join('')+'</div>')+
 '<p class="small center">Нажимай 🔊, чтобы услышать китайское произношение.</p>'}
function basicTerms(){return card('<div class="grid two">'+keywords.map(word).join('')+'</div>')+
 card('<div class="rule-card"><b>日 (rì)</b> — день даты, часто в письменном языке.<div><b>号 (hào)</b> — число месяца в повседневной речи.</div></div>');}
function monthRule(){return card('<h2 class="center">Месяц = число + 月</h2><div class="formula"><span class="part">十</span><b>+</b><span class="part">一</span><b>+</b><span class="part">月</span></div>'+
 example('十一月','shíyī yuè','ноябрь')+
 '<p class="center">Достаточно запомнить числа от 1 до 12 и слово 月 (yuè) — «месяц».</p>')+
 card('<p>Например: <b>三月</b> — март; <b>十月</b> — октябрь; <b>十二月</b> — декабрь.</p>');}
function dateRule(){return card('<h2 class="center">年 → 月 → 日 / 号</h2><div class="formula"><span class="part">年</span><b>›</b><span class="part">月</span><b>›</b><span class="part">日</span></div>'+
 '<p class="small center">Учебный пример даты (не сегодняшнее число):</p>'+example('二零二六年十一月六日','èr líng èr liù nián shíyī yuè liù rì','6 ноября 2026 года')+
 '<div class="rule-card">Год в китайском читают по цифрам. В записи полных дат сначала идёт год, затем месяц и день.</div>');}
function sounds(){return card('<h2>Не спутай похожие слова</h2><div class="grid two">'+
 [['四月','sì yuè','апрель'],['十月','shí yuè','октябрь'],['十一月','shíyī yuè','ноябрь'],['十二月',"shí'èr yuè",'декабрь']].map(word).join('')+'</div>')+
 card('<h2>Ещё два полезных слова</h2><div class="grid two">'+topic.words.slice(16,18).map(word).join('')+'</div>')+
 card('<p>В <b>月 yuè</b> — четвёртый тон. Слушай также <b>十 shí</b> (второй тон) и <b>四 sì</b> (четвёртый тон).</p>');}
function conversation(){return card('<h2>Послушай разговор</h2><div class="dialogue">'+topic.dialogue.map(([who,hz,py,ru])=>
 '<div class="bubble"><strong lang="zh-Hans">'+esc(hz)+'</strong><small>'+esc(py)+'</small><span class="ru">'+esc(ru)+'</span>'+audioButton(hz,who==='А'?'male':'female')+'</div>').join('')+'</div>')+
 card('<p class="small center">Дата в диалоге — учебный пример. Попробуй самостоятельно назвать настоящее сегодняшнее число: <b>今天几月几号？</b></p>');}
function listening(){
 const i=state.listen,done=i>=questions.length,q=questions[Math.min(i,questions.length-1)];
 return card('<h2>Слушай и выбирай</h2><p class="center small">Вопрос '+Math.min(i+1,questions.length)+' из '+questions.length+'</p>'+
 '<div class="buttons">'+audioButton(q.sound)+'</div>'+(!done?'<details class="pg-audio-fallback"><summary>Если запись не работает</summary><button type="button" class="soft" data-audio-unavailable>Продолжить в режиме чтения</button></details>':'')+'<div class="grid three">'+q.choices.map(z=>
 '<button type="button" class="card-choice" data-listen="'+esc(z)+'"'+(done||!listenReady?' disabled':'')+'><strong>'+esc(z)+'</strong></button>').join('')+'</div>'+
 (done?'<p class="result good">✓ Проверка завершена.'+(Object.keys(state.audioReadFallbacks||{}).length?' Некоторые ответы выполнены по тексту, а не на слух.':'')+'</p><div class="buttons"><button class="soft primary" type="button" data-repeat-listen>↻ Пройти заново</button></div>':'<p class="small center" id="pg5-listen-hint">'+(listenReady?'Выбирай ответ, можно переслушать.':'Нажми 🔊, чтобы включить звук и открыть ответы.')+'</p>'));}
function builder(){
 const i=state.built,done=i>=builds.length,b=builds[Math.min(i,builds.length-1)];
 const pool=b.parts.concat(['四']);
 return card('<h2 class="center">Собери '+b.ru+'</h2><p class="small center">Слово '+Math.min(i+1,builds.length)+' из '+builds.length+'</p>'+
 '<div class="assemble">'+b.parts.map((_,j)=>'<div class="unit" style="display:grid;place-items:center">'+esc(state.chosen[j]||'＿')+'</div>').join('')+'</div>'+
 '<div class="assemble">'+pool.map((z,j)=>
 '<button type="button" class="unit" data-tile="'+j+'"'+(done||state.used.includes(j)?' disabled':'')+'>'+z+'</button>').join('')+'</div>'+
 '<div class="buttons"><button class="soft" type="button" data-clear>Сброс</button><button class="soft primary" type="button" data-build-check'+(done?' disabled':'')+'>Проверить</button></div>'+
 (done?'<p class="result good">✓ Все три месяца собраны. Можно повторить.</p><div class="buttons"><button class="soft primary" type="button" data-repeat-builder>↻ Собрать заново</button></div>':'<p class="small center">Нажимай иероглифы в правильном порядке.</p>'));}
function writing(){return card('<h2 class="center">月 — месяц</h2>'+
 '<div class="write-grid"><div id="writer" aria-label="Анимация черт иероглифа 月"></div></div>'+
 '<div class="buttons"><button class="soft" type="button" data-animate>▶ Показать черты</button>'+
 '<button class="soft primary" type="button" data-trace>✍️ Написать</button></div>'+
 '<p class="small center">Пропись — тренировка по желанию. Всего четыре черты.</p>');}
function speaking(){
 const speech=topic.speech;
 return card('<div class="speech-card"><h2>Повтори дату вслух</h2><strong lang="zh-Hans">'+esc(speech.hz)+'</strong><p>'+esc(speech.py)+'</p><p>'+esc(speech.ru)+'</p>'+
 '<div class="buttons">'+audioButton(speech.hz)+'<button class="soft" data-record-start type="button">🎙 Записать себя</button><button class="soft" type="button" data-record-stop disabled>■ Стоп</button><button class="soft" type="button" data-record-play disabled>▶ Оригинал</button><button class="soft" type="button" data-record-filter disabled>✨ С фильтром</button></div>'+
 '<p class="small">Перед записью образец отключается, чтобы избежать эха. Если оно осталось, воспользуйся наушниками. Автоматической проверки тонов пока нет.</p></div>')+
 card('<p class="center">Скажи также: <b>今天几月几号？</b> — Какое сегодня число?</p>')+
 personalDateMarkup();}
function summary(){
 const q=topic.quiz;
 return '<div class="intro"><div class="intro-copy"><span class="pg5-kicker">УРОК 5 · HSK 1</span><strong>Отлично! 🌸</strong><p>Ты разобрал месяцы, слова 年、月、日、号 и китайский порядок даты.</p></div><div class="intro-art" role="img" aria-label="Панда в фиолетовых наушниках"></div></div>'+
 finalQuizCard()+ (Object.keys(state.audioReadFallbacks||{}).length?card('<p class="small">Часть заданий выполнена в режиме чтения. Аудирование не проверено полностью.</p>'):'')+ personalDateMarkup()+
 card('<h2>Повтори четыре важных слова</h2><div class="grid two">'+keywords.map(word).join('')+'</div>')+
 (state.done&&state.quizPassed?'<div class="pg-lesson-complete-actions"><button type="button" class="pg-end-repeat" data-restart-lesson>↻ Повторить урок</button><a class="pg-end-next" href="./hsk1-family-v231.html">Следующий урок →</a><a class="pg-end-back" href="./hsk1-map.html">Назад к Урокам</a></div>':'');
}
const renderers=[intro,()=>groupWords(monthGroups[0]),()=>groupWords(monthGroups[1]),()=>groupWords(monthGroups[2]),basicTerms,monthRule,dateRule,sounds,conversation,listening,builder,writing,speaking,summary];
function stopWriter(){++writerId;try{writer?.cancelQuiz?.();writer?.pauseAnimation?.()}catch{}writer=null}
function prepareWriter(){
 const area=document.getElementById('writer');if(!area)return;
 if(!window.HanziWriter){area.innerHTML='<span style="font-size:85px;color:#6c5192">月</span>';return}
 const id=++writerId;
 try{
  writer=HanziWriter.create('writer','月',{
   width:Math.min(245,area.clientWidth||210),height:Math.min(245,area.clientWidth||210),
   padding:9,showCharacter:false,showOutline:true,strokeColor:'#865cb1',outlineColor:'#e6d5ec',drawingColor:'#bf79b9',
   showHintAfterMisses:3,
   charDataLoader:(char,onComplete,onError)=>fetch('./assets/hanzi-data/'+encodeURIComponent(char)+'.json')
    .then(r=>{if(!r.ok)throw Error('No character data');return r.json()}).then(data=>{if(id===writerId)onComplete(data)})
    .catch(e=>{if(id===writerId)onError(e)})
  });
 }catch{area.innerHTML='<span style="font-size:85px;color:#6c5192">月</span>'}
}
function refresh(){ micRequest++; if(recorder?.state==='recording')recorder.stop();
 stopAudio();stopWriter();listenReady=false;const step=state.step;
 document.querySelector('.app')?.setAttribute('data-step',String(step));
 state.maxStep=Math.max(state.maxStep,step);
 const [label,name,subtitle]=titles[step];
 kicker.textContent=label;title.textContent=name;sub.textContent=subtitle;
 counter.textContent=(step+1)+' из '+TOTAL;bar.style.width=((step+1)/TOTAL*100)+'%';
 document.title='Урок 5 · '+name+' — Panda Go';
 app.innerHTML=renderers[step]();window.PandaLessonVisuals?.decorate(app,5,step);say('');
 back.disabled=step===0;forward.disabled=(step===9&&state.listen<questions.length)||
  (step===10&&state.built<builds.length)||(step===13&&!state.quizPassed);
 forward.textContent=step===0?'Начать урок →':step===13?'✓ Завершить урок':'Дальше →';
 scroll.scrollTop=0;save();setButtons();
 if(step===11)prepareWriter();
}
function go(d){
 if(d===1&&forward.disabled)return;
 if(d<0&&state.step===0)return;
 if(d===1&&state.step===13){markDone();location.assign('./hsk1-map.html');return}
 state.step=Math.max(0,Math.min(13,state.step+d));refresh();
}
function clearBuilder(){state.chosen=[];state.used=[];save()}
function setButtons(){
 if(!app)return;
 const stopping=app.querySelector('[data-record-stop]'),starting=app.querySelector('[data-record-start]'),replay=app.querySelector('[data-record-play]'),filtered=app.querySelector('[data-record-filter]');
 if(stopping)stopping.disabled=!recorder||recorder.state!=='recording';
 if(starting)starting.disabled=!!recorder&&recorder.state==='recording';
 if(replay)replay.disabled=!micUrl;
 if(filtered)filtered.disabled=!micUrl;
}
async function recordStart(){
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){say('Запись не поддерживается этим браузером.','bad');return}
 try{
  if(recorder&&recorder.state==='recording')return;
  const request=++micRequest; stopAudio(); await new Promise(resolve=>setTimeout(resolve,180)); if(state.step!==12||request!==micRequest)return;
  if(micUrl){URL.revokeObjectURL(micUrl);micUrl=null}
  const acquired=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:{ideal:true},noiseSuppression:{ideal:true},autoGainControl:{ideal:true},channelCount:{ideal:1}}}); if(state.step!==12||request!==micRequest){acquired.getTracks().forEach(t=>t.stop());return;} stream=acquired;
  const parts=[],active=new MediaRecorder(acquired);recorder=active;
  active.ondataavailable=e=>{if(e.data?.size)parts.push(e.data)};
  active.onstop=()=>{
   acquired.getTracks().forEach(t=>t.stop());
   if(stream===acquired)stream=null;
   if(request!==micRequest||state.step!==12)return;
   if(micUrl)URL.revokeObjectURL(micUrl);
   micUrl=null;
   if(parts.length){const raw=new Blob(parts,{type:active.mimeType||'audio/webm'});micUrl=URL.createObjectURL(raw);window.PANDA_MIC_V236?.enhance?.(raw,micUrl,()=>micUrl,url=>{if(request===micRequest)micUrl=url})}
   setButtons();say(micUrl?'Запись готова. Послушай свой голос.':'Пустая запись.',micUrl?'good':'bad');
  };
  active.start();setButtons();say('Запись идёт…');
 }catch{say('Нет доступа к микрофону. Разреши его в браузере.','bad')}
}
function recordStop(){if(recorder?.state==='recording')recorder.stop()}
app.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b||b.disabled)return;
 if(b.hasAttribute('data-play')){
  const question=state.step===9&&questions[state.listen]?.sound===b.dataset.play;
  if(question){
   const start=state.listen;
   listenReady=false;
   app.querySelectorAll('[data-listen]').forEach(el=>el.disabled=true);
   const h=app.querySelector('#pg5-listen-hint');if(h)h.textContent='Дослушай запись до конца…';
   play(b.dataset.play,b.dataset.role||'female',ok=>{
     if(!ok||state.step!==9||state.listen!==start)return;
     listenReady=true;
     app.querySelectorAll('[data-listen]').forEach(el=>el.disabled=false);
     const hint=app.querySelector('#pg5-listen-hint');if(hint)hint.textContent='Запись завершена. Теперь выбери ответ.';
   });
  }else play(b.dataset.play,b.dataset.role||'female');
  return;
 }
 if(b.hasAttribute('data-audio-unavailable')){
   if(state.step!==9||state.listen>=questions.length)return;
   state.audioReadFallbacks[state.listen]=true;save();
   listenReady=true;
   app.querySelectorAll('[data-listen]').forEach(el=>el.disabled=false);
   const hint=app.querySelector('#pg5-listen-hint');if(hint)hint.textContent='Режим чтения: этот ответ не считается проверкой слуха.';
   return;
 }
 if(b.hasAttribute('data-restart-lesson')){
   stopAudio();stopWriter();if(recorder?.state==='recording')recorder.stop();
   if(micUrl){URL.revokeObjectURL(micUrl);micUrl=null}
   state=defaultState();save();refresh();return;
  }
  if(b.hasAttribute('data-repeat-listen')){state.listen=0;state.audioReadFallbacks={};listenReady=false;save();refresh();say('Аудирование начато заново.','good');return}
  if(b.hasAttribute('data-repeat-builder')){state.built=0;clearBuilder();refresh();say('Собери месяцы заново.','good');return}
  if(b.hasAttribute('data-listen')){
  const i=state.listen;if(i>=questions.length||!listenReady)return;
  if(b.dataset.listen===questions[i].correct){state.listen++;save();refresh();say(questions[i].hint,'good')}
  else say('Пока неверно. Послушай запись ещё раз.','bad');return;
 }
 if(b.hasAttribute('data-tile')){
  const i=Number(b.dataset.tile),current=builds[Math.min(state.built,builds.length-1)];
  if(!Number.isInteger(i)||state.used.includes(i)||state.chosen.length>=current.parts.length)return;
  const pool=current.parts.concat(['四']);
  state.used.push(i);state.chosen.push(pool[i]);save();
  const cells=[...app.querySelectorAll('.assemble')][0].querySelectorAll('.unit');
  cells.forEach((cell,j)=>{cell.textContent=state.chosen[j]||'＿'});
  b.disabled=true;return;
 }
 if(b.hasAttribute('data-clear')){clearBuilder();refresh();return}
 if(b.hasAttribute('data-build-check')){
  const current=builds[state.built];if(!current)return;
  if(state.chosen.join('')===current.word){state.built++;clearBuilder();refresh();say('✓ Верно: '+current.word+' — '+current.ru,'good')}
  else {say('Неверный порядок. Сначала число, затем 月.','bad')}
  return;
 }
 if(b.hasAttribute('data-animate')){try{writer?.animateCharacter?.()}catch{say('Анимация недоступна.','bad')}return}
 if(b.hasAttribute('data-trace')){try{writer?.quiz?.({onComplete:()=>say('✓ Ты написал 月!','good')})}catch{say('Пропись недоступна.','bad')}return}
 if(b.hasAttribute('data-record-start')){recordStart();return}
 if(b.hasAttribute('data-record-stop')){recordStop();return}
 if(b.hasAttribute('data-record-filter')){
  const filtered=micUrl&&window.PANDA_MIC_V236?.processedUrl?.(micUrl);
  if(!filtered){say('Обработка не готова или не нужна. Послушай оригинал.');return}
  stopAudio();try{audio=new Audio(filtered);audio.play().catch(()=>say('Обработка не воспроизводится.','bad'))}catch{say('Ошибка обработки.','bad')}return;
 }
 if(b.hasAttribute('data-record-play')){if(micUrl){stopAudio();try{audio=new Audio(micUrl);audio.play().catch(()=>say('Не удалось открыть запись.','bad'))}catch{}}return}
 if(b.hasAttribute('data-final-retry')){
  state.finalStep=0;state.finalFirstTry=0;state.finalErrors={};state.finalReviewIndex=0;state.finalLegacy=false;state.quizPassed=false;
  save();refresh();return;
 }
 if(b.hasAttribute('data-final-review')){
   const result=checkFinalReview(Number(b.dataset.finalReview));
   if(!result)return;
   if(!result.correct){say('Пока неверно. '+result.explain,'bad');return;}
   if(result.complete){state.quizPassed=true;markDone();}else save();
   refresh();say('✓ Правильно! '+result.explain,'good');return;
  }
  if(b.hasAttribute('data-final')){
  const i=state.finalStep,q=finalChecks[i];
  if(!q)return;
  const selected=Number(b.dataset.final);
  if(selected!==q.correct){
    state.finalErrors[i]=true;save();say('Пока неверно. '+q.explain,'bad');return;
  }
  if(!state.finalErrors[i])state.finalFirstTry++;
  state.finalStep++;
  if(state.finalStep>=finalChecks.length&&!pendingFinalReview()){state.quizPassed=true;markDone();}
  else save();
  refresh();say('✓ Правильно! '+q.explain,'good');
  return;
 }
});
app.addEventListener('change',event=>{
  const el=event.target.closest('select[data-personal]');
  if(!el||!['month','day'].includes(el.dataset.personal))return;
  const max=el.dataset.personal==='month'?12:31,val=Number(el.value);
  if(!Number.isInteger(val)||val<1||val>max)return;
  state.personal={...(state.personal||{}),[el.dataset.personal]:val};
  save();
  const result=app.querySelector('.pg-personal-result');
  if(result)result.innerHTML=personalDateResult();
});
back.addEventListener('click',()=>go(-1));forward.addEventListener('click',()=>go(1));
window.addEventListener('pagehide',()=>{micRequest++;stopAudio();stopWriter();if(recorder?.state==='recording')recorder.stop();stream?.getTracks().forEach(t=>t.stop());if(micUrl)URL.revokeObjectURL(micUrl)});
refresh();
})();