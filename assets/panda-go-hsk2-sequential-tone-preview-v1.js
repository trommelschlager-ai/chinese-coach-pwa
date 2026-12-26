(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const id = Number(params.get('lesson'));
  const tonePilot=id===2&&params.get('tonePilot')==='1';
  const cfg = window.PandaGoHsk2SequentialData?.[id];
  const course = './hsk2-life-course.html?view=map';
  if (!cfg) { location.replace(course); return; }
  const $ = s => document.querySelector(s);
  const app=$('#app'), m=$('#main'), n=$('#next'), cover=$('#sequence-cover'), back=$('#back');
  const norm = value => String(value).replace(/[\p{P}\s]/gu, '');
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const count=cfg.words.length;
  const pages=[
    {t:'cover'},...cfg.words.map((_,i)=>({t:'word',i})),{t:'rule'},{t:'build'},{t:'grammarChoice'},
    ...cfg.listening.map((_,i)=>({t:'listen',i})),...cfg.words.map((_,i)=>({t:'speak',i})),
    ...[0,Math.min(3,count-1)].map(i=>({t:'fill',i})),
    ...cfg.dialogue.map((_,i)=>({t:'dialogue',i})),{t:'call'},{t:'result'}
  ];
  const key='panda-go-hsk2-word-tone-preview-v1-'+id, completion='pg-hsk2-word-tone-preview-completed-v1';
  const review=params.get('review')==='1';
  const fresh=()=>({index:0,done:{},mistakes:0,heard:[],spoken:{}});
  const safeRead=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch{return d}};
  const saved=safeRead(key,null);
  const state=saved&&Number.isInteger(saved.index)&&saved.index>=0&&saved.index<pages.length&&saved.done&&typeof saved.done==='object'?{...fresh(),...saved}:fresh();
  if(review){
    state.index=0;
    const clean=new URL(location.href);clean.searchParams.delete('review');history.replaceState(null,'',clean);
  }
  if(tonePilot&&params.get('startSpeak')==='1')state.index=pages.findIndex(p=>p.t==='speak');
  // A saved call is not an instruction to open it from the course map.
  const resumeBeforeShopCall=id===8&&!review&&pages[state.index].t==='call'? state.index-1 : null;
  if(resumeBeforeShopCall!==null) state.index=0;
  document.title='Panda Go · HSK2 · '+cfg.title;
  $('#lesson-name').textContent='Урок '+id+' · '+cfg.title;
  let media=null, sliceTimer=0, recognizer=null, generation=0, listenReady=false, tokens=[],toneSession=null,toneLoading=false;
  const persist=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{}};
  function saveCompletion(){
    try {const old=safeRead(completion,{});
      localStorage.setItem(completion,JSON.stringify({...old,[id]:true}));
    }catch{}
  }
  const isDone=()=>Boolean(state.done[state.index]);
  function mark(how='ok'){state.done[state.index]=how;persist();n.disabled=false}
  function stopMedia(){
    generation++;toneSession?.cancel();toneSession=null;toneLoading=false;
    if(sliceTimer){clearInterval(sliceTimer);sliceTimer=0}
    if(media){media.pause();media=null}
    if(recognizer){try{recognizer.abort()}catch{}recognizer=null}
  }
  function go(index){stopMedia();state.index=Math.max(0,Math.min(pages.length-1,index));persist();render()}
  function feedback(msg,style=''){const f=$('#feedback');if(f){f.textContent=msg;f.className='feedback '+style}}
  const status=()=>'<p id="feedback" class="feedback" role="status" aria-live="polite"></p>';
  const label=(k,t)=>'<div class="kicker center">'+esc(k)+'</div><h1 class="center">'+esc(t)+'</h1>';
  const clipFor=text=>cfg.voices[norm(text)];
  function audio(text,title='Послушать',req=''){
    return clipFor(text)?'<button type="button" class="audio" data-play="'+esc(text)+'" data-require="'+req+'">🔊 '+esc(title)+'</button>':'';
  }
  function example(e){
    return '<div class="panel center"><div class="phrase" lang="zh-Hans">'+esc(e[0])+'</div>'+(e[1]?'<div class="py" style="font-size:16px">'+esc(e[1])+'</div>':'')+
      '<p>'+esc(e[2])+'</p><div class="actions" style="margin-top:12px">'+audio(e[0])+'</div></div>';
  }
  const shapes=['','M3 9 H37','M3 23 L37 4','M3 7 Q20 40 37 7','M3 4 L37 24'];
  const tones=seq=>'<div class="tones" aria-label="Учебные тоны">'+seq.map(t=>'<div class="tone"><svg viewBox="0 0 40 28" aria-hidden="true">'+(t?'<path d="'+shapes[t]+'" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/>':'<circle cx="20" cy="13" r="3" fill="currentColor"/>')+'</svg>'+(t?t+'-й тон':'Нейтр.')+'</div>').join('')+'</div>';
  function options(items,correct){
    return '<div class="choices">'+items.map((x,i)=>'<button type="button" class="choice seq-choice" data-choice="'+i+'" data-correct="'+(i===correct)+'">'+esc(x)+'</button>').join('')+'</div>';
  }
  function mixed(input,offset=0){
    const a=[...input];if(a.length<2)return a;
    for(let i=a.length-1;i>0;i--){const j=(id*17+offset*23+i*13)%(i+1);[a[i],a[j]]=[a[j],a[i]]}
    return a;
  }
  function pick(right,distractors){
    const ary=mixed([right,...distractors],state.index);
    return options(ary,ary.indexOf(right))
  }
  const lessonArt='./assets/hsk2-go-final/art'+String(id).padStart(2,'0')+'.webp';
  const grammar=cfg.rule;
  const tokenPositions=mixed(grammar.tokens.map((_,i)=>i),7);
  if(tokenPositions.every((v,i)=>v===i)&&tokenPositions.length>2)[tokenPositions[0],tokenPositions[1]]=[tokenPositions[1],tokenPositions[0]];
  function callUrl(){
    const p=new URLSearchParams({call:'1',embed:'go-lesson-step',start:'manual',entry:'hsk2-sequential',v:'go-2-to-10'});
    if(id===2){p.set('from','hsk2-lesson1');p.set('practice','day')}
    else {p.set('from','hsk2-course');p.set('unit',String(id))}
    return './panda-voice-pilot.html?'+p.toString()
  }
  function render(){
    const p=pages[state.index],w=cfg.words[p.i], i=p.i;
    listenReady=false;tokens=[];m.scrollTop=0;
    app.classList.toggle('at-cover',p.t==='cover');
    app.classList.toggle('at-call',p.t==='call');
    app.classList.toggle('at-word-tone-pilot',tonePilot&&p.t==='speak');
    if(p.t==='cover'){
      cover.innerHTML=window.PandaGoJadeCover({number:id,title:cfg.title,chinese:cfg.zh,scene:cfg.scene,completed:[]});
      const progress=cover.querySelector('.steps');if(progress)progress.textContent='1 / '+pages.length;
      const start=cover.querySelector('.cta');
      if(start){
        if(resumeBeforeShopCall!==null&&!state.done[pages.length-2]){
          start.textContent='Продолжить урок →';
          start.onclick=()=>go(resumeBeforeShopCall);
        }else start.onclick=()=>go(1);
      }
      m.replaceChildren();return;
    }
    cover.replaceChildren();
    $('#step').textContent=(state.index+1)+' / '+pages.length;
    $('#bar').style.width=((state.index+1)/pages.length*100)+'%';
    back.toggleAttribute('data-results-back',p.t==='result');back.textContent=p.t==='result'?'‹ Назад':'‹';
    back.setAttribute('aria-label',p.t==='result'?'Назад к последнему заданию':'Назад');
    let html='', stage='', index='';
    n.textContent='Дальше →';n.disabled=!isDone();
    if(p.t==='word'){
      stage='Слова';index=(i+1)+' / '+count;
      html=label('Новые слова','Послушай и запомни')+
       '<div class="panel center seq-word">'+'<div class="seq-word-top"><div class="seq-word-copy"><div class="cn" lang="zh-Hans">'+esc(w.zh)+'</div><div class="py">'+esc(w.py)+'</div>'+tones(w.tones)+'</div><img width="240" height="240" class="seq-word-art" alt="" src="./assets/hsk2-go-word-panda/l'+id+'-'+(p.i+1)+'.webp"></div><div class="ru">'+esc(w.ru)+'</div><div class="actions" style="margin-top:12px">'+audio(w.zh,'Послушать слово','word')+'</div></div>'+example(w.example)+status();
    }else if(p.t==='rule'){
      stage='Грамматика';index='1 / 3';n.textContent='Потренируемся →';n.disabled=false;
      html=label('Грамматика',grammar.title)+'<div class="rule center">'+esc(grammar.formula)+'</div><p class="muted">'+esc(grammar.explain)+'</p>'+example([grammar.tokens.join(''),'',grammar.ru])+status();
    }else if(p.t==='build'){
      stage='Грамматика';index='2 / 3';
      html=label('Собери фразу',grammar.ru)+'<div class="panel"><div id="answer" class="answer" lang="zh-Hans"></div><div class="actions" style="margin:12px 0">'+tokenPositions.map(j=>'<button type="button" class="token" data-token="'+j+'" lang="zh-Hans">'+esc(grammar.tokens[j])+'</button>').join('')+'</div><div class="actions"><button type="button" class="soft" id="undo">Отменить</button><button type="button" class="soft" id="clear">Очистить</button></div><button type="button" class="primary" id="checkbuild" style="margin-top:10px;font-size:16px">Проверить</button></div>'+status();
    }else if(p.t==='grammarChoice'){
      stage='Грамматика';index='3 / 3';html=label('Выбери предложение',grammar.ru)+options(grammar.answers,grammar.correct)+status();
    }else if(p.t==='listen'){
      const item=cfg.listening[i];stage='Аудирование';index=(i+1)+' / '+cfg.listening.length;
      html=label('Аудирование',item.title)+'<div class="panel center"><p class="muted">Послушай запись, затем выбери ответ.</p><div class="actions" style="margin-top:12px">'+audio(item.zh,'Прослушать','listen')+'</div></div>'+pick(item.ru,item.other)+status();
    }else if(p.t==='speak'){
      stage='Произношение';index=(i+1)+' / '+count;
      html=label('Произнеси слово','Повтори за образцом')+'<div class="panel center"><div class="cn" lang="zh-Hans">'+esc(w.zh)+'</div><div class="py">'+esc(w.py)+'</div>'+tones(w.tones)+'<div class="ru">'+esc(w.ru)+'</div><div class="actions" style="margin-top:12px">'+audio(w.zh)+'</div></div><button type="button" class="mic" id="mic" aria-label="Произнести слово"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8"/></svg></button><p class="center muted">Нажми и произнеси</p><button type="button" class="soft" id="self">Я произнёс самостоятельно</button>'+status()+'<p class="muted">Распознавание проверяет слово, не точность тонов. Самопроверка без оценки.</p>';
    }else if(p.t==='fill'){
      stage='Практика';index=(i===0?1:2)+' / 5';
      const distractors=cfg.words.filter(item=>item.zh!==w.zh).map(item=>item.zh).slice(0,2);
      html=label('Заполни пропуск',w.hint)+'<div class="panel center"><div class="phrase" lang="zh-Hans">'+esc(w.fill)+'</div></div>'+pick(w.zh,distractors)+status();
    }else if(p.t==='dialogue'){
      stage='Практика · диалог';index=(i+3)+' / 5';
      const d=cfg.dialogue[i];
      html=label('Диалог','Ответь на вопрос')+example(d.prompt)+'<div class="choices">'+d.answers.map((row,j)=>'<button type="button" class="choice" data-dialog="'+j+'"><b lang="zh-Hans">'+esc(row[0])+'</b><br><small>'+esc(row[1])+'</small></button>').join('')+'</div>'+status();
    }else if(p.t==='call'){
      stage='Panda AI';n.disabled=false;
      html='<iframe class="about-call-frame" title="Разговор с Panda AI" allow="microphone; autoplay" src="'+esc(callUrl())+'"></iframe><div class="about-call-loading"><p role="status">Загружаем экран Panda AI…</p><button type="button" class="soft" id="skip-call-load">Пропустить и продолжить</button></div>';
    }else if(p.t==='result'){
      stage='Результаты';
      const required=pages.map((x,j)=>({x,j})).filter(({x})=>!['cover','call','result'].includes(x.t)), done=required.filter(({j})=>Boolean(state.done[j])).length;
      if(done===required.length)saveCompletion();
      const stats=[['Обязательные задания',done+'/'+required.length],['Произношение: распознано',Object.values(state.spoken).filter(x=>x==='asr').length+'/'+count],['Самопроверка',Object.values(state.spoken).filter(x=>x==='self').length+'/'+count],['Неверные попытки',state.mistakes]];
      html=label('Результаты',done===required.length?'Урок пройден!':'Твой прогресс')+'<img class="art" src="'+lessonArt+'" alt=""><div class="panel">'+stats.map(([k,v])=>'<div class="result"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join('')+'</div><div class="actions more"><button type="button" class="soft" id="restart">Повторить урок</button><a class="link" href="./'+esc(cfg.legacy)+'?practice=extra&amp;step=3">Дополнительная практика</a></div>';
      n.textContent='К списку уроков →';n.disabled=false;
    }
    m.innerHTML=html;if(tonePilot&&p.t==='speak'){const row=m.querySelector('.tones');if(row){row.id='word-tone-graph';}const micNote=m.querySelector('.mic + p');if(micNote)micNote.textContent='Нажми и произнеси';const note=m.querySelector(':scope > p.muted:last-child');if(note)note.textContent='График для сравнения, без оценки тонов.'}$('#phase').textContent=stage;$('#count').textContent=index;
    if(p.t==='listen'&&!isDone())m.querySelectorAll('[data-choice]').forEach(b=>b.disabled=true);
    if(isDone()&&p.t!=='result')feedback('Задание уже выполнено. Можно повторить.','good')
  }
  function play(text,req=''){
    let clip=clipFor(text);
    if(!clip)return;
    if(typeof clip==='string')clip={src:clip};
    if(!clip.src)return;
    stopMedia();
    const current=generation, a=new Audio(clip.src);media=a;a.preload='auto';
    let settled=false, seeking=Number.isFinite(clip.start);
    a.muted=seeking;
    const finish=(success)=>{
      if(settled||current!==generation)return;
      settled=true;media=null;a.pause();
      if(sliceTimer){clearInterval(sliceTimer);sliceTimer=0}
      if(!success){feedback('Запись не загрузилась. Нажми «Послушать» ещё раз.','bad');return;}
      if(req==='word'){if(!state.heard.includes(text))state.heard.push(text);mark('audio')}
      if(req==='listen'){listenReady=true;m.querySelectorAll('[data-choice]').forEach(b=>b.disabled=false)}
      feedback('Запись прослушана.','good');
    };
    if(seeking){
      a.addEventListener('loadedmetadata',()=>{
        if(current!==generation)return;
        if(!Number.isFinite(a.duration)||clip.start>=a.duration){finish(false);return;}
        try{a.currentTime=clip.start}catch{finish(false)}
      },{once:true});
      a.addEventListener('seeked',()=>{if(current===generation){seeking=false;a.muted=false}},{once:true});
    }
    if(Number.isFinite(clip.end)){
      const stopAtEnd=()=>{if(!seeking&&a.currentTime>=clip.end)finish(true)};
      a.addEventListener('timeupdate',stopAtEnd);sliceTimer=setInterval(stopAtEnd,25)
    }
    a.addEventListener('ended',()=>finish(!seeking),{once:true});a.addEventListener('error',()=>finish(false),{once:true});
    feedback('Воспроизводится запись…');
    a.play().catch(()=>finish(false));
  }
  function showBuild(){
    $('#answer').textContent=tokens.map(j=>grammar.tokens[j]).join('');
    m.querySelectorAll('[data-token]').forEach(b=>b.disabled=tokens.includes(Number(b.dataset.token)));
  }
  async function speakPilot(p){
    if(toneLoading)return;
    if(toneSession&&!toneSession.isFinished()){toneSession.stop();return;}
    stopMedia();const ticket=generation;toneLoading=true;feedback('Подключаю микрофон…');
    try{const {beginWordTone}=await import('./panda-go-hsk2-word-tone-pilot-v1.mjs?v=1');if(ticket!==generation)return;
      const previous=$('#word-tone-graph');if(previous)previous.outerHTML=tones(cfg.words[p.i].tones).replace('<div class="tones"','<div id="word-tone-graph" class="tones"');const root=$('#word-tone-graph');
      toneSession=beginWordTone({word:cfg.words[p.i].zh,root,onStatus:feedback,isCurrent:()=>ticket===generation,onRecognized:()=>{state.spoken[p.i]='asr';mark('asr')}});
    }catch{if(ticket===generation)feedback('Анализ недоступен. Можно выполнить самостоятельно.','bad');}finally{if(ticket===generation)toneLoading=false;}
  }
  function speak(p){
    if(tonePilot){speakPilot(p);return;}
    const R=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!R){feedback('Распознавание недоступно. Используй самопроверку.','bad');return}
    stopMedia();const ticket=generation;
    try{
      const r=new R();recognizer=r;r.lang='zh-CN';r.interimResults=false;r.maxAlternatives=4;
      r.onresult=e=>{
        if(ticket!==generation)return;
        const values=Array.from(e.results[0]).map(a=>a.transcript);
        if(values.some(v=>norm(v)===norm(cfg.words[p.i].zh))){state.spoken[p.i]='asr';mark('asr');feedback('Слово распознано. Тоны не оценивались.','good')}
        else feedback('Распознано: '+(values[0]||'')+'. Повтори слово.','bad')
      };
      r.onerror=()=>{if(ticket===generation)feedback('Не удалось распознать. Повтори или выбери самопроверку.','bad')};
      r.start();feedback('Говори…')
    }catch{feedback('Микрофон недоступен. Можно использовать самопроверку.','bad')}
  }
  m.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const p=pages[state.index];
    if(b.dataset.play){play(b.dataset.play,b.dataset.require);return}
    if('choice' in b.dataset){
      if(p.t==='listen'&&!listenReady&&!isDone())return;
      const ok=b.dataset.correct==='true';b.classList.add(ok?'correct':'wrong');
      if(ok){mark();feedback('正确！ Верно.','good')}
      else {state.mistakes++;persist();feedback('Пока неверно. Попробуй ещё раз.','bad')}
      return;
    }
    if('dialog' in b.dataset){
      const row=cfg.dialogue[p.i].answers[Number(b.dataset.dialog)];if(!row)return;
      m.querySelectorAll('[data-dialog]').forEach(x=>x.classList.remove('correct'));b.classList.add('correct');mark('dialogue');
      if(clipFor(row[0]))play(row[0]);else feedback('Ответ подходит.','good');
      return;
    }
    if('token' in b.dataset){tokens.push(Number(b.dataset.token));showBuild();return}
    if(b.id==='undo'){tokens.pop();showBuild();return}
    if(b.id==='clear'){tokens=[];showBuild();return}
    if(b.id==='checkbuild'){
      const expected=grammar.tokens.join('');
      if(tokens.map(i=>grammar.tokens[i]).join('')===expected){mark();feedback('Верно: '+expected,'good')}
      else{state.mistakes++;persist();feedback(grammar.explain,'bad')}
      return;
    }
    if(b.id==='self'){if(tonePilot)stopMedia();state.spoken[p.i]='self';mark('self');feedback('Отмечено самостоятельно, без оценки тонов.','good');return}
    if(b.id==='mic'){speak(p);return}
    if(b.id==='restart'){go(0);return}
    if(b.id==='skip-call-load'){mark('viewed');go(state.index+1)}
  });
  window.addEventListener('message',e=>{
    const f=m.querySelector('.about-call-frame');
    if(!f||e.origin!==location.origin||e.source!==f.contentWindow||e.data?.type!=='panda-go-lesson-call')return;
    if(e.data.action==='ready'){m.querySelector('.about-call-loading').hidden=true;return}
    if(e.data.action==='back')go(state.index-1);
    else if(e.data.action==='skip'||e.data.action==='hangup'){mark('viewed');go(state.index+1)}
  });
  back.onclick=()=>{if(state.index===0){location.assign(course);return}let j=state.index-1;if(pages[state.index].t==='result')while(j>0&&pages[j].t==='call')j--;go(j)};
  n.onclick=()=>{const p=pages[state.index];if(p.t==='result'){location.assign(course);return}if(!n.disabled){if(p.t==='rule')mark('viewed');go(state.index+1)}};
  addEventListener('pagehide',stopMedia);
  render()
})();
