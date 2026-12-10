// Private phrase-only review queue. Never a source of approved conversational answers.
export const QUEUE_KEY='panda-brain-v3-pending-phrases';
const MAX=200;
const text=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[<>]|https?:\/\//i.test(v);
const han=/\p{Script=Han}/u,ru=/[А-Яа-яЁё]/u;
const key=s=>s.normalize('NFC').trim().replace(/[。！？!?]+$/u,'');
function candidate(value){
 const l=value?.learner;
 if(value?.reviewStatus!=='pending'||!text(l?.hanzi,200)||!han.test(l.hanzi)||!text(l.pinyin,500)||han.test(l.pinyin)||!text(l.ru,500)||!ru.test(l.ru))return null;
 if(typeof value.construction!=='string'||value.construction.length>120||/[<>]/.test(value.construction))return null;
 return {learner:{hanzi:l.hanzi,pinyin:l.pinyin,ru:l.ru},construction:value.construction,reviewStatus:'pending'};
}
// Separate private storage: browser-local, no shared catalog writes or network access.
// Host must expose list/clear, warn about shared devices and obtain saving consent.
export function createPendingPhraseQueue({storage,ownerId,hasConsent=()=>false}={}){
 if(!storage?.getItem||!storage?.setItem||!storage?.removeItem||!/^[a-zA-Z0-9_-]{4,100}$/.test(ownerId??''))throw Error('Local owner/storage required');
 const name=QUEUE_KEY+':'+ownerId;
 function list(){
  const raw=storage.getItem(name);
  if(raw===null)return [];
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length>MAX||rows.some(x=>!candidate(x)))throw Error('Invalid private queue');
  return rows.map(candidate);
 }
 function stage(value,{signal}={}){
  if(signal?.aborted||hasConsent()!==true)return {status:'disabled'};
  const c=candidate(value);if(!c)return {status:'invalid'};
  const rows=list();
  if(rows.some(x=>key(x.learner.hanzi)===key(c.learner.hanzi)))return {status:'duplicate'};
  if(rows.length>=MAX)return {status:'full'};
  if(signal?.aborted||hasConsent()!==true)return {status:'disabled'};
  storage.setItem(name,JSON.stringify([...rows,c]));
  return {status:'pending'};
 }
 return Object.freeze({list,stage,clear:()=>storage.removeItem(name)});
}

// Existing source-reviewed Panda Memory examples: learner-side translations
// supplied here because the old catalog only contains reply-side translations.
// Exact sentence + topic + level, no dialogue history: never cache context blindly.
const learnerLines=Object.freeze({
 'movie-comedy':{hanzi:'我想看喜剧片。',pinyin:'Wǒ xiǎng kàn xǐjùpiàn.',ru:'Я хочу посмотреть комедию.'},
 'movie-why':{hanzi:'你为什么喜欢喜剧片？',pinyin:'Nǐ wèishénme xǐhuan xǐjùpiàn?',ru:'Почему ты любишь комедии?'},
 'day-rest':{hanzi:'今天我休息。',pinyin:'Jīntiān wǒ xiūxi.',ru:'Сегодня я отдыхаю.'}
});
export function createReviewedLookup({catalog,topic}={}){
 return async(input,{signal}={})=>{
  if(signal?.aborted||input?.history?.length!==0||input.level!==2||!Array.isArray(catalog))return null;
  const entry=catalog.find(x=>x.topic===topic&&x.level==='HSK2'&&x.trigger===input.text.trim()&&learnerLines[x.id]?.hanzi===x.trigger);
  if(!entry||entry.voiceId!=='voice-093'||!entry.reviewRef?.startsWith('reviewed:'))return null;
  return {reviewed:true,answer:{status:'correct',learner:{...learnerLines[entry.id]},reply:{hanzi:entry.answer,pinyin:entry.pinyin,ru:entry.ru},construction:'',explanationRu:'',corrected:null,example:null}};
 };
}
