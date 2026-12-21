import {reviewedBeginnerReply} from './panda-call-beginner-replies-v1.mjs?v=student-context-v1';
import {courseHintsFor,matchCourseHint} from './panda-go-call-hints-v1.mjs?v=go-learned-hints-v2';
// Canonical ordinary Panda Go lessons only. No arbitrary redirect URLs or Street route.
const HSK1=['hsk1-first-v189.html','hsk1-second-v203.html','hsk1-third-v212.html','hsk1-fourth-v214.html','hsk1-fifth-v227.html','hsk1-family-v231.html','hsk1-weather-v231.html'];
const THEMES=['Мой распорядок дня','Работа и учёба','Хобби','В городе','Транспорт','В кафе','Покупки','Друзья и встречи','Вчера и опыт','Планы'];
const HSK2_UNITS=Object.freeze({
 3:['Работа и учёба','hsk2-lesson3-work-study-preview.html',2],
 4:['Моё хобби','hsk2-lesson4-hobby-preview.html',3],
 5:['Друзья и встречи','hsk2-lesson5-friends-v2.html',8,'&rev=20261121'],
 6:['Вчера и мой опыт','hsk2-lesson6-yesterday-preview.html',9,'&v=4'],
 7:['Мои планы на будущее','hsk2-lesson7-future-preview.html',10,'&cover=v6&rev=mobile-20261126'],
 8:['В магазине','hsk2-lesson8-shop-preview.html',7,'&rev=shop8-layout-v4'],
 9:['Здоровье и самочувствие','hsk2-lesson9-health-preview.html',11],
 10:['Любовь и отношения','hsk2-lesson10-relationships-preview.html',12]
});
const FOUNDATIONS=['Знакомство','Местоимения','Числа','Дни недели','Месяцы и даты','Моя семья','Погода'];
export function resolveLessonCall(search){
 const p=new URLSearchParams(search),from=p.get('from'),lesson=p.get('lesson'),topic=p.get('courseTopic'),mini=p.get('mini');
 if(p.get('call')!=='1'||p.has('scenario'))return null;
 if(/^[1-7]$/.test(lesson||'')&&!p.has('practice')&&!p.has('topic')&&!p.has('courseTopic')
    &&(from==='hsk1-course'||(lesson==='1'&&from==='hsk1-first'))){
  const n=Number(lesson);
  return {level:1,lesson:n,title:FOUNDATIONS[n-1],kind:n===1?'original':'guided',back:'./'+HSK1[n-1]+(from==='hsk1-course'&&p.get('entry')==='lesson-call-step'?'#panda-ai-results':'')};
 }
 if(from==='hsk2-lesson1'&&p.get('practice')==='day')return {level:2,lesson:2,mini:0,kind:'day',title:THEMES[0],back:'./hsk2-lesson1.html?step=8'};
 if(from==='hsk2-life-course'&&/^[0-9]$/.test(topic||'')&&/^[0-2]$/.test(mini||'')
    &&(topic==='0'?p.get('practice')==='day':!p.has('practice'))){
  return {level:2,lesson:Number(topic)+1,mini:Number(mini),title:THEMES[Number(topic)],kind:topic==='0'?'day':'guided',
   back:'./hsk2-life-course.html?view=map&from=hsk2-life-course&return=done&courseTopic='+topic+'&mini='+mini};
 }
 const unit=from==='hsk2-course'&&/^(?:[3-9]|10)$/.test(p.get('unit')||'')?Number(p.get('unit')):null;
 if(unit&&!p.has('practice')){
  const [title,path,group,variant='']=HSK2_UNITS[unit];
  return {level:2,lesson:unit,group,title,kind:'guided',back:'./'+path+'?step=8'+variant};
 }
 if(from==='hsk2-about-me'&&p.get('topic')==='1'&&!p.has('practice'))return {level:2,lesson:1,kind:'guided',title:'О себе',back:'./hsk2-about-me.html?step=8',about:true};
 return null;
}
const groups1={
 2:[
 ['你是谁？','Nǐ shì shéi?','Кто ты?','我是学生。','Wǒ shì xuésheng.','Я студент.',/^我(?:是\p{Script=Han}+|叫\p{Script=Han}+)$/u],
 ['你是老师吗？','Nǐ shì lǎoshī ma?','Ты учитель?','我不是老师。','Wǒ bú shì lǎoshī.','Я не учитель.',/^(?:是的?|不是|对的?|没错|我不是|不是老师|是老师|(?:是的?|对)?我是(?:一名|一个)?(?:中文|汉语|英语|数学)?老师|(?:不是)?我不是老师|(?:不是(?:我不是老师)?)?我是(?:一名|一个)?(?:学生|大学生|医生|护士|工程师|司机|工人|职员|程序员))$/u]
 ],
 3:[
 ['你有几个朋友？','Nǐ yǒu jǐ ge péngyou?','Сколько у тебя друзей?','我有三个朋友。','Wǒ yǒu sān ge péngyou.','У меня трое друзей.',/^(?:(?:我?有)?[零〇一二两三四五六七八九十百\d]+(?:个)?(?:朋友)?|我?(?:一个(?:朋友)?[也都]?)?没(?:有)?(?:朋友)?)$/u],
 ['你有几本书？','Nǐ yǒu jǐ běn shū?','Сколько у тебя книг?','我有两本书。','Wǒ yǒu liǎng běn shū.','У меня две книги.',/^(?:(?:我?有)?[零〇一二两三四五六七八九十百\d]+(?:本)?(?:书)?|我?(?:一本(?:书)?[也都]?)?没(?:有)?(?:书)?)$/u]
 ],
 4:[
 ['今天星期几？','Jīntiān xīngqī jǐ?','Какой сегодня день недели?','今天星期一。','Jīntiān xīngqī yī.','Сегодня понедельник.',/^(?:今天(?:是)?)?(?:星期|周|礼拜)[一二三四五六日天]$/u],
 ['你星期几有空？','Nǐ xīngqī jǐ yǒu kòng?','В какой день ты свободен?','我星期六有空。','Wǒ xīngqīliù yǒu kòng.','В субботу я свободен.',/^我?(?:(?:星期|周|礼拜)[一二三四五六日天](?:上午|中午|下午|晚上)?(?:有空|有时间)?|没空|没有空|没时间|没有时间)$/u]
 ],
 5:[
 ['明天几月几号？','Míngtiān jǐ yuè jǐ hào?','Какое завтра число?','明天五月十号。','Míngtiān wǔ yuè shí hào.','Завтра десятое мая.',/^(?:明天(?:是)?)?[一二两三四五六七八九十\d]+月[一二两三四五六七八九十\d]+[号日]$/u],
 ['这个月有多少天？','Zhège yuè yǒu duōshao tiān?','Сколько дней в этом месяце?','这个月有三十天。','Zhège yuè yǒu sānshí tiān.','В этом месяце тридцать дней.',/^(?:这个月(?:有)?|有)?(?:二十[八九]|廿[八九]|三十[一]?|卅一?|28|29|30|31)天$/u]
 ],
 6:[
 ['你家有几口人？','Nǐ jiā yǒu jǐ kǒu rén?','Сколько человек в твоей семье?','我家有三口人。','Wǒ jiā yǒu sān kǒu rén.','В моей семье три человека.',/^(?:(?:我们|我)?家里?有?|有)?[一二两三四五六七八九十\d]+(?:口|个)?人?$/u],
 ['你有妹妹吗？','Nǐ yǒu mèimei ma?','У тебя есть младшая сестра?','我没有妹妹。','Wǒ méiyǒu mèimei.','У меня нет младшей сестры.',/^我?(?:有|没有|没)(?:妹妹|(?:[一二两三四五六七八九十]|[1-9]\d?)?个妹妹|[一二两三四五六七八九十\d]个|[一二两三四五\d]妹妹)?$/u]
 ],
 7:[
 ['今天天气怎么样？','Jīntiān tiānqì zěnmeyàng?','Какая сегодня погода?','今天很冷。','Jīntiān hěn lěng.','Сегодня холодно.',/^(?:今天)?(?:天气)?(?:不错|(?:很|有点儿?|不太|不|非常|太)?(?:冷|寒冷|热|好|暖和|凉快)了?|不冷也?不热|是?(?:晴天|阴天)|(?:没|在)?(?:下雨|下雪)|有风|没风|没有风)$/u],
 ['今天有风吗？','Jīntiān yǒu fēng ma?','Сегодня ветрено?','今天有风。','Jīntiān yǒu fēng.','Сегодня ветрено.',/^(?:今天)?(?:有风|没有风|没风|风(?:很|不太)?[大小]|有一点儿?风|一点儿?风[也都]没(?:有)?|有|没有|没|没什么风)$/u]
 ]
};
const work=[
 ['你在哪里工作？','Nǐ zài nǎlǐ gōngzuò?','Где ты работаешь?','我在公司工作。','Wǒ zài gōngsī gōngzuò.','Я работаю в компании.',/^(?:(?:我现在|现在我|现在|我)?(?:在(?!看电影|吃饭|睡觉|学习$|喝水|玩游戏|哪里|哪儿|上班$|工作$)\p{Script=Han}{1,16}|不工作|没(?:有)?工作|不上班|是学生|还?在上学|没(?:有)?上班|暂时没(?:有)?工作)|(?:公司|学校|家里?|医院|银行|商店|工厂|饭店|办公室|超市|酒店|咖啡店|大学|北京|上海|莫斯科)(?:工作|上班)?)$/u],
 ['你会用电脑吗？','Nǐ huì yòng diànnǎo ma?','Ты умеешь пользоваться компьютером?','我会用电脑。','Wǒ huì yòng diànnǎo.','Я умею пользоваться компьютером.',/^我?(?:还|现在)?(?:会|不会|不太会|会一点儿?|会用一点儿?电脑|会用电脑|不会用电脑|不太会用电脑)$/u],
 ['你今天忙吗？','Nǐ jīntiān máng ma?','Ты сегодня занят?','我今天很忙。','Wǒ jīntiān hěn máng.','Сегодня я занят.',/^(?:我今天|今天我|今天|我)?(?:(?:很|有点儿?|不太|不|非常|太|特别)?忙了?|没(?:有)?时间|有时间|有空|没空|休息了?|不上班|(?:上午|早上)(?:很|不)?忙下午(?:很|不)?忙)$/u]
];
const groups2={
 2:work,
 3:[
 ['你有什么爱好？','Nǐ yǒu shénme àihào?','Какие у тебя увлечения?','我喜欢听音乐。','Wǒ xǐhuan tīng yīnyuè.','Я люблю слушать музыку.',/^我?(?:很)?喜欢\p{Script=Han}{1,18}$|^我的爱好是\p{Script=Han}+$/u],
 ['你周末喜欢做什么？','Nǐ zhōumò xǐhuan zuò shénme?','Что ты любишь делать по выходным?','我周末常常跑步。','Wǒ zhōumò chángcháng pǎobù.','Я часто бегаю по выходным.',/^我?(?:周末)?(?:常常|喜欢|有时候|一般)?(?:跑步|游泳|看书|看电影|听音乐|踢足球|打篮球|散步|睡觉|休息|运动|学习|学中文)$/u],
 ['你觉得这个电影怎么样？','Nǐ juéde zhège diànyǐng zěnmeyàng?','Как тебе этот фильм?','我觉得这个电影很有意思。','Wǒ juéde zhège diànyǐng hěn yǒuyìsi.','Мне кажется, фильм интересный.',/^(?:我?觉得)?(?:这个电影|这部电影|电影)?(?:很|挺|不太|太|真)?(?:有意思|好看|有趣|无聊|没意思|不好看|不错|好)$/u]
 ],
 4:[
 ['银行在哪儿？','Yínháng zài nǎr?','Где банк?','银行在学校旁边。','Yínháng zài xuéxiào pángbiān.','Банк рядом со школой.',/^(?:银行)?在\p{Script=Han}{1,15}$/u],
 ['公园在哪儿？','Gōngyuán zài nǎr?','Где парк?','公园在医院后面。','Gōngyuán zài yīyuàn hòumiàn.','Парк позади больницы.',/^(?:公园)?在\p{Script=Han}{1,15}$/u],
 ['你家离学校远吗？','Nǐ jiā lí xuéxiào yuǎn ma?','Твой дом далеко от школы?','我家离学校很近。','Wǒ jiā lí xuéxiào hěn jìn.','Мой дом совсем рядом со школой.',/^(?:我家离学校|我家)?(?:很|不太|不|有点)?(?:远|近)$/u]
 ],
 5:[
 ['你怎么去上班？','Nǐ zěnme qù shàngbān?','Как ты добираешься на работу?','我坐地铁去上班。','Wǒ zuò dìtiě qù shàngbān.','Я езжу на работу на метро.',/^我?(?:(?:每天)?(?:坐|骑|开|走路|步行|打车)\p{Script=Han}{0,20}|不上班)$/u],
 ['你从家到公司怎么去？','Nǐ cóng jiā dào gōngsī zěnme qù?','Как ты добираешься из дома до работы?','我从家到公司坐公交车。','Wǒ cóng jiā dào gōngsī zuò gōngjiāochē.','Я еду из дома на работу на автобусе.',/^我?(?:从家到公司)?(?:坐|骑|开|走路|步行|打车)\p{Script=Han}{0,20}$/u],
 ['你打算怎么去？','Nǐ dǎsuàn zěnme qù?','Как ты планируешь добраться?','我打算坐地铁去。','Wǒ dǎsuàn zuò dìtiě qù.','Планирую поехать на метро.',/^我?(?:打算|想)?(?:坐|骑|开|走路|步行|打车)\p{Script=Han}{0,20}$/u]
 ],
 6:[
 ['你想吃什么？','Nǐ xiǎng chī shénme?','Что хочешь поесть?','我想要一碗面条。','Wǒ xiǎng yào yì wǎn miàntiáo.','Я хочу миску лапши.',/^(?:我)?(?:想吃|想要|要|想点|请给我)\p{Script=Han}{1,16}$|^(?:面条|饺子|米饭|包子)$/u],
 ['你想喝什么？','Nǐ xiǎng hē shénme?','Что хочешь выпить?','请给我一杯茶。','Qǐng gěi wǒ yì bēi chá.','Дайте мне чашку чая, пожалуйста.',/^(?:我)?(?:想喝|想要|要|请给我)\p{Script=Han}{1,16}$|^(?:茶|水|咖啡|果汁)$/u],
 ['你最喜欢什么中国菜？','Nǐ zuì xǐhuan shénme Zhōngguó cài?','Какое китайское блюдо тебе больше всего нравится?','我最喜欢吃饺子。','Wǒ zuì xǐhuan chī jiǎozi.','Больше всего люблю пельмени.',/^我?(?:最)?喜欢(?:吃)?\p{Script=Han}{1,16}$|^(?:面条|饺子|米饭|包子)$/u]
 ],
 7:[
 ['这件衣服多少钱？','Zhè jiàn yīfu duōshao qián?','Сколько стоит эта одежда?','这件衣服五十块。','Zhè jiàn yīfu wǔshí kuài.','Эта вещь стоит 50 юаней.',/^(?:这件(?:衣服)?|它)?(?:要|是)?[零一二两三四五六七八九十百千\d]+(?:块(?:钱)?|元)$/u],
 ['这件衣服怎么样？','Zhè jiàn yīfu zěnmeyàng?','Как тебе эта одежда?','这件衣服太贵了。','Zhè jiàn yīfu tài guì le.','Эта вещь слишком дорогая.',/^(?:我觉得)?(?:这件(?:衣服)?|它)?(?:很|太|有点|不太|不)?(?:贵|便宜|好看|好|不错|漂亮)(?:了)?$/u],
 ['你喜欢这件衣服吗？','Nǐ xǐhuan zhè jiàn yīfu ma?','Тебе нравится эта одежда?','我更喜欢那件。','Wǒ gèng xǐhuan nà jiàn.','Мне больше нравится та вещь.',/^我?(?:很|更|不太|不|特别|非常)?喜欢(?:(?:这|那)件(?:衣服)?|它|这个|那个|这种颜色|这个颜色|这个款式)?$/u]
 ],
 8:[
 ['你星期六有空吗？','Nǐ xīngqīliù yǒu kòng ma?','У тебя есть время в субботу?','我星期六有空。','Wǒ xīngqīliù yǒu kòng.','В субботу я свободен.',/^我?(?:星期六|周六)?(?:有空|没空|没有空|有时间|没时间|很忙|有|没有)$/u],
 ['我们几点见面？','Wǒmen jǐ diǎn jiànmiàn?','Во сколько встретимся?','我们下午三点见面。','Wǒmen xiàwǔ sān diǎn jiànmiàn.','Встретимся в три часа дня.',/^(?:我们)?(?:早上|上午|中午|下午|晚上)?[一二两三四五六七八九十\d]+点(?:半|[一二三四五六七八九十\d]+分)?(?:见面)?(?:吧)?$/u],
 ['我们一起做什么？','Wǒmen yìqǐ zuò shénme?','Что мы будем делать вместе?','我们一起去公园吧。','Wǒmen yìqǐ qù gōngyuán ba.','Давай вместе сходим в парк.',/^(?:我们)?(?:一起)?(?:去|想|看|吃|喝|玩|跑步|散步|聊天|运动|逛)\p{Script=Han}{0,18}$/u]
 ],
 9:[
 ['你昨天做什么了？','Nǐ zuótiān zuò shénme le?','Что ты вчера делал?','我昨天看了电影。','Wǒ zuótiān kàn le diànyǐng.','Я вчера посмотрел фильм.',/^我?(?:昨天)?(?:看|去|听|吃|喝|学|工作|上班|运动|睡觉|休息|没)\p{Script=Han}{0,20}$/u],
 ['你昨天上班了吗？','Nǐ zuótiān shàngbān le ma?','Ты вчера работал?','我昨天没有上班。','Wǒ zuótiān méiyǒu shàngbān.','Я вчера не работал.',/^(?:我昨天|昨天我|昨天|我)?(?:去?上班了?|没(?:有)?去?上班|没有|没|上了|休息了?|是|不是)$/u],
 ['你去过上海吗？','Nǐ qùguo Shànghǎi ma?','Ты бывал в Шанхае?','我去过上海。','Wǒ qùguo Shànghǎi.','Я бывал в Шанхае.',/^我?(?:(?:去过|没去过|没有去过|没去|没有去)(?:上海)?|没(?:有)?|去过[一二两三四五六七八九十几多1-9]次(?:上海)?)$/u]
 ],
 10:[
 ['你下个月打算做什么？','Nǐ xià ge yuè dǎsuàn zuò shénme?','Что планируешь на следующий месяц?','我打算下个月去上海。','Wǒ dǎsuàn xià ge yuè qù Shànghǎi.','Планирую в следующем месяце поехать в Шанхай.',/^我?(?:下个月)?(?:打算|想|准备|计划|要|会|去)\p{Script=Han}{1,24}$/u],
 ['你为什么想学中文？','Nǐ wèishénme xiǎng xué Zhōngwén?','Почему ты хочешь учить китайский?','因为我喜欢中文，所以我每天学习。','Yīnwèi wǒ xǐhuan Zhōngwén, suǒyǐ wǒ měitiān xuéxí.','Потому что люблю китайский, я учусь каждый день.',/^(?:因为\p{Script=Han}{2,35}|我(?:喜欢|想|要)\p{Script=Han}{1,24})$/u],
 ['你明天打算做什么？','Nǐ míngtiān dǎsuàn zuò shénme?','Что планируешь на завтра?','如果明天有空，我就去公园。','Rúguǒ míngtiān yǒu kòng, wǒ jiù qù gōngyuán.','Если завтра будет время, я пойду в парк.',/^(?:如果\p{Script=Han}{2,30}就\p{Script=Han}{1,15}|我?(?:明天)?(?:想|打算|准备|要|去|会)\p{Script=Han}{1,22})$/u]
 ]
};
groups2[11]=[
 ['你哪儿不舒服？','Nǐ nǎr bù shūfu?','Что у тебя болит?','我头疼。','Wǒ tóu téng.','У меня болит голова.',/^我?(?:(?:头|肚子|嗓子|牙|背|腿)(?:有点)?(?:疼|痛|不舒服)|不舒服|发烧|感冒|没事|很累)$/u],
 ['你现在想做什么？','Nǐ xiànzài xiǎng zuò shénme?','Что хочешь сейчас сделать?','我想休息一下。','Wǒ xiǎng xiūxi yíxià.','Хочу немного отдохнуть.',/^我?(?:现在)?(?:想|要)(?:先)?(?:休息|喝水|睡觉|回家|去医院|看医生)(?:一下|一会儿)?$/u]
];
groups2[12]=[
 ['周末要不要一起喝咖啡？','Zhōumò yào bu yào yìqǐ hē kāfēi?','Хочешь выпить кофе вместе на выходных?','好啊，周末一起喝咖啡吧。','Hǎo a, zhōumò yìqǐ hē kāfēi ba.','Давай выпьем кофе вместе на выходных.',/^(?:好[啊呀吧]?|可以|行[啊呀]?|我?想喝咖啡|周末(?:我)?有空|周末(?:我)?没空|不好意思\p{Script=Han}{0,20}|下次吧)$/u],
 ['我们在哪儿见面？','Wǒmen zài nǎr jiànmiàn?','Где встретимся?','我们在咖啡馆见面吧。','Wǒmen zài kāfēiguǎn jiànmiàn ba.','Давай встретимся в кафе.',/^(?:我们)?(?:就)?在\p{Script=Han}{1,23}$/u],
];
const about=[
 ['你来自哪里？','Nǐ láizì nǎlǐ?','Откуда ты?','我来自俄罗斯。','Wǒ láizì Éluósī.','Я из России.',/^我?(?:来自|从)\p{Script=Han}{1,15}$/u],
 ['你现在住在哪里？','Nǐ xiànzài zhù zài nǎlǐ?','Где ты сейчас живёшь?','我现在住在莫斯科。','Wǒ xiànzài zhù zài Mòsīkē.','Сейчас я живу в Москве.',/^我?(?:现在)?住(?:在)?\p{Script=Han}{1,18}$/u]
];
const key=value=>String(value??'').normalize('NFKC').replace(/[\p{P}\s]/gu,'');
export function lessonCallQuestions(route){
 const list=route?.about?about:route?.level===1?groups1[route.lesson]:groups2[route?.group??route?.lesson];
 if(!list)return [];
 const selected=route.level===2&&Number.isInteger(route.mini)?[list[route.mini],list[(route.mini+1)%list.length]]:list;
 return selected.map(([hanzi,pinyin,ru,zh,py,exampleRu,accept])=>({hanzi,pinyin,ru,level:route.level,audioKey:hanzi,example:{zh,py,ru:exampleRu,level:'Простой'},accept}));
}
// Keep time separators until after parsing. Punctuation stripping would turn 15:30 into 1530.
function meetingTime(input){
 const text=String(input).normalize('NFKC').replace(/[\s。！!，,？?]/gu,'');
 const parts=/^(?:我们)?(早上|上午|中午|下午|晚上)?([零一二两三四五六七八九十\d]+)(?:点钟?(半|一刻|三刻|[零一二三四五六七八九十\d]+分?)?|:(\d{2}))(?:见面?)?吧?$/u.exec(text);
 if(!parts)return false;
 const [,period,hour,minute,clock]=parts;
 const h=hour==='零'?0:calendarNumber(hour);
 const m=clock??minute;
 if(h<(period?1:0)||h>(period?12:23)||!Number.isFinite(h))return false;
 if(!m||['半','一刻','三刻'].includes(m))return true;
 const number=m.replace(/分$/,'');
 if(number==='零')return true;
 return calendarNumber(number.replace(/^零(?=[一二三四五六七八九]$)/u,''))<60;
}

