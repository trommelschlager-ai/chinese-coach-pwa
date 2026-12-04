// Uses the existing locally bundled Hanzi Writer; no external runtime requests.
export function mountWriting(host,{entries,onComplete,onBack,showPy=true,initialIndex=0}){
 let index=initialIndex,writer=null,epoch=0,attempt=0,memory=false,disposed=false;
 const node=(tag,text='',cls='')=>{let e=document.createElement(tag);e.textContent=text;e.className=cls;return e};
 const btn=(text,action,cls='')=>{let e=node('button',text,cls);e.type='button';e.onclick=action;return e};
 const grid=(...children)=>{let e=node('div','','actions');e.append(...children);return e};
 function cancel(){epoch++;attempt++;if(writer){try{writer.cancelQuiz();writer.pauseAnimation?.()}catch{}writer=null}}
 function render(){
  cancel();if(disposed)return;const token=epoch,[hz,py,count]=entries[index];
  const meanings={'忙':'занят','累':'устал','近':'близкий'};
  host.replaceChildren();
  const heading=node('div','','cardline');heading.append(node('div',hz,'zh'));if(showPy)heading.append(node('div',py,'py'));heading.append(node('p',meanings[hz]+' · '+count+' черт · '+(index+1)+'/'+entries.length,'sub'));
  const paper=node('div','','hanzi-paper');paper.setAttribute('aria-label','Поле для написания '+hz);
  const status=node('p','Загрузка черт…','result');status.setAttribute('role','status');
  let ready=false;const valid=()=>!disposed&&token===epoch&&paper.isConnected&&writer;
  function start(byMemory){
   if(!ready||!valid())return;memory=byMemory;const seq=++attempt;writer.cancelQuiz();
   const w=writer;status.className='result';status.textContent=memory?'Напиши по памяти.':'Повтори черты по образцу.';
   Promise.resolve(w.hideCharacter({duration:0})).then(()=>memory?w.hideOutline({duration:0}):w.showOutline({duration:0})).then(()=>{
    if(!valid()||seq!==attempt)return;
    w.quiz({showHintAfterMisses:3,onMistake:()=>{if(valid()&&seq===attempt)status.textContent='Проверь порядок и направление черты. Попробуй снова.'},onCorrectStroke:d=>{if(valid()&&seq===attempt)status.textContent='Верно. Осталось черт: '+d.strokesRemaining},onComplete:d=>{if(!valid()||seq!==attempt)return;onComplete(hz);status.className='result good';status.textContent='Готово! Ошибок за попытку: '+d.totalMistakes}});
   }).catch(()=>{if(valid()&&seq===attempt)status.textContent='Не удалось начать письмо. Попробуй ещё раз.'});
  }
  const animate=btn('Порядок черт',()=>{if(!ready||!valid())return;attempt++;writer.cancelQuiz();writer.hideOutline({duration:0});status.textContent='Смотри на порядок черт.';writer.animateCharacter()});
  const trace=btn('По образцу',()=>start(false),'primary'),recall=btn('По памяти',()=>start(true)),retry=btn('Заново',()=>start(memory));
  const controls=[animate,trace,recall,retry];controls.forEach(e=>e.disabled=true);
  host.append(heading,paper,status,grid(...controls),grid(btn('← Иероглиф',()=>{index=(index+entries.length-1)%entries.length;memory=false;render()}),btn('Иероглиф →',()=>{index=(index+1)%entries.length;memory=false;render()})),btn('Вернуться к словам',onBack));
  if(!window.HanziWriter){status.textContent='Модуль письма не загрузился.';return}
  try{
   const size=Math.floor(paper.clientWidth);
   writer=window.HanziWriter.create(paper,hz,{width:size,height:size,padding:8,showCharacter:false,showOutline:false,strokeColor:'#60402b',drawingColor:'#855b25',outlineColor:'#d5b895',highlightColor:'#b68b5c',acceptBackwardsStrokes:false,charDataLoader:(char,ok,fail)=>fetch('./assets/hanzi-data/'+encodeURIComponent(char)+'.json').then(r=>{if(!r.ok)throw Error('load');return r.json()}).then(ok).catch(fail),onLoadCharDataSuccess:()=>{if(disposed||token!==epoch)return;ready=true;controls.forEach(e=>e.disabled=false);status.textContent='Выбери порядок черт или начни писать.'},onLoadCharDataError:()=>{if(!disposed&&token===epoch)status.textContent='Данные черт не загрузились. Вернись к словам и повтори попытку.'}});
  }catch{status.textContent='Не удалось запустить тренажёр.'}
 }
 render();return ()=>{disposed=true;cancel()};
}
