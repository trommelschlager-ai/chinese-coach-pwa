/* Panda Go, HSK2 My Day: finite, reviewed, topic-scoped guided practice.
   Answers are verified by Chinese text patterns, NOT pronunciation/tone acoustics.
   Existing open-ended HSK1 Panda conversations remain unchanged. */
import {translateReviewedDayAnswer} from './panda-hsk2-day-meaning-v380.mjs?v=380';
import {understandDayAnswer} from './panda-hsk2-day-understanding-v1.mjs?v=8';
const norm=s=>String(s||'').trim().replace(/[，。？！?!,.、\s]/g,'');
const at=(zh,py,ru,pattern,hint)=>Object.freeze({
 hanzi:zh,pinyin:py,ru,lesson:1,audioKey:null,pattern,hint
});
// A regex alone can match impossible clock times (such as 二十五点).
// Validate hours/minutes after matching the reviewed My Day sentence pattern.
const CN_NUM=Object.freeze({零:0,〇:0,一:1,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,两:2});
function clockNumber(text){
 const s=String(text||'');
 if(/^\d{1,2}$/.test(s))return Number(s);
 if(s in CN_NUM)return CN_NUM[s];
 if(/^[零〇][一二三四五六七八九]$/.test(s))return CN_NUM[s[1]];
 const m=/^([一二三四五六七八九]?)[十]([一二三四五六七八九]?)$/.exec(s);
 if(m)return (m[1]?CN_NUM[m[1]]:1)*10+(m[2]?CN_NUM[m[2]]:0);
 return null;
}
function validWakeClock(s){
 const m=/([零〇一二两三四五六七八九十\d]{1,3})点(?:半|一刻|三刻|([零〇一二两三四五六七八九十\d]{1,3})(?:分)?)?起床$/.exec(s);
 if(!m)return false;
 const hours=clockNumber(m[1]),minutes=m[2]?clockNumber(m[2]):0;
 return hours!==null&&hours>=0&&hours<=23&&minutes!==null&&minutes>=0&&minutes<=59;
}
// Questions use exact, existing user-recorded MP3 phrases. Answer patterns stay tied to each lesson step.
const ALL=Object.freeze([
 at('你早上做什么？','Nǐ zǎoshang zuò shénme?','Что ты делаешь утром?',
   /^(?:(?:我)?(?:每天|今天)?(?:早上|上午)?[零〇一二两三四五六七八九十\d]{1,3}点(?:半|一刻|三刻|[零〇一二两三四五六七八九十\d]{1,3}(?:分)?)?起床|(?:我)?(?:每天|今天)?(?:早上|上午)(?:都|常常)?(?:不)?(?:刷牙|洗脸|吃早饭|跑步|学习中文))$/u,
  'Попробуй: 我每天七点起床。'),
 at('你起床以后做什么？','Nǐ qǐchuáng yǐhòu zuò shénme?','Что ты делаешь после того, как встаёшь?',
   /^(?:我)?(?:每天|今天)?(?:早上|上午)?(?:起床(?:以后|之后|后))?(?:都|常常)?(?:不)?(?:洗脸|刷牙|吃早饭)$/u,
  'Попробуй: 我早上洗脸。'),
 at('你上午做什么？','Nǐ shàngwǔ zuò shénme?','Что ты делаешь в первой половине дня?',
   /^(?:我)?(?:每天|今天)?(?:早上|上午)?(?:起床以后)?(?:都|常常)?(?:不)?(?:吃早饭|洗脸|刷牙|学习中文|上班|看书)$/u,
  'Попробуй: 我早上吃早饭。'),
 at('你今天做什么？','Nǐ jīntiān zuò shénme?','Что ты делаешь сегодня?',
   /^(?:我)?(?:今天)?(?:早上)?(?:先(?:刷牙|洗脸|吃早饭)(?:再(?:刷牙|洗脸|吃早饭|去上班))?|(?:上班|休息|学习中文|看书|做饭))$/u,
  'Попробуй: 我先刷牙，再吃早饭。'),
 at('你晚上做什么？','Nǐ wǎnshang zuò shénme?','Что ты делаешь вечером?',
   /^(?:我)?(?:晚上)?(?:常常|经常|通常)?(?:看书|看电影|工作|上班|跑步|休息|睡觉|吃晚饭|听音乐|看电视|学习中文|学中文|做饭|运动)$/u,
  'Попробуй: 我晚上常常看书。')
]);
export function dailyQuestions(mini=0){
 const level=Math.min(2,Math.max(0,Number(mini)||0));
 return ALL.slice(0,level===0?3:level===1?4:5);
}
export function checkDayAnswer(input,idx,mini=0){
 const question=dailyQuestions(mini)[idx],said=norm(input);
 if(!question)return {ok:false,message:'Вопрос не найден.'};
 if(!said)return {ok:false,message:'Скажи или напиши ответ на китайском.'};
 if(idx===0&&/^[零〇一二两三四五六七八九十\d]{1,3}点(?:半|一刻|三刻)?$/u.test(said)){
  const clock=understandDayAnswer(said,0);
  return {ok:false,message:clock.kind==='accepted'
    ?'你'+said+'做什么？ — Что ты делаешь в это время?':clock.message,hint:question.hint};
 }
 const shared=idx===1?understandDayAnswer(input,1)
  :idx===4&&/睡觉$/.test(said)&&/点/.test(said)?understandDayAnswer(input,4):null;
 const patternMatches=question.pattern.test(said)&&(idx!==0||!said.endsWith('起床')||validWakeClock(said));
 const translation=patternMatches?translateReviewedDayAnswer(said,idx):null;
 const ok=!!translation||shared?.kind==='accepted';
 return {
  ok,
  spoken:{known:ok,hanzi:String(input),pinyin:null,translation,topic:1,
    probable:null},
  message:ok?'Ответ подходит по смыслу! Это не проверка тонов.':(shared?.message||'Я пока не могу подтвердить этот ответ. Это не обязательно ошибка в китайском. '+question.hint),
  hint:question.hint
 };
}
export const dailyFinal=Object.freeze({
 hanzi:'做得好！',pinyin:'Zuò de hǎo!',ru:'Молодец! Тренировка «Мой день» завершена.',lesson:1,audioKey:null
});