function cafeReply(text,drink){
 const action=drink?'喝':'吃';
 if((drink?/^我?不渴$/u:/^我?不饿$/u).test(text))return true;
 const order=text.replace(/^(?:我)?(?:想要|想点|要|请给我|给我|来|想|不想)?/u,'');
 if(order===action&&text.includes('不想'))return true;
 const explicit=order.startsWith(action);
 const item=explicit?order.slice(1):order;
 if(!/^\p{Script=Han}{1,16}$/u.test(item)||/^(?:什么|上班|工作|睡觉|去|看电影|吃|喝)/u.test(item))return false;
 const beverage=/(?:茶|水|咖啡|汁|牛奶|豆浆|可乐|饮料|酒|酸奶)$/u.test(item);
 const food=/(?:面条|面|饺子|饭|包子|菜|肉|蛋|鱼|鸡|苹果|水果|蛋糕|面包|汉堡|披萨|沙拉|火锅|寿司)$/u.test(item);
 if(drink?food:beverage)return false;
 return explicit||(drink?beverage:food)||item.endsWith('汤');
}

// A lesson tests calendar vocabulary. February 29 is valid without a year.
function calendarNumber(text){
 if(/^\d{1,2}$/.test(text))return Number(text);
 if(text==='两')return 2;
 const digits='零一二三四五六七八九';
 if(/^[一二三四五六七八九]$/.test(text))return digits.indexOf(text);
 const parts=/^([一二三四五]?)十([一二三四五六七八九]?)$/.exec(text);
 return parts?(digits.indexOf(parts[1])||1)*10+digits.indexOf(parts[2]):NaN;
}
export function requestsRepeat(input){
 return /^(?:不好意思|对不起)?(?:我?(?:没|没有)听(?:懂|清楚|清)|(?:请|麻烦)?你?(?:能不能|能|可以)?再(?:说|讲|读)(?:一遍|一次)(?:吗|吧)?|请?重复一遍)$/u.test(key(input));
}

