/* Optional active recall for Panda Go HSK1. Separate from lesson completion and tone assessment. */
(function(){
'use strict';
const BANK={
 1:[
  {prompt:'Поздоровайся по-китайски.',zh:['你好'],py:['nǐ hǎo']},
  {prompt:'Скажи: «Я студент».',zh:['我是学生'],py:['wǒ shì xuésheng']}
 ],
 2:[
  {prompt:'Повтори урок 1: «Я студент».',zh:['我是学生'],py:['wǒ shì xuésheng']},
  {prompt:'Спроси: «Ты учитель?»',zh:['你是老师吗'],py:['nǐ shì lǎoshī ma']}
 ],
 3:[
  {prompt:'Повтори урок 2: «Я учитель».',zh:['我是老师'],py:['wǒ shì lǎoshī']},
  {prompt:'Назови число 23 по-китайски.',zh:['二十三'],py:['èrshísān']}
 ],
 4:[
  {prompt:'Повтори урок 3: назови число 23.',zh:['二十三'],py:['èrshísān']},
  {prompt:'Скажи: «Сегодня пятница».',zh:['今天星期五','今天是星期五'],py:['jīntiān xīngqīwǔ','jīntiān shì xīngqīwǔ']}
 ],
 5:[
  {prompt:'Повтори урок 4: «Какой сегодня день недели?»',zh:['今天星期几','今天是星期几'],py:['jīntiān xīngqī jǐ','jīntiān shì xīngqī jǐ']},
  {prompt:'Назови дату: 12 ноября.',zh:['十一月十二号','十一月十二日'],py:["shíyī yuè shí'èr hào","shíyī yuè shí'èr rì"]}
 ],
 6:[
  {prompt:'Повтори урок 5: назови дату 12 ноября.',zh:['十一月十二号','十一月十二日'],py:["shíyī yuè shí'èr hào","shíyī yuè shí'èr rì"]},
  {prompt:'Скажи: «У меня есть младшая сестра».',zh:['我有一个妹妹','我有妹妹'],py:['wǒ yǒu yí ge mèimei','wǒ yǒu yī ge mèimei','wǒ yǒu mèimei']}
 ],
 7:[
  {prompt:'Повтори урок 6: «У меня есть младшая сестра».',zh:['我有一个妹妹','我有妹妹'],py:['wǒ yǒu yí ge mèimei','wǒ yǒu yī ge mèimei','wǒ yǒu mèimei']},
  {prompt:'Скажи: «Сегодня холодно».',zh:['今天很冷','今天冷'],py:['jīntiān hěn lěng','jīntiān lěng']}
 ]
};
const cleanZh=s=>String(s??'').normalize('NFKC').replace(/[\s。！？、，,.!?]/gu,'');
const cleanPy=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[\s'’ʼ\-。！？、，,.!?]/gu,'');
function assess(question,answer){
 const raw=String(answer??'').trim();
 if(!raw)return 'empty';
 if(question.zh.some(s=>cleanZh(s)===cleanZh(raw)))return 'hanzi';
 if(!question.hanziOnly&&question.py.some(s=>cleanPy(s)===cleanPy(raw)))return 'pinyin';
 return 'retry';
}
function restore(raw,count){
 const list=Array.isArray(raw?.results)?raw.results:[];
 const results=[];
 for(let i=0;i<Math.min(count,list.length);i++){
  if(!['hanzi','pinyin','revealed'].includes(list[i]))break;
  results.push(list[i]);
 }
 return {results};
}
function record(state,result,count){
 if(state.results.length>=count||!['hanzi','pinyin','revealed'].includes(result))return false;
 state.results.push(result);return true;
}
if(typeof module==='object'&&module.exports)module.exports={BANK,assess,restore,record};
if(typeof window!=='undefined')window.PandaHSK1Recall=Object.freeze({BANK,assess});
if(typeof document==='undefined')return;
const lesson=Number(document.body?.dataset.pgHsk1);
const questions=BANK[lesson];
if(!questions||new URLSearchParams(location.search).has('preview'))return;
const stage=document.getElementById('pg-content')||document.getElementById('pg5-stage')||document.getElementById('pg3-stage')||document.getElementById('pg4-stage');
const root=stage||document.querySelector('main')||document.body;
const key='pg-hsk1-active-recall-v1-'+lesson;
let state=restore(null,questions.length);
try{state=restore(JSON.parse(localStorage.getItem(key)||'null'),questions.length)}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{}};
const make=(tag,label)=>{const el=document.createElement(tag);if(label!==undefined)el.textContent=label;return el};
const style=make('style');
style.textContent='.pg-recall-v1{margin:.5rem 0;font:inherit;color:inherit}.pg-recall-v1 summary{cursor:pointer;font-weight:650;padding:.55rem .25rem}.pg-recall-v1 .pg-recall-content{padding:.35rem;display:grid;gap:.45rem}.pg-recall-v1 p{margin:0;font:inherit;line-height:1.35}.pg-recall-v1 input{box-sizing:border-box;width:100%;font:inherit;padding:.55rem;border:1px solid #9a84b5;border-radius:.65rem;background:transparent;color:inherit}.pg-recall-v1 button{font:inherit;min-height:44px;padding:.4rem .7rem;border:1px solid #9a84b5;border-radius:.65rem;background:transparent;color:inherit;cursor:pointer}.pg-recall-v1 button:focus-visible,.pg-recall-v1 input:focus-visible{outline:2px solid #9674db;outline-offset:2px}.pg-recall-v1 .pg-recall-buttons{display:flex;flex-wrap:wrap;gap:.4rem}.pg-recall-v1 [role=status]{font-size:.9em}';
document.head.append(style);
function draw(details){
 const content=details.querySelector('.pg-recall-content');
 content.replaceChildren();
 const index=state.results.length;
 if(index>=questions.length){
  const matched=state.results.filter(x=>x!=='revealed').length;
  content.append(make('p','Самостоятельно проверено: '+matched+' из '+questions.length+'. С подсказкой: '+(questions.length-matched)+'.'));
  content.append(make('p','Это дополнительная тренировка, не оценка произношения и не баллы урока.'));
  const reset=make('button','Повторить тренировку');reset.type='button';
  reset.addEventListener('click',()=>{state=restore(null,questions.length);save();draw(details)});
  content.append(reset);return;
 }
 const q=questions[index];
 content.append(make('p','Задание '+(index+1)+' из '+questions.length));
 content.append(make('p',q.prompt));
 const label=make('label','Ответ иероглифами или пиньинем');
 const input=make('input');input.type='text';input.autocomplete='off';input.autocapitalize='off';input.spellcheck=false;input.maxLength=120;input.placeholder='Введи ответ';
 label.append(input);content.append(label);
 const buttons=make('div');buttons.className='pg-recall-buttons';
 const check=make('button','Проверить'),show=make('button','Показать образец');check.type=show.type='button';
 buttons.append(check,show);content.append(buttons);
 const feedback=make('p');feedback.setAttribute('role','status');content.append(feedback);
 let resolved=false;
 function finish(result){
  if(resolved)return;resolved=true;record(state,result,questions.length);save();
  window.PandaHSK1Spaced?.track(q.zh[0],result);
  input.disabled=true;check.disabled=show.disabled=true;
  const message=result==='hanzi'?'Верно: письменная фраза совпала.':result==='pinyin'?'Слова совпали. Тоны не оценивались.':'Образец открыт: ответ не засчитан как самостоятельный.';
  feedback.textContent=message+' '+q.zh[0]+' · '+q.py[0];
  const next=make('button',index+1===questions.length?'К результату':'Следующее задание');next.type='button';
  next.addEventListener('click',()=>draw(details));content.append(next);
 }
 function verify(){
  const result=assess(q,input.value);
  if(result==='empty'){feedback.textContent='Сначала введи ответ или открой образец.';return;}
  if(result==='retry'){window.PandaHSK1Spaced?.track(q.zh[0],'retry');feedback.textContent='Ответ не совпал с изученными вариантами. Попробуй ещё раз или сравни с образцом.';return;}
  finish(result);
 }
 check.addEventListener('click',verify);
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();verify()}});
 show.addEventListener('click',()=>finish('revealed'));
}
function mount(){
 const actions=root.querySelector('.pg-lesson-complete-actions');
 if(!actions||root.querySelector('.pg-recall-v1'))return;
 const details=make('details');details.className='pg-recall-v1';
 const summary=make('summary','🧠 Вспомни без подсказок · 2 задания');
 const content=make('div');content.className='pg-recall-content';
 details.append(summary,content);actions.before(details);draw(details);
}
mount();
new MutationObserver(mount).observe(root,{childList:true,subtree:true});
})();
