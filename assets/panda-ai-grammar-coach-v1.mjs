import {lookupPandaVoiceClip} from './panda-hsk2-preview-audio-v1.mjs?v=546';
// Shared Panda Go grammar in chat and call. No network or open-ended grading.
export const grammarCoachingCards=Object.freeze([
 {id:'always',title:'总是 · zǒngshì',rule:'«Всегда» или «постоянно». Ставим после подлежащего, перед глаголом или целой группой действия.',
  pattern:'Кто + 总是 + что делает',tip:'经常 — «часто», но не обязательно каждый раз. 总是 звучит сильнее.',
  examples:[['他总是迟到。','Tā zǒngshì chídào.','Он постоянно опаздывает.'],['我总是在家吃早饭。','Wǒ zǒngshì zài jiā chī zǎofàn.','Я всегда завтракаю дома.']],
  practice:{prompt:'Как сказать «Он всегда опаздывает»?',choices:['总是他迟到。','他总是迟到。'],correct:1,why:'В этой фразе 总是 ставим после 他 и перед 迟到.'}},
 {id:'both',title:'又…又… · yòu… yòu…',rule:'«И… и…». Когда описываешь два качества одного человека или предмета, поставь 又 перед каждым качеством.',
  pattern:'Кто или что + 又 + качество 1 + 又 + качество 2',tip:'Здесь оба 又 относятся к одному предмету. Одно 又 в другой фразе может значить «снова».',
  examples:[['这个包又便宜又好看。','Zhège bāo yòu piányi yòu hǎokàn.','Эта сумка и недорогая, и красивая.'],['这杯咖啡又热又好喝。','Zhè bēi kāfēi yòu rè yòu hǎohē.','Этот кофе и горячий, и вкусный.']],
  practice:{prompt:'Как сказать «Этот кофе и горячий, и вкусный»?',choices:['这杯咖啡又热又好喝。','这杯咖啡又热好喝。'],correct:0,why:'В этом шаблоне ставим 又 и перед 热, и перед 好喝.'}}
 ,{id:'experience',title:'过 · guo',rule:'После глагола 过 показывает, что у человека уже был такой опыт. Точное время не главное.',
  pattern:'Кто + глагол + 过 + предмет или место',tip:'我去过上海 говорит об опыте. 我昨天去了上海 рассказывает о конкретной поездке вчера.',
  examples:[['我去过上海。','Wǒ qù guo Shànghǎi.','Я бывал в Шанхае.'],['我吃过中国菜。','Wǒ chī guo Zhōngguó cài.','Я пробовал китайскую еду.']],
  practice:{prompt:'Как сказать «Я пробовал китайскую еду»?',choices:['我吃过中国菜。','我过吃中国菜。'],correct:0,why:'Для опыта 过 ставим сразу после глагола 吃.'}},
 {id:'too',title:'太…了 · tài… le',rule:'Ставим 太 перед признаком, а 了 в конце. Это подчёркивает степень: «слишком» или, при восхищении, «так…!».',
  pattern:'Кто или что + 太 + признак + 了',tip:'太贵了 — «слишком дорого», но 太好了 — «здорово!». Перевод зависит от ситуации.',
  examples:[['这个包太贵了。','Zhège bāo tài guì le.','Эта сумка слишком дорогая.'],['这杯咖啡太甜了。','Zhè bēi kāfēi tài tián le.','Этот кофе слишком сладкий.']],
  practice:{prompt:'Как сказать «Эта сумка слишком дорогая»?',choices:['这个包贵太了。','这个包太贵了。'],correct:1,why:'太 ставим прямо перед 贵, а 了 в конце.'}}
]);
const find=id=>grammarCoachingCards.find(x=>x.id===id);
const grammarLessons=[
 {id:'both',title:'又…又…',label:'HSK 2 · Два качества одной вещи',
  rule:find('both').rule,pattern:find('both').pattern,examples:find('both').examples,
  narration:'Чтобы назвать два качества одной вещи, поставь одну и ту же частицу перед каждым. Например: эта сумка и недорогая, и красивая.',
  cue:'Панда по-китайски спросит, как тебе одежда. Назови два разных качества через 又…又…. Можно ответить голосом или текстом.'},
 {id:'hsk1-have',title:'有 / 没有',label:'HSK 1 · Есть или нет',
  rule:'有 означает «есть» или «иметь». Чтобы сказать «нет» или «не иметь», ставь 没 перед 有. Здесь не говорят 不有.',
  pattern:'Кто + 有 / 没有 + кто или что',
  examples:[['我有一个哥哥。','Wǒ yǒu yí ge gēge.','У меня есть старший брат.'],['我没有哥哥。','Wǒ méiyǒu gēge.','У меня нет старшего брата.']],
  narration:'Чтобы сказать, что у тебя что-то есть, используй «ёу». Чтобы сказать, что чего-то нет, поставь перед ним «мэй».',
  cue:'Панда спросит, есть ли у тебя старший брат и старшая сестра. Ответь по-китайски, голосом или текстом.'}
];
function lookupKey(value){
 return String(value??'').toLowerCase().normalize('NFKD').replace(/[\p{P}\p{M}\p{Z}\s·]/gu,'').replace(/[1-5]/g,'');
}
function topicInPhrase(phrase){
 const s=String(phrase??'');
 return /又[^又，。！？]{1,12}又[^又，。！？]{1,12}/u.test(s)?find('both'):/总是/u.test(s)?find('always'):null;
}
function currentReference(){
 const w=typeof window==='undefined'?null:window;
 return pandaGrammarReference(w?.PANDA_HSK1_FOUNDATIONS,w?.PandaHSK2GrammarReview);
}
const aliases={
 'Как читается 你':['ты','ni','произношение 你'],
 'Как поздороваться':['приветствие','привет','你好','nihao'],
 'Не ставь 是 автоматически':['перед прилагательным','прилагательные'],
 'Отрицание через 不':['отрицание','bu'],
 'Вопрос с 吗':['вопрос да нет','общий вопрос','ma'],
 'Число + счётное слово + предмет':['счётные слова','счетные слова','счётное слово','классификатор','个','量词','liangci'],
 'Есть / нет':['有','没有','you','meiyou','наличие'],
 'Принадлежность с 的':['de','принадлежность','притяжательная частица'],
 'Порядок даты':['порядок даты','число месяца'],
 'Как спросить дату':['дата','几月几号','jiyuejihao'],
 'Какой сегодня день?':['дни недели','星期几','xingqiji'],
 'Воскресенье — отдельное слово':['воскресенье','星期日','星期天'],
 'Старший и младший':['старший','младший'],
 'Осадки как действие':['дождь','снег','下雨','下雪'],
 'Времена года':['сезоны','времена года','春天','夏天','秋天','冬天'],
};
function tokens(title){
 const [head,py='']=title.split(' · ');
 const items=[title,head,...(aliases[title]||[]),...Array.from(head.matchAll(/[\p{Script=Han}]+/gu),m=>m[0])];
 if(py)items.push(py,...py.split(/\s*(?:\/|,|，)\s*/u));
 return new Set(items.map(lookupKey).filter(Boolean));
}
export function searchPandaGrammar(query,reference=currentReference()){
 const q=lookupKey(query);if(!q)return [];
 const exact=[],part=[];
 for(const row of reference){
  const keys=tokens(row.title);
  if(keys.has(q))exact.push(row);
  else if(q.length>=2&&[...keys].some(k=>k.includes(q)))part.push(row);
 }
 return exact.length?exact:part;
}
function curatedQuery(subject,{single=false}={}){
 const q=lookupKey(subject);
 if(/^(?:总是|zongshi)$/u.test(q))return find('always');
 if(/^(?:又又|youyou)$/u.test(q)||(single&&topicInPhrase(subject)?.id==="both"))return find('both');
 if(/^(?:太了|taile)$/u.test(q))return find('too');
 if(single&&/^(?:过|guo)$/u.test(q))return find('experience');
 return null;
}
export function grammarPilotRequest(input,context='',reference=currentReference()){
 const raw=String(input??'').trim(),key=lookupKey(raw);
 if(/^(?:разбери(?:эту|текущую)?фразу|объясни(?:эту|текущую)?фразу|разборфразы|解释这句话)$/iu.test(key))return topicInPhrase(context)||{id:'catalog'};
 if(/^(?:грамматика|грамматикаhsk|справочникпограмматике|语法)$/iu.test(key))return {id:'catalog'};
 const direct=curatedQuery(raw);if(direct)return direct;
 const cmp=raw.match(/^(?:в ч[её]м разница между)\s+(.+?)\s+и\s+(.+?)\s*[?!。？]*$/iu);
 if(cmp){
  const matches=[...new Set(cmp.slice(1).flatMap(q=>searchPandaGrammar(q,reference)))];
  return matches.length>=2?{id:'reference',query:cmp.slice(1).join(' и '),rows:matches}:null;
 }
 const requested=raw.match(/^(?:(?:панда[, ]+|пожалуйста[, ]+))?(?:что значит|что означает|объясни(?: грамматику| правило)?|разбери|дай пример с|пример с|как (?:употреблять|использовать|применять)|когда (?:употреблять|использовать))\s*[:«"]?\s*(.+)$/iu)?.[1]||raw.match(/^(?:请?解释|怎么用)(.+)$/u)?.[1]||raw.match(/^(.+)是什么意思[？?]?$/u)?.[1];
 if(!requested)return null;
 const curated=curatedQuery(requested,{single:true});if(curated)return curated;
 const matches=searchPandaGrammar(requested,reference);
 return matches.length||/грамматик|правило/iu.test(raw)?{id:'reference',query:requested,rows:matches}:null;
}
export function pandaGrammarReference(hsk1=[],hsk2=[]){
 return [hsk1?.map(x=>x.rules),hsk2].flatMap((lessons,level)=>(lessons||[]).flatMap((rules,index)=>(rules||[])
  .filter(row=>Array.isArray(row)&&row.length>=5)
  .map(([title,rule,zh,py,ru,audio])=>({level:level+1,lesson:index+1,title,rule,zh,py,ru,audio}))));
}
export function openPandaGrammarCoach(target={id:'catalog'},trigger=null){
 const doc=document;
 let modal=doc.getElementById('panda-go-grammar-coach');
 if(modal?.open)return modal;
 const make=(tag,text,attrs={})=>{
  const e=doc.createElement(tag);if(text)e.textContent=text;
  for(const [key,value] of Object.entries(attrs))e.setAttribute(key,value);
  return e;
 };
 if(!modal){
  modal=make('dialog','',{id:'panda-go-grammar-coach','aria-labelledby':'panda-go-grammar-title'});
  const css=make('style',`#panda-go-grammar-coach{box-sizing:border-box;width:min(94vw,480px);max-height:84dvh;margin:auto;padding:18px;border:1px solid #cfa65f;border-radius:22px;background:#101c2b;color:#f7ecd3;overflow:auto;font:15px/1.45 system-ui;overscroll-behavior:contain;z-index:2147483646}#panda-go-grammar-coach::backdrop{background:#050910cc}#panda-go-grammar-coach h2,#panda-go-grammar-coach p{margin:0 0 9px}#panda-go-grammar-coach header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:9px}#panda-go-grammar-coach button{min-height:42px;border:1px solid #8a724b;border-radius:12px;padding:6px 12px;background:#1c3047;color:#fff3d7;font:inherit;cursor:pointer}#panda-go-grammar-coach button:focus-visible{outline:2px solid #ffd888;outline-offset:2px}#panda-go-grammar-coach .pga-row[hidden]{display:none}#panda-go-grammar-coach .pga-row{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}#panda-go-grammar-coach article,#panda-go-grammar-coach details{padding:9px 10px;border-radius:12px;background:#18283a;margin:6px 0}#panda-go-grammar-coach p:last-child{margin-bottom:0}#panda-go-grammar-coach [lang="zh-CN"]{font-size:1.13em;font-weight:650}#panda-go-grammar-coach .pga-tone,#panda-go-grammar-coach summary{color:#ffdc9a}#panda-go-grammar-coach .pga-portrait{display:block;width:min(100%,235px);height:clamp(92px,23dvh,182px);object-fit:contain;margin:0 auto 8px;border-radius:14px}#panda-go-grammar-coach audio{width:100%;height:35px}#panda-go-grammar-coach .pga-block{padding:0;border:1px solid #6f6247;background:#18283a;margin:8px 0}#panda-go-grammar-coach .pga-block>summary{cursor:pointer;padding:11px 12px;font-weight:750}#panda-go-grammar-coach .pga-block[open]>summary{border-bottom:1px solid #6f6247}#panda-go-grammar-coach .pga-block>div{padding:4px 10px 7px}#panda-go-grammar-coach .pga-block .pga-row{padding-top:5px;margin-bottom:0}`);
  doc.head.append(css);doc.body.append(modal);
 }
 const prev=trigger||doc.activeElement;
 const header=make('header'),title=make('h2','Грамматика с Пандой',{id:'panda-go-grammar-title'});
 const close=make('button','×',{type:'button','aria-label':'Вернуться к разговору','data-coach-close':''});
 const body=make('div'),bar=make('div','',{class:'pga-row'});
 const back=make('button','Вернуться к разговору',{type:'button'});
 const form=make('form','',{class:'pga-row'});
 const field=make('input','',{type:'search','aria-label':'Найти правило',placeholder:'Например: 了 или счётные слова',maxlength:'100'});
 field.style.cssText='flex:1;min-width:0;min-height:42px;border:1px solid #8a724b;border-radius:12px;padding:0 8px;background:#18283a;color:#fff3d7;font:inherit';
 form.append(field,make('button','Найти',{type:'submit'}));
 form.onsubmit=e=>{e.preventDefault();const q=field.value.trim();if(!q){showReference();return;}const c=curatedQuery(q,{single:true});if(c){showCard(c);return;}showMatches(searchPandaGrammar(q),q);};
 header.append(title,close);modal.replaceChildren(header,bar,form,body,back);
 close.onclick=back.onclick=()=>modal.close();
 let openingPractice=false,activeVoice=null;
 const voiceWindow=doc.defaultView;
 function stopLessonVoice(){
  if(!activeVoice)return;
  const voice=activeVoice;activeVoice=null;
  voiceWindow?.speechSynthesis?.cancel();voice.reset();
 }
 function stopCoachAudio(){stopLessonVoice();for(const a of body.querySelectorAll('audio'))if(!a.paused)a.pause();}
 modal.onclose=()=>{stopCoachAudio();if(!openingPractice&&prev?.isConnected)prev.focus({preventScroll:true});};
 function voiceButton(label,phrase,lang){
  const button=make('button',label,{type:'button'}),status=make('p','',{'aria-live':'polite'});
  button.onclick=()=>{
   const wasPlaying=activeVoice?.button===button;stopCoachAudio();
   if(wasPlaying)return;
   const synth=voiceWindow?.speechSynthesis,U=voiceWindow?.SpeechSynthesisUtterance;
   const voice=synth?.getVoices?.().find(v=>v.localService===true&&new RegExp('^'+lang+'(?:[-_]|$)','i').test(v.lang));
   const unavailable=lang==='ru'?'Нет установленного русского голоса. Объяснение можно прочитать выше.':'Нет установленного китайского голоса. Пока доступен текст с пиньинем.';
   if(!voice||!U){status.textContent=unavailable;return;}
   const clip=new U(phrase);clip.voice=voice;clip.lang=voice.lang;clip.rate=.95;
   activeVoice={button,clip,reset:()=>{button.textContent=label;status.textContent='';}};
   status.textContent='Звучит голос устройства.';button.textContent=lang==='ru'?'Остановить объяснение':'Остановить пример';
   const finish=(error=false)=>{
    if(activeVoice?.clip!==clip)return;
    activeVoice.reset();activeVoice=null;
    if(error)status.textContent='Голос устройства не запустился. Можно продолжить по тексту.';
   };
   clip.onend=()=>finish();clip.onerror=()=>finish(true);
   try{synth.speak(clip)}catch{finish(true)}
  };
  const wrap=make('div');wrap.append(button,status);return wrap;
 }
 function courseAudio(src,ru){
  const a=make('audio','',{src,controls:'',preload:'none','aria-label':'Послушать пример: '+ru});
  const status=make('small','',{'aria-live':'polite'});
  a.addEventListener('play',()=>{status.textContent='';stopLessonVoice();for(const other of body.querySelectorAll('audio'))if(other!==a)other.pause();});
  a.addEventListener('error',()=>{status.textContent='Запись не загрузилась. Пиньинь и перевод доступны выше.';});
  return [a,status];
 }
 function example([zh,py,ru],recorded=false){
  const a=make('article');a.append(make('p',zh,{lang:'zh-CN'}),make('p',py,{class:'pga-tone'}),make('p',ru));
  if(!recorded){
   const clip=lookupPandaVoiceClip(zh);
   if(clip?.src&&/^\.\/assets\/.+\.mp3$/i.test(clip.src)&&!clip.start&&clip.end==null)a.append(...courseAudio(clip.src,ru));
   else a.append(voiceButton('Послушать пример',zh,'zh'));
  }
  return a;
 }
 function appendDialogueButton(container,id){
  const bridge=doc.defaultView?.PandaApprovedBridge337;
  if(!id||!bridge?.grammarDialogueAvailable(id))return;
  const start=make('button','Поговорить с Пандой',{type:'button','data-grammar-dialogue':id});
  start.onclick=()=>{
   openingPractice=true;stopLessonVoice();for(const audio of body.querySelectorAll('audio'))audio.pause();
   modal.close();bridge.startGrammarDialogue(id);
  };
  container.append(start);
 }
 function showCard(card){
  resetBody(card.title);bar.hidden=false;body.append(make('p',card.rule),make('p',card.pattern,{class:'pga-tone'}),make('p',card.tip),voiceButton('Послушать объяснение',card.rule+' '+card.tip,'ru'),...card.examples.map(x=>example(x)));
  const {practice}=card;
  body.append(make('p',practice.prompt));
  const choices=make('div','',{class:'pga-row'}),status=make('p','',{role:'status'});
  practice.choices.forEach((choice,index)=>{
   const b=make('button',choice,{type:'button','data-answer':String(index),lang:'zh-CN'});
   b.onclick=()=>{status.textContent=(index===practice.correct?'Верно. ':'Попробуй ещё раз. ')+practice.why;};
   choices.append(b);
  });
  body.append(choices,status);appendDialogueButton(body,card.id);modal.scrollTop=0;
 }
 function addRule(container,row,open=false){
  const entry=make('details');entry.open=open;
  entry.addEventListener('toggle',()=>{if(!entry.open&&entry.contains(activeVoice?.button))stopLessonVoice();if(!entry.open)for(const a of entry.querySelectorAll('audio'))if(!a.paused)a.pause();});
  entry.append(make('summary','HSK '+row.level+' · Урок '+row.lesson+' · '+row.title),make('p',row.rule),voiceButton('Послушать объяснение',row.rule,'ru'),example([row.zh,row.py,row.ru],/^\.\/assets\/.+\.mp3$/i.test(row.audio||'')));
  if(/^\.\/assets\/.+\.mp3$/i.test(row.audio||'')){
   entry.append(...courseAudio(row.audio,row.ru));
  }
  const id=row.level===1&&row.lesson===6&&row.title==='Есть / нет'?'hsk1-have':null;
  appendDialogueButton(entry,id);
  container.append(entry);
 }
 function resetBody(heading){stopLessonVoice();form.hidden=false;for(const a of body.querySelectorAll('audio'))if(!a.paused)a.pause();body.replaceChildren(make('h3',heading));modal.scrollTop=0;}
 function showLessonLibrary(){
  resetBody('Уроки по грамматике');bar.hidden=true;form.hidden=true;
  for(const lesson of grammarLessons){
   const card=make('article');
   const open=make('button','Открыть урок '+lesson.title,{type:'button'});
   open.onclick=()=>showLesson(lesson,0);
   card.append(make('p',lesson.label),make('p','Объяснение → примеры → разговор с Пандой'),open);
   body.append(card);
  }
 }
 function showLesson(lesson,step){
  resetBody(['1 из 3 · Объяснение','2 из 3 · Примеры','3 из 3 · Практика'][step]);
  bar.hidden=true;form.hidden=true;
  const actions=make('div','',{class:'pga-row'});
  const back=make('button',step===0?'К урокам':'Назад',{type:'button'});
  back.onclick=()=>step===0?showLessonLibrary():showLesson(lesson,step-1);
  if(step===0){
   body.append(make('img','',{class:'pga-portrait',alt:'Панда в розовых наушниках и шарфе',src:'./assets/panda-ai-call-portrait-20261207.webp',decoding:'async'}));
   body.append(make('p','Панда объясняет: '+lesson.rule),make('p',lesson.pattern,{class:'pga-tone'}),voiceButton('Послушать объяснение',lesson.narration,'ru'));
  }else if(step===1){
   body.append(...lesson.examples.map(x=>example(x)));
  }else{
   body.append(make('p',lesson.cue));
   appendDialogueButton(body,lesson.id);
   if(!body.querySelector('[data-grammar-dialogue]'))body.append(make('p','Практика доступна в обычном звонке или чате, когда Панда закончила приветствие.',{role:'status'}));
  }
  actions.append(back);
  if(step<2){
   const next=make('button',step===0?'К примерам':'К разговору',{type:'button'});
   next.onclick=()=>showLesson(lesson,step+1);actions.append(next);
  }
  body.append(actions);
 }
 function showMatches(rows,query){
  resetBody('Правила по запросу');bar.hidden=false;
  if(!rows.length){body.append(make('p','Не нашла правило «'+query+'» в справочнике курса. Попробуй ввести саму конструкцию или открой список HSK 1–2.',{role:'status'}));return;}
  for(const row of rows)addRule(body,row,true);
 }
 function showReference(){
  const rows=currentReference();resetBody('Выбери раздел');bar.hidden=true;
  if(doc.defaultView?.PandaApprovedBridge337){
   const lessons=make('button','Уроки по грамматике',{type:'button'});
   lessons.onclick=showLessonLibrary;body.append(lessons);
  }
  const sections=[];
  const block=(id,label)=>{
   const group=make('details','',{class:'pga-block','data-coach-block':id});
   const summary=make('summary',label),contents=make('div');
   summary.addEventListener('click',event=>{
    event.preventDefault();
    const open=!group.open;
    for(const item of sections)if(item!==group&&item.open){
     item.open=false;for(const audio of item.querySelectorAll('audio'))if(!audio.paused)audio.pause();
    }
    group.open=open;
    stopCoachAudio();
   });
   group.append(summary,contents);sections.push(group);body.append(group);return contents;
  };
  for(const level of [1,2]){
   const matches=rows.filter(r=>r.level===level);
   const section=block('hsk'+level,'HSK '+level+(matches.length?' · '+matches.length+' '+(matches.length%100>=11&&matches.length%100<=14?'правил':matches.length%10===1?'правило':matches.length%10>=2&&matches.length%10<=4?'правила':'правил'):''));
   if(!matches.length)section.append(make('p','Список пока не загрузился.'));
   for(const row of matches)addRule(section,row);
  }
  const grammar=block('grammar','Грамматика · разборы и упражнения');
  const choices=make('div','',{class:'pga-row'});
  for(const card of grammarCoachingCards){
   const b=make('button',card.title,{type:'button'});b.onclick=()=>showCard(card);choices.append(b);
  }
  grammar.append(choices);
  modal.scrollTop=0;
 }
 const all=make('button','Правила HSK 1–2',{type:'button'});all.onclick=showReference;bar.append(all);
 if(target.id==='lessons')showLessonLibrary();
 else if(target.id==='level'&&(target.level===1||target.level===2)){
  resetBody('Правила HSK '+target.level);bar.hidden=false;
  if(target.level===2){
   const link=make('button','又…又… · объяснение и практика',{type:'button'});
   link.onclick=()=>showCard(find('both'));body.append(link);
  }
  const rows=currentReference().filter(r=>r.level===target.level);
  if(!rows.length)body.append(make('p','Список пока не загрузился.',{role:'status'}));
  for(const row of rows)addRule(body,row);
 }else if(target.id==='catalog')showReference();else if(target.id==='reference'){field.value=target.query;showMatches(target.rows,target.query);}else showCard(find(target.id)||grammarCoachingCards[0]);
 modal.showModal();
 return modal;
}