// Only final transcripts use conversational variants. Interim recovery stays on reviewed examples.
const activity='(?:看书|看电影|听音乐|游泳|运动|打球|打篮球|踢足球|跑步|唱歌|跳舞|读书|旅游|做饭|画画|散步|学中文|休息|去公园|去购物|逛街|聊天)';
const place='(?:学校|公园|银行|车站|地铁站|超市|商场|医院|饭店|咖啡店|咖啡馆|公司|图书馆|我家)';
const side='(?:旁边|附近|门口|前面|后面|对面|左边|右边|里面|东边|西边|北边|南边)';
const transport='(?:坐?(?:地铁|公交车?|公共汽车|出租车|火车|飞机|汽车)|骑(?:车|自行车|电动车)|开车|走路|步行|打车)';
const city='(?:北京|上海|莫斯科|圣彼得堡|广州|深圳|杭州|纽约|东京|香港)';
const country='(?:中国|俄罗斯|美国|英国|法国|德国|日本|韩国|意大利|加拿大|西班牙|哈萨克斯坦)';
const variants=new Map([
 ['你有什么爱好？',new RegExp('^(?:'+activity+'|我?没(?:有)?什么爱好|我?没有爱好)$','u')],
 ['你周末喜欢做什么？',new RegExp('^(?:我周末|周末我|周末|我)?(?:喜欢|常常|经常|一般)?(?:在家|去)?'+activity+'$','u')],
 ['你觉得这个电影怎么样？',/^(?:我觉得)?(?:还可以|一般般?|挺(?:好看|有趣|好|有意思)的|不怎么样|太无聊了|非常好看)$/u],
 ...['银行','公园'].map(name=>[name+'在哪儿？',new RegExp('^(?:'+name+')?(?:就在|在)?(?:'+place+'的?)?'+side+'$','u')]),
 ['你家离学校远吗？',/^(?:离学校(?:很|不|有点儿?)?远|不远很近|走路就到|有点儿远)$/u],
 ...['你怎么去上班？','你从家到公司怎么去？','你打算怎么去？'].map(q=>[q,new RegExp('^我?(?:每天|打算|想)?(?:从家)?'+transport+'(?:去公司|去上班|去|上班)?吧?$','u')]),
 ['你最喜欢什么中国菜？',/^(?:北京烤鸭|宫保鸡丁|麻婆豆腐|火锅|炒饭|西红柿炒鸡蛋|糖醋里脊|小笼包)$/u],
 ['这件衣服怎么样？',/^(?:我觉得)?(?:有点儿|挺|非常|真)(?:贵|便宜|好看|漂亮|大|小)的?$/u],
 ['你喜欢这件衣服吗？',/^(?:还可以|挺喜欢的|一般|不怎么喜欢|不喜欢这件|我很喜欢这件衣服)$/u],
 ['你星期六有空吗？',/^(?:这?(?:星期六|周六)我?|我)(?:可以|不行|没空|有空|没时间|有时间|没有时间|要上班|休息)$/u],
 ['我们一起做什么？',new RegExp('^(?:我们)?(?:一起)?去?'+activity+'吧?$','u')],
 ['你昨天做什么了？',/^(?:昨天我|我昨天|昨天|我)?(?:在家|在学校|在公司)?(?:工作|休息|睡觉|学习|看书|看电影|做饭|没做什么|什么都没做)了?$/u],
 ...['下个月','明天'].map(time=>['你'+time+'打算做什么？',new RegExp('^(?:'+time+'我?|我)?(?:还没想好|没有计划|(?:想|打算|准备|要)?(?:上班|学习|去'+city+'|'+activity+'))$','u')]),
 ['你为什么想学中文？',/^(?:为了(?:工作|学习|去中国(?:旅游|留学|工作)?)|工作需要|我对中文感兴趣)$/u],
 ['你哪儿不舒服？',/^我?(?:胃|头|肚子|嗓子|牙|背|腿|眼睛|耳朵)(?:有点儿?|很)?(?:疼|痛|不舒服)$/u],
 ['你现在想做什么？',/^(?:先)?(?:休息|喝水|睡觉|回家|去医院|看医生)(?:一下|一会儿)?$/u],
 ['周末要不要一起喝咖啡？',/^(?:这?周末我?)?(?:不行|没时间|可以啊|好呀|没问题|不了谢谢|下次吧)$/u],
 ['我们在哪儿见面？',new RegExp('^(?:我们)?(?:就在|在)?'+place+'(?:'+side+')?(?:见面?)?吧?$','u')],
 ['你来自哪里？',new RegExp('^(?:我是'+country+'人|'+country+'|'+city+')$','u')],
 ['你现在住在哪里？',new RegExp('^(?:我现在|我|现在)?在?(?:'+country+'|'+city+')$','u')]
]);

