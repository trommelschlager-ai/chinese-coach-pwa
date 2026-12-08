const Q=(zh,py,ru,clip,hint,match,clar,route)=>({zh,py,ru,clip,hint,match,clar,route});
const han='\\p{Script=Han}';
const name=/^(?:我叫|我的名字是)\p{Script=Han}{1,16}$/u, place=/(?:来自|是.{1,14}人$|住在?|中国|俄罗斯|吉尔吉斯斯坦|莫斯科|北京|上海)/u, activity=/(?:起床|吃|喝|去|看|听|上班|上学|睡|学|跑|散步|休息|刷牙|工作|做|玩|起得)/u, food=/(?:面|饭|饺子|包子|菜|肉|鸡|鱼|汤|蛋|豆腐|饼|馄饨|沙拉|想要|来一份|不要)/u, drink=/(?:茶|咖啡|水|果汁|牛奶|可乐|奶茶|啤酒|不喝|不用|拿铁)/u;
export const TOPICS={
 intro:{title:'Знакомство',char:'我',sub:'Имя, город и китайский',list:[
 Q('你叫什么名字？','Nǐ jiào shénme míngzi?','Как тебя зовут?','name','我叫安东。',t=>name.test(t)||new RegExp('^'+han+'{1,5}$','u').test(t)&&!/(天气|什么|不知道|没听懂|你好|谢谢|再见|不懂|吃饭|我很好|天气好|再说|可以|早上好)/.test(t),'Ты назвал своё имя? Попробуй «我叫…».'),
 Q('你从哪里来？','Nǐ cóng nǎlǐ lái?','Откуда ты?','from','我来自吉尔吉斯斯坦。',t=>place.test(t)||/^(?:我)?从.{1,14}来$/u.test(t),'Назови страну или город: «我来自…».',t=>/住/.test(t)?3:2),
 Q('你住在哪儿？','Nǐ zhù zài nǎr?','Где ты живёшь?','live','我住在莫斯科。',t=>place.test(t),'Где ты сейчас живёшь? Можно начать с «我住在…».'),
 Q('你为什么学习中文？','Nǐ wèishénme xuéxí Zhōngwén?','Почему ты учишь китайский?','why','因为我喜欢中文。',t=>/(因为|喜欢|想|为了|工作|旅游|旅行|朋友|有意思)/.test(t),'Ты говоришь про работу, поездки или интерес к языку?'),
 Q('你学中文多久了？','Nǐ xué Zhōngwén duōjiǔ le?','Как давно ты учишь китайский?','howlong','我学了三年。',t=>/[年个月星期天周]|刚开始/.test(t),'Назови срок: например, «三年» или «两个月».'),
 Q('你想学什么？','Nǐ xiǎng xué shénme?','Что ты хочешь изучать?','learn','我想学口语。',t=>/(口语|语法|汉字|词|声调|发音|听力|写|说|读|想学)/.test(t),'Например, разговорный китайский «口语» или произношение «发音».')
 ]},cafe:{title:'Еда и кафе',char:'茶',sub:'Заказать еду и напиток',list:[
 Q('你想吃什么？','Nǐ xiǎng chī shénme?','Что хочешь поесть?','food','我想吃面条。',t=>food.test(t)||drink.test(t),'Назови блюдо, например «面条», или сразу скажи, что хочешь выпить.',t=>drink.test(t)&&!food.test(t)?2:1),
 Q('你想喝什么？','Nǐ xiǎng hē shénme?','Что хочешь выпить?','drink','我要一杯茶。',t=>drink.test(t),'Чай «茶», кофе «咖啡» или вода «水»?'),
 Q('你还想要什么？','Nǐ hái xiǎng yào shénme?','Хочешь что-нибудь ещё?',null,'不用了，谢谢。',t=>food.test(t)||drink.test(t)||/(不用|不要|够|没了|就这些|谢谢)/.test(t),'Можно заказать ещё что-нибудь или сказать «不用了，谢谢».')
 ]},day:{title:'Мой день',char:'日',sub:'Утро, день и вечер',list:[
 Q('你早上做什么？','Nǐ zǎoshang zuò shénme?','Что ты делаешь утром?','morning','我早上喝咖啡。',t=>activity.test(t),'Назови одно действие: «我早上喝咖啡».',t=>/(晚上|睡觉)/.test(t)?2:1),
 Q('你中午做什么？','Nǐ zhōngwǔ zuò shénme?','Что ты делаешь в обед?',null,'我中午吃饭。',t=>activity.test(t),'Расскажи про обед или другое дело днём.'),
 Q('你晚上做什么？','Nǐ wǎnshang zuò shénme?','Что ты делаешь вечером?','evening','我晚上学中文。',t=>activity.test(t),'Назови одно вечернее занятие.')
 ]}};

export const SHORT_RETRY=Object.freeze({hanzi:'你能再说一遍吗？',pinyin:'Nǐ néng zài shuō yí biàn ma?',ru:'Повторишь?',shortRetry:true});
export const TOPIC_END=Object.freeze({hanzi:'下次见！',pinyin:'Xià cì jiàn!',ru:'До встречи!',topicClip:'panda-voice-clips-v365/p136.mp3'});
const clip={
 name:'panda-voice-clips-v365/p047.mp3',from:'panda-voice-clips-v365/p114.mp3',live:'panda-voice-clips-v365/p115.mp3',
 why:'panda-voice-clips-v365/p118.mp3',howlong:'panda-voice-clips-v365/p119.mp3',learn:'panda-voice-clips-v365/p012.mp3',
 food:'panda-ai-voice-batch01-v563/PA-V563-12.mp3',drink:'panda-ai-voice-20261127/PA-B02-02.mp3',
 morning:'panda-voice-clips-v365/p019.mp3',evening:'panda-voice-clips-v365/p031.mp3'
};
export function topicLine(q){return {hanzi:q.zh,pinyin:q.py,ru:q.ru,...(clip[q.clip]?{topicClip:clip[q.clip]}:{})}}
export function newTopic(key){return Object.hasOwn(TOPICS,key)?{key,index:0}:null}
export function currentTopic(round){return round&&TOPICS[round.key].list[round.index]||null}
export function nextTopic(round,input){
 const q=currentTopic(round),s=String(input||'').normalize('NFKC').replace(/[\p{P}\p{S}\s]/gu,'');
 if(!q||!s||!q.match(s))return false;
 round.index=q.route?q.route(s):round.index+1;
 return true;
}
