/* Panda Go HSK2 "My Day": reviewed context-aware answers, not an LLM.
   Browser speech-to-text cannot measure Chinese tones. */
const norm=v=>String(v??'').normalize('NFC').replace(/[。？！，!?、,；;\s]/gu,'').trim();
const dot=v=>String(v).replace(/[。！？!?]+$/u,'')+'。';
const digits={零:0,〇:0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
function number(s){
 if(/^\d{1,2}$/.test(s))return Number(s);
 if(Object.hasOwn(digits,s))return digits[s];
 const m=/^([一二三四五六七八九]?)(十)([一二三四五六七八九]?)$/.exec(s);
 return m?(m[1]?digits[m[1]]:1)*10+(m[3]?digits[m[3]]:0):null;
}
function getTimes(s){
 const found=[];
 const p=/([零〇一二两三四五六七八九十\d]{1,3})点(半|一刻|三刻|[零〇一二两三四五六七八九十\d]{1,3}分?)?/gu;
 for(const m of s.matchAll(p)){
  const hour=number(m[1]),v=m[2],minute=!v?0:v==='半'?30:v==='一刻'?15:v==='三刻'?45:number(v.replace('分',''));
  if(hour===null||hour<0||hour>23||minute===null||minute<0||minute>59)return {invalid:true,matches:[]};
  found.push({text:m[0],index:m.index});
 }
 for(const m of s.matchAll(/([01]?\d|2[0-3])[:：]([0-5]\d)/gu)){
  if(m.index>0&&/[0-9]/.test(s[m.index-1]))continue;
  found.push({text:m[0],index:m.index});
 }
 found.sort((a,b)=>a.index-b.index);
 return {invalid:false,matches:found};
}
function question(s){
 if(!s.startsWith('你'))return null;
 if(/几点.*起床|什么时候.*起床|起床.*几点/.test(s))return 0;
 if(/起床以后做什么|早上做什么/.test(s))return 1;
 if(/(?:吃早饭|吃早餐).*吗|早上.*吃.*吗/.test(s))return 2;
 if(/几点.*上班|什么时候.*上班/.test(s))return 3;
 if(/几点.*睡觉|什么时候.*睡觉/.test(s))return 4;
 return -1;
}
const accept=(value,message='Поняла тебя. Китайские тоны по тексту не проверяются.')=>({kind:'accepted',value:dot(value),message});
const clarify=message=>({kind:'clarify',message});
const correct=(value,message)=>({kind:'correct',correction:dot(value),message});
const unknown=()=>({kind:'unconfirmed',message:'Я не могу уверенно подтвердить смысл. Попробуй уточнить, это не оценка произношения.'});
function timeAnswer(s,i){
 const t=getTimes(s);
 if(t.invalid)return clarify('Проверь часы: допустимо время от 0 до 23.');
 if(t.matches.length===2){
  const [first,last]=t.matches;
  const action=i===0?'起床':'睡觉';
  if(s==='不是'+first.text+'是'+last.text||s==='不是'+first.text+'是'+last.text+action)
   return timeAnswer(last.text,i);
  const routine=/^(?:我)?(?:平时|通常|一般|每天)/u.exec(s);
  if(routine&&s.startsWith(routine[0]+first.text+action+'今天')&&
     ['今天'+last.text+action,'今天'+last.text+'才'+action].includes(s.slice(s.indexOf('今天'))))
   return accept(s.replace('今天','，今天'));
 }
 if(t.matches.length>1)return clarify('Уточни одно обычное время: ты назвал больше одного.');
 const m=t.matches[0],action=i===0?'起床':'睡觉';
 if(!m){
  if(i===4&&/^(?:我)?(?:晚上)?(?:睡觉|睡了|睡)$/u.test(s))
   return clarify('Поняла: 睡觉 (shuìjiào) — «спать». А во сколько? Например: 我晚上十点睡觉。');
  if(i===0&&/^(?:我)?(?:每天)?(?:起床|起来)$/u.test(s))
   return clarify('Поняла: 起床 — «вставать». А во сколько? Например: 我每天七点起床。');
  return clarify(i===0?'你一般几点起床？ — Назови точное время подъёма.':'你晚上一般几点睡觉？ — Назови точное время сна.');
 }
 const before=s.slice(0,m.index),after=s.slice(m.index+m.text.length);
 // Detect verb-before-time only when the entire answer matches this simple pattern.
 // Keep the learner's actual time, qualifiers and approximation instead of inventing facts.
 const reversed=before.match(new RegExp('^(?:我)?((?:每天|平时|一般|通常|大概|差不多|早上|晚上|凌晨|上午|下午|今天|周末)*)'+action+'$','u'));
 if(reversed&&(!after||after==='左右'||after==='前后'))
  return correct('我'+reversed[1]+m.text+after+action,'Время ставится перед действием. Повтори исправленный вариант.');
 if(!after||after==='左右'||after==='前后'){
  if(!/^(?:我)?(?:(?:每天|平时|一般|通常|大概|差不多|早上|晚上|凌晨|上午|下午|有时候|今天|周末))*$/.test(before))return unknown();
  return accept(i===0?'我每天'+m.text+'起床':'我晚上'+m.text+'睡觉');
 }
 if(!s.endsWith(action)&&!s.endsWith(i===0?'起来':'睡'))return clarify(i===0?'你几点起床？ — Назови время подъёма.':'你几点睡觉？ — Назови время сна.');
 if(m.index>s.indexOf(i===0?'起':'睡'))
  return correct((i===0?'我每天':'我晚上')+m.text+action,'Сначала время, затем действие: 我八点起床 / 我十一点睡觉.');
 if(/不睡觉|没睡觉|不起床|没起床/.test(s))return clarify('Уточни, когда это обычно происходит.');
 if(s.length>65)return unknown();
 return accept(s);
}
const activities=['刷牙','洗脸','洗澡','喝水','喝茶','喝咖啡','吃早饭','吃早餐','做早饭','做早餐','做饭','吃饭','跑步','运动','锻炼','看手机','看书','学习中文','学中文','上厕所','穿衣服','收拾房间','去上班','去上学','工作','休息','遛狗'];
function afterWake(s){
 // A short, perfectly intelligible activity answer: 睡觉 — to sleep.
 // It is unusual after getting up, but not a recognition error. Do not
 // invent the exact duration or claim the learner pronounced tones correctly.
 if(/^(?:我)?(?:起床(?:以后|之后|后))?(?:又|再|继续|还)?(?:睡觉|睡了|睡一会儿|睡个回笼觉)$/u.test(s)||
    /^(?:我)?(?:再|又)?睡(?:个)?回笼觉$/u.test(s)){
  const answer=/^(?:我)?(?:睡觉|睡了)$/u.test(s)?'我起床以后睡觉':s;
  return accept(answer,'Поняла: 睡觉 (shuìjiào) — «спать». Если снова ложишься после подъёма, естественнее: 我起床以后又睡了。');
 }
 if(/不知道|忘了/.test(s))return clarify('你起床以后做什么？ — Назови хотя бы одно действие.');
 if(/下班以后|下班之后|睡觉以后/.test(s))return clarify('Это действие после работы или сна. Что ты делаешь сразу после утреннего подъёма?');
 if(/(?:起床|起来)(?:以后|之后|后)?$/.test(s))return clarify('А что ты делаешь после того, как встанешь?');
 const found=activities.filter(v=>s.includes(v));
 if(!found.length)return clarify('你起床以后做什么？ — Например: 喝水, 刷牙, 洗脸.');
 if(/喜欢|想要|应该|打算|计划/.test(s))return clarify('А что ты делаешь обычно, а не только планируешь?');
 if(s.length>85)return unknown();
 return accept(s,found.length>1?'Поняла несколько действий после подъёма.':'Поняла твоё действие после подъёма.');
}
function breakfast(s){
 if(s==='吃'||s==='吃了'||s==='吃过')return accept('我早上吃早饭');
 if(s==='不吃')return accept('我早上不吃早饭');
 if(s==='没吃')return accept('我今天没吃早饭');
 if(/^(?:我)?(?:今天|每天|早上|上午|平时|一般|通常|有时候|偶尔|经常|从来|从不|现在|很少|还)?(?:不|没|没有|还没|从来不|很少|不怎么)?吃(?:了|过)?(?:早饭|早餐)?$/.test(s)){
  if(!/(?:早饭|早餐)/.test(s)&&s.length>8)return clarify('Уточни, речь именно о завтраке?');
  return accept(s);
 }
 if(/(?:早饭|早餐)/.test(s)&&/吃/.test(s)&&s.length<70)return accept(s);
 return clarify('你早上吃早饭吗？ — Можно сказать 吃 / 不吃 / 我有时候吃早饭.');
}
function work(s){
 if(/^(?:我)?(?:今天|现在|目前|每天|平时|周末|一般|通常)?(?:不|没|没有|不用)(?:去)?(?:上班|工作)$/.test(s)||
    /^(?:我)?(?:现在|目前)?(?:没有工作|没工作|退休了|是学生|在家工作|在家上班|今天休息|今天放假|不用上班)$/.test(s))
  return accept(s,'Поняла: ты не ходишь на работу в указанное время.');
 const t=getTimes(s);
 if(t.invalid)return clarify('Назови правильный час от 0 до 23.');
 if(t.matches.length===2){
  const [first,last]=t.matches;
  if(['不是'+first.text+'是'+last.text,'不是'+first.text+'是'+last.text+'去上班'].includes(s))
   return work(last.text);
 }
 if(t.matches.length>1)return clarify('Уточни одно время работы.');
 const m=t.matches[0];
 if(!m)return clarify('你几点去上班？ — Если не работаешь, скажи 我不上班.');
 if(/^(?:我)?去[零〇一二两三四五六七八九十\d]+点/.test(s))
   return correct('我'+m.text+'去上班','Время в китайском ставится перед глаголом: 我八点去上班。');
 if(s===m.text||s==='我'+m.text)return accept('我'+m.text+'去上班');
 if(/^(?:我)?(?:每天|平时|一般|通常|早上|下午|晚上)?(?:大概|差不多)?/.test(s)&&
   /(?:去上班|上班|去上学|上学|开始工作|开始上班|工作)$/.test(s)&&s.indexOf(m.text)<s.lastIndexOf('上'))
  return accept(s);
 return clarify('你几点去上班？ — Скажи, например, 我九点去上班。');
}
export function understandDayAnswer(raw,index){
 const s=norm(raw);
 if(!Number.isInteger(index)||index<0||index>4)return unknown();
 if(!s)return clarify('Скажи или напиши ответ на китайском.');
 if(s.length>120)return unknown();
 if(/^(?:他|她|他们|她们|它|我哥哥|我弟弟|我姐姐|我妹妹|我爸爸|我妈妈|我朋友)/u.test(s))
  return clarify('Я спрашиваю именно о твоём дне. Ответь о себе: 我……');
 const q=question(s);
 if(q!==null)return q>=0?{kind:'user-question',questionIndex:q,message:'Панда ответит о своём дне и вернётся к твоему вопросу.'}:{kind:'other-question',message:'Сообщение получено, но этот тематический режим пока не умеет отвечать на произвольные вопросы. Попробуй вопрос о распорядке дня, например 你几点起床？'};
 if(/[?？]\s*$/.test(String(raw))||/^(?:什么|为什么|怎么|谁|哪里|哪儿|多少|几)/u.test(s))return {kind:'other-question',message:'Вопрос отправлен. В этом уроке я могу обсудить свой день, но пока не умею отвечать на любые темы.'};
 if(s.endsWith('吗')&&!s.startsWith('你'))return unknown();
 if(/想|打算|计划|应该|需要/u.test(s))return clarify('Ты рассказал о желании или плане. А что ты обычно делаешь на самом деле?');
 if(index===0||index===4)return timeAnswer(s,index);
 if(index===1)return afterWake(s);
 if(index===2)return breakfast(s);
 if(index===3)return work(s);
 return unknown();
}

// A valid short answer gets a model for repetition without entering the grammar error deck.
export function fullDayAnswer(raw,index){
 if (/[？?]/u.test(raw)) return null;
 const value=norm(raw);
 if(index===0||index===3||index===4){
  const t=getTimes(value), match=t.matches[0];
  const clock=match?.text;
  const suffix=value.slice(clock?.length||0);
  if(!t.invalid&&clock&&match.index===0&&t.matches.length===1&&
     ['', '左右', '前后'].includes(suffix)&&clock.includes('点')){
   return getDayCorrectionLine('我'+(index===4?'晚上':'')+clock+suffix+
    ({0:'起床',3:'去上班',4:'睡觉'})[index]);
  }
 }
 if(index===1&&activities.includes(value)){
  const known={
   刷牙:['shuāyá','чищу зубы'],洗脸:['xǐliǎn','умываюсь'],
   喝水:['hē shuǐ','пью воду'],喝咖啡:['hē kāfēi','пью кофе'],
   洗澡:['xǐzǎo','принимаю душ'],跑步:['pǎobù','бегаю'],
   吃早饭:['chī zǎofàn','завтракаю']
  };
  const words=Object.hasOwn(known,value)?known[value]:null;
  return ['我起床以后'+value+'。',words?'Wǒ qǐchuáng yǐhòu '+words[0]+'.':'',
   words?'После подъёма я '+words[1]+'.':'Полный ответ от твоего лица.'];
 }
 if(index===2){
  const meals={
   吃:['吃','chī','завтракаю'],不吃:['不吃','bù chī','не завтракаю'],
   吃了:['吃了','chī le','позавтракал(а)'],没吃:['没吃','méi chī','не завтракал(а)'],
   没有吃:['没吃','méi chī','не завтракал(а)']
  };
  const meal=Object.hasOwn(meals,value)?meals[value]:null;
  if(meal){
   const [verb,py,ru]=meal,happened=verb==='没吃'||verb==='吃了';
   return ['我'+(happened?'今天':'早上')+verb+'早饭。','Wǒ '+(happened?'jīntiān':'zǎoshang')+' '+py+' zǎofàn.','Я '+(happened?'сегодня ':'')+ru+'.'];
  }
 }
 if(index===3){
  const options={
   不上班:['我不上班。','Wǒ bù shàngbān.','Я не хожу на работу.'],
   没工作:['我没工作。','Wǒ méi gōngzuò.','У меня нет работы.'],
   不用上班:['我不用上班。','Wǒ bú yòng shàngbān.','Мне не нужно идти на работу.']
  };
  if(Object.hasOwn(options,value))return options[value];
 }
 return null;
}

/* Reviewed time-before-verb correction metadata. No acoustic assessment. */
const DAY_MODIFIERS={
 每天:['měitiān','каждый день'],平时:['píngshí','обычно'],一般:['yìbān','обычно'],
 通常:['tōngcháng','обычно'],大概:['dàgài','примерно'],差不多:['chàbuduō','примерно'],
 早上:['zǎoshang','утром'],晚上:['wǎnshang','вечером'],凌晨:['língchén','глубокой ночью'],
 上午:['shàngwǔ','в первой половине дня'],下午:['xiàwǔ','во второй половине дня'],
 今天:['jīntiān','сегодня'],周末:['zhōumò','на выходных']
};
const DAY_ACTIONS={起床:['qǐchuáng','встаю'],睡觉:['shuìjiào','ложусь спать'],去上班:['qù shàngbān','иду на работу']};
const NUM_PINYIN={零:'líng',〇:'líng',一:'yī',二:'èr',两:'liǎng',三:'sān',四:'sì',五:'wǔ',六:'liù',七:'qī',八:'bā',九:'jiǔ',十:'shí'};
function chineseNumberPinyin(n,hour=false){
 if(/^\d+$/.test(n)){
  const v=Number(n);
  if(!hour&&/^0\d$/.test(n))return 'líng '+chineseNumberPinyin(String(v));
  if(v===2&&hour)return 'liǎng';
  if(v<10)return ['líng','yī','èr','sān','sì','wǔ','liù','qī','bā','jiǔ'][v];
  const d=['','yī','èr','sān','sì','wǔ','liù','qī','bā','jiǔ'];
  return (v>=20?d[Math.floor(v/10)]:'')+'shí'+d[v%10];
 }
 return Array.from(n,c=>NUM_PINYIN[c]||'').join('');
}
export function getDayCorrectionLine(value){
 const zh=dot(value),s=norm(value);
 const m=/^我(.*?)([零〇一二两三四五六七八九十\d]{1,3})点(半|一刻|三刻|[零〇一二两三四五六七八九十\d]{1,3}分?)?(左右|前后)?(起床|睡觉|去上班)$/u.exec(s);
 if(!m)return [zh,'','Исправленный вариант.'];
 const [,prefix,h,minute,approx,action]=m;
 const hours=number(h);
 const mins=!minute?0:minute==='半'?30:minute==='一刻'?15:minute==='三刻'?45:number(minute.replace('分',''));
 if(hours===null||hours>23||mins===null||mins>59)return [zh,'','Исправленный вариант.'];
 let rest=prefix;const py=['Wǒ'],ru=[];
 while(rest){
  const key=Object.keys(DAY_MODIFIERS).find(k=>rest.startsWith(k));
  if(!key)return [zh,'','Исправленный вариант.'];
  py.push(DAY_MODIFIERS[key][0]);ru.push(DAY_MODIFIERS[key][1]);rest=rest.slice(key.length);
 }
 py.push(chineseNumberPinyin(h,true),'diǎn');
 if(minute)py.push(minute==='半'?'bàn':minute==='一刻'?'yí kè':minute==='三刻'?'sān kè':chineseNumberPinyin(minute.replace('分',''))+(minute.endsWith('分')?' fēn':''));
 if(approx){py.push(approx==='左右'?'zuǒyòu':'qiánhòu');if(!ru.includes('примерно'))ru.push('примерно')}
 py.push(DAY_ACTIONS[action][0]);
 const displayHour=prefix.includes('晚上')?(hours===12?0:hours>0&&hours<12?hours+12:hours):prefix.includes('下午')&&hours>0&&hours<12?hours+12:hours;
 const modifiers=ru.filter(x=>x!=='примерно');
 return [zh,py.join(' ')+'.',['Я',...modifiers,DAY_ACTIONS[action][1],...(ru.includes('примерно')?['примерно']:[]),'в '+displayHour+':'+String(mins).padStart(2,'0')].join(' ')+'.'];
}

/* Personal study cards, separate from reviewed course audio and shared character facts.
   Save only a validated correction, not the learner's raw text or audio. */
export const DAY_REVIEW_KEY='pg-panda-my-day-review-v1';
function validReviewLine(zh){
 if(typeof zh!=='string'||zh.length>100)return null;
 const line=getDayCorrectionLine(zh);
 return line[1]&&line[2]?line:null;
}
// Shared personal deck: only reviewed grammar examples from the active engine.
function validGrammarReview(zh,py,ru){
 if(typeof zh!=='string'||zh.length>100||!/^\p{Script=Han}[\p{Script=Han}\p{P}\d\s]*$/u.test(zh))return null;
 if(typeof py!=='string'||!py.trim()||py.length>240||typeof ru!=='string'||!ru.trim()||ru.length>400)return null;
 return [zh.trim(),py.trim(),ru.trim()];
}
export function getReviewCardLine(item){
 return item?.source==='grammar'?validGrammarReview(item.zh,item.py,item.ru):validReviewLine(item?.zh);
}
// Fixed reviewed groups only. A translation that differs from one sample is
// not an independent observation of a specific grammar error.
const REVIEW_GRAMMAR_GROUPS=new Set(['wh','anota','neg','intro','classifier','order','time','compare','degree','together']);
function grammarEvidence(group,count){
 return REVIEW_GRAMMAR_GROUPS.has(group)&&Number.isInteger(count)&&count>0?
  {ruleGroup:group,observations:Math.min(count,99)}:{};
}
export function saveGrammarReview(storage,correction,consent,confidence=null){
 if(consent!==true||correction?.category!=='grammar'||correction.uncertain||
    (typeof confidence==='number'&&confidence<.85))return false;
 const line=validGrammarReview(correction.hanzi,correction.pinyin,correction.ru);
 if(!line)return false;
 const items=readDayReview(storage),old=items.find(x=>norm(x.zh)===norm(line[0]));
 const next={zh:line[0],count:Math.min(99,(old?.count||0)+1),mastered:false,stage:0,due:0,source:'grammar',py:line[1],ru:line[2],...grammarEvidence(correction.ruleGroup,(old?.ruleGroup===correction.ruleGroup?old?.observations||0:0)+1)};
 return writeDayReview(storage,[next,...items.filter(x=>norm(x.zh)!==norm(line[0]))].slice(0,50));
}
export function readDayReview(storage){
 try{
  const raw=JSON.parse(storage.getItem(DAY_REVIEW_KEY)||'[]');
  if(!Array.isArray(raw))return [];
  const seen=new Set(),items=[];
  for(const x of raw){
   if(!x||!Number.isInteger(x.count)||x.count<1||typeof x.mastered!=='boolean')continue;
   const line=getReviewCardLine(x);
   if(!line||seen.has(norm(line[0])))continue;
   const stage=Number.isInteger(x.stage)&&x.stage>=0&&x.stage<=4?x.stage:0;
   const due=stage===4?null:Number.isSafeInteger(x.due)&&x.due>=0?x.due:0;
   seen.add(norm(line[0]));items.push({zh:line[0],count:Math.min(x.count,99),mastered:x.mastered,stage,due,...(x.source==='grammar'?{source:'grammar',py:line[1],ru:line[2],...grammarEvidence(x.ruleGroup,x.observations)}:{})});
   if(items.length===50)break;
  }
  return items;
 }catch{return []}
}
function writeDayReview(storage,items){
 try{storage.setItem(DAY_REVIEW_KEY,JSON.stringify(items));return true}catch{return false}
}
export function saveDayReview(storage,zh,consent){
 if(consent!==true)return false;
 const line=validReviewLine(zh);if(!line)return false;
 const items=readDayReview(storage),old=items.find(x=>norm(x.zh)===norm(line[0]));
 const next={zh:line[0],count:Math.min(99,(old?.count||0)+1),mastered:false,stage:0,due:0};
 return writeDayReview(storage,[next,...items.filter(x=>norm(x.zh)!==norm(next.zh))].slice(0,50));
}
export function masterDayReview(storage,expected,answer,consent){
 if(consent!==true||norm(expected)!==norm(answer))return false;
 const items=readDayReview(storage),item=items.find(x=>norm(x.zh)===norm(expected));
 if(!item)return false;
 item.mastered=true;return writeDayReview(storage,items);
}
export function clearDayReview(storage){
 try{storage.removeItem(DAY_REVIEW_KEY);return true}catch{return false}
}

/* Recall schedule: initial exercise, then 1, 3 and 7 days after each success.
   A guided correction is not an independent recall and earns no schedule credit. */
export const DAY_REVIEW_INTERVALS=Object.freeze([1,3,7]);
const DAY_MS=86400000;
export function dueDayReview(storage,now=Date.now()){
 const cards=readDayReview(storage),groups=new Map();
 for(const x of cards)if(x.stage<4&&x.ruleGroup)groups.set(x.ruleGroup,(groups.get(x.ruleGroup)||0)+x.observations);
 const priority=x=>groups.get(x.ruleGroup)||0;
 return cards.filter(x=>x.stage<4&&x.due<=now)
  .sort((a,b)=>a.due-b.due||priority(b)-priority(a)||b.count-a.count);
}
export function dayReviewStats(storage,now=Date.now()){
 const cards=readDayReview(storage);
 return {total:cards.length,due:cards.filter(x=>x.stage<4&&x.due<=now).length,
  scheduled:cards.filter(x=>x.stage<4&&x.due>now).length,completed:cards.filter(x=>x.stage===4).length};
}
export function practiceDayReview(storage,expected,answer,consent,now=Date.now()){
 if(consent!==true)return {kind:'consent'};
 if(!Number.isSafeInteger(now)||now<0||now>Number.MAX_SAFE_INTEGER-7*DAY_MS)return {kind:'unavailable'};
 if(!norm(answer))return {kind:'empty'};
 const items=readDayReview(storage),item=items.find(x=>x.zh===expected);
 if(!item||item.stage===4||item.due>now)return {kind:'unavailable'};
 const match=norm(answer)===norm(expected);
 if(match){
  item.stage++;item.mastered=true;
  item.due=item.stage===4?null:now+DAY_REVIEW_INTERVALS[item.stage-1]*DAY_MS;
 }else{
  item.stage=0;item.due=0;item.mastered=false;
  item.count=Math.min(99,item.count+1);
 }
 if(!writeDayReview(storage,items))return {kind:'unavailable'};
 return {kind:match?'matched':'different',stage:item.stage,due:item.due,line:getReviewCardLine(item)};
}