function offTopic(prompt,text){
 if(/(?:哪儿|哪里|怎么样|吗)$/u.test(text))return true;
 if(text.endsWith('什么')&&!text.endsWith('没做什么'))return true;
 if(/^(银行在哪儿|公园在哪儿|我们在哪儿见面)/u.test(prompt))return /^(?:银行|公园|我们)?在(?:吃饭|看电影|工作|睡觉|学习)$/u.test(text);
 if(/^(?:你怎么去上班|你从家到公司怎么去|你打算怎么去)/u.test(prompt))return /(?:坐|骑|开|开会|坐下)$/u.test(text);
 if(prompt==='你最喜欢什么中国菜？')return /(?:看电影|打球|游泳|跑步|听音乐)$/u.test(text);
 if(prompt==='这件衣服多少钱？')return /十十|百百|千千/u.test(text);
 if(prompt==='我们一起做什么？')return /^(?:我们)?(?:一起)?(?:去|想|看|吃|喝|逛)$/u.test(text);
 if(prompt==='你昨天做什么了？')return /^(?:我昨天|昨天我|昨天|我)?(?:去|没|听|看|学|喝|吃)$/u.test(text);
 return false;
}

export function acceptsLessonReply(question,input){
 if(!question)return false;
 const text=key(input);
 if(!text||requestsRepeat(input)||text===key(question.hanzi))return false;
 if(question.level===1&&/[\d一二三四五六七八九十][.,，。．、:/-][\d一二三四五六七八九十]/u.test(String(input).normalize('NFKC')))return false;
 if(text===key(question.example.zh)||matchCourseHint(question.hanzi,input,question.level))return true;
 if(question.level===2){
  if(variants.get(question.hanzi)?.test(text))return true;
  if(offTopic(question.hanzi,text))return false;
 }
 if(question.hanzi==='我们几点见面？')return meetingTime(input);
 if(question.hanzi==='你想喝什么？'||question.hanzi==='你想吃什么？')return cafeReply(text,question.hanzi==='你想喝什么？');
 if(question.level===1&&/(?:十十|百百)/u.test(text))return false;
 if(!question.accept.test(text))return false;
 if(question.hanzi==='明天几月几号？'){
  const [month,day]=text.replace(/^明天是?/,'').slice(0,-1).split('月').map(calendarNumber);
  return day>0&&day<=[31,29,31,30,31,30,31,31,30,31,30,31][month-1];
 }
 return true;
}
// A chat prompt comes from the last Panda turn. Guided calls pass the full
// question, so HSK2, lesson progress and voice-specific handling stay intact.
const chatCourseQuestions=new Map(Array.from({length:6},(_,i)=>
 lessonCallQuestions({level:1,lesson:i+2})).flat().map(q=>[key(q.hanzi),q]));
export function interpretPandaAnswer(prompt,input){
 const chat=typeof prompt==='string';
 if(chat&&/[?？]$/u.test(String(input??'').trim()))return null;
 const hanzi=chat?prompt:prompt?.hanzi;
 if(!hanzi)return null;
 if(key(hanzi)==='你好吗'){
  const mood=wellbeingMood(input);
  return mood?{spoken:null,toneVerified:false,reviewed:null,mood}:null;
 }
 const question=chat?chatCourseQuestions.get(key(hanzi)):prompt?.accept?prompt:null;
 if(question){
  if(!acceptsLessonReply(question,input))return null;
  const ex=matchCourseHint(question.hanzi,input,question.level)||question.example;
  const spoken=key(input)===key(ex.zh)?{known:true,pinyin:ex.py,translation:ex.ru}:null;
  return {spoken,toneVerified:false,reviewed:null};
 }
 const reviewed=reviewedBeginnerReply(hanzi,input);
 return reviewed?{spoken:{known:true,pinyin:reviewed.py,translation:reviewed.ru},toneVerified:false,reviewed}:null;
}
export const isLessonCallQuestion=(prompt,speech)=>key(prompt?.hanzi)===key(speech);

// An interim browser result is weaker than a final transcript. Use only
// already reviewed, complete replies for this exact guided question.
export function acceptsGuidedInterimReply(question,input){
 const text=key(input);
 if(!question||!/^\p{Script=Han}{2,40}$/u.test(text)||text===key(question.hanzi))return false;
 return text===key(question.example.zh)||!!matchCourseHint(question.hanzi,input,question.level);
}

// Only advance on a complete reply. Keep the tone of the acknowledgement appropriate.
export function wellbeingMood(input){
 const reply=key(input).replace(/^(?:你好|您好|嗨|哈喽)?我?(?:今天|最近)?/u,'')
  .replace(/(?:谢谢你?)?(?:你呢|您呢)?$/u,'');
 if(/^(?:很好|挺好(?:的)?|不错|好|非常好|特别好|太好了)$/u.test(reply))return 'positive';
 if(/^(?:还好|还行(?:吧)?|一般(?:般)?|马马虎虎|还可以|不忙)$/u.test(reply))return 'neutral';
 if(/^(?:不好|不太好|不怎么好|不舒服|(?:有点儿?|很|太)?(?:累|忙)了?)$/u.test(reply))return 'negative';
 return null;
}

// Directional ASR confusions in course vocabulary. Never apply to typed input.
// One edit is allowed, and only a complete answer for this prompt can win.
const speechSpellings=[
 ['在加工作','在家工作'],['公私工作','公司工作'],['学校工做','学校工作'],
 ['散布','散步'],['去公元','去公园'],['用店脑','用电脑'],['用电恼','用电脑'],
 ['是老是','是老师'],['下宇','下雨'],
 ['听因乐','听音乐'],['听音音乐','听音乐'],['听音悦','听音乐'],
 ['游永','游泳'],['跑部','跑步'],['看输','看书'],['电应','电影'],
 ['休西','休息'],['头滕','头疼'],['上斑','上班'],
 ['门扣','门口'],['喝咖非','喝咖啡'],['地帖','地铁']
];
const protectedSpeech=/[不没无别未零〇一二两三四五六七八九十百千万几点半刻分秒时周月年号天\d]/gu;
export function cleanLocalReply(question,raw){
 if(!question||!raw)return raw;
 const text=key(raw);
 if(text.length<2||text.length>44)return raw;
 const reviewed=new Set(courseHintsFor(question.hanzi,question.level).map(a=>key(a.zh)));
 if(!reviewed.size||reviewed.has(text))return raw;
 const candidates=new Set();
 // The phone can drop the initial consonant in 电脑. Keep the speaker's polarity.
 if(question.hanzi==='你会用电脑吗？'&&/^我?(?:还|现在)?(?:不太|不)?会用眼脑$/u.test(text)){
  candidates.add(text.replace(/眼脑$/u,'电脑'));
 }
 for(const [heard,word] of speechSpellings){
  if(!text.includes(heard))continue;
  const candidate=text.replace(heard,word);
  if(reviewed.has(candidate))candidates.add(candidate);
 }
 // A repeated multi-character word may be a decoder echo.
 for(let size=2;size<=4;size++){
  for(let i=0;i+2*size<=text.length;i++){
   const word=text.slice(i,i+size);
   if(!text.startsWith(word,i+size)||/[不没无别未零一二两三四五六七八九十百千万\d]/u.test(word))continue;
   const candidate=text.slice(0,i)+text.slice(i+size);
   if(reviewed.has(candidate))candidates.add(candidate);
  }
 }
 if(candidates.size!==1)return raw;
 const [candidate]=candidates;
 const protectedPart=s=>(s.replace(/^今天天天天气/u,'今天天气').match(protectedSpeech)||[]).join('');
 return protectedPart(candidate)===protectedPart(text)?candidate:raw;
}

