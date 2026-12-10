/* Panda Go HSK1 v197 — audio source failover, real human fallback, safe local mic loudness correction. */
/* 好 drawing data from Hanzi Writer Data / Make Me A Hanzi (Arphic Public License).
   License in repository: assets/hanzi-data/ARPHICPL.TXT */
(()=>{
 'use strict';
 const PREVIEW_KIND=new URLSearchParams(window.location.search).get('preview');
 // The approved conversational 16-screen path is now the published lesson.
  // ?preview=first4-v414 and ?preview=lesson1-v415 remain separate sandbox previews.
  const FIRST4_PREVIEW=['first4-v414','lesson1-v415'].includes(PREVIEW_KIND)||!PREVIEW_KIND;
 const STEPS=16;
 const PROGRESS_KEY=PREVIEW_KIND==='lesson1-v415'?'pg-hsk1-v415-full-preview':PREVIEW_KIND==='first4-v414'?'pg-hsk1-v414-first4-preview':'pg-hsk1-v189-lesson1';
 const LEGACY_KEY='pg-hsk1-v3-foundations';
 const COMPLETE_KEY='pg-hsk1-v3-complete';
 const app=document.querySelector('#app');
 if(!app)return;
 if(FIRST4_PREVIEW)app.classList.add('pg-v414-preview');
 const area=document.querySelector('#pg-content'),counter=document.querySelector('#pg-counter'),progress=document.querySelector('#pg-progress'),fill=document.querySelector('#pg-progress-fill');
 const prev=document.querySelector('#pg-back'),next=document.querySelector('#pg-next'),note=document.querySelector('#pg-announcement');
 const radicals=[
  {
    "hz": "女",
    "py": "nǚ",
    "ru": "женщина",
    "count": "3 черты",
    "target": "好",
    "display": "好",
    "word": "хороший",
    "fact": "女 — левая часть и словарный ключ иероглифа 好."
  },
  {
    "hz": "子",
    "py": "zǐ",
    "ru": "ребёнок",
    "count": "3 черты",
    "target": "好",
    "display": "好",
    "word": "хороший",
    "fact": "子 — правая часть 好, но не его словарный ключ."
  }
];
 let step=0,radical=0,order=[],verified=false,listenPassed=false,listenSelected='',savedListenTarget=null,audio=null,recorder=null,stream=null,recordUrl=null,recording=false,playedAtLeastOnce=false;
 try{const v=JSON.parse(localStorage.getItem(PROGRESS_KEY)||'null');if(v&&Number.isInteger(v.step)){const alreadyDone=v.step===13&&(!v.lessonVersion||v.lessonVersion<194);const oldStep=alreadyDone?14:Math.min(14,Math.max(0,v.step));step=Number(v.lessonVersion)>=295?Math.min(15,Math.max(0,v.step)):(oldStep>=6?oldStep+1:oldStep);verified=!!v.verified||oldStep>8;listenPassed=!!v.listenPassed||alreadyDone;order=Array.isArray(v.order)?v.order.filter(n=>Number.isInteger(n)&&n>=0&&n<=2).slice(0,3):(verified?[0,1,2]:[]);savedListenTarget=typeof v.listenTarget==='string'?v.listenTarget:null;listenSelected=typeof v.listenSelected==='string'?v.listenSelected:''}}catch{}
 if(!PREVIEW_KIND){
    // One-time migration of old radical-first screen positions. Never erase
    // completed milestones or the original stored word/exercise history.
    try{
      const old=JSON.parse(localStorage.getItem(PROGRESS_KEY)||'null');
      if(old && Number(old.pathVersion||0)<516){
        step=Number(old.step)>=15?15:Number(old.step)>=12?11:0;
      }
    }catch{}
  }
  if(FIRST4_PREVIEW)step=Math.min(PREVIEW_KIND==='first4-v414'?3:15,Math.max(0,step));
 // Start a new attempt after a completed run; unfinished lessons still resume.
 // The completion history and unlocks remain untouched. Consume the entry
 // flag so refreshing a just-completed run still shows the saved recap.
 const coverEntry=new URL(location.href);
 if(!PREVIEW_KIND&&coverEntry.searchParams.get('entry')==='cover-start'){
   if(step===STEPS-1){
     step=0;radical=0;order=[];verified=false;listenPassed=false;listenSelected='';savedListenTarget=null;
   }
   coverEntry.searchParams.delete('entry');
   try{history.replaceState(history.state,'',coverEntry)}catch{}
 }
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const intro=(n,title,sub)=>`${n?`<p class="screen-eyebrow">${esc(n)}</p>`:""}<h1 class="screen-title">${esc(title)}</h1>${sub?`<p class="screen-sub">${sub}</p>`:""}`;
 // Isolated 我 is the approved Xiaoxiao excerpt from 是我。; phrase clips are unchanged.
 // If a clip is unavailable, show an error instead of silently mixing other voices.
 const XIAOXIAO_LESSON1=Object.freeze({
  "我":'./assets/lesson1-xiaoxiao-v260/wo-context-rate12-v1.mp3',
  "是":'./assets/lesson1-xiaoxiao-v260/shi.mp3',
  "学生":'./assets/lesson1-xiaoxiao-v260/xuesheng.mp3',
  "你":'./assets/lesson1-xiaoxiao-v260/ni.mp3',
  "你好":'./assets/lesson1-xiaoxiao-v260/nihao.mp3',
  "我是学生":'./assets/lesson1-xiaoxiao-v260/woshixuesheng.mp3',
  "妈":'./assets/lesson1-xiaoxiao-v260/ma1.mp3',
  "麻":'./assets/lesson1-xiaoxiao-v260/ma2.mp3',
  "马":'./assets/lesson1-xiaoxiao-v260/ma3.mp3',
  "骂":'./assets/lesson1-xiaoxiao-v260/ma4.mp3'
 });
 const MALE_HELLO_OPTIONS=Object.freeze({
  natural:'./assets/hsk1-voices-v156/ca2a36b2097b5a6321a2.mp3?v=300',
  yunxi:'./assets/dialogue-voices/l1-02-b.mp3?v=300',
  yunjian:'./assets/dialogue-voices-v73/l1-02-b.mp3?v=300'
 });
 const MALE_HELLO_KEY='pg-hsk1-l1-male-v300';
 let maleVoiceChoice='natural';
 try{maleVoiceChoice=localStorage.getItem(MALE_HELLO_KEY)||'natural'}catch{}
 if(!Object.prototype.hasOwnProperty.call(MALE_HELLO_OPTIONS,maleVoiceChoice))maleVoiceChoice='natural';
 const clipCandidates=(key,role='female')=>{
  const normalized=String(key).replace(/[。！?!？，,\s]/g,'');
  if(role==='male'){
   // Start with the unprocessed original; let learners compare three existing real male clips.
   // Never pitch-shift (that was responsible for the monster-like voice in v297).
   if(normalized==='你好')return [MALE_HELLO_OPTIONS[maleVoiceChoice]];
   const male=window.PANDA_HSK1_VOICES?.male||{};
   const clip=male[key]||Object.entries(male).find(([k])=>k.replace(/[。！?!？，,\s]/g,'')===normalized)?.[1];
   return clip?[clip]:[];
  }
  // Test preview: isolated Xiaoxiao recording of 好 (hǎo), no different-voice fallback.
  if(FIRST4_PREVIEW&&normalized==='好')return ['./assets/panda-xiaoxiao-trainer-v250/p017.mp3'];
  if(Object.prototype.hasOwnProperty.call(XIAOXIAO_LESSON1,normalized))return [XIAOXIAO_LESSON1[normalized]];
  const vo=window.PANDA_HSK1_VOICES?.female||{};
  const norm=String(key).replace(/[。！?!？，,\s]/g,'');
  const matches=Object.entries(vo).filter(([k,v])=>typeof v==='string'&&k.replace(/[。！?!？，,\s]/g,'')===norm);
  const original=matches.find(([,v])=>v.startsWith('data:audio/mpeg;base64,'));
  const realHuman=Object.entries(window.courseHumanAudio||{}).find(([k,v])=>
    typeof v==='string'&&k.replace(/[。！?!？，,\s]/g,'')===norm)?.[1];
  // The user's three new isolated original clips win over older excerpts.
  const latest=window.PandaOwnerAudio?.lookup(norm)||window.PANDA_HSK1_OWNER_V200?.[norm];
  return [...new Set([latest,original?.[1],realHuman,vo[key],...matches.map(x=>x[1])].filter(Boolean))];
 };
 const getClip=(key,role='female')=>clipCandidates(key,role)[0]||null;
 const listeningWords=['我','是','学生'];
 // Keep all three words in the listening pool even when their recordings have different origins.
 const validSamples=listeningWords.filter(key=>!!getClip(key));
 const listenTarget=(savedListenTarget&&validSamples.includes(savedListenTarget))?savedListenTarget:(validSamples.length?validSamples[Math.floor(Math.random()*validSamples.length)]:null);
 const listenMarkup=()=>'<div class="sheet pg-listening"><span class="sheet-label">СЛУШАЙ И УЗНАВАЙ</span>'+
  '<h2 class="result-title">Какое слово ты слышишь?</h2>'+
  (listenTarget?'<button class="audio" type="button" data-say="'+listenTarget+'">▶ Слушать</button>':
   '<p class="mini-desc">Запись недоступна. Продолжай урок.</p>')+
  '<div class="listening-choices">'+listeningWords.map(hz=>'<button type="button" class="listening-choice" data-listen-answer="'+hz+'" aria-pressed="'+(listenSelected===hz)+'">'+hz+'</button>').join('')+'</div>'+
  '<p class="inline-result" id="listen-result" role="status">'+(listenPassed?'✓ Правильно!':'')+'</p></div>';
 const playBtn=(key,txt='Слушать слово')=>{
  const has=!!getClip(key);
  return `<button type="button" class="audio" data-say="${esc(key)}" ${has?'':'disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5ZM15 9c1 2 1 4 0 6m3-9c3 4 3 8 0 12"/></svg>${has?txt:'Запись недоступна'}</button><p class="audio-error" id="audio-error" role="status"></p>`;
 };
 const word=(hz,py,ru,extra='')=>`<div class="sheet soft"><span class="sheet-label">НОВОЕ СЛОВО</span><strong lang="zh-Hans" class="big-hanzi">${esc(hz)}</strong><p class="pinyin">${esc(py)}</p><div class="translation">${esc(ru)}</div>${playBtn(hz)}${extra}</div>`;
 // Keep the lesson’s four tone cards on the same approved Xiaoxiao samples as the trainer.
 const XI_TONE_KEYS=Object.freeze(['西','习','喜','戏']);
 let xiToneAudio=null;
 const toneCards=()=>{
  if(!xiToneAudio)import('./panda-tone-xi-audio-v1.mjs').then(m=>{xiToneAudio=m.xiAudio;}).catch(()=>{});
  return [
  {hz:'西',py:'xī',name:'1-й тон',label:'ровный',curve:'M11 16 H85 M77 8 L85 16 L77 24'},
  {hz:'习',py:'xí',name:'2-й тон',label:'восходящий',curve:'M12 43 L84 12 M73 12 L84 12 L83 24'},
  {hz:'喜',py:'xǐ',name:'3-й тон',label:'вниз и вверх',curve:'M11 18 Q43 58 84 17 M72 19 L84 17 L80 29'},
  {hz:'戏',py:'xì',name:'4-й тон',label:'нисходящий',curve:'M12 12 L84 44 M75 32 L84 44 L71 44'}
 ].map((t,i)=>{
  
  return `<div class="tone-item">
    <div class="tone-choice">
      <b>${t.hz} · ${t.py}</b>
      <svg class="tone-curve" viewBox="0 0 96 58" role="img" aria-label="${t.name}: ${t.label}"><path d="${t.curve}"/></svg>
      <span>${t.name}<small>${t.label}</small></span>
    </div>
    <button type="button" class="tone-play" data-tone-play="${esc(t.hz)}" aria-label="Слушать ${esc(t.py)}">▶ Слушать</button>
  </div>`;
 }).join('');
 };
 const radicalMarkup=()=>{const cur=radicals[radical];return `<div class="sheet"><span class="sheet-label">ЧАСТИ ИЕРОГЛИФА 好</span><div class="radical-tabs">${radicals.map((r,i)=>`<button type="button" class="radical-tab" data-radical="${i}" aria-pressed="${radical===i}">${r.hz}<small>${r.target}${''}</small></button>`).join('')}</div><div class="radical-selected"><span class="hz">${cur.hz}</span><div><div class="meaning">${cur.ru}</div><div class="read">${cur.py}</div><p class="helper">${cur.count}. ${cur.fact}</p></div></div><div class="radical-link"><span>Часть</span><b>${cur.hz}</b><span>в иероглифе</span><b>${cur.target}</b></div><p class="radical-hint">${cur.hz==="女"?"女 — ключ 好.":"子 — второй компонент 好."}</p></div>`+(window.PANDA_HSK1_LESSON1_EXTRAS_V295?.catalogMarkup?.()||'')};
 const buildAnswer=()=>order.map(i=>['我','是','学生'][i]).join('');
 const buildMarkup=()=>{
  const choices=[['学生','xuésheng'],['我','wǒ'],['是','shì']];
  const canonical={0:'我',1:'是',2:'学生'};
  return `<div class="sheet"><span class="sheet-label">ПЕРЕВЕДИ НА КИТАЙСКИЙ</span><h2 class="result-title">Я студент</h2><div class="gold-caption">Твой ответ</div><div class="answer-space">${order.length?order.map((n,index)=>`<button type="button" class="sentence-word filled" data-remove="${index}">${canonical[n]}</button>`).join(''):'<span class="empty">Выбери слова снизу по порядку</span>'}</div><div class="gold-caption">Выбери карточки</div><div class="sentence-row">${choices.map(([hz,py])=>{const id=Object.keys(canonical).find(k=>canonical[k]===hz);return order.includes(Number(id))?'':`<button type="button" class="sentence-word" data-add="${id}">${hz}<small>${py}</small></button>`}).join('')}</div><button type="button" class="validate" id="verify-answer" ${order.length!==3?'disabled':''}>Проверить</button><p class="inline-result" id="build-result" role="status">${verified?'✓ Правильно! 我是学生。':''}</p>${verified?playBtn('我是学生','Слушать готовую фразу'):''}</div>`;
 };
 const dialogue=()=>{
  const lines=[['👩','你好！','nǐ hǎo','Привет!'],['👨','你好！','nǐ hǎo','Привет!'],['👩','我是学生。','wǒ shì xuésheng','Я студент.']];
  return `<div class="sheet"><span class="sheet-label">СЛУШАЙ ЗНАКОМЫЕ СЛОВА</span><div style="margin-top:12px">${lines.map(([em,hz,py,ru])=>`<div class="dialogue-line"><span class="avatar">${em==='👨'?'<img class="pg-dialogue-man" src="./assets/lesson4-dialog-v282/man.webp" alt="Мужчина отвечает" loading="lazy">':em==='👩'?'<img class="pg-dialogue-woman" src="./assets/lesson4-dialog-v282/woman.webp" alt="Девушка говорит" loading="lazy">':em}</span><div class="bubble">${hz}<small>${py} · ${ru}</small><button class="sound-sm" type="button" data-say="${hz}" data-role="${em==='👨'?'male':'female'}" ${getClip(hz,em==='👨'?'male':'female')?'':'disabled'}>▶ Слушать</button></div></div>`).join('')}</div><details class="pg-male-voice-settings"><summary>🎧 Выбрать мужской голос</summary><div class="pg-male-voice-choices">${[['natural','1'],['yunxi','2'],['yunjian','3']].map(([id,label])=>`<button type="button" data-male-voice="${id}" aria-pressed="${maleVoiceChoice===id}">Голос ${label}</button>`).join('')}</div><p>Нажми вариант, чтобы услышать «你好！». Выбор сохранится.</p></details><p id="audio-error" class="audio-error" role="status"></p></div>`;
 };
 const views=[
  ()=>intro('Знакомство · 1/4','Что такое иероглиф?','')+`<div class="sheet pg-hanzi-intro"><strong class="big-hanzi" lang="zh-Hans">好</strong><p class="pinyin">hǎo</p><p class="translation">Хороший · Хорошо</p><div class="pg-intro-equation" aria-label="女 плюс 子 — компоненты иероглифа 好">
  <div class="pg-intro-part"><b lang="zh-Hans">女</b><small>женщина</small></div>
  <span class="pg-intro-op" aria-hidden="true">+</span>
  <div class="pg-intro-part"><b lang="zh-Hans">子</b><small>ребёнок</small></div>
  <span class="pg-intro-op" aria-hidden="true">=</span>
  <div class="pg-intro-part"><b lang="zh-Hans">好</b><small>хороший</small></div>
 </div><p class="pg-intro-info">Иероглиф состоит из черт и может включать несколько компонентов.</p></div>`,
  ()=>intro('Знакомство · 2/4','Из чего состоит иероглиф?','')+`<div class="sheet"><span class="sheet-label">6 базовых черт и 2 распространённые формы</span><div class="strokes"><div class="stroke"><b lang="zh-Hans">一</b><span>горизонталь</span></div><div class="stroke"><b lang="zh-Hans">丨</b><span>вертикаль</span></div><div class="stroke"><b lang="zh-Hans">丿</b><span>влево</span></div><div class="stroke"><b lang="zh-Hans">㇏</b><span>вправо</span></div><div class="stroke"><b lang="zh-Hans">丶</b><span>точка</span></div><div class="stroke"><b lang="zh-Hans">㇀</b><span>подъём</span></div><div class="stroke"><b lang="zh-Hans">㇕</b><span>сгиб</span></div><div class="stroke"><b lang="zh-Hans">亅</b><span>крюк</span></div></div><p class="stroke-footnote">Это основные примеры. Есть и другие составные разновидности черт.</p></div>`,
  ()=>intro('Знакомство · 3/4','Части иероглифа 好','')+radicalMarkup(),
  ()=>intro('Знакомство · 4/4','Как пишется 好?','')+`<div class="sheet"><div class="writing-scene"><svg class="writing-animate pg-hao-writing" viewBox="0 0 1024 1024" role="img" aria-label="Автоматическая пропись шести черт иероглифа 好"><g transform="translate(0 1024) scale(1 -1)"><path class="pg-hao-guide" d="M 330 202 Q 361 175 399 134 Q 415 119 424 118 Q 433 118 439 128 Q 446 138 442 170 Q 435 206 361 247 L 319 270 Q 292 286 258 304 Q 237 314 240 335 Q 261 393 281 453 L 293 492 Q 317 568 337 644 Q 347 690 366 715 Q 379 737 373 750 Q 360 769 313 797 Q 294 810 276 801 Q 263 794 273 778 Q 303 733 247 486 L 236 442 Q 218 373 195 336 Q 185 314 206 296 Q 254 268 294 233 L 330 202 Z" data-hao-guide="1"/><path class="pg-hao-guide" d="M 294 233 Q 287 226 281 217 Q 250 180 196 143 Q 183 134 165 124 Q 149 114 133 104 Q 120 95 131 92 Q 212 86 327 199 Q 328 200 330 202 L 361 247 Q 406 322 421 385 Q 449 488 463 510 Q 473 526 458 537 Q 416 576 387 569 Q 374 565 378 550 Q 387 531 387 507 L 385 481 Q 384 469 382 455 Q 375 376 319 270 L 294 233 Z" data-hao-guide="2"/><path class="pg-hao-guide" d="M 387 507 Q 341 501 293 492 L 247 486 Q 183 479 115 468 Q 94 465 61 471 Q 48 471 45 462 Q 41 450 49 441 Q 68 422 96 400 Q 106 396 118 402 Q 190 436 236 442 L 281 453 Q 320 463 362 474 Q 372 478 385 481 C 414 489 417 511 387 507 Z" data-hao-guide="3"/><path class="pg-hao-guide" d="M 671 521 Q 788 635 822 648 Q 843 655 835 672 Q 831 688 760 725 Q 739 735 716 725 Q 661 703 575 676 Q 553 669 498 669 Q 473 669 482 648 Q 491 635 511 623 Q 544 605 578 627 Q 597 636 691 676 Q 706 682 719 673 Q 732 664 726 649 Q 693 595 655 531 C 640 505 649 500 671 521 Z" data-hao-guide="4"/><path class="pg-hao-guide" d="M 717 430 Q 702 497 671 521 L 655 531 Q 648 535 640 538 Q 618 547 608 540 Q 595 533 608 519 Q 645 491 653 444 Q 656 434 659 421 L 668 384 Q 701 204 658 103 Q 643 76 607 83 Q 576 89 548 94 Q 536 97 542 85 Q 546 78 564 65 Q 604 31 618 5 Q 628 -14 645 -11 Q 660 -10 687 17 Q 775 107 726 391 L 717 430 Z" data-hao-guide="5"/><path class="pg-hao-guide" d="M 726 391 Q 783 397 947 397 Q 966 398 971 406 Q 977 416 960 430 Q 909 467 848 454 Q 793 445 717 430 L 659 421 Q 562 409 452 393 Q 431 392 447 375 Q 460 362 478 357 Q 497 351 514 356 Q 586 375 668 384 L 726 391 Z" data-hao-guide="6"/><path class="pg-hao-stroke pg-hao-1" data-hao-stroke="1" pathLength="100" d="M 282 788 L 307 769 L 327 733 L 264 465 L 216 321 L 235 298 L 386 194 L 411 166 L 424 133"/><path class="pg-hao-stroke pg-hao-2" data-hao-stroke="2" pathLength="100" d="M 390 556 L 417 530 L 424 516 L 422 504 L 387 361 L 338 255 L 304 207 L 260 165 L 206 127 L 137 97"/><path class="pg-hao-stroke pg-hao-3" data-hao-stroke="3" pathLength="100" d="M 59 457 L 107 434 L 373 491 L 380 501"/><path class="pg-hao-stroke pg-hao-4" data-hao-stroke="4" pathLength="100" d="M 493 656 L 517 646 L 550 644 L 680 692 L 706 699 L 743 696 L 771 669 L 765 657 L 677 546 L 674 535 L 663 536"/><path class="pg-hao-stroke pg-hao-5" data-hao-stroke="5" pathLength="100" d="M 613 530 L 637 519 L 659 499 L 674 474 L 687 432 L 711 289 L 709 166 L 692 92 L 672 59 L 648 41 L 551 85"/><path class="pg-hao-stroke pg-hao-6" data-hao-stroke="6" pathLength="100" d="M 449 384 L 504 377 L 860 427 L 906 426 L 960 412"/></g></svg></div><div class="step-tag">好 · hǎo · 6 черт</div><div style="text-align:center"><button type="button" class="small-action" id="stroke-restart">↻ Повторить</button></div></div>`,
  ()=>intro('Первые слова · 1/3','Слово №1','')+word('我','wǒ','я',`<details class="word-structure"><summary>Строение 我</summary><p>В левой части есть элемент, похожий на 手 (shǒu) — «рука». Это графическая подсказка.</p></details>`),
  ()=>intro('Первые слова · 2/3','Слово №2','')+word('是','shì','быть, являться',`<details class="word-structure"><summary>Строение 是</summary><p>Сверху — 日 (rì), «солнце, день». Это словарный ключ 是.</p></details>`),
  ()=>intro('Первое правило грамматики','Зачем нужно 是?','Разберём китайское предложение и сравним с русским и английским.')+(window.PANDA_HSK1_LESSON1_EXTRAS_V295?.grammarMarkup?.()||''),
  ()=>intro('Звуки и тоны','Четыре тона','Слушай и сравни.')+`<div class="sheet"><div class="tone-list">${toneCards()}</div></div>${window.PANDA_HSK1_LESSON1_EXTRAS_V295?.toneSection?.()||''}`,
  ()=>intro('Первые слова · 3/3','Слово №3','')+word('学生','xuésheng','ученик, студент',`<details class="word-structure"><summary>Как устроено слово 学生?</summary><div class="word-breakdown"><span><b>学</b><small>учиться</small></span><span><b>生</b><small>рождаться; жизнь</small></span></div><p>В 学 есть компонент 子 (zǐ) — «ребёнок». Вместе 学生 означает «ученик, студент». Второй слог обычно нейтральный.</p></details>`),
  ()=>intro('Практика · 1/2','Собери предложение','')+buildMarkup(),
  ()=>intro('Ещё одно слово','Ты — 你','')+word('你','nǐ','ты'),
  ()=>intro('Первое приветствие','你好 — привет!','')+word('你好','nǐ hǎo','привет, здравствуйте',`<div class="word-subparts">你 — ты · 好 — хороший</div><details class="word-structure"><summary>Почему произношение меняется?</summary><p>Оба иероглифа пишутся с третьим тоном. В живой речи первый обычно звучит как второй: ní hǎo. Значки пиньиня в записи остаются nǐ hǎo.</p></details>`),
  ()=>intro('Мини-диалог','Разговор из знакомых слов','')+dialogue(),
  ()=>intro('Практика · 2/2','Скажи сам','')+`<div class="sheet"><strong class="big-hanzi" style="font-size:clamp(46px,13vw,65px)">我是学生。</strong><p class="pinyin">Wǒ shì xuésheng.</p><p class="translation">Я студент.</p>${playBtn('我是学生','Слушать образец')}<div class="recorder"><button type="button" id="record-start">🎙 Записать себя</button><button type="button" id="record-stop" hidden>■ Стоп</button><button type="button" id="record-listen" ${recordUrl?'':'hidden'}>▶ Мой голос</button></div><span class="sr-only" id="record-status" role="status"></span></div>`,
  ()=>intro('Практика · 3/3','Проверь слух','')+listenMarkup(),
  ()=>intro('','Отлично, первые шаги сделаны!','')+`<div class="sheet"><p class="result-title">Ты уже умеешь</p><div class="learning-pairs">${[['我','wǒ','я'],['是','shì','быть'],['学生','xuésheng','студент']].map(([hz,py,ru])=>`<div class="learning-pair"><b class="pair-word">${hz}</b><small>${py}</small><small>${ru}</small></div>`).join('')}</div><div class="rule" style="margin-top:15px"><b>我是学生。</b><div class="mini-desc">Я студент.</div></div><div class="pg-lesson-complete-actions"><button type="button" class="pg-end-repeat" id="repeat-course">↻ Повторить урок</button><a class="pg-end-next" href="./hsk1-second-v203.html">Следующий урок →</a><a class="pg-end-back" href="./hsk1-map.html">Назад к Урокам</a></div></div>`
 ];
 // v414 approved opening (screens 1–4). v415 extends the same opt-in preview
 // to the full 16-screen path. Main lesson remains unchanged.
 const LEGACY_WRITING_VIEW=views[3];
 const LEGACY_SPEECH_VIEW=views[13];
 if(FIRST4_PREVIEW)views.splice(0,4,
  ()=>intro('Знакомство · 1/4','Давай познакомимся!','')+
    '<div class="sheet pg-v414-hero"><span class="pg-v414-label">ПЕРВОЕ ПРИВЕТСТВИЕ</span>'+
    '<strong class="big-hanzi" lang="zh-Hans">你好</strong>'+
    '<p class="pinyin">nǐ hǎo</p><p class="translation">Привет! · Здравствуйте!</p>'+
    playBtn('你好','Слушать приветствие')+
    '<div class="recorder pg-v416-hello-recorder">'+
    '<button type="button" id="record-start" aria-label="Записать произношение 你好">🎙 Повтори вслух</button>'+
    '<button type="button" id="record-stop" hidden>■ Стоп</button>'+
    '<button type="button" id="record-listen" hidden>▶ Прослушать себя</button>'+
    '<p id="record-status" class="pg-v416-record-status" role="status" aria-live="polite">Произнеси 你好 — nǐ hǎo.</p>'+
    '</div></div>',
  ()=>intro('Знакомство · 2/4','Первое слово: 你','')+
    word('你','nǐ','ты','<p class="pg-v414-word-foot">Это первое слово в приветствии <b lang="zh-Hans">你好</b>.</p>'),
  ()=>intro('Знакомство · 3/4','Второе слово: 好','')+
    word('好','hǎo','хороший, хорошо',
      '<div class="pg-v414-partners"><b lang="zh-Hans">女 + 子 = 好</b><small>Иероглиф может состоять из нескольких частей.</small></div>'),
  ()=>intro('Знакомство · 4/4','Первый мини-диалог','')+
    '<div class="sheet pg-v414-dialogue"><span class="pg-v414-label">СЛУШАЙ ДВА ГОЛОСА</span>'+
    '<div class="pg-v414-line"><img class="pg-v414-face" src="./assets/lesson4-dialog-v282/woman.webp" alt="Девушка" loading="lazy">'+
    '<div class="pg-v414-bubble"><strong lang="zh-Hans">你好！</strong><div class="pg-v414-py">nǐ hǎo</div>'+
    '<div class="pg-v414-meaning">Привет!</div><button type="button" data-say="你好！" data-role="female">▶ Слушать</button></div></div>'+
    '<div class="pg-v414-line"><img class="pg-v414-face" src="./assets/lesson4-dialog-v282/man.webp" alt="Мужчина" loading="lazy">'+
    '<div class="pg-v414-bubble"><strong lang="zh-Hans">你好！</strong><div class="pg-v414-py">nǐ hǎo</div>'+
    '<div class="pg-v414-meaning">Привет!</div><button type="button" data-say="你好！" data-role="male">▶ Слушать</button></div></div>'+
    '<p class="pg-v414-last-note">Повтори за каждым собеседником. Ты уже можешь поздороваться по-китайски! 🐼</p></div>'
 );

 // v415 preview screens 5–16: tones, first sentences, practice and result.
 // Reuse the existing licensed voice mappings, sentence verification, recorder,
 // listening test and Hao stroke animation without changing the live HSK1 path.
 if(FIRST4_PREVIEW)views.splice(4,12,
  ()=>intro('Звуки и тоны · 1/2','Четыре тона','Слушай и повторяй. Тон меняет значение слова.')+
    '<div class="sheet pg-v415-tones"><div class="tone-list">'+toneCards()+'</div>'+
    '<p class="pg-v415-smallnote">🎧 Нажимай «Слушать» под каждым тоном и повторяй вслух.</p></div>',
  ()=>intro('Звуки и тоны · 2/2','Как звучит 你好?','')+
    '<div class="sheet pg-v415-sandhi"><span class="pg-v414-label">ДВА ТРЕТЬИХ ТОНА</span>'+
    '<strong class="big-hanzi" lang="zh-Hans">你好</strong>'+
    '<div class="pg-v415-sandhi-pair"><div><small>Пишем</small><strong>nǐ hǎo</strong></div>'+
    '<div><small>Произносим</small><strong>ní hǎo</strong></div></div>'+
    '<p class="pg-v415-explain">Когда подряд идут два третьих тона, первый обычно произносится как второй. В пиньине по-прежнему пишем <b>nǐ hǎo</b>.</p>'+
    playBtn('你好','Послушать и повторить')+'</div>',
  ()=>intro('Первые слова · 1/3','Слово: 我','')+
    word('我','wǒ','я','<p class="pg-v414-word-foot">Скажи вслух трижды: <b lang="zh-Hans">我</b> — wǒ.</p>'),
  ()=>intro('Первые слова · 2/3','Слово: 是','')+
    word('是','shì','быть, являться','<p class="pg-v414-word-foot"><b>是</b> связывает человека с профессией или ролью.</p>'),
  ()=>intro('Первые слова · 3/3','Слово: 学生','')+
    word('学生','xuésheng','ученик, студент',
      '<details class="word-structure"><summary>Из чего состоит 学生?</summary>'+
      '<div class="word-breakdown"><span><b lang="zh-Hans">学</b><small>учиться</small></span>'+
      '<span><b lang="zh-Hans">生</b><small>жизнь, рождаться</small></span></div>'+
      '<p>В слове 学生 второй слог обычно нейтральный: xuésheng.</p></details>'),
  ()=>intro('Первое правило','Как сказать «Я студент»?','')+
    '<div class="sheet pg-v415-grammar"><span class="pg-v414-label">ПОРЯДОК СЛОВ</span>'+
    '<div class="pg-v415-formula" lang="zh-Hans"><span>我</span><i>+</i><span>是</span><i>+</i><span>学生</span></div>'+
    '<p class="pinyin">Wǒ shì xuésheng.</p><p class="translation">Я студент.</p>'+
    playBtn('我是学生','Слушать предложение')+
    '<details class="word-structure"><summary>Почему здесь используется 是?</summary>'+
    '<p>В предложении «Я студент» слово 是 связывает человека с тем, кем он является: 我 + 是 + 学生.</p>'+
    '<p>Но 是 не ставится перед любым прилагательным: например, «я занят» по-китайски строится иначе.</p></details></div>',
  ()=>intro('Практика · 1/3','Собери предложение','')+buildMarkup(),
  ()=>intro('Разговор по-китайски','Разговор из знакомых слов','')+dialogue(),
  ()=>intro('Практика · 2/3','Проверь слух','')+listenMarkup(),
  ()=>intro('Практика · 3/3','Скажи сам','')+
    '<div class="pg-v415-record">'+
    '<div class="sheet"><strong class="big-hanzi pg-v415-phrase" lang="zh-Hans">我是学生。</strong>'+
    '<p class="pinyin">Wǒ shì xuésheng.</p><p class="translation">Я студент.</p>'+
    playBtn('我是学生','Слушать образец')+
    '<div class="recorder"><button type="button" id="record-start">🎙 Записать себя</button>'+
    '<button type="button" id="record-stop" hidden>■ Стоп</button>'+
    '<button type="button" id="record-listen" '+(recordUrl?'':'hidden')+'>▶ Мой голос</button></div>'+
    '<p class="pg-v415-smallnote">Сравни свою запись с образцом. Тоны автоматически не оцениваются.</p>'+
    '<span class="sr-only" id="record-status" role="status"></span></div></div>',
  ()=>intro('Первые иероглифы','Как пишется 好?','')+
    '<p class="pg-v415-smallnote">Смотри порядок шести черт, затем обведи их в этом же окне.</p>'+
    '<div id="pg-v418-writing-demo">'+LEGACY_WRITING_VIEW().replace(/^[\s\S]*?(?=<div class="sheet">)/,'')+'</div>'+
    '<button class="pg-v418-write-toggle" type="button" id="pg-v418-write-toggle" aria-controls="pg-v418-writing-demo" aria-pressed="false">✍️ Написать самому</button>'+
    '<p id="pg-v419-trace-status" class="pg-v419-trace-status" role="status" aria-live="polite">Нажми «Написать самому» и обводи черты 好 по порядку.</p>'+
    (window.PANDA_HSK1_LESSON1_EXTRAS_V295?.catalogMarkup?.()||'').replace('<details class="sheet pg-all-radicals" open>','<details class="sheet pg-all-radicals">'),
  ()=>window.PandaGoHsk1Recap?.render(1,{extra:'<div class="pg-go-recap-practice-links"><a href="./hsk1-pronunciation.html">🎧 Повторить произношение и тоны</a><a href="./hanzi-writing.html?lesson=1">✍️ Повторить иероглифы</a></div>'})||intro('','Отлично, урок пройден!','')+
    '<div class="sheet pg-v415-finish"><div class="pg-v415-success">✓</div>'+
    '<p class="result-title">Ты уже умеешь</p>'+
    '<div class="pg-v415-success-list">'+
    '<div><span>✓</span> Приветствовать: <b lang="zh-Hans">你好</b></div>'+
    '<div><span>✓</span> Понимать <b lang="zh-Hans">我、你、是、学生</b></div>'+
    '<div><span>✓</span> Сказать: <b lang="zh-Hans">我是学生。</b></div>'+
    '<div><span>✓</span> Различать четыре тона</div>'+
    '<div><span>✓</span> Увидеть порядок черт <b lang="zh-Hans">好</b></div></div>'+
    '<p class="pg-v415-smallnote">Молодец! Пройденный урок откроет следующее занятие «Местоимения».</p>'+
    '<div class="pg-lesson-complete-actions">'+
    '<button type="button" class="pg-end-repeat" id="repeat-course">↻ Повторить урок</button>'+
    '<a class="pg-end-next" href="./hsk1-second-v203.html">Урок 2 · Местоимения →</a>'+
    '<a class="pg-end-back" href="./hsk1-map.html">Вернуться к карте</a>'+
    '<a class="pg-end-back" href="./panda-voice-pilot.html?call=1&amp;lesson=1&amp;from=hsk1-first">Учебный звонок с Panda AI</a>'+
    '</div></div>'
 );
 function save(){try{localStorage.setItem(PROGRESS_KEY,JSON.stringify({step,order,verified,listenPassed,listenTarget,listenSelected,lessonVersion:295,pathVersion:516,updatedAt:Date.now()}))}catch{}}
 function markComplete(){
 /* Unlock only the next lesson in the new HSK1 sequence. */
 try{const k='pg-hsk1-path-v371';const v=Number(localStorage.getItem(k)||'0');if(v===0)localStorage.setItem(k,'1');}catch{}
 try{const prev=JSON.parse(localStorage.getItem(LEGACY_KEY)||'{}')||{};if(!prev.completed)localStorage.setItem(LEGACY_KEY,JSON.stringify({...prev,completed:true,maxStep:6,step:6}));let ids=JSON.parse(localStorage.getItem(COMPLETE_KEY)||'[]');if(!Array.isArray(ids))ids=[];if(!ids.includes('foundations')){ids.push('foundations');localStorage.setItem(COMPLETE_KEY,JSON.stringify(ids))}}catch{};window.PandaGoPathV371?.markComplete(1);}

 // Audio correction v199: preserve native recordings, separate word endings and soften tone samples.
 let playbackEpoch=0,recordEpoch=0,playbackFrame=0,toneContext=null,toneNodes=[];
 const WORD_TAIL_TRIM=Object.freeze({'我':0.055,'是':0.070,'学生':0.100});
 function disconnectTone(){
  for(const node of toneNodes){try{node.disconnect()}catch{}}
  toneNodes=[];
 }
 function stopSound(){
  playbackEpoch++;
  if(playbackFrame){cancelAnimationFrame(playbackFrame);playbackFrame=0}
  if(audio){try{audio.pause()}catch{}audio=null}
  disconnectTone();
 }
 function showMessage(message){note.textContent=message;const feedback=document.querySelector('#audio-error');if(feedback)feedback.textContent=message}
 // The four tone files remain the SAME licensed human recordings; only gentle EQ,
 // peak compression, lower output level, and short edge fades are applied.
 function softenTone(item){
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtx)return 0.78; // Older browsers still get a quieter original.
  try{
   if(!toneContext)toneContext=new AudioCtx();
   const source=toneContext.createMediaElementSource(item);
   const high=toneContext.createBiquadFilter();
   high.type='highpass';high.frequency.value=95;high.Q.value=0.707;
   const low=toneContext.createBiquadFilter();
   low.type='lowpass';low.frequency.value=5850;low.Q.value=0.707;
   const comp=toneContext.createDynamicsCompressor();
   comp.threshold.value=-21;comp.knee.value=16;comp.ratio.value=2.1;
   comp.attack.value=0.012;comp.release.value=0.17;
   const gain=toneContext.createGain();gain.gain.value=0.82;
   source.connect(high);high.connect(low);low.connect(comp);comp.connect(gain);
   gain.connect(toneContext.destination);
   toneNodes=[source,high,low,comp,gain];
   toneContext.resume().catch(()=>{});
   return 1; // The output gain is already reduced in the Web Audio graph.
  }catch{
   disconnectTone();
   return 0.78;
  }
 }
 function play(src,key='',kind='word'){
  stopSound();
  const epoch=playbackEpoch,sources=(Array.isArray(src)?src:[src]).filter(Boolean);
  if(!sources.length){showMessage('Запись недоступна.');return}
  const tone=kind==='tone',trim=(!tone&&Object.prototype.hasOwnProperty.call(WORD_TAIL_TRIM,key))?WORD_TAIL_TRIM[key]:0;
  let index=0;
  const nextSource=()=>{
   if(epoch!==playbackEpoch)return;
   if(audio){try{audio.pause()}catch{}audio=null}
   if(playbackFrame){cancelAnimationFrame(playbackFrame);playbackFrame=0}
   disconnectTone();
   if(index>=sources.length){showMessage('Не удалось воспроизвести запись. Проверь звук и интернет.');return}
   try{
    const candidate=sources[index++];const item=new Audio(window.PandaAudioLevel?.[candidate]||candidate);audio=item;
    item.preload='auto';
    // HTMLMediaElement preserves the original speaker's pitch and all four tones.
    item.playbackRate=1;
    item.preservesPitch=true;
    if('mozPreservesPitch' in item)item.mozPreservesPitch=true;
    if('webkitPreservesPitch' in item)item.webkitPreservesPitch=true;
    const leveled=String(item.src).includes('-clean-v237/');
    const baseVolume=String(item.src).includes('/lesson1-xiaoxiao-v260/')?1:(leveled?1:(tone?softenTone(item):1));
    let endAt=Infinity;
    item.onloadedmetadata=()=>{
     if(Number.isFinite(item.duration)&&item.duration>0){
      // Preserve every syllable ending; only apply an 8 ms edge fade.
      endAt=item.duration;
     }
    };
    const envelope=()=>{
     if(epoch!==playbackEpoch||audio!==item||item.paused)return;
     const remaining=endAt-item.currentTime;
     if(remaining<=0){
      try{item.pause()}catch{}
      audio=null;disconnectTone();playbackFrame=0;return;
     }
     const startFade=Math.min(1,Math.max(0.08,item.currentTime/0.008));
     const endFade=Number.isFinite(endAt)?Math.min(1,Math.max(0.02,remaining/0.008)):1;
     item.volume=Math.max(0,Math.min(1,baseVolume*startFade*endFade));
     playbackFrame=requestAnimationFrame(envelope);
    };
    item.onplaying=()=>{if(epoch!==playbackEpoch||audio!==item)return;playbackFrame=requestAnimationFrame(envelope)};
    item.onerror=()=>{if(epoch===playbackEpoch&&audio===item)nextSource()};
    item.onended=()=>{
     if(epoch!==playbackEpoch||audio!==item)return;
     if(playbackFrame){cancelAnimationFrame(playbackFrame);playbackFrame=0}
     audio=null;disconnectTone();
    };
    const started=item.play();
    if(started&&typeof started.catch==='function')started.catch(error=>{
     if(epoch!==playbackEpoch||audio!==item)return;
     if(error?.name==='NotAllowedError')showMessage('Нажми ещё раз для воспроизведения.');
     else nextSource();
    });
   }catch{nextSource()}
  };
  nextSource();
 }
 // Normalize only the learner's local recording. Nothing is uploaded.
 async function levelRecording(blob){
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context||blob.size>12000000)return blob;
  let ctx=null;
  try{
   ctx=new Context();
   const decoded=await ctx.decodeAudioData(await blob.arrayBuffer());
   if(!decoded.length||decoded.duration>90||decoded.sampleRate>96000)return blob;
   const len=decoded.length,mono=new Float32Array(len);
   for(let c=0;c<decoded.numberOfChannels;c++){
    const channel=decoded.getChannelData(c);
    for(let i=0;i<len;i++)mono[i]+=channel[i]/decoded.numberOfChannels;
   }
   const frame=Math.max(64,Math.round(decoded.sampleRate*0.025));
   let peak=0,windowMax=0;const levels=[];
   for(let begin=0;begin<len;begin+=frame){
    let sum=0,n=0;
    for(let i=begin;i<Math.min(len,begin+frame);i++){const v=mono[i];peak=Math.max(peak,Math.abs(v));sum+=v*v;n++}
    const rms=Math.sqrt(sum/Math.max(1,n));levels.push(rms);windowMax=Math.max(windowMax,rms);
   }
   if(peak<0.001)return blob;
   const threshold=Math.max(0.003,windowMax*0.18);
   let activeSum=0,activeCount=0;
   for(const v of levels)if(v>=threshold){activeSum+=v*v;activeCount++}
   const activeRms=Math.sqrt(activeSum/Math.max(1,activeCount));
   const quiet=levels.filter(v=>v<threshold).sort((a,b)=>a-b);
   const floor=quiet.length?quiet[Math.floor(quiet.length/2)]:0;
   const noiseCap=floor>0.008?Math.max(1,0.018/floor):4;
   const gain=Math.min(4,noiseCap,Math.max(1,0.18/Math.max(0.001,activeRms)),0.92/peak);
   if(gain<1.05)return blob;
   const buffer=new ArrayBuffer(44+len*2),dv=new DataView(buffer);
   const word=(pos,t)=>{for(let i=0;i<t.length;i++)dv.setUint8(pos+i,t.charCodeAt(i))};
   word(0,'RIFF');dv.setUint32(4,36+len*2,true);word(8,'WAVE');word(12,'fmt ');
   dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);
   dv.setUint32(24,decoded.sampleRate,true);dv.setUint32(28,decoded.sampleRate*2,true);
   dv.setUint16(32,2,true);dv.setUint16(34,16,true);word(36,'data');dv.setUint32(40,len*2,true);
   for(let i=0;i<len;i++)dv.setInt16(44+i*2,Math.round(Math.max(-0.92,Math.min(0.92,mono[i]*gain))*32767),true);
   return new Blob([buffer],{type:'audio/wav'});
  }catch{return blob}
  finally{if(ctx)try{await ctx.close()}catch{}}
 }
 function stopRecord(){if(recorder&&recorder.state==='recording')recorder.stop();stream?.getTracks()?.forEach(t=>t.stop());stream=null;recording=false}
 function cleanupRecord(){recordEpoch++;stopRecord();if(recordUrl){URL.revokeObjectURL(recordUrl);recordUrl=null}}
 // Preview-only inline Hanzi Writer quiz, reusing the existing studio's
 // assets/hanzi-data/好.json and the same stroke validation rules.
 let haoTraceWriter=null,haoTraceEpoch=0,haoDemoHtml='',haoTracing=false,haoLibraryPromise=null;
 function releaseHaoTrace(){
  haoTraceEpoch++;
  try{haoTraceWriter?.cancelQuiz?.();haoTraceWriter?.pauseAnimation?.()}catch{}
  haoTraceWriter=null;haoDemoHtml='';haoTracing=false;
 }
 function loadHaoLibrary(){
  if(window.HanziWriter)return Promise.resolve(window.HanziWriter);
  if(haoLibraryPromise)return haoLibraryPromise;
  haoLibraryPromise=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='./assets/vendor/hanzi-writer.min.js';
   script.onload=()=>window.HanziWriter?resolve(window.HanziWriter):reject(Error('Hanzi Writer unavailable'));
   script.onerror=()=>reject(Error('Hanzi Writer script failed'));
   document.head.appendChild(script);
  }).catch(error=>{haoLibraryPromise=null;throw error});
  return haoLibraryPromise;
 }
 function setHaoTraceStatus(message,kind=''){
  const element=area.querySelector('#pg-v419-trace-status');
  if(!element)return;
  element.textContent=message;
  element.className='pg-v419-trace-status'+(kind?' '+kind:'');
 }
 function startHaoTracing(scene){
  if(!scene||!window.HanziWriter)return false;
  const original=haoDemoHtml||scene.innerHTML;
  haoTraceEpoch++;
  try{haoTraceWriter?.cancelQuiz?.();haoTraceWriter?.pauseAnimation?.()}catch{}
  haoTraceWriter=null;haoDemoHtml=original;haoTracing=true;
  const epoch=haoTraceEpoch;
  const host=document.createElement('div');
  host.id='pg-v419-hanzi-tracing';
  host.setAttribute('aria-label','Обведи шесть черт иероглифа 好 в правильном порядке');
  scene.replaceChildren(host);
  const width=Math.max(170,Math.min(245,Math.round(scene.getBoundingClientRect().width||235)-8));
  try{
   const writer=window.HanziWriter.create('pg-v419-hanzi-tracing','好',{
    width,height:width,padding:12,
    showOutline:true,showCharacter:false,
    strokeColor:'#7133a5',drawingColor:'#8534b2',outlineColor:'#ddc8eb',
    highlightColor:'#efb5d3',showHintAfterMisses:2,acceptBackwardsStrokes:false,
    strokeAnimationSpeed:1,delayBetweenStrokes:280,
    charDataLoader:(hanzi,onComplete,onError)=>{
     fetch('./assets/hanzi-data/'+encodeURIComponent(hanzi)+'.json')
      .then(response=>{if(!response.ok)throw Error('stroke data unavailable');return response.json()})
      .then(data=>{if(epoch===haoTraceEpoch)onComplete(data)})
      .catch(error=>{
       if(epoch!==haoTraceEpoch)return;
       setHaoTraceStatus('Не удалось загрузить черты. Проверь интернет и нажми «Повторить».','error');
       onError?.(error);
      });
    }
   });
   haoTraceWriter=writer;
   let misses=0;
   setHaoTraceStatus('Обводи бледные черты в правильном порядке: 0 из 6.');
   writer.quiz({
    onCorrectStroke:info=>{
     if(epoch!==haoTraceEpoch)return;
     const remaining=Number(info?.strokesRemaining);
     const written=Number.isFinite(remaining)?Math.max(0,6-remaining):null;
     setHaoTraceStatus(written===null?'✓ Верно! Продолжай следующую черту.':'✓ Верно: '+written+' из 6 черт. Продолжай.','success');
    },
    onMistake:()=>{
     if(epoch!==haoTraceEpoch)return;
     misses++;
     setHaoTraceStatus(misses>=2?'Неправильная черта или направление. Следуй подсказке и попробуй ещё раз.':'Неверно. Обведи нужную черту в правильном направлении.','error');
    },
    onComplete:()=>{
     if(epoch!==haoTraceEpoch)return;
     const usedHints=misses>=2;
     // Isolate test progress from the published lesson and the separate writing studio.
     try{localStorage.setItem('pg-hsk1-v419-hao-trace',JSON.stringify({character:'好',completed:true,withHints:usedHints,updatedAt:Date.now()}))}catch{}
     setHaoTraceStatus(usedHints?'✓ Все 6 черт пройдены с подсказками! Попробуй ещё раз без ошибок.':'✓ Правильно! Все 6 черт написаны по порядку.','success');
    }
   });
   return true;
  }catch{
   haoTracing=false;
   scene.innerHTML=original;
   setHaoTraceStatus('Тренажёр не запустился. Покажи образец и попробуй снова.','error');
   return false;
  }
 }
 const goToneTargets={0:'你好',1:'你',2:'好',6:'我',7:'是',8:'学生',13:'我是学生'};
 let toneSheetStep=-1, toneBlob=null;
 function refreshToneStep(){
  if(PREVIEW_KIND)return;
  const target=goToneTargets[step];
  if(!target)return;
  let record=area.querySelector('#record-start');
  if(!record){
   const sheet=area.querySelector('.sheet');
   if(!sheet)return;
   const mount=document.createElement('div');mount.className='pg-tone-word-recording';
   mount.innerHTML='<div class="recorder"><button type="button" id="record-start">🎙 Повтори вслух</button><button type="button" id="record-stop" hidden>■ Стоп</button><button type="button" id="record-listen" hidden>▶ Мой голос</button></div><p class="sr-only" id="record-status" role="status"></p>';
   sheet.append(mount);record=mount.querySelector('#record-start');
  }
  const panel=document.createElement('div');
  panel.id='go-tone-comparison';panel.className='pg-tone-compare';panel.hidden=true;
  panel.setAttribute('aria-live','polite');
  record.closest('.recorder').insertAdjacentElement('afterend',panel);
  if(toneBlob){
   const replay=area.querySelector('#record-listen');if(replay&&recordUrl)replay.hidden=false;
   showGoTones(toneBlob,target,panel);
  }
 }
 function showGoTones(blob,target,panel){
  if(!panel||!target)return;
  import('./panda-go-tone-compare-yin-v1.mjs').then(m=>m.showToneComparison(panel,target,blob)).catch(()=>{if(panel.isConnected){panel.hidden=false;panel.textContent='Шкала тонов пока недоступна. Запись можно прослушать.';}});
 }
 function render(){if(!PREVIEW_KIND && toneSheetStep!==step){if(toneSheetStep>=0)cleanupRecord();toneBlob=null;toneSheetStep=step;}releaseHaoTrace();stopSound();counter.textContent=String(step+1).padStart(2,'0')+' / '+STEPS;progress.setAttribute('aria-valuenow',String(step+1));fill.style.width=(100*(step+1)/STEPS)+'%';area.innerHTML=views[step]();refreshToneStep();area.scrollTop=0;prev.disabled=step===0;next.hidden=step===STEPS-1;next.textContent=step===STEPS-2?'Завершить урок ✓':!FIRST4_PREVIEW&&step===3?'К первым словам →':'Дальше →';next.disabled=FIRST4_PREVIEW?((step===10&&!verified)||(step===12&&!!listenTarget&&!listenPassed)):((step===9&&!verified)||(step===14&&!!listenTarget&&!listenPassed));if(step===STEPS-1){if(!PREVIEW_KIND)markComplete();prev.textContent='← Назад'}save()}
 function advance(){if(FIRST4_PREVIEW){if((step===10&&!verified)||(step===12&&listenTarget&&!listenPassed))return}else{if(step===9&&!verified)return;if(step===14&&listenTarget&&!listenPassed)return}if(step<STEPS-1){if(FIRST4_PREVIEW&&step===0)cleanupRecord();else if(step===13)stopRecord();step++;render()}}
 prev.addEventListener('click',()=>{if(step>0){if(step===13)stopRecord();step--;render()}});
 next.addEventListener('click',advance);
 area.addEventListener('click',async e=>{
  const btn=e.target.closest('button');if(!btn||btn.disabled)return;
  if(btn.hasAttribute('data-radical')){radical=Number(btn.dataset.radical);render();return}
  if(FIRST4_PREVIEW&&step===14&&btn.id==='pg-v418-write-toggle'){
   const scene=area.querySelector('#pg-v418-writing-demo .writing-scene');
   if(!scene)return;
   if(haoTracing){
    haoTraceEpoch++;
    try{haoTraceWriter?.cancelQuiz?.();haoTraceWriter?.pauseAnimation?.()}catch{}
    haoTraceWriter=null;haoTracing=false;
    scene.innerHTML=haoDemoHtml;
    btn.textContent='✍️ Написать самому';
    btn.setAttribute('aria-pressed','false');
    setHaoTraceStatus('Смотри порядок черт и нажми «Написать самому».');
   }else{
    btn.disabled=true;
    setHaoTraceStatus('Загружаю проверку шести черт…');
    try{
     await loadHaoLibrary();
     if(step!==14||area.querySelector('#pg-v418-write-toggle')!==btn)return;
     if(startHaoTracing(scene)){
      btn.textContent='👁 Посмотреть образец';
      btn.setAttribute('aria-pressed','true');
     }
    }catch{setHaoTraceStatus('Тренажёр временно недоступен. Проверь интернет.','error')}
    finally{btn.disabled=false}
   }
   return;
  }
  if(btn.id==='stroke-restart'){
   if(FIRST4_PREVIEW&&step===14&&haoTracing){
    const scene=area.querySelector('#pg-v418-writing-demo .writing-scene');
    if(scene)startHaoTracing(scene);
    return;
   }
   const svg=area.querySelector('.writing-animate');
   if(svg)svg.replaceWith(svg.cloneNode(true));
   return;
  }
  if(btn.hasAttribute('data-male-voice')){
   const choice=btn.dataset.maleVoice;
   if(!Object.prototype.hasOwnProperty.call(MALE_HELLO_OPTIONS,choice))return;
   maleVoiceChoice=choice;
   try{localStorage.setItem(MALE_HELLO_KEY,choice)}catch{}
   area.querySelectorAll('[data-male-voice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.maleVoice===choice)));
   play([MALE_HELLO_OPTIONS[choice]],'你好！');
   return;
  }
  if(btn.hasAttribute('data-say')){play(clipCandidates(btn.dataset.say,btn.dataset.role||'female'),btn.dataset.say);return}
  if(btn.hasAttribute('data-tone-play')){
   const index=XI_TONE_KEYS.indexOf(btn.dataset.tonePlay);
   if(index<0)return;
   stopSound();
   const request=playbackEpoch;
   const playSelected=clips=>{if(btn.isConnected&&request===playbackEpoch)play(clips[index]);};
   if(xiToneAudio)playSelected(xiToneAudio);
   else import('./panda-tone-xi-audio-v1.mjs').then(({xiAudio})=>{xiToneAudio=xiAudio;playSelected(xiAudio);}).catch(()=>{
    if(btn.isConnected&&request===playbackEpoch)showMessage('Запись недоступна. Нажми «Слушать» ещё раз.');
   });
   return;
  }
  if(btn.hasAttribute('data-listen-answer')){listenSelected=btn.dataset.listenAnswer;if(!listenTarget){listenPassed=true;render();return}listenPassed=listenSelected===listenTarget;render();if(!listenPassed)showMessage('Послушай ещё раз.');return}
  if(btn.hasAttribute('data-add')){const i=Number(btn.dataset.add);if(!order.includes(i)){order.push(i);verified=false;render()}return}
  if(btn.hasAttribute('data-remove')){order.splice(Number(btn.dataset.remove),1);verified=false;render();return}
  if(btn.id==='verify-answer'){if(buildAnswer()==='我是学生'){verified=true;showMessage('Правильно! Ты собрал первое предложение.')}else{verified=false;showMessage('Порядок неверный: начни со слова 我 («я»).')}render();if(!verified)showMessage('Попробуй ещё раз. Начни со слова 我.');return}
  if(btn.id==='repeat-course'){step=0;radical=0;order=[];verified=false;listenPassed=false;listenSelected='';render();return}
  if(btn.id==='record-start'){
   if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){const m='Микрофон недоступен здесь. Открой урок в Chrome и разреши микрофон.';const status=document.querySelector('#record-status');if(status&&FIRST4_PREVIEW)status.textContent=m;showMessage(FIRST4_PREVIEW?m:'В этом браузере запись недоступна. Повтори фразу вслух.');return}
   if(FIRST4_PREVIEW)btn.disabled=true;
   try{
    cleanupRecord();
    stopSound();
    toneBlob=null;
    const panel=area.querySelector('#go-tone-comparison');
    if(panel){panel.replaceChildren();panel.hidden=true;}
    const attempt=recordEpoch, target=goToneTargets[step];
    let requestStream;
    try{requestStream=await navigator.mediaDevices.getUserMedia({audio:{
     echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1
    }})}catch{requestStream=await navigator.mediaDevices.getUserMedia({audio:true})}
    if(attempt!==recordEpoch||!btn.isConnected){requestStream.getTracks().forEach(t=>t.stop());return;}
    stream=requestStream;
    const types=['audio/webm;codecs=opus','audio/mp4','audio/webm'];
    const mime=types.find(type=>MediaRecorder.isTypeSupported?.(type));
    recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
    const chunks=[],epoch=recordEpoch, mimeType=recorder.mimeType;
    recorder.ondataavailable=ev=>{if(ev.data.size)chunks.push(ev.data)};
    recorder.onstop=async()=>{
     if(!chunks.length||epoch!==recordEpoch)return;
     const status=document.querySelector('#record-status');
     if(status)status.textContent='Выравниваю громкость записи';
     const raw=new Blob(chunks,{type:mimeType||'audio/webm'});
     if(panel?.isConnected&&target){toneBlob=raw;showGoTones(raw,target,panel);}
     const processed=await levelRecording(raw);
     if(epoch!==recordEpoch)return;
     if(recordUrl)URL.revokeObjectURL(recordUrl);
     recordUrl=URL.createObjectURL(processed);
     const listen=document.querySelector('#record-listen');
     if(listen)listen.hidden=false;
     if(status)status.textContent='Запись готова';
    };
    recorder.start();recording=true;btn.hidden=true;btn.disabled=false;document.querySelector('#record-stop').hidden=false;document.querySelector('#record-status').textContent=FIRST4_PREVIEW&&step===0?'Идёт запись · произнеси 你好':'Идёт запись';
   }catch{if(FIRST4_PREVIEW){btn.disabled=false;const status=document.querySelector('#record-status');if(status)status.textContent='Нет доступа к микрофону. Разреши доступ в Chrome и попробуй снова.';}showMessage('Микрофон не разрешён. Можно просто повторить вслух.')}return
  }
  if(btn.id==='record-stop'){stopRecord();btn.hidden=true;const p=document.querySelector('#record-start');if(p){p.hidden=false;p.textContent='🎙 Записать ещё раз'}document.querySelector('#record-status').textContent=FIRST4_PREVIEW?'Сохраняем запись…':'Запись готова';return}
  if(btn.id==='record-listen'){play(recordUrl);return}
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopSound();if(recording)stopRecord()}});
 window.addEventListener('pagehide',()=>{releaseHaoTrace();stopSound();cleanupRecord()});
 render();
})();
