// Topic-specific dialogue, separate from ordinary Panda AI.
const line=([zh,py,ru])=>({zh,py,ru});
const clean=x=>String(x??'').trim().replace(/[\s，。！？、,.?!]/g,'');
const opening=['对了，你多大呀？','Duì le, nǐ duō dà ya?','Кстати, сколько тебе лет?'];
const relationship=['哦！那你有对象吗？','Ò! Nà nǐ yǒu duìxiàng ma?','А, понятно! Ну а у тебя есть пара?'];
const salary=['那你一个月挣多少钱呢？','Nà nǐ yí ge yuè zhèng duōshao qián ne?','А сколько ты зарабатываешь в месяц?'];
export const OPEN=line(opening);
export const QUESTIONS=[OPEN,line(relationship),line(salary)];
const transitions=[
  [line(['好，那你有对象吗？','Hǎo, nà nǐ yǒu duìxiàng ma?','Хорошо, а у тебя есть пара?']),QUESTIONS[1]],
  [line(['原来如此！那你一个月挣多少钱呢？','Yuánlái rúcǐ! Nà nǐ yí ge yuè zhèng duōshao qián ne?','Вот оно что! А сколько ты зарабатываешь в месяц?']),QUESTIONS[2]],
];
const END=line(['好，那下次再聊吧！','Hǎo, nà xiàcì zài liáo ba!','Хорошо, тогда поболтаем в следующий раз!']);
const PRIVATE_END=line(['好啊，没关系！下次再聊吧。','Hǎo a, méi guānxi! Xiàcì zài liáo ba.','Хорошо, ничего страшного! Поболтаем в следующий раз.']);
const SKIP_END=line(['好啊，那我们下次聊点别的吧！','Hǎo a, nà wǒmen xiàcì liáo diǎn bié de ba!','Хорошо, тогда в следующий раз поговорим о другом!']);
const BACK=[line(['我二十四岁。','Wǒ èrshísì suì.','Мне 24 года (роль).']),line(['我还是单身呢。','Wǒ háishi dānshēn ne.','Я пока без пары (роль).']),line(['这个嘛，不太方便说。','Zhège ma, bú tài fāngbiàn shuō.','Ну, об этом не очень удобно говорить.'])];
const normalize=s=>clean(s).replace(/^(?:(?:其实|反正|嗯|哦|哎呀|哎|啊|就是|这个嘛))+/,'').replace(/[啊呀呢嘛]+$/,'');
const privateAnswer=s=>/^(?:这个)?(?:不太方便说|不方便说|不想说|可以不回答吗|不回答|保密)$/.test(s);
const changeTopic=s=>/^(?:别问了|别问|聊聊别的吧|聊点别的吧|换个话题吧)$/.test(s);
const reciprocalPattern=/(?:那(?:么)?)?你呢$/;
const directQuestions=[/^(?:那)?你(?:多大(?:了|呀|啊)?|是哪年出生的)$/, /^(?:那)?你有(?:对象|女朋友|男朋友)吗$/, /^(?:那)?你(?:一个月)?(?:挣|赚)多少钱(?:呢|啊)?$|^(?:那)?你工资多少$/];
function accepted(s,i){
 const n=normalize(s);
 if(privateAnswer(n))return true;
 if(i===0)return /^(?:我)?(?:今年)?[零〇一二两三四五六七八九十百\d]{1,4}岁$|^(?:我)?(?:是)?[零〇一二两三四五六七八九\d]{4}年(?:出生)?(?:的)?$/.test(n);
 if(i===1)return /^(?:我)?(?:还)?(?:有|没有)(?:对象|女朋友|男朋友)?$|^(?:我)?(?:现在)?(?:还)?是?单身$|^(?:我)?(?:还)?没结婚$|^(?:我)?结婚了$|^(?:我)?有(?:对象|女朋友|男朋友)不过(?:我|我们)?还没结婚$/.test(n);
 return /^(?:我)?(?:一个月)?(?:挣|赚|工资是?)[零〇一二两三四五六七八九十百千万\d]+(?:块|元)?$/.test(n);
}
export function createLessonConversation(){
 let i=0,prompt=OPEN,ended=false,turns=0,facts=[];
 return {reset(){i=0;prompt=OPEN;ended=false;turns=0;facts=[];return OPEN},getState(){return {prompt,turns,ended}},summary(){return facts.slice()},reply(raw){
 let s=clean(raw);
 if(ended)return {kind:'ended',message:'Разговор завершён.'};
 if(!s)return {kind:'empty',message:'Напиши ответ по-китайски.',prompt};
 if(/^(?:再见|拜拜|下次聊)$/.test(s)||changeTopic(normalize(s))){ended=true;return {kind:'end',panda:SKIP_END,accepted:true};}
 if(/^(?:那(?:么)?)?你呢$/.test(s))return {kind:'question',panda:BACK[i],prompt,accepted:true,message:'Встречный вопрос принят.'};
 const questionIndex=directQuestions.findIndex(re=>re.test(s));
 if(questionIndex>=0)return {kind:'question',panda:BACK[questionIndex],prompt,accepted:true,message:'Встречный вопрос принят.'};
 const reciprocal=reciprocalPattern.test(s);
 if(reciprocal)s=s.replace(reciprocalPattern,'');
 if(!accepted(s,i))return {kind:'clarify',prompt,accepted:false,message:'Не удалось уверенно понять ответ. Используй подсказку или вежливо откажись.'};
 const back=BACK[i],privateReply=privateAnswer(normalize(s));
 // Never infer relationship, salary, age or a refusal from an acknowledgement alone.
 facts.push({zh:s+'。',py:'',ru:privateReply?'Ученик предпочёл не отвечать.':'Подтверждённый ответ ученика'});
 turns++;
 if(i===2){ended=true;return {kind:'end',panda:privateReply?PRIVATE_END:END,accepted:true,message:'Ответ принят.',...(reciprocal?{reciprocal:back}:{})}}
 prompt=transitions[i][i===0?(privateReply?0:1):(privateReply?1:0)];i++;
 return {kind:'answer',panda:prompt,prompt,accepted:true,message:'Ответ принят.',...(reciprocal?{reciprocal:back}:{})}
 }};
}
export function assessChallenge(raw){let s=clean(raw),reciprocal=reciprocalPattern.test(s);if(reciprocal)s=s.replace(reciprocalPattern,'');const mood=accepted(s,0);return {mood,reciprocal,reason:false,unknown:mood?[]:[s],complete:mood&&reciprocal}}
export function recapChallenge(raw){const a=assessChallenge(raw);return a.mood?[{zh:clean(raw).replace(reciprocalPattern,'')+'。',py:'',ru:'Подтверждённый ответ ученика'}]:[];}
export const CALL_LINES=[...QUESTIONS,...transitions.flat(),...BACK,END,PRIVATE_END,SKIP_END].filter((v,i,a)=>a.findIndex(x=>x.zh===v.zh)===i);