// Never infer the missing number or substitute a second time for the first.
export async function voiceClarification(question,raw,recheck){
 const prompt=question?.hanzi,text=key(raw);
 if(!prompt||!text)return '';
 if(prompt==='你在哪里工作？'&&!requestsRepeat(text)&&!acceptsLessonReply(question,cleanLocalReply(question,text))){
  if(/^(?:我现在|现在我|我|现在)?(?:工作|上班)$/u.test(text))return 'workDetail';
  return /^(?:我)?(?:现在)?(?:没有|没)$/u.test(text)?'workNegative':'workPlace';
 }
 if((prompt==='今天星期几？'||prompt==='你星期几有空？')&&/^(?:我|今天是?)?(?:星期|周|礼拜)$/u.test(text))return 'weekday';
 if(prompt==='你家有几口人？'&&/^(?:我家有)?我?口人$/u.test(text))return 'count';
 if(prompt==='今天有风吗？'&&/^(?:今天)?梅峰$/u.test(text))return 'wind';
 if(prompt!=='我们几点见面？'||!text.includes('点半')||!meetingTime(raw))return '';
 const other=await recheck();
 if(!other||!meetingTime(other))return 'time';
 const time=t=>key(t).replace(/^我们/u,'').replace(/(?:见面?)?吧?$/u,'').replace('两','二');
 return time(raw)===time(other)?'':'time';
}
