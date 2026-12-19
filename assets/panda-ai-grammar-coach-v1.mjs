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
]);
const find=id=>grammarCoachingCards.find(x=>x.id===id);
function lookupKey(value){
 return String(value??'').toLowerCase().normalize('NFKD').replace(/[\p{P}\p{M}\p{Z}\s·]/gu,'').replace(/[1-5]/g,'');
}
function topicInPhrase(phrase){
 const s=String(phrase??'');
 return /又[^又，。！？]{1,12}又[^又，。！？]{1,12}/u.test(s)?find('both'):/总是/u.test(s)?find('always'):null;
}
export function grammarPilotRequest(input,context=''){
 const raw=String(input??'').trim(),key=lookupKey(raw);
 if(/^(?:разбери(?:эту|текущую)?фразу|объясни(?:эту|текущую)?фразу|разборфразы|解释这句话)$/iu.test(key))return topicInPhrase(context)||{id:'catalog'};
 if(/^(?:грамматика|грамматикаhsk|справочникпограмматике|语法)$/iu.test(key))return {id:'catalog'};
 if(/^(?:总是|zongshi)$/u.test(key))return find('always');
 if(/^(?:又又|youyou)$/u.test(key))return find('both');
 if(!/(?:^|\s)(?:что значит|что означает|объясни|разбери|как (?:употреблять|использовать|применять)|когда (?:употреблять|использовать))(?:\s|$)|^(?:请?解释|怎么用)|是什么意思[？?]?$/iu.test(raw))return null;
 if(/总是|zongshi/.test(key))return find('always');
 if(/又又|youyou/.test(key)||topicInPhrase(raw)?.id==='both')return find('both');
 return null;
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
  const css=make('style',`#panda-go-grammar-coach{box-sizing:border-box;width:min(94vw,480px);max-height:84dvh;margin:auto;padding:18px;border:1px solid #cfa65f;border-radius:22px;background:#101c2b;color:#f7ecd3;overflow:auto;font:15px/1.45 system-ui;overscroll-behavior:contain;z-index:2147483646}#panda-go-grammar-coach::backdrop{background:#050910cc}#panda-go-grammar-coach h2,#panda-go-grammar-coach p{margin:0 0 9px}#panda-go-grammar-coach header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:9px}#panda-go-grammar-coach button{min-height:42px;border:1px solid #8a724b;border-radius:12px;padding:6px 12px;background:#1c3047;color:#fff3d7;font:inherit;cursor:pointer}#panda-go-grammar-coach button:focus-visible{outline:2px solid #ffd888;outline-offset:2px}#panda-go-grammar-coach .pga-row{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}#panda-go-grammar-coach article,#panda-go-grammar-coach details{padding:9px 10px;border-radius:12px;background:#18283a;margin:6px 0}#panda-go-grammar-coach p:last-child{margin-bottom:0}#panda-go-grammar-coach [lang="zh-CN"]{font-size:1.13em;font-weight:650}#panda-go-grammar-coach .pga-tone,#panda-go-grammar-coach summary{color:#ffdc9a}#panda-go-grammar-coach audio{width:100%;height:35px}`);
  doc.head.append(css);doc.body.append(modal);
 }
 const prev=trigger||doc.activeElement;
 const header=make('header'),title=make('h2','Грамматика с Пандой',{id:'panda-go-grammar-title'});
 const close=make('button','×',{type:'button','aria-label':'Вернуться к разговору','data-coach-close':''});
 const body=make('div'),bar=make('div','',{class:'pga-row'});
 const back=make('button','Вернуться к разговору',{type:'button'});
 header.append(title,close);modal.replaceChildren(header,bar,body,back);
 close.onclick=back.onclick=()=>modal.close();
 modal.onclose=()=>{body.querySelectorAll('audio').forEach(a=>a.pause());if(prev?.isConnected)prev.focus({preventScroll:true});};
 function example([zh,py,ru]){
  const a=make('article');a.append(make('p',zh,{lang:'zh-CN'}),make('p',py,{class:'pga-tone'}),make('p',ru));return a;
 }
 function showCard(card){
  body.replaceChildren(make('h3',card.title),make('p',card.rule),make('p',card.pattern,{class:'pga-tone'}),make('p',card.tip),...card.examples.map(example));
  const {practice}=card;
  body.append(make('p',practice.prompt));
  const choices=make('div','',{class:'pga-row'}),status=make('p','',{role:'status'});
  practice.choices.forEach((choice,index)=>{
   const b=make('button',choice,{type:'button','data-answer':String(index),lang:'zh-CN'});
   b.onclick=()=>{status.textContent=(index===practice.correct?'Верно. ':'Попробуй ещё раз. ')+practice.why;};
   choices.append(b);
  });
  body.append(choices,status);modal.scrollTop=0;
 }
 function showReference(){
  const w=doc.defaultView;
  const rows=pandaGrammarReference(w?.PANDA_HSK1_FOUNDATIONS,w?.PandaHSK2GrammarReview);
  body.replaceChildren(make('h3','Правила курса Panda Go'));
  if(!rows.length){body.append(make('p','Список курса не загрузился. Два разбора выше доступны.'));return;}
  for(const level of [1,2]){
   const group=make('details'),matches=rows.filter(r=>r.level===level);
   group.append(make('summary','HSK '+level+' · '+matches.length));
   for(const row of matches){
    const entry=make('details');entry.append(make('summary','Урок '+row.lesson+' · '+row.title),make('p',row.rule),example([row.zh,row.py,row.ru]));
    if(/^\.\/assets\/.+\.mp3$/i.test(row.audio||'')){
     const a=make('audio','',{src:row.audio,controls:'',preload:'none','aria-label':'Послушать пример: '+row.ru});
     a.addEventListener('play',()=>{for(const other of body.querySelectorAll('audio'))if(other!==a)other.pause();});entry.append(a);
    }
    group.append(entry);
   }
   body.append(group);
  }
  modal.scrollTop=0;
 }
 for(const card of grammarCoachingCards){
  const b=make('button',card.title,{type:'button'});b.onclick=()=>showCard(card);bar.append(b);
 }
 const all=make('button','Правила HSK 1–2',{type:'button'});all.onclick=showReference;bar.append(all);
 if(target.id==='catalog')showReference();else showCard(find(target.id)||grammarCoachingCards[0]);
 modal.showModal();
 return modal;
}
