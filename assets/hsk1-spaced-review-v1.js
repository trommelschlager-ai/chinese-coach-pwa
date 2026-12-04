/* Local spaced retrieval for HSK1. No network, notifications or tone scoring. */
(function(){
'use strict';
const DAY=86400000, RETRY=600000, KEY='pg-hsk1-spaced-review-v1';
const intervals=[1,3,7,14,30];
const validResult=x=>['hanzi','pinyin','revealed','retry'].includes(x);
function normalize(raw){
 const cards=Object.create(null);
 if(raw&&typeof raw==='object'&&raw.cards&&typeof raw.cards==='object'){
  for(const [id,c] of Object.entries(raw.cards)){
   if(!/^[\u3400-\u9fff]{1,40}$/u.test(id)||!c||typeof c!=='object')continue;
   if(!Number.isFinite(c.due)||c.due<0||!Number.isInteger(c.level)||c.level<0||c.level>intervals.length)continue;
   cards[id]={due:c.due,level:c.level};
  }
 }
 return {cards};
}
function catalog(bank,completed){
 const entries=new Map();
 for(let lesson=1;lesson<=Math.min(7,Math.max(0,Number(completed)||0));lesson++){
  for(const q of bank[lesson]||[]){
   const id=q.zh[0];
   if(!entries.has(id))entries.set(id,{...q,id,lesson});
  }
 }
 return [...entries.values()];
}
function seed(state,entries,now){
 for(const q of entries)if(!Object.hasOwn(state.cards,q.id))state.cards[q.id]={due:now,level:0};
 return state;
}
function schedule(state,id,result,now){
 if(!validResult(result)||!Number.isFinite(now)||!Object.hasOwn(state.cards,id))return false;
 const card=state.cards[id];
 if(result==='retry'||result==='revealed'){
  // A forgotten answer shortens the interval, but cannot delay an already due retry.
  card.level=0;card.due=Math.min(card.due>now?card.due:Infinity,now+RETRY);
  return true;
 }
 if(card.due>now)return false;
 const slot=Math.min(card.level,intervals.length-1);
 card.due=now+intervals[slot]*DAY;
 card.level=Math.min(card.level+1,intervals.length);
 return true;
}
function dueEntries(state,entries,now){
 return entries.filter(q=>state.cards[q.id]?.due<=now).sort((a,b)=>state.cards[a.id].due-state.cards[b.id].due||a.lesson-b.lesson);
}
const api={KEY,DAY,RETRY,normalize,catalog,seed,schedule,dueEntries};
if(typeof module==='object'&&module.exports)module.exports=api;
if(typeof window==='undefined')return;
function load(){try{return normalize(JSON.parse(localStorage.getItem(KEY)||'null'))}catch{return normalize(null)}}
function save(state){try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch{return false}}
function completed(){try{return Math.max(0,Math.min(7,Number(localStorage.getItem('pg-hsk1-path-v371'))||0))}catch{return 0}}
function getBank(){const base=window.PandaHSK1Recall?.BANK||{};return window.PandaHSK1ReviewVocabulary?.expand(base)||base}
function read(now=Date.now()){
 const entries=catalog(getBank(),completed()),state=seed(load(),entries,now);
 return {entries,state,due:dueEntries(state,entries,now)};
}
function track(id,result,now=Date.now()){
 const {state}=read(now);
 const changed=schedule(state,id,result,now);
 return changed?save(state):false;
}
window.PandaHSK1Spaced=Object.freeze({...api,read,track});
})();