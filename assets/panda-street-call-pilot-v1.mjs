/* Lesson-one call pilot. This is not a tone validator or a course unlock. */
export const STREET_CALL_TURNS=Object.freeze([
 {prompt:{zh:'哈喽！最近怎么样？',py:'Hālou! Zuìjìn zěnmeyàng?',ru:'Привет! Как дела в последнее время?'},model:{zh:'挺好的！',py:'Tǐng hǎo de!',ru:'Вполне хорошо!'},audio:'挺好的！',answers:/^(?:哈喽|嗨|你好)?(?:我)?(?:最近|今天)?(?:挺好的?|好|还行吧?|还好|很好|不错|凑合吧?|还是老样子|老样子|一般般?|不太好|不好|有点[儿]?累|很累|太累了|累|有点[儿]?忙|很忙|忙|还不错|还可以|挺不错的|不怎么样|不开心|心情不好)(?:(?:你|您)呢)?$/},
 {prompt:{zh:'最近忙啥呢？',py:'Zuìjìn máng shá ne?',ru:'Чем занят в последнее время?'},model:{zh:'我有点忙。',py:'Wǒ yǒudiǎn máng.',ru:'Я немного занят.'},audio:'我有点忙。',answers:/^(?:(?:我)?(?:最近|今天|现在)?(?:有点忙|很忙|没啥(?:安排)?|没什么(?:安排)?|不忙|忙着(?:工作|学习)|在(?:工作|学习)|工作|学习|上班|上学|没事[儿]?))(?:呢)?$/},
 {prompt:{zh:'先走啦！',py:'Xiān zǒu la!',ru:'Ну, я пошёл!'},model:{zh:'回头聊！',py:'Huítóu liáo!',ru:'Потом поболтаем!'},audio:'回头聊！',answers:/^(?:好[啊的]?)?(?:回头聊|拜拜|再见|改天聊|下次聊|明天见)(?:拜拜)?$/}
]);
const clean=text=>String(text??'').normalize('NFC').replace(/[\s\p{P}]/gu,'');
// Help commands never count as answers or advance practice.
function helpIntent(value){
 if(/^(?:请|麻烦你)?(?:你)?(?:能不能|能|可以)?(?:说慢一点[儿]?|说慢一些|慢一点[儿]?说|慢一点[儿]?|慢点[儿]?说|慢点[儿]?|说得慢一点[儿]?)(?:吗|吧|好吗)?$/.test(value))return 'slow';
 if(/^(?:请|麻烦你)?(?:你)?(?:能不能|能|可以)?(?:再说一遍|再说一次|重复一遍|重复一下|重复一次|再说一下)(?:吗|吧|好吗)?$/.test(value))return 'repeat';
 if(/^(?:请)?(?:你)?(?:能|可以)?(?:正常速度|恢复正常速度|说快一点[儿]?)(?:吗|吧)?$/.test(value))return 'normal';
 return null;
}
// These reviewed branches keep the question tied to the learner's meaning.
const tiredTurn={
 prompt:{zh:'你今天为什么这么累？',py:'Nǐ jīntiān wèishénme zhème lèi?',ru:'Почему ты сегодня так устал?'},
 model:{zh:'工作太忙了。',py:'Gōngzuò tài máng le.',ru:'Слишком много работы.'},
 answers:/^(?:(?:因为)?(?:我)?(?:今天)?(?:工作|学习|上班|上学)(?:太忙了|很忙|太累了|很累|了)?|没睡好|睡得不好|没休息好|不知道|不想说)$/
};
const badTurn={
 prompt:{zh:'怎么了？',py:'Zěnme le?',ru:'Что случилось?'},
 model:{zh:'我有点儿累。',py:'Wǒ yǒudiǎnr lèi.',ru:'Я немного устал.'},
 answers:/^(?:(?:我)?(?:今天)?(?:不开心|心情不好|有点[儿]?累|很累|很忙|工作太忙了|生病了)|没什么|没事[儿]?|不想说|不知道|工作|学习)$/
};
// Optional themed sessions. Keep the original three-turn call as the default.
const turn=(zh,py,ru,mzh,mpy,mru,answers)=>({prompt:{zh,py,ru},model:{zh:mzh,py:mpy,ru:mru},audio:mzh,answers});
// Mission roles are practice simulations; prices and menu choices are fictional.
export const STREET_MISSIONS=Object.freeze({
 taxi:Object.freeze({role:'Таксист',goal:'Назови место назначения, скажи, торопишься ли ты, и попроси остановиться.'}),
 streetmeet:Object.freeze({role:'Новый знакомый',goal:'Представься, расскажи, учишь ли китайский, и согласись или откажись обменяться контактами. Не вводи реальные контакты.'}),
 restaurant:Object.freeze({role:'Официант',goal:'Закажи блюдо, выбери напиток и попроси счёт.'}),
 shop:Object.freeze({role:'Продавец',goal:'Выбери товар, уточни количество и способ оплаты.'})
});
const restaurantBill=turn('您还需要什么？','Nín hái xūyào shénme?','Что-нибудь ещё?','买单，谢谢。','Mǎidān, xièxie.','Счёт, пожалуйста.',/^(?:(?:请)?(?:买单|结账|算账)(?:谢谢)?|不用了(?:谢谢)?|不要了(?:谢谢)?|(?:我)?还(?:想)?要(?:[一二两三四五六七八九十1-9](?:碗|份|盘|个|杯|瓶))?(?:汤|面条|面|米饭|饺子|包子|茶|水|咖啡|果汁))(?:谢谢)?$/);
const restaurantFinalBill=turn('您现在要买单吗？','Nín xiànzài yào mǎidān ma?','Хотите сейчас оплатить счёт?','买单，谢谢。','Mǎidān, xièxie.','Счёт, пожалуйста.',/^(?:(?:我)?(?:要|想要)?(?:请)?(?:买单|结账|算账)|要|好|好的|是的|可以)(?:谢谢)?$/);
const restaurantSpice=turn('要辣的吗？','Yào là de ma?','Острое хотите?','不要辣。','Bú yào là.','Не острое.',/^(?:要辣的?|不要辣的?|不辣|微辣|一点[儿]?辣|少辣|可以辣|不吃辣|吃辣|(?:麻烦)?少放点[儿]?辣)$/);
const shopPay=turn('您怎么付款？','Nín zěnme fùkuǎn?','Как будете платить?','用现金。','Yòng xiànjīn.','Наличными.',/^(?:(?:我)?(?:用)?(?:现金|支付宝|微信(?:支付)?|银行卡|信用卡)|刷卡|扫码(?:支付)?|付现金)$/);
const missions={
 taxi:Object.freeze([
  turn('您好，您去哪儿？','Nín hǎo, nín qù nǎr?','Здравствуйте, куда едем?','我去机场。','Wǒ qù jīchǎng.','Я еду в аэропорт.',/^(?:我)?(?:想|要)?(?:去|到)?(?:机场|车站|地铁站|火车站|高铁站|酒店|宾馆|学校|医院|商场|超市|市中心|家|公司|这个地方|这里|那里|这个地址)(?:谢谢)?$/),
  turn('您着急吗？','Nín zháojí ma?','Вы торопитесь?','不着急。','Bù zháojí.','Не тороплюсь.',/^(?:我)?(?:着急|很着急|有点[儿]?着急|赶时间|不着急|不急|不赶时间|慢慢开|请快一点[儿]?|请慢一点[儿]?)(?:谢谢)?$/),
  turn('到了，您在哪儿下车？','Dào le, nín zài nǎr xiàchē?','Приехали, где вам выйти?','就在这里下车。','Jiù zài zhèlǐ xiàchē.','Выйду прямо здесь.',/^(?:我)?(?:就)?(?:在)?(?:这里|这儿|那里|那儿|前面|路口|门口|酒店门口|机场门口)(?:下车|停|停车)?(?:就行|可以了)?(?:谢谢)?$/)
 ]),
 streetmeet:Object.freeze([
  turn('哈喽！你叫什么呀？','Hālou! Nǐ jiào shénme ya?','Привет! Как тебя зовут?','我叫小明。','Wǒ jiào Xiǎomíng.','Меня зовут Сяомин.',/^(?:(?:我叫|叫我|我的名字是)[\p{Script=Han}]{1,12}|安东|小明|小红|安娜|大卫|李明|王芳|张伟)$/u),
  turn('你也学中文啊？','Nǐ yě xué Zhōngwén a?','Ты тоже учишь китайский?','对啊，刚学。','Duì a, gāng xué.','Да, только начал.',/^(?:我)?(?:对啊|对|是的|学|学中文|学汉语|刚学|刚开始学|对啊刚学|在学|正在学|不学|没学|还没学)$/),
  turn('加个微信？','Jiā ge Wēixìn?','Добавимся в WeChat?','行啊！','Xíng a!','Давай!',/^(?:行啊?|好啊?|好的|可以|没问题|当然可以|不行|不方便|不加|不用了|不好意思不方便|我没有微信|没有微信|我不用微信)$/)
 ]),

 restaurant:Object.freeze([
  turn('您好，您想吃什么？','Nín hǎo, nín xiǎng chī shénme?','Здравствуйте, что будете есть?','我要一碗面。','Wǒ yào yì wǎn miàn.','Мне миску лапши.',/^(?:(?:我)?(?:想吃|想要|要|给我来|来|请给我|给我)?(?:[一二两三四五六七八九十1-9]?(?:碗|份|盘|个))?(?:面条|面|牛肉面|米饭|饺子|包子|炒饭|鸡肉|牛肉|鱼|蔬菜|汤))(?:吧)?(?:谢谢)?$/),
  turn('您想喝什么？','Nín xiǎng hē shénme?','Что будете пить?','我要一杯茶。','Wǒ yào yì bēi chá.','Мне чашку чая.',/^(?:(?:我)?(?:想喝|想要|要|来|请给我|给我)?(?:[一二两三四五六七八九十1-9](?:杯|瓶|壶))?(?:茶|绿茶|红茶|水|矿泉水|咖啡|果汁|可乐|牛奶)|不用了|不喝|不要饮料)(?:谢谢)?$/),
  restaurantBill
 ]),
 shop:Object.freeze([
  turn('您好，您想买什么？','Nín hǎo, nín xiǎng mǎi shénme?','Здравствуйте, что хотите купить?','我想买苹果。','Wǒ xiǎng mǎi píngguǒ.','Хочу купить яблоки.',/^(?:(?:我)?(?:想买|要买|买|要|想要)?(?:苹果|香蕉|橙子|梨|面包|鸡蛋|牛奶|水|茶|咖啡|米饭|米|衣服|裤子|鞋|鞋子|这件衣服|这双鞋|这个|那个))(?:谢谢)?$/),
  turn('您要多少？','Nín yào duōshao?','Сколько вам нужно?','我要两个。','Wǒ yào liǎng ge.','Мне два.',/^(?:我)?(?:想要|要|买|来)?(?:[一二两三四五六七八九十]{1,3}|[1-9]\d?)(?:个|斤|公斤|瓶|袋|件|双|盒|份)?$/),
  shopPay
 ])
};
const missionPriceQuestion=/^(?:请问)?(?:这个|那个|一斤|一公斤|苹果|香蕉|这件衣服|这双鞋|一碗面|这碗面|面条|牛肉面)?(?:多少钱|什么价钱|怎么卖|多少钱一斤)$/;


const transportTransfer=turn('你需要换车吗？','Nǐ xūyào huàn chē ma?','Тебе нужна пересадка?','不需要换车。','Bù xūyào huàn chē.','Пересадка не нужна.',/^(?:我)?(?:需要|要|不用|不需要|不要)?换车$|^(?:需要|要|不需要|不用|不换车|换一次车|换两次车)$/);
const workTask=turn('你今天有什么任务？','Nǐ jīntiān yǒu shénme rènwu?','Какие у тебя сегодня задачи?','我今天要发邮件。','Wǒ jīntiān yào fā yóujiàn.','Сегодня нужно отправить письмо.',/^(?:我)?(?:今天)?(?:要|需要|得|正在|在)?(?:发邮件|开会|准备会议|完成任务|帮助同事|学习|练习中文|回答问题|工作|没有任务|没任务|没什么)$/);
const shopColor=turn('您喜欢什么颜色？','Nín xǐhuan shénme yánsè?','Какой цвет вам нравится?','我喜欢黑色。','Wǒ xǐhuan hēisè.','Мне нравится чёрный.',/^(?:我)?(?:喜欢|想要|要)?(?:黑色|白色|红色|蓝色|绿色|黄色|灰色|棕色|粉色|黑的|白的|红的|蓝的|都可以|什么颜色都可以)$/);
const shopSize=turn('您要什么尺码？','Nín yào shénme chǐmǎ?','Какой размер вам нужен?','我要大号。','Wǒ yào dà hào.','Мне нужен большой размер.',/^(?:我)?(?:要|想要|穿)?(?:小号|中号|大号|加大号|[sSmMlL]|[xX][lL]|[一二三四五六七八九十]{1,4}号|\d{2}号|不知道|还不知道)$/);


// Contextual grammar: full constructions and meaningful short answers share the same task.
const futureReason=turn('你为什么学习中文？','Nǐ wèishénme xuéxí Zhōngwén?','Почему ты учишь китайский?','因为我喜欢中文。','Yīnwèi wǒ xǐhuan Zhōngwén.','Потому что мне нравится китайский.',/^(?:因为)?(?:我)?(?:喜欢中文|喜欢汉语|喜欢中国|想去中国|想在中国工作|想和中国人聊天|工作需要|为了工作|为了旅游|有兴趣|有意思|不知道|不想说)$/);
const futureCondition=turn('如果明天有空，你做什么？','Rúguǒ míngtiān yǒu kòng, nǐ zuò shénme?','Если завтра будет время, что ты сделаешь?','我就去公园。','Wǒ jiù qù gōngyuán.','Тогда пойду в парк.',/^(?:如果明天有空)?(?:我)?(?:就|想|要|打算)?(?:去公园|去超市|去图书馆|去中国|看书|学习|学中文|练习中文|运动|跑步|游泳|休息|见朋友|看电影|不知道|还没想好)$/);
const choiceCompare=turn('地铁和公交车，哪个更方便？','Dìtiě hé gōngjiāochē, nǎ ge gèng fāngbiàn?','Метро или автобус — что удобнее?','地铁比公交车方便。','Dìtiě bǐ gōngjiāochē fāngbiàn.','Метро удобнее автобуса.',/^(?:(?:我觉得)?(?:地铁|公交车)(?:更|比较)?方便|(?:我觉得)?地铁比公交车(?:更)?方便|(?:我觉得)?公交车比地铁(?:更)?方便|地铁|公交车|一样方便|都方便|不知道)$/);
const choiceConcession=turn('不管天气好还是不好，你都会运动吗？','Bùguǎn tiānqì hǎo háishi bù hǎo, nǐ dōu huì yùndòng ma?','Будешь заниматься спортом независимо от погоды?','不管天气好还是不好，我都会运动。','Bùguǎn tiānqì hǎo háishi bù hǎo, wǒ dōu huì yùndòng.','Буду заниматься спортом при любой погоде.',/^(?:会|不会|不一定|看天气|(?:我)?(?:都)?(?:会|不会)运动|(?:不管天气好还是不好|不管下雨还是晴天)(?:我)?都(?:会|不会|要)运动|天气好(?:我)?就运动(?:天气不好(?:我)?就不运动)?)$/);
const causeParts=/^因为((?:我)?(?:喜欢中文|喜欢汉语|喜欢中国|想去中国|想在中国工作|想和中国人聊天|工作需要))所以((?:我)?(?:每天|常常|经常)?(?:学习中文|学中文|学习汉语|学汉语|学习|练习中文|练习汉语|练习))$/;
function grammarDetails(current,value,parts){
 if(current===futureReason||current===learnWhy){
  const m=value.match(causeParts);
  if(m)return {structure:'cause',cause:m[1],result:m[2]};
 }
 if(current===futureCondition){
  const m=value.match(/^如果(明天有空)(?:我)?就(.+)$/);
  if(m&&current.answers.test(m[2]))return {structure:'condition',condition:m[1],result:m[2]};
 }
 if(current===choiceCompare){
  const m=value.match(/^(?:我觉得)?(地铁|公交车)比(地铁|公交车)(?:更)?方便$/);
  if(m&&m[1]!==m[2])return {structure:'comparison',preferred:m[1],other:m[2],property:'方便'};
 }
 if(current===choiceConcession){
  const m=value.match(/^不管(天气好|下雨)还是(不好|晴天)(?:我)?都((?:会|不会|要)运动)$/);
  if(m&&current.answers.test(value))return {structure:'concession',first:m[1],second:m[2],result:m[3]};
 }
 if(parts&&/^(?:我)?(?:每天)?(?:早上)?先/.test(value)&&/再/.test(value))return {structure:'sequence',steps:parts.slice()};
 return null;
}

export const STREET_CALL_TOPICS=Object.freeze({
 ...missions,
 future:Object.freeze([
  turn('你下个月打算做什么？','Nǐ xià ge yuè dǎsuàn zuò shénme?','Что планируешь делать в следующем месяце?','我打算去上海。','Wǒ dǎsuàn qù Shànghǎi.','Собираюсь в Шанхай.',/^(?:我)?(?:下个月)?(?:打算|想|要|准备|希望)?(?:下个月)?(?:去上海|去北京|去中国|旅游|旅行|学习中文|学中文|提高中文水平|工作|休息|看朋友|没有计划|没计划|还没想好)$/),
  futureReason,futureCondition,STREET_CALL_TURNS[2]
 ]),
 choices:Object.freeze([choiceCompare,choiceConcession,STREET_CALL_TURNS[2]]),


 transport:Object.freeze([
  turn('你怎么去上班？','Nǐ zěnme qù shàngbān?','Как ты добираешься до работы?','我坐地铁去上班。','Wǒ zuò dìtiě qù shàngbān.','Я езжу на работу на метро.',/^(?:我)?(?:每天|常常|一般|通常)?(?:坐(?:地铁|公交车|公共汽车|出租车|火车)|骑车|骑自行车|走路|步行|开车)(?:去(?:上班|公司|工作))?$|^(?:我)?(?:在家工作|不上班|不工作|没工作|退休了?)$/),
  turn('路上需要多久？','Lùshang xūyào duōjiǔ?','Сколько времени занимает дорога?','需要一个小时。','Xūyào yí ge xiǎoshí.','Нужен час.',/^(?:我)?(?:路上)?(?:大概|差不多|需要|要|大约)?(?:半个小时|一个半小时|[一二两三四五六七八九十]{1,3}(?:个)?小时|[一二两三四五六七八九十]{1,3}分钟|\d{1,3}(?:分钟|个?小时))$/),
  STREET_CALL_TURNS[2]
 ]),
 workstudy:Object.freeze([
  turn('你会用电脑吗？','Nǐ huì yòng diànnǎo ma?','Ты умеешь пользоваться компьютером?','会，我会用电脑。','Huì, wǒ huì yòng diànnǎo.','Да, умею.',/^(?:会|不会|不太会|会一点[儿]?|(?:会|不会)?(?:我)?(?:会|不会|不太会)用电脑)$/),
  turn('你今天忙吗？','Nǐ jīntiān máng ma?','Ты сегодня занят?','我今天很忙。','Wǒ jīntiān hěn máng.','Я сегодня очень занят.',/^(?:我)?(?:今天)?(?:忙|很忙|有点[儿]?忙|太忙了|不忙|不太忙|有空|没空)$/),
  STREET_CALL_TURNS[2]
 ]),

 directions:Object.freeze([
  turn('地铁站在哪儿？','Dìtiězhàn zài nǎr?','Где станция метро?','就在前面。','Jiù zài qiánmiàn.','Прямо впереди.',/^(?:地铁站)?(?:就)?(?:在)?(?:前面|后面|左边|右边|附近|学校旁边|医院旁边|银行旁边|公园旁边)$/),
  turn('怎么走？','Zěnme zǒu?','Как пройти?','一直走。','Yìzhí zǒu.','Идите прямо.',/^(?:从这儿|从这里|到前面)?(?:一直走|直走|往前走|往左拐|往右拐|向左转|向右转|左转|右转)$/),
  turn('远不远？','Yuǎn bu yuǎn?','Далеко?','不远，五分钟。','Bù yuǎn, wǔ fēnzhōng.','Недалеко, пять минут.',/^(?:不远|很近|很远|有点远|远|近)(?:(?:走|要|需要)?(?:[一二两三四五六七八九十]{1,3}|\d{1,2})分钟)?$/),
  STREET_CALL_TURNS[2]
 ]),
 meetings:Object.freeze([
  turn('你明天有空吗？','Nǐ míngtiān yǒu kòng ma?','Ты завтра свободен?','有空啊！','Yǒu kòng a!','Да, есть время!',/^(?:我)?(?:明天)?(?:上午|下午|晚上)?(?:有空|没空|没有空|有时间|没时间|很忙|忙|不忙|不一定|可能有空)(?:啊|呀|呢|吧)?$/),
  turn('一起吃饭吧！','Yìqǐ chīfàn ba!','Давай поедим вместе!','行啊，没问题！','Xíng a, méi wèntí!','Давай, без проблем!',/^(?:行|好|可以|没问题|行啊没问题|好我们一起去吧|不行|不方便|不想去|下次吧)(?:啊|呀|吧)?$/),
  turn('几点见？','Jǐ diǎn jiàn?','Во сколько встретимся?','七点见！','Qī diǎn jiàn!','До встречи в семь!',/^(?:明天|星期[一二三四五六日天])?(?:早上|上午|下午|晚上)?(?:[一二两三四五六七八九十]{1,3}|\d{1,2})点(?:半)?(?:见面|见)?$/),
  turn('在哪儿见？','Zài nǎr jiàn?','Где встретимся?','门口见！','Ménkǒu jiàn!','Встретимся у входа!',/^(?:我们)?(?:在)?(?:门口|学校门口|餐厅门口|地铁站|公园|咖啡店|餐厅|公司|这里|那儿)(?:见面|见|等你)?$/),
  STREET_CALL_TURNS[2]
 ]),
 yesterday:Object.freeze([
  turn('你昨天做什么了？','Nǐ zuótiān zuò shénme le?','Что ты вчера делал?','我昨天看了电影。','Wǒ zuótiān kàn le diànyǐng.','Вчера смотрел фильм.',/^(?:我)?(?:昨天)?(?:已经)?(?:看了电影|看电影了?|看了书|看书了?|上班了?|工作了?|学习了?|去了超市|去超市了?|吃了饭|做了饭|休息了?|睡觉了?|没做什么|什么也没做)$/),
  turn('你昨天上班了吗？','Nǐ zuótiān shàngbān le ma?','Ты вчера работал?','没有，我昨天没有上班。','Méiyǒu, wǒ zuótiān méiyǒu shàngbān.','Нет, вчера не работал.',/^(?:(?:没有|没|是的|对|上了|上班了)?(?:我)?(?:昨天)?(?:上班了?|工作了?|没(?:有)?上班|没(?:有)?工作)|没有|没|上了|是的|对)$/),
  turn('你去过上海吗？','Nǐ qù guo Shànghǎi ma?','Ты когда-нибудь бывал в Шанхае?','去过，我去过上海。','Qù guo, wǒ qù guo Shànghǎi.','Да, бывал.',/^(?:(?:去过|没有|没去过)?(?:我)?(?:去过|没去过|没有去过)上海|去过|没去过|没有|还没去过|从来没去过)$/),
  STREET_CALL_TURNS[2]
 ]),

 plans:Object.freeze([
  turn('你晚上有什么计划？','Nǐ wǎnshang yǒu shénme jìhuà?','Какие у тебя планы на вечер?','我打算去超市。','Wǒ dǎsuàn qù chāoshì.','Я собираюсь в супермаркет.',/^(?:我)?(?:晚上)?(?:想|要|打算|准备)?(?:去(?:超市|商店|公园|电影院|朋友家|餐厅|医院|学校|中国)|休息|睡觉|看书|看电视|回家|吃饭|做饭|学习|工作|上班|运动|散步|见朋友|没有计划|没计划|没什么|没啥|还没想好)$/),
  STREET_CALL_TURNS[2]
 ]),

 family:Object.freeze([
  turn('你家有几口人？','Nǐ jiā yǒu jǐ kǒu rén?','Сколько человек в твоей семье?','我家有三口人。','Wǒ jiā yǒu sān kǒu rén.','В моей семье три человека.',/^(?:(?:我家)?(?:有)?(?:[一二两三四五六七八九十]{1,3}|[1-9]\d?)(?:口|个)?(?:人)?|我一个人|一个人住)$/),
  turn('你有兄弟姐妹吗？','Nǐ yǒu xiōngdì jiěmèi ma?','У тебя есть братья или сёстры?','我有一个姐姐。','Wǒ yǒu yí ge jiějie.','У меня есть старшая сестра.',/^(?:(?:我)?(?:有|没有|没|没有兄弟姐妹|没有哥哥姐姐|没有弟弟妹妹|是独生子女)|(?:我)?(?:有)?(?:[一二两三四五六七八九十1-9](?:个|位)?)?(?:哥哥|弟弟|姐姐|妹妹|兄弟|姐妹|哥哥和姐姐|哥哥和妹妹|弟弟和姐姐|弟弟和妹妹)|独生子女|我是独生子女)$/),
  STREET_CALL_TURNS[2]
 ]),
 hobby:Object.freeze([
  turn('你平时喜欢做什么？','Nǐ píngshí xǐhuan zuò shénme?','Что ты обычно любишь делать?','我喜欢听音乐。','Wǒ xǐhuan tīng yīnyuè.','Я люблю слушать музыку.',/^(?:我)?(?:平时)?(?:很|最|比较)?(?:喜欢|爱)?(?:听音乐|唱歌|跳舞|看书|阅读|看电影|看电视|跑步|游泳|运动|打篮球|踢足球|旅游|旅行|画画|做饭|学中文|学习中文|玩游戏|摄影|拍照|看电视剧|打球|散步|睡觉|没有爱好|没什么爱好)$/),
  turn('你周末有空吗？','Nǐ zhōumò yǒu kòng ma?','Ты свободен на выходных?','我有空。','Wǒ yǒu kòng.','Я свободен.',/^(?:我)?(?:周末)?(?:有空|没空|没有空|不忙|很忙|忙|有时间|没时间|没有时间|可以|不可以|不一定|可能有空)$/),
  STREET_CALL_TURNS[2]
 ]),

 intro:Object.freeze([
  turn('我叫小明，你呢？','Wǒ jiào Xiǎomíng, nǐ ne?','Меня зовут Сяомин, а тебя?','我叫小明。','Wǒ jiào Xiǎomíng.','Меня зовут Сяомин.',/^(?:(?:我叫|我的名字叫|我的名字是|叫我)[\p{Script=Han}]{1,12}|安东|小明|小红|安娜|大卫|李明|王芳|张伟)$/u),
  turn('你哪儿人啊？','Nǐ nǎr rén a?','Ты откуда?','我是俄罗斯人。','Wǒ shì Éluósī rén.','Я из России.',/^(?:我)?(?:是|来自|从)?(?:俄罗斯|中国|吉尔吉斯斯坦|哈萨克斯坦|乌兹别克斯坦|白俄罗斯|乌克兰|德国|法国|美国|英国|日本|韩国|荷兰|蒙古|印度|泰国|越南|北京|上海|莫斯科)(?:人|来的|来)?$/),
  turn('你住在哪里？','Nǐ zhù zài nǎlǐ?','Где ты живёшь?','我住在北京。','Wǒ zhù zài Běijīng.','Я живу в Пекине.',/^(?:我)?(?:住在|住|在)?(?:俄罗斯|中国|吉尔吉斯斯坦|哈萨克斯坦|乌兹别克斯坦|白俄罗斯|乌克兰|德国|法国|美国|英国|日本|韩国|荷兰|北京|上海|广州|深圳|杭州|成都|莫斯科|圣彼得堡|比什凯克|奥什|家里|学校附近)(?:市)?$/),
  turn('你学中文吗？','Nǐ xué Zhōngwén ma?','Ты учишь китайский?','我学中文。','Wǒ xué Zhōngwén.','Я учу китайский.',/^(?:我)?(?:正在学中文|在学中文|学中文|学|学汉语|是的|对|不学|没学|还没学|刚学|刚开始学|学了一点[儿]?)$/),
  STREET_CALL_TURNS[2]
 ]),

 daily:Object.freeze([
  turn('你吃饭了吗？','Nǐ chīfàn le ma?','Ты уже поел?','吃了。','Chī le.','Уже поел.',/^(?:吃了|吃过了?|还没(?:吃)?|没吃|没有|已经吃了|我(?:已经)?吃了|我还没吃|还没呢|我还没吃饭呢)$/),
  turn('你早上做什么？','Nǐ zǎoshang zuò shénme?','Что ты делаешь утром?','我早上上班。','Wǒ zǎoshang shàngbān.','Утром я иду на работу.',/^(?:我)?(?:每天)?(?:早上|上午)?(?:先|常常|经常|通常|一般|有时候)?(?:吃早饭|吃早餐|吃饭|洗脸|刷牙|喝茶|喝咖啡|起床|睡觉|去上班|上班|工作|学习|上学|跑步|运动|看书|做饭|休息|什么也不做)(?:了)?$/),
  turn('你晚上做什么？','Nǐ wǎnshang zuò shénme?','Что ты делаешь вечером?','没啥。','Méi shá.','Ничего особенного.',/^(?:我)?(?:每天)?(?:晚上)?(?:先|常常|经常|通常|一般|有时候)?(?:看电视|看电视剧|看电影|看书|睡觉|吃饭|吃晚饭|做饭|回家|休息|下班|上班|工作|学习|运动|散步|玩手机|没啥|没什么|什么也不做)(?:了)?$/),
  STREET_CALL_TURNS[2]
 ]),
 work:Object.freeze([
  turn('你做什么工作？','Nǐ zuò shénme gōngzuò?','Кем ты работаешь?','我是老师。','Wǒ shì lǎoshī.','Я учитель.',/^(?:(?:我)?(?:是|当|做)?(?:老师|医生|学生|工人|司机|工程师|服务员|经理|厨师|销售|程序员|护士|老板|警察|会计|没有工作|没工作|不工作|退休了?)|(?:我)?在(?:一家)?(?:餐厅|饭店|公司|工厂|学校|医院|商店|超市|办公室|家里|银行|酒店|仓库)(?:工作|上班))$/),
  turn('你晚上有什么计划？','Nǐ wǎnshang yǒu shénme jìhuà?','Какие у тебя планы на вечер?','没啥。','Méi shá.','Ничего особенного.',/^(?:我)?(?:晚上)?(?:想|要|打算|准备)?(?:休息|睡觉|看书|看电视|回家|吃饭|做饭|学习|工作|上班|运动|散步|没啥|没什么|没有计划|没计划)$/),
  STREET_CALL_TURNS[2]
 ])
});

const siblingCount=turn('你有几个兄弟姐妹？','Nǐ yǒu jǐ ge xiōngdì jiěmèi?','Сколько у тебя братьев и сестёр?','我有两个。','Wǒ yǒu liǎng ge.','У меня двое.',/^(?:我)?(?:有)?(?:[一二两三四五六七八九十]{1,3}|[1-9]\d?)(?:个|位)?(?:兄弟姐妹|哥哥|姐姐|弟弟|妹妹)?$/);
const hobbyWhy=turn('你为什么喜欢这个爱好？','Nǐ wèishénme xǐhuan zhège àihào?','Почему тебе нравится это увлечение?','因为很有意思。','Yīnwèi hěn yǒuyìsi.','Потому что это интересно.',/^(?:因为)?(?:我)?(?:觉得)?(?:很)?(?:有意思|有趣|好玩|开心|快乐|放松|能放松|对身体好|对健康好|喜欢|不知道|不想说)$/);

const learnWhy=turn('你为什么想学中文？','Nǐ wèishénme xiǎng xué Zhōngwén?','Почему ты хочешь учить китайский?','我想去中国。','Wǒ xiǎng qù Zhōngguó.','Я хочу поехать в Китай.',/^(?:因为)?(?:我)?(?:想去中国|想去中国旅游|想在中国工作|想和中国人聊天|喜欢中文|喜欢汉语|喜欢中国|工作需要|为了工作|为了学习|为了旅游|旅游|工作|兴趣|有兴趣|好玩|不知道|不想说)$/);

// Reactions follow explicit learner statements, never inferred emotions from voice.
const reactions=Object.freeze({
 positive:{zh:'那就好！',py:'Nà jiù hǎo!',ru:'Ну и хорошо!'},
 tired:{zh:'辛苦了！',py:'Xīnkǔ le!',ru:'Ты здорово потрудился!'},
 negative:{zh:'没关系，我们慢慢来。',py:'Méi guānxi, wǒmen mànmàn lái.',ru:'Ничего страшного, не будем спешить.'},
 private:{zh:'没关系。',py:'Méi guānxi.',ru:'Ничего страшного.'},
 sick:{zh:'多休息吧。',py:'Duō xiūxi ba.',ru:'Побольше отдыхай.'},
 hungry:{zh:'那你先吃饭吧。',py:'Nà nǐ xiān chīfàn ba.',ru:'Тогда сначала поешь.'}
});
const workWhere=turn('你在哪里工作？','Nǐ zài nǎlǐ gōngzuò?','Где ты работаешь?','我在公司工作。','Wǒ zài gōngsī gōngzuò.','Я работаю в компании.',/^(?:我)?(?:在)?(?:公司|工厂|学校|医院|餐厅|饭店|商店|超市|办公室|家里|银行|酒店|仓库|网上|家)(?:里)?(?:工作|上班)?$/);
const workHours=turn('你每天工作几个小时？','Nǐ měitiān gōngzuò jǐ ge xiǎoshí?','Сколько часов в день ты работаешь?','我每天工作八个小时。','Wǒ měitiān gōngzuò bā ge xiǎoshí.','Я работаю восемь часов в день.',/^(?:我)?(?:每天)?(?:工作|上班)?(?:[一二两三四五六七八九十]{1,3}|\d{1,2})(?:个)?(?:小时)?$/);

// An isolated clarification retains the original question and does not count as a completed turn.
const timeOnly=/^(?:早上|上午|中午|下午|晚上)?(?:[零〇一二两三四五六七八九十]{1,3}|\d{1,2})点(?:半|(?:[零一二两三四五六七八九十]{1,3}|\d{1,2})分?)?$/;
const timedActivity=/^(?:我)?(?:每天)?(?:早上|上午|中午|下午|晚上)?(?:[零〇一二两三四五六七八九十]{1,3}|\d{1,2})点(?:半|(?:[零一二两三四五六七八九十]{1,3}|\d{1,2})分?)?/;
const clockToken=/(?:(早上|上午|中午|下午|晚上))?([零〇一二两三四五六七八九十]+|\d+)点(?:半|([零〇一二两三四五六七八九十]+|\d+)分?)?/gu;
const clockDigit='零一二三四五六七八九';
function clockNumber(value){
 if(/^\d+$/.test(value))return Number(value);
 if(value==='两')return 2;
 const parts=value.replace(/〇/g,'零').split('十');
 if(parts.length===1)return clockDigit.indexOf(parts[0]);
 if(parts.length!==2||!/^[二三四五]?$/.test(parts[0])||!/^[一二三四五六七八九]?$/.test(parts[1]))return NaN;
 return (parts[0]?clockDigit.indexOf(parts[0]):1)*10+(parts[1]?clockDigit.indexOf(parts[1]):0);
}
const clockMinute=value=>clockNumber(value.replace(/^[零〇](?=[一二三四五六七八九]$)/u,''));
function invalidClock(value){
 return [...value.matchAll(clockToken)].some(([,period,hour,minute])=>{
   const h=clockNumber(hour),m=minute?clockMinute(minute):0;
   return !(h>=(period?1:0)&&h<=(period?12:23)&&m>=0&&m<60);
 });
}
const clarifyClock={zh:'你说的是几点？',py:'Nǐ shuō de shì jǐ diǎn?',ru:'Во сколько? Уточни время, пожалуйста.'};
const clarifyConflict={zh:'你能再说一遍吗？',py:'Nǐ néng zài shuō yí biàn ma?',ru:'Уточни, пожалуйста: да или нет?'};
const conflictingAnswer=(raw,positive,negative)=>{
 const clauses=String(raw).split(/[，,。；;！!、]/u).map(clean);
 return clauses.some(c=>positive.test(c))&&clauses.some(c=>negative.test(c));
};
const dailyRecapDays={
 今天:['jīntiān','Сегодня утром','Сегодня вечером','встал(а)','лёг/легла спать'],
 明天:['míngtiān','Завтра утром','Завтра вечером','встану','лягу спать'],
 昨天:['zuótiān','Вчера утром','Вчера вечером','встал(а)','лёг/легла спать'],
 每天:['měitiān','Каждое утро','Каждый вечер','встаю','ложусь спать'],
 通常:['tōngcháng','Обычно утром','Обычно вечером','встаю','ложусь спать'],
 一般:['yìbān','Обычно утром','Обычно вечером','встаю','ложусь спать']
};
function qualifiedDailyTime(raw,value,current){
 const slot=current===STREET_CALL_TOPICS.daily[1]?'morning':current===STREET_CALL_TOPICS.daily[2]?'evening':null;
 if(!slot||/[？?]/u.test(raw))return null;
 const match=/^(我)?(今天|昨天|明天|每天|通常|一般|昨晚)(我)?(早上|上午|晚上)?([一二两三四五六七八九十]{1,2}|[0-9]{1,2})点(半|(?:[零〇一二两三四五六七八九十]{1,3}|\d{1,2})分?)?(起床|睡觉|睡了|睡)(了)?$/u.exec(value);
 if(!match)return null;
 const [,subject,rawDay,laterSubject,rawPeriod,hour,minuteSuffix,rawAction,completedSuffix]=match;
 const day=rawDay==='昨晚'?'昨天':rawDay;
 const period=rawDay==='昨晚'?'晚上':rawPeriod;
 const action=rawAction==='起床'?'起床':'睡觉';
 const completed=Boolean(completedSuffix)||rawAction==='睡了';
 if(slot==='morning'?(action!=='起床'||period==='晚上'):(action!=='睡觉'||period&&period!=='晚上'))return null;
 const h=clockNumber(hour);
 if((subject&&laterSubject)||(completed&&['明天','每天','通常','一般'].includes(day))||!(h>=1&&h<=12))return null;
 return {time:hour+'点'+(minuteSuffix||''),day,action,slot,completed:!!completed};
}
const reciprocalReply={zh:'挺好的！',py:'Tǐng hǎo de!',ru:'Вполне хорошо!'};
const clarifyActivity={zh:'你是起床、上班，还是做别的事？',py:'Nǐ shì qǐchuáng, shàngbān, háishi zuò bié de shì?',ru:'Ты встаёшь, идёшь на работу или делаешь что-то другое?'};
const clarifyEvening={zh:'你是下班、睡觉，还是做别的事？',py:'Nǐ shì xiàbān, shuìjiào, háishi zuò bié de shì?',ru:'Ты заканчиваешь работу, ложишься спать или делаешь что-то другое?'};

// Conservative compositional parser: every clause must match the current question.
function wrongPeriod(value,current){
 const m=value.match(/^(?:我)?(?:每天)?(早上|上午|中午|下午|晚上)/);
 if(!m)return false;
 return current===STREET_CALL_TOPICS.daily[1]?/中午|下午|晚上/.test(m[1]):current===STREET_CALL_TOPICS.daily[2]?m[1]!=='晚上':false;
}
function compoundParts(raw,current,activityQuestion){
 const text=String(raw??'').normalize('NFC').trim().replace(/[。！？.!?]+$/u,'');
 const parts=text.split(/(?:[，、,；;]*(?:然后|接着|之后|再|还有|以及|和|也)[，、,；;]*|[，、,；;]+)/u).map(clean);
 if(parts.length<2||parts.length>5||parts.some(p=>!p))return null;
 if(activityQuestion&&parts.some(p=>wrongPeriod(p,current)))return null;
 const normalized=parts.map(p=>activityQuestion?p.replace(timedActivity,''):p);
 if(normalized.some(p=>!p||!current.answers.test(p)))return null;
 return parts;
}
const planWhen=turn('你打算什么时候去？','Nǐ dǎsuàn shénme shíhou qù?','Когда ты собираешься пойти или поехать?','我晚上七点去。','Wǒ wǎnshang qī diǎn qù.','Я пойду в семь вечера.',/^(?:我)?(?:打算|准备|想|要)?(?:(?:今天|明天|后天|周末|星期[一二三四五六日天]|下周|下个月|一会儿|待会儿)(?:早上|上午|中午|下午|晚上)?|(?:早上|上午|中午|下午|晚上)?(?:[一二两三四五六七八九十]{1,3}|\d{1,2})点(?:半)?|晚上|还没想好|不知道)(?:去)?$/);

// Personality is independent of grading and speech speed. Only exact approved clips may be played by UI.
export const STREET_CALL_PERSONALITIES=Object.freeze({
 friendly:Object.freeze({label:'Дружелюбная',greeting:Object.freeze({zh:'你今天怎么样？',py:'Nǐ jīntiān zěnmeyàng?',ru:'Как ты сегодня?'})}),
 formal:Object.freeze({label:'Формальная',greeting:Object.freeze({zh:'您好！您最近怎么样？',py:'Nín hǎo! Nín zuìjìn zěnmeyàng?',ru:'Здравствуйте! Как вы поживаете?'})}),
 street:Object.freeze({label:'Уличная',greeting:STREET_CALL_TURNS[0].prompt}),
 assertive:Object.freeze({label:'Дерзкая',greeting:Object.freeze({zh:'喂，最近怎么样？',py:'Wèi, zuìjìn zěnmeyàng?',ru:'Эй, ну как дела?'})}),
 humorous:Object.freeze({label:'Юмористическая',greeting:Object.freeze({zh:'哟！最近怎么样？',py:'Yō! Zuìjìn zěnmeyàng?',ru:'Ого! Как поживаешь?'})})
});
const resolvePersonality=(requested,rng)=>{
 if(requested==='random'){
  const keys=Object.keys(STREET_CALL_PERSONALITIES);
  const n=Number(rng());return keys[Math.min(keys.length-1,Math.max(0,Number.isFinite(n)?Math.floor(n*keys.length):0))];
 }
 return Object.hasOwn(STREET_CALL_PERSONALITIES,requested)?requested:'street';
};

// Register changes wording, not the underlying turn, acceptance rules, or speed.
const registerLine=(zh,py,ru)=>Object.freeze({zh,py,ru});
const registerVariants=Object.freeze({
 '最近忙啥呢？':{
  friendly:registerLine('最近在忙什么呀？','Zuìjìn zài máng shénme ya?','Чем занимаешься в последнее время?'),
  formal:registerLine('请问您最近在忙什么？','Qǐngwèn nín zuìjìn zài máng shénme?','Позвольте спросить, чем вы сейчас заняты?'),
  assertive:registerLine('说吧，最近忙什么？','Shuō ba, zuìjìn máng shénme?','Ну, рассказывай, чем занят?'),
  humorous:registerLine('哟，最近忙啥呢？','Yō, zuìjìn máng shá ne?','О, чем это ты занят?')
 },
 '先走啦！':{
  friendly:registerLine('下次再聊呀！','Xià cì zài liáo ya!','Поболтаем в следующий раз!'),
  formal:registerLine('今天就聊到这里，再见！','Jīntiān jiù liáo dào zhèlǐ, zàijiàn!','На сегодня закончим. До свидания!'),
  assertive:registerLine('行，今天先聊到这儿！','Xíng, jīntiān xiān liáo dào zhèr!','Ладно, на сегодня всё!'),
  humorous:registerLine('好啦，下次接着聊！','Hǎo la, xià cì jiēzhe liáo!','Ну всё, продолжим болтать в следующий раз!')
 },
 '你今天为什么这么累？':{
  friendly:registerLine('今天怎么这么累呀？','Jīntiān zěnme zhème lèi ya?','Почему ты сегодня так устал?'),
  formal:registerLine('您今天为什么这么累？','Nín jīntiān wèishénme zhème lèi?','Почему вы сегодня так устали?'),
  assertive:registerLine('说说吧，今天为什么这么累？','Shuōshuo ba, jīntiān wèishénme zhème lèi?','Расскажи, почему сегодня так устал?'),
  humorous:registerLine('今天怎么累成这样了？','Jīntiān zěnme lèi chéng zhèyàng le?','Как это ты сегодня так устал?')
 },
 '你晚上做什么？':{
  friendly:registerLine('你晚上做什么呀？','Nǐ wǎnshang zuò shénme ya?','Что делаешь вечером?'),
  formal:registerLine('请问您晚上做什么？','Qǐngwèn nín wǎnshang zuò shénme?','Позвольте спросить, что вы делаете вечером?'),
  assertive:registerLine('说吧，晚上做什么？','Shuō ba, wǎnshang zuò shénme?','Ну, что делаешь вечером?'),
  humorous:registerLine('哟，晚上做什么呀？','Yō, wǎnshang zuò shénme ya?','О, а вечером что делаешь?')
 },
 '你做什么工作？':{
  friendly:registerLine('你是做什么工作的呀？','Nǐ shì zuò shénme gōngzuò de ya?','Кем ты работаешь?'),
  formal:registerLine('请问您做什么工作？','Qǐngwèn nín zuò shénme gōngzuò?','Позвольте спросить, кем вы работаете?'),
  assertive:registerLine('说说吧，你做什么工作？','Shuōshuo ba, nǐ zuò shénme gōngzuò?','Рассказывай, кем работаешь?'),
  humorous:registerLine('哟，你是做什么工作的？','Yō, nǐ shì zuò shénme gōngzuò de?','О, а кем ты работаешь?')
 },
 '你想聊什么？':{
  friendly:registerLine('你想聊什么呀？','Nǐ xiǎng liáo shénme ya?','О чём хочешь поболтать?'),
  formal:registerLine('请问您想聊什么？','Qǐngwèn nín xiǎng liáo shénme?','О чём вы хотели бы поговорить?'),
  assertive:registerLine('说吧，你想聊什么？','Shuō ba, nǐ xiǎng liáo shénme?','Говори, о чём хочешь поговорить?'),
  humorous:registerLine('哟，今天聊点儿什么？','Yō, jīntiān liáo diǎnr shénme?','О, о чём сегодня поболтаем?')
 }
});
function styledPrompt(prompt,personality,mission){
 if(mission||personality==='street')return prompt;
 return registerVariants[prompt.zh]?.[personality]||prompt;
}

const registerReactions=Object.freeze({
 positive:{
 friendly:registerLine('太好了！','Tài hǎo le!','Отлично!'),
 formal:registerLine('很高兴听到这个消息。','Hěn gāoxìng tīngdào zhège xiāoxi.','Рад это слышать.'),
 assertive:registerLine('不错！','Búcuò!','Неплохо!'),
 humorous:registerLine('哟，真不错！','Yō, zhēn búcuò!','О, вот это здорово!')
 },
 tired:{
 friendly:registerLine('辛苦啦，休息一下吧。','Xīnkǔ la, xiūxi yíxià ba.','Устал, отдохни немного.'),
 formal:registerLine('您辛苦了。','Nín xīnkǔ le.','Вы немало потрудились.'),
 assertive:registerLine('别太累了，休息一下。','Bié tài lèi le, xiūxi yíxià.','Не переутомляйся, отдохни.'),
 humorous:registerLine('今天辛苦啦！','Jīntiān xīnkǔ la!','Ну и потрудился ты сегодня!')
 }
});
function styledReaction(reaction,personality,mission){
 if(!reaction||mission||personality==='street')return reaction;
 const key=reaction===reactions.positive?'positive':reaction===reactions.tired?'tired':null;
 return registerReactions[key]?.[personality]||reaction;
}

// Reviewed two-way conversation bank. Answers describe a fictional virtual tutor.
const FREE_TURN=turn('你想聊什么？','Nǐ xiǎng liáo shénme?','О чём хочешь поговорить?','你叫什么名字？','Nǐ jiào shénme míngzi?','Как тебя зовут?',/^$/);
const questionBank=[
 [/^(?:请问)?(?:你|您)(?:叫(?:什么(?:名字)?|啥(?:名字)?)|的名字是什么|怎么称呼)呀?$/,{zh:'叫我小明就行。',py:'Jiào wǒ Xiǎomíng jiù xíng.',ru:'Зови меня Сяомин.'}],
 [/^(?:请问)?(?:你|您)(?:好吗|最近怎么样|今天怎么样|怎么样|还好吗)$/,{zh:'挺好的！',py:'Tǐng hǎo de!',ru:'Вполне хорошо!'}],
 [/^(?:请问)?(?:你|您)(?:是谁|是什么|是机器人吗|是熊猫吗)$/,{zh:'我是你的中文学习伙伴。',py:'Wǒ shì nǐ de Zhōngwén xuéxí huǒbàn.',ru:'Я твой партнёр по изучению китайского.'}],
 [/^(?:请问)?(?:你|您)(?:做什么工作|是老师吗|是做什么的)$/,{zh:'我帮你学中文。',py:'Wǒ bāng nǐ xué Zhōngwén.',ru:'Я помогаю тебе учить китайский.'}],
 [/^(?:请问)?(?:你|您)(?:喜欢什么|喜欢做什么|有什么爱好|爱好是什么)$/,{zh:'我喜欢和你聊天。',py:'Wǒ xǐhuan hé nǐ liáotiān.',ru:'Мне нравится общаться с тобой.'}],
 [/^(?:请问)?(?:你|您)(?:会说中文吗|会说汉语吗|会中文吗)$/,{zh:'会啊，我们聊聊吧！',py:'Huì a, wǒmen liáoliao ba!',ru:'Да, давай поболтаем!'}],
 [/^(?:请问)?(?:你|您)(?:住在哪里|住在哪儿|住哪儿|是哪儿人|是哪里人|从哪里来|从哪儿来)$/,{zh:'我是虚拟熊猫，住在你的手机里。',py:'Wǒ shì xūnǐ xióngmāo, zhù zài nǐ de shǒujī li.',ru:'Я виртуальная панда, живу в твоём телефоне.'}],
 [/^(?:请问)?(?:你|您)(?:几岁了?|多大了?)$/,{zh:'我是虚拟熊猫，没有年龄。',py:'Wǒ shì xūnǐ xióngmāo, méiyǒu niánlíng.',ru:'Я виртуальная панда, у меня нет возраста.'}],
 [/^(?:请问)?(?:你|您)(?:吃饭了吗|吃了吗|吃过饭了吗)$/,{zh:'我不用吃饭。你呢？',py:'Wǒ bú yòng chīfàn. Nǐ ne?',ru:'Мне не нужно есть. А ты?'}],
 [/^(?:请问)?(?:你|您)(?:现在做什么|在干嘛呢?|在做什么|忙什么呢?)$/,{zh:'我在和你聊天。',py:'Wǒ zài hé nǐ liáotiān.',ru:'Я разговариваю с тобой.'}]
];
function answerLearnerQuestion(value){return questionBank.find(([pattern])=>pattern.test(value))?.[1]||null;}
const freeGoodbye=/^(?:再见|拜拜|回头聊|下次聊|明天见|我先走了|先走了|结束通话)$/;

// Support is based on dialogue evidence, never assumed language level or acoustic tones.
const easierPrompts=Object.freeze({
 '你早上做什么？':{zh:'早上做什么？',py:'Zǎoshang zuò shénme?',ru:'Что делаешь утром?'},
 '你晚上做什么？':{zh:'晚上做什么？',py:'Wǎnshang zuò shénme?',ru:'Что делаешь вечером?'},
 '最近忙啥呢？':{zh:'你在工作吗？',py:'Nǐ zài gōngzuò ma?',ru:'Ты сейчас работаешь?'},
 '你平时喜欢做什么？':{zh:'你喜欢做什么？',py:'Nǐ xǐhuan zuò shénme?',ru:'Что любишь делать?'},
 '你有兄弟姐妹吗？':{zh:'有哥哥姐姐吗？',py:'Yǒu gēge jiějie ma?',ru:'Есть старшие братья или сёстры?'}
});
// Only equivalent simpler prompts may replace originals; narrower questions are excluded.
const equivalentSimple=new Set(['你早上做什么？','你晚上做什么？','你平时喜欢做什么？']);
const dailyExtra=turn('你觉得今天过得怎么样？','Nǐ juéde jīntiān guò de zěnmeyàng?','Как, по-твоему, прошёл сегодняшний день?','我觉得挺好的。','Wǒ juéde tǐng hǎo de.','Думаю, довольно хорошо.',/^(?:我)?(?:觉得)?(?:今天)?(?:过得)?(?:挺好的?|很好|不错|还行|一般|很累|很忙|不太好|不好|不知道|不想说)$/);

// Conservative, context-bound semantic equivalences. Each anchored pattern describes a
// reviewed meaning; never use substring similarity, remove negation, or infer a new fact.
// Keep the original learner utterance for assessment and session-local evidence.
const semanticAliases=Object.freeze({
 mood:[
  [/^(?:我)?(?:今天|最近)?(?:心情很好|心情很不错|心情不错|一切都好|一切顺利|过得很好|非常好|特别好|好极了)(?:呀|啊|呢)?$/,'很好','positive'],
  [/^(?:我)?(?:今天|最近)?(?:过得不太好|心情不太好|心情很差|心情很不好|一切都不顺利)(?:呀|啊|呢)?$/,'不太好','negative'],
  [/^(?:我)?(?:今天|最近)?(?:累得不行|特别累|非常累|累坏了|累死了|没什么精神)(?:呀|啊|呢)?$/,'很累','tired'],
  [/^(?:我)?(?:今天|最近)?(?:还过得去|还过得去吧|过得还可以|马马虎虎)(?:呀|啊|呢)?$/,'还行吧','neutral'],
  [/^(?:我)?(?:今天|最近)?(?:忙得不行|特别忙|非常忙|忙不过来)(?:呀|啊|呢)?$/,'很忙','busy']
 ],
 meal:[
  [/^(?:我)?(?:刚|刚刚|已经)?吃过饭了?(?:呀|啊|呢)?$/,'吃了','eaten'],
  [/^(?:我)?(?:刚|刚刚|已经)吃完饭了?(?:呀|啊|呢)?$/,'吃了','eaten'],
  [/^(?:我)?(?:刚|刚刚|已经)?(?:吃好了|吃饱了|吃完了|吃过了)(?:呀|啊|呢|啦)?$/,'吃了','eaten'],
  [/^(?:我)?(?:还)?(?:没有|没)(?:来得及)?吃(?:饭|东西)?(?:呀|啊|呢|啦|嘛)?$/,'还没吃','not-eaten'],
  [/^(?:我)?(?:还)?(?:没有|没)吃饭(?:呀|啊|呢|啦|嘛)?$/,'还没吃','not-eaten']
 ],
 occupation:[
  [/^(?:我)?(?:是|当)(?:一名|一个)?(?:教师|教员)$/,'我是老师','teacher'],
  [/^(?:我)?(?:是|当)(?:一名|一个)?大夫$/,'我是医生','doctor'],
  [/^(?:我)?(?:是|当)(?:一名|一个)(老师|医生|学生|工人|司机|工程师|服务员|经理|厨师|护士|警察|会计)$/,'我是$1','occupation']
 ],
 commute:[
  [/^(?:我)?(?:每天|常常|一般|通常)?乘(?:坐)?(地铁|公交车|公共汽车|出租车|火车)(?:去)?上班$/,'我坐$1去上班','public-transport'],
  [/^(?:我)?(?:每天)?(?:骑自行车|骑单车)(?:去)?上班$/,'骑车','bicycle'],
  [/^(?:我)?(?:每天)?(?:步行|走着)(?:去)?上班$/,'走路','walking'],
  [/^(?:我)?(?:现在)?(?:在家办公|居家办公)$/,'我在家工作','remote-work']
 ],
 meeting:[
  [/^(?:我)?(?:明天)?(?:抽不出时间|没有时间|没时间见面|没有时间见面)(?:呀|啊|呢)?$/,'没时间','unavailable'],
  [/^(?:我)?(?:明天)?(?:有时间见面|有时间一起吃饭)(?:呀|啊|呢)?$/,'有时间','available'],
  [/^(?:(?:我)?(?:明天)?|明天(?:我)?)(?:有事|有安排)(?:呀|啊|呢|啦|嘛)?$/,'没时间','unavailable'],
  [/^(?:我)?(?:明天)?(?:可以|没问题)(?:呀|啊|呢|啦|嘛)?$/,'有时间','available']
 ],
 busy:[
  [/^(?:我)?(?:今天)?(?:忙得不行|特别忙|非常忙|忙不过来)$/,'很忙','busy'],
  [/^(?:我)?(?:今天)?(?:事情很多|事特别多|工作很多|工作太多了|事情太多了|忙死了)(?:呀|啊|呢)?$/,'很忙','busy'],
  [/^(?:我)?(?:今天)?(?:不太忙|不怎么忙)(?:呀|啊|呢|啦|嘛)?$/,'不太忙','moderately-busy'],
  [/^(?:我)?(?:今天)?(?:没什么事|没有什么事|没什么事情|没什么安排|没有什么安排|事情不多)(?:呀|啊|呢|啦|嘛)?$/,'不忙','not-busy']
 ]
});
function semanticGroup(topic,index,current){
 if(topic==='greeting'&&index===0)return 'mood';
 if(topic==='daily'&&index===0)return 'meal';
 if(topic==='work'&&current===STREET_CALL_TOPICS.work[0])return 'occupation';
 if(topic==='transport'&&current===STREET_CALL_TOPICS.transport[0])return 'commute';
 if(topic==='meetings'&&current===STREET_CALL_TOPICS.meetings[0])return 'meeting';
 if(topic==='workstudy'&&current===STREET_CALL_TOPICS.workstudy[1])return 'busy';
 return null;
}
function semanticEquivalent(raw,value,group){
 if(/[？?]/u.test(String(raw)))return null;
 const entries=semanticAliases[group]||[];
 for(const [pattern,canonical,intent] of entries){
  if(pattern.test(value))return {original:value,canonical:value.replace(pattern,canonical),intent,group};
 }
 return null;
}

// Session-only context. Replies describe the virtual character, not a fictional human biography.
function reciprocalFor(topic,turn){
 if(turn===STREET_CALL_TURNS[0]||topic==='greeting'&&/怎么样/.test(turn?.prompt?.zh||''))return reciprocalReply;
 if(turn===STREET_CALL_TOPICS.daily[0])return {zh:'我不用吃饭。',py:'Wǒ bú yòng chīfàn.',ru:'Мне не нужно есть.'};
 if(turn===STREET_CALL_TOPICS.daily[1]||turn===STREET_CALL_TOPICS.daily[2])return {zh:'我在这里陪你练习中文。',py:'Wǒ zài zhèlǐ péi nǐ liànxí Zhōngwén.',ru:'Я здесь, чтобы практиковать китайский с тобой.'};
 if(turn===STREET_CALL_TOPICS.work[0])return {zh:'我帮你学中文。',py:'Wǒ bāng nǐ xué Zhōngwén.',ru:'Я помогаю тебе учить китайский.'};
 if(turn===STREET_CALL_TOPICS.hobby[0])return {zh:'我喜欢和你聊天。',py:'Wǒ xǐhuan hé nǐ liáotiān.',ru:'Мне нравится общаться с тобой.'};
 if(turn===STREET_CALL_TOPICS.intro[0])return {zh:'叫我小明就行。',py:'Jiào wǒ Xiǎomíng jiù xíng.',ru:'Зови меня Сяомин.'};
 if(turn===STREET_CALL_TOPICS.intro[1]||turn===STREET_CALL_TOPICS.intro[2])return {zh:'我是虚拟熊猫，住在你的手机里。',py:'Wǒ shì xūnǐ xióngmāo, zhù zài nǐ de shǒujī li.',ru:'Я виртуальная панда, живу в твоём телефоне.'};
 return null;
}
const correctionAck={zh:'哦，我知道了。',py:'Ò, wǒ zhīdào le.',ru:'А, понял.'};
const contextClarify={zh:'你是说刚才的回答吗？',py:'Nǐ shì shuō gāngcái de huídá ma?',ru:'Ты имеешь в виду предыдущий ответ?'};
const topicSwitches=[
 [/^(?:我们)?(?:来)?聊(?:聊|一下)?(?:工作|工作和学习)(?:吧)?$/, 'work'],
 [/^(?:我们)?(?:来)?聊(?:聊|一下)?(?:爱好|兴趣)(?:吧)?$/, 'hobby'],
 [/^(?:我们)?(?:来)?聊(?:聊|一下)?(?:吃饭|美食|吃的)(?:吧)?$/, 'daily'],
 [/^(?:我们)?(?:来)?聊(?:聊|一下)?(?:计划|打算)(?:吧)?$/, 'plans']
];

// Reviewed first-person recap, not a generated biography. Only use accepted session
// evidence; omit unsupported phrases, uncertain recognition and roleplay identities.
const recapActivities=Object.freeze({
 起床:['qǐchuáng','встаю'],刷牙:['shuāyá','чищу зубы'],洗脸:['xǐliǎn','умываюсь'],吃早饭:['chī zǎofàn','завтракаю'],吃早餐:['chī zǎocān','завтракаю'],上班:['shàngbān','иду на работу'],去上班:['qù shàngbān','иду на работу'],工作:['gōngzuò','работаю'],学习:['xuéxí','занимаюсь'],上学:['shàngxué','иду на учёбу'],跑步:['pǎobù','бегаю'],运动:['yùndòng','занимаюсь спортом'],看书:['kàn shū','читаю'],睡觉:['shuìjiào','ложусь спать'],休息:['xiūxi','отдыхаю'],看电影:['kàn diànyǐng','смотрю фильм'],看电视:['kàn diànshì','смотрю телевизор'],散步:['sànbù','гуляю'],做饭:['zuò fàn','готовлю'],吃饭:['chīfàn','ем'],吃晚饭:['chī wǎnfàn','ужинаю'],回家:['huí jiā','возвращаюсь домой'],下班:['xiàbān','заканчиваю работу'],喝茶:['hē chá','пью чай'],喝咖啡:['hē kāfēi','пью кофе'],听音乐:['tīng yīnyuè','слушаю музыку'],游泳:['yóuyǒng','плаваю'],唱歌:['chànggē','пою'],跳舞:['tiàowǔ','танцую'],旅行:['lǚxíng','путешествую'],旅游:['lǚyóu','путешествую'],拍照:['pāizhào','фотографирую'],学中文:['xué Zhōngwén','учу китайский']
});
const recapJobs=Object.freeze({老师:['lǎoshī','учитель'],医生:['yīshēng','врач'],学生:['xuésheng','ученик'],工人:['gōngrén','рабочий'],司机:['sījī','водитель'],工程师:['gōngchéngshī','инженер'],厨师:['chúshī','повар'],护士:['hùshi','медсестра / медбрат'],会计:['kuàijì','бухгалтер']});
const recapDigits=['líng','yī','èr','sān','sì','wǔ','liù','qī','bā','jiǔ'];
function recapHour(s){
 const m=String(s||'').match(/^(?:每天)?(?:早上|上午|晚上)?([一二两三四五六七八九十]{1,3}|\d{1,2})点(?:(半)|([零〇一二两三四五六七八九十]{1,3}|\d{1,2})分?)?$/);
 if(!m)return null;
 const h=clockNumber(m[1]),minutes=m[2]?30:m[3]?clockMinute(m[3]):0;
 if(!(h>=1&&h<=12&&minutes>=0&&minutes<60))return null;
 const numbers=n=>n<10?[clockDigit[n],recapDigits[n]]:n===10?['十','shí']:
   [(n>=20?clockDigit[Math.floor(n/10)]:'')+'十'+(n%10?clockDigit[n%10]:''),
    (n>=20?recapDigits[Math.floor(n/10)]+' ':'')+'shí'+(n%10?' '+recapDigits[n%10]:'')];
 const [han,py]=h===2?['两','liǎng']:numbers(h);
 const [minHan,minPy]=numbers(minutes);
 const zhSuffix=m[2]?'半':minutes?(minutes<10?'零':'')+minHan+'分':'';
 const pySuffix=m[2]?' bàn':minutes?(minutes<10?' líng ':' ')+minPy+' fēn':'';
 return {zh:han+'点'+zhSuffix,py:py+' diǎn'+pySuffix,ru:h+':'+String(minutes).padStart(2,'0')};
}
function recapEvidence(story,turn,value,parts,rawText=value){
 if(turn===STREET_CALL_TOPICS.work[0]){
   const job=value.replace(/^(?:我)?(?:是|当|做)?/,'');
   if(Object.hasOwn(recapJobs,job))story.occupation=job;else delete story.occupation;
 }
 if(turn===STREET_CALL_TOPICS.hobby[0]){
   const h=value.replace(/^(?:我)?(?:喜欢|爱)?/,'');
   if(Object.hasOwn(recapActivities,h))story.hobby=h;else delete story.hobby;
 }
 if(turn===STREET_CALL_TOPICS.daily[1]||turn===STREET_CALL_TOPICS.daily[2]){
   const slot=turn===STREET_CALL_TOPICS.daily[1]?'morning':'evening';
   if(/每天|常常|经常|通常|一般|有时候/.test(value)){delete story[slot];return;}
   const raw=parts?.length?parts:[value.replace(timedActivity,'')];
   const actions=raw.map(x=>x.replace(/^(?:我)?(?:每天)?(?:早上|上午|晚上)?(?:先)?/,''));
   // Do not discard frequency, aspect, time in compound clauses or other qualifiers.
   if(actions.length&&actions.every(x=>Object.hasOwn(recapActivities,x))){
     story[slot]={actions,sequential:actions.length>1&&/先/.test(rawText)&&/再|然后|接着|之后/.test(rawText)};
   }else delete story[slot];
 }
}
function buildRecap(story,facts,mission){
 if(mission)return [];
 const lines=[];
 if(story.occupation){const v=recapJobs[story.occupation];lines.push({zh:'我是'+story.occupation+'。',py:'Wǒ shì '+v[0]+'.',ru:'Я — '+v[1]+'.'});}
 if(story.hobby){const v=recapActivities[story.hobby];lines.push({zh:'我喜欢'+story.hobby+'。',py:'Wǒ xǐhuan '+v[0]+'.',ru:'Мне нравится: '+v[1]+'.'});}
 for(const slot of ['morning','evening']){
  const evidence=story[slot],actions=evidence?.actions;if(!actions?.length)continue;
  const time=facts[slot+'Time']?recapHour(facts[slot+'Time']):null;
  if(facts[slot+'Time']&&!time)continue;
  if(evidence.daily&&time){
    const {day,action,completed}=evidence.daily;
    const [dayPy,morningRu,eveningRu,wakeVerb,sleepVerb]=dailyRecapDays[day];
    const morning=slot==='morning';
    const dayRu=morning?morningRu:eveningRu,verb=morning?wakeVerb:sleepVerb;
    lines.push({
      zh:'我'+day+(morning?'早上':'晚上')+time.zh+action+(completed?'了':'')+'。',
      py:'Wǒ '+dayPy+(morning?' zǎoshang ':' wǎnshang ')+time.py+' '+recapActivities[action][0]+(completed?' le':'')+'.',
      ru:dayRu+' в '+time.ru+' '+verb+'.'
    });
    continue;
  }
  const zh=slot==='morning'?'早上':'晚上',py=slot==='morning'?'zǎoshang':'wǎnshang',ru=slot==='morning'?'Утром':'Вечером';
  const vs=actions.map(a=>recapActivities[a]);
  // One action can be tied to the corrected time. Multiple actions are listed without guessing individual times.
  if(actions.length>1&&time)continue;
  const listZh=actions.length===1?actions[0]:evidence.sequential?'先'+actions.join('，再'):actions.join('，');
  const listPy=vs.length===1?vs[0][0]:evidence.sequential?'xiān '+vs.map(v=>v[0]).join(', zài '):vs.map(v=>v[0]).join(', ');
  const listRu=vs.length===1?vs[0][1]:evidence.sequential?'сначала '+vs.map(v=>v[1]).join(', затем '):vs.map(v=>v[1]).join(', ');
  lines.push({zh:'我'+zh+(time?.zh||'')+listZh+'。',py:'Wǒ '+py+' '+(time?time.py+' ':'')+listPy+'.',ru:ru+(time?' в '+time.ru:'')+' '+listRu+'.'});
 }
 return lines;
}

// Separate, opt-in, browser-local call memory. No transcript, mood, location or family data.
export const STREET_CALL_MEMORY_KEY='panda-street-call-memory-v1';
const MEMORY_FIELDS=['name','hobby','occupation'];
function safeMemoryFacts(input){
 const facts={};
 if(!input||typeof input!=='object')return facts;
 for(const key of MEMORY_FIELDS){
  const v=input[key];
  if(typeof v==='string'&&v.length>0&&v.length<=80&&/^[\p{Script=Han}]+$/u.test(v))facts[key]=v;
 }
 return facts;
}
export function readStreetCallMemory(storage){
 try{
  const data=JSON.parse(storage?.getItem(STREET_CALL_MEMORY_KEY)||'null');
  if(data?.enabled===true)return {enabled:true,facts:safeMemoryFacts(data.facts)};
 }catch{}
 return {enabled:false,facts:{}};
}
export function setStreetCallMemoryEnabled(storage,enabled){
 try{
  if(!storage)return false;
  if(enabled!==true){storage.removeItem(STREET_CALL_MEMORY_KEY);return true;}
  const existing=readStreetCallMemory(storage);
  storage.setItem(STREET_CALL_MEMORY_KEY,JSON.stringify({enabled:true,facts:existing.facts}));
  return readStreetCallMemory(storage).enabled;
 }catch{return false;}
}
export function clearStreetCallMemory(storage){
 try{
  if(!storage)return false;
  const enabled=readStreetCallMemory(storage).enabled;
  storage.removeItem(STREET_CALL_MEMORY_KEY);
  if(enabled)storage.setItem(STREET_CALL_MEMORY_KEY,JSON.stringify({enabled:true,facts:{}}));
  return Object.keys(readStreetCallMemory(storage).facts).length===0;
 }catch{return false;}
}
export function saveStreetCallMemory(storage,snapshot){
 const current=readStreetCallMemory(storage);
 if(!current.enabled||snapshot?.state!=='complete')return false;
 try{
  const facts={...current.facts,...safeMemoryFacts(snapshot.sessionFacts)};
  storage.setItem(STREET_CALL_MEMORY_KEY,JSON.stringify({enabled:true,facts}));
  return true;
 }catch{return false;}
}

// Session review is deliberately separate from dialogue and persistent learner memory.
// Only verified written repairs become cards. Exact target practice does not grade fluency.
// Optional, device-local spaced review. No raw speech, mistaken utterance or profile facts.
export const STREET_REVIEW_KEY='panda-street-grammar-review-v1';
const REVIEW_DAY=86400000,REVIEW_INTERVALS=[1,3,7,14,30];
function reviewCard(raw){
 if(!raw||typeof raw.zh!=='string'||typeof raw.py!=='string'||typeof raw.ru!=='string'||!raw.ru||raw.zh.length>100||raw.py.length>240||raw.ru.length>400||!/^[\p{Script=Han}\p{P}\s\d]+$/u.test(raw.zh))return null;
 return {zh:raw.zh,py:raw.py,ru:raw.ru,why:typeof raw.why==='string'?raw.why.slice(0,600):'',ruleId:typeof raw.ruleId==='string'&&/^[HP]\d{2}$/.test(raw.ruleId)?raw.ruleId:null};
}
export function readStreetReview(storage,now=Date.now()){
 try{
  const data=JSON.parse(storage?.getItem(STREET_REVIEW_KEY)||'null');
  if(data?.enabled!==true)return {enabled:false,cards:[],due:[]};
  const cards=(Array.isArray(data.cards)?data.cards:[]).slice(0,100).flatMap(x=>{
   const card=reviewCard(x);if(!card||!Number.isFinite(x.dueAt)||!Number.isInteger(x.stage)||x.stage<0||x.stage>4)return [];
   return [{...card,dueAt:x.dueAt,stage:x.stage}];
  });
  return {enabled:true,cards,due:cards.filter(x=>x.dueAt<=now).sort((a,b)=>a.dueAt-b.dueAt)};
 }catch{return {enabled:false,cards:[],due:[]}}
}
function writeStreetReview(storage,cards){
 try{if(!storage)return false;storage.setItem(STREET_REVIEW_KEY,JSON.stringify({enabled:true,cards}));return true}catch{return false}
}
export function setStreetReviewEnabled(storage,enabled){
 try{
  if(!storage)return false;
  if(enabled!==true){storage.removeItem(STREET_REVIEW_KEY);return true;}
  return writeStreetReview(storage,readStreetReview(storage).cards);
 }catch{return false}
}
export function saveStreetReview(storage,snapshot,now=Date.now()){
 const current=readStreetReview(storage,now);
 if(!current.enabled||snapshot?.state!=='complete'||!Array.isArray(snapshot.stats?.corrections))return false;
 const cards=current.cards.slice();
 for(const x of snapshot.stats.corrections.slice(0,5)){
  const card=reviewCard(x);if(!card)continue;
  const i=cards.findIndex(c=>clean(c.zh)===clean(card.zh));
  if(i>=0)cards[i]={...card,stage:0,dueAt:now};
  else if(cards.length<100)cards.push({...card,stage:0,dueAt:now});
 }
 return writeStreetReview(storage,cards);
}
export function createStreetSpacedPractice(storage,clock=Date.now){
 const initial=readStreetReview(storage,clock()),cards=initial.due.slice(0,5);
 let index=0,attempts=0,correct=0,wrong=0,shown=false,saveFailed=false;
 const view=()=>({index,total:cards.length,attempts,correct,wrong,saveFailed,complete:index>=cards.length,
 card:index<cards.length?{ru:cards[index].ru,why:cards[index].why,example:shown?{zh:cards[index].zh,py:cards[index].py}:null}:null});
 function schedule(aided){
  const now=clock(),current=readStreetReview(storage,now);
  if(!current.enabled)return false;
  const key=clean(cards[index].zh),stored=current.cards.find(x=>clean(x.zh)===key);
  if(!stored||stored.dueAt!==cards[index].dueAt||stored.stage!==cards[index].stage)return false;
  const stage=aided?0:Math.min(4,stored.stage+1);
  const dueAt=now+REVIEW_DAY*(aided?1:REVIEW_INTERVALS[stored.stage]);
  return writeStreetReview(storage,current.cards.map(x=>clean(x.zh)===key?{...x,stage,dueAt}:x));
 }
 return Object.freeze({snapshot:view,reveal(){if(index<cards.length)shown=true;return view()},
 answer(text){
  if(index>=cards.length)return {kind:'complete',...view()};
  const value=clean(text);if(!value)return {kind:'empty',...view()};
  attempts++;
  if(value!==clean(cards[index].zh)){wrong++;shown=true;return {kind:'practice',...view()};}
  if(!shown)correct++;
  if(!schedule(shown))saveFailed=true;
  index++;shown=false;return {kind:'matched',...view()};
 }});
}

// Reviewed transfer tasks: choose another sentence from the same narrow rule family,
// not an unrelated construction merely sharing the broad grammar category.
const transferGroups=Object.freeze({
 time:{ids:/^(?:H(?:39|40|41|42|43)|P(?:35|36|37|38|39))$/,label:'Время перед действием',tasks:[
  ['我晚上十点睡觉。','Wǒ wǎnshang shí diǎn shuìjiào.','Я ложусь спать в десять вечера.',['睡觉','我','十点','晚上'],['晚上十点我睡觉']],
  ['我八点去上班。','Wǒ bā diǎn qù shàngbān.','Я иду на работу в восемь.',['去上班','八点','我'],['八点我去上班']],
  ['我每天六点起床。','Wǒ měitiān liù diǎn qǐchuáng.','Я каждый день встаю в шесть.',['起床','六点','我','每天'],['每天我六点起床','每天六点我起床']]
 ]},
 name:{ids:/^(?:H05|P20)$/,label:'叫 + имя',tasks:[
  ['我叫安娜。','Wǒ jiào Ānnà.','Меня зовут Анна.',['安娜','叫','我'],[]],
  ['我叫大卫。','Wǒ jiào Dàwèi.','Меня зовут Давид.',['大卫','我','叫'],[]]
 ]},
 surname:{ids:/^(?:H06|P21)$/,label:'姓 + фамилия',tasks:[
  ['我姓李。','Wǒ xìng Lǐ.','Моя фамилия Ли.',['李','姓','我'],[]],
  ['我姓张。','Wǒ xìng Zhāng.','Моя фамилия Чжан.',['张','我','姓'],[]]
 ]},
 residence:{ids:/^(?:H31|P28)$/,label:'住在 + место',tasks:[
  ['我住在上海。','Wǒ zhù zài Shànghǎi.','Я живу в Шанхае.',['上海','住在','我'],[]],
  ['我住在广州。','Wǒ zhù zài Guǎngzhōu.','Я живу в Гуанчжоу.',['广州','我','住在'],[]]
 ]},
 modal:{ids:/^(?:H(?:32|33|35)|P(?:29|30|31))$/,label:'Модальный глагол перед действием',tasks:[
  ['我想去上海。','Wǒ xiǎng qù Shànghǎi.','Я хочу поехать в Шанхай.',['去上海','想','我'],[]],
  ['我会说中文。','Wǒ huì shuō Zhōngwén.','Я умею говорить по-китайски.',['说中文','我','会'],[]],
  ['我想学中文。','Wǒ xiǎng xué Zhōngwén.','Я хочу учить китайский.',['学中文','我','想'],[]]
 ]},
 place:{ids:/^(?:H(?:37|38)|P(?:33|34))$/,label:'在 + место перед действием',tasks:[
  ['我在学校学中文。','Wǒ zài xuéxiào xué Zhōngwén.','Я учу китайский в школе.',['学中文','在学校','我'],['在学校我学中文']],
  ['我在家吃饭。','Wǒ zài jiā chīfàn.','Я ем дома.',['吃饭','我','在家'],['在家我吃饭']],
  ['我在公司学中文。','Wǒ zài gōngsī xué Zhōngwén.','Я учу китайский в компании.',['学中文','在公司','我'],['在公司我学中文']]
 ]},
 negHave:{ids:/^(?:H02|P19)$/,label:'没有 — отрицание 有',tasks:[
  ['我没有时间。','Wǒ méiyǒu shíjiān.','У меня нет времени.',['时间','我','没有'],[]],
  ['我没有钱。','Wǒ méiyǒu qián.','У меня нет денег.',['钱','没有','我'],[]]
 ]},
 negBe:{ids:/^(?:H01|P18)$/,label:'不是 — отрицание 是',tasks:[
  ['我不是医生。','Wǒ bú shì yīshēng.','Я не врач.',['医生','我','不是'],[]],
  ['我不是老师。','Wǒ bú shì lǎoshī.','Я не учитель.',['老师','不是','我'],[]]
 ]}
});
export function createStreetTransferPractice(snapshot){
 const corrections=snapshot?.state==='complete'&&Array.isArray(snapshot.stats?.corrections)?snapshot.stats.corrections:[];
 const used=new Set(),originals=new Set(corrections.map(c=>clean(c.zh))),tasks=[];
 for(const c of corrections){
  if(typeof c.ruleId!=='string')continue;
  const entry=Object.entries(transferGroups).find(([,v])=>v.ids.test(c.ruleId));
  if(!entry||used.has(entry[0]))continue;
  const [key,group]=entry,row=group.tasks.find(t=>!originals.has(clean(t[0])));
  if(!row)continue;used.add(key);
  tasks.push({label:group.label,zh:row[0],py:row[1],ru:row[2],chunks:row[3],alternatives:row[4]});
 }
 let index=0,attempts=0,correct=0,wrong=0,shown=false;
 const view=()=>({index,total:tasks.length,attempts,correct,wrong,complete:index>=tasks.length,
 card:index<tasks.length?{ru:tasks[index].ru,why:tasks[index].label,chunks:[...tasks[index].chunks],example:shown?{zh:tasks[index].zh,py:tasks[index].py}:null}:null});
 return Object.freeze({snapshot:view,reveal(){if(index<tasks.length)shown=true;return view()},
 answer(text){
  if(index>=tasks.length)return {kind:'complete',...view()};
  const value=clean(text);if(!value)return {kind:'empty',...view()};
  attempts++;const task=tasks[index];
  if([task.zh,...task.alternatives].some(x=>clean(x)===value)){
   if(!shown)correct++;index++;shown=false;return {kind:'matched',...view()};
  }
  wrong++;shown=true;return {kind:'practice',...view()};
 }});
}

export function createStreetErrorPractice(snapshot){
 const cards=snapshot?.state==='complete'&&Array.isArray(snapshot.stats?.corrections)?
  snapshot.stats.corrections.filter(x=>typeof x.zh==='string'&&x.zh&&typeof x.ru==='string'&&x.ru).slice(0,5).map(x=>({...x})): [];
 let index=0,attempts=0,correct=0,wrong=0,shown=false;
 const view=()=>({index,total:cards.length,attempts,correct,wrong,complete:index>=cards.length,
  card:index<cards.length?{ru:cards[index].ru,why:cards[index].why||'',example:shown?{zh:cards[index].zh,py:cards[index].py}:null}:null});
 return Object.freeze({snapshot:view,
  reveal(){if(index<cards.length)shown=true;return view()},
  answer(text){
   if(index>=cards.length)return {kind:'complete',...view()};
   const value=clean(text);if(!value)return {kind:'empty',...view()};
   attempts++;
   if(value===clean(cards[index].zh)){
     if(!shown)correct++;
     index++;shown=false;return {kind:'matched',...view()};
   }
   wrong++;shown=true;return {kind:'practice',...view()};
  }
 });
}

export function createStreetCall({assessReply=null,topic='greeting',personality='street',rng=Math.random,memory=null,adaptive=false}={}){
 let state='ringing',index=0,voiceTurns=0,review=false,speed=1,feedback='',example=null,clarification=null,aside=null,reaction=null,feedbackType=null,feedbackWhy='';
 const sessionFacts={},recapFacts={};
 const answeredFree=new Set();
 const stats={accepted:0,retries:0,hints:0,uncertain:0,clarifications:0,questions:0,help:0,compound:0,grammarErrors:0,recognitionChecks:0,offTopic:0,unrecognized:0,corrections:[]};
 let difficulty='normal',struggle=0,streak=0,extraAdded=false,pendingTime=null;
 const supportPrompt=()=>{const p=clarification||turns[index]?.prompt;if(!p)return null;return difficulty==='supported'&&!clarification&&!mission&&equivalentSimple.has(p.zh)?easierPrompts[p.zh]:styledPrompt(p,selectedPersonality,mission);};
 const needSupport=()=>{struggle++;streak=0;if(adaptive&&struggle>=2)difficulty='supported';};
 const priorFacts=memory?.enabled===true?safeMemoryFacts(memory.facts):{};
 const selectedTopic=topic==='free'?'free':Object.hasOwn(STREET_CALL_TOPICS,topic)?topic:'greeting';
 const free=selectedTopic==='free';
 const mission=Object.hasOwn(STREET_MISSIONS,selectedTopic)?STREET_MISSIONS[selectedTopic]:null;
 let freeTurns=0,freeStatements=0,freePending=null,lastAccepted=null,freeTopic=null;
 const turns=(free?[FREE_TURN]:selectedTopic==='greeting'?STREET_CALL_TURNS:STREET_CALL_TOPICS[selectedTopic]).slice();
 const selectedPersonality=resolvePersonality(personality,rng);
 if(selectedTopic==='greeting'&&selectedPersonality!=='street')turns[0]={...turns[0],prompt:STREET_CALL_PERSONALITIES[selectedPersonality].greeting};
 const welcome=priorFacts.name?{zh:priorFacts.name+'，好久不见！',py:'Hǎojiǔ bú jiàn! (имя: '+priorFacts.name+')',ru:'Давно не виделись, '+priorFacts.name+'!'}:null;
 const snapshot=()=>({state,index,free,freeTurns,freeStatements,freeTopic,mission,adaptive,difficulty,stats:{...stats,corrections:stats.corrections.map(x=>({...x}))},welcome:index===0?welcome:null,rememberedHobby:index===0&&selectedTopic==='hobby'?priorFacts.hobby||null:null,topic:selectedTopic,personality:selectedPersonality,total:turns.length,voiceTurns,turn:turns[index]?{...turns[index],prompt:supportPrompt()}:null,aside,reaction:styledReaction(reaction,selectedPersonality,mission),review,speed,feedback,feedbackType,feedbackWhy,example,sessionFacts:{...sessionFacts},recap:buildRecap(recapFacts,sessionFacts,mission)});
 return Object.freeze({snapshot,
  accept(){if(state==='ringing')state='active';return snapshot()},
  end(){if(state!=='complete')state='ended';return snapshot()},
  answer(text,{fromSpeech=false,confidence=null}={}){
   if(state!=='active')return {kind:'inactive',...snapshot()};
   let value=clean(text);
   if(!value||(fromSpeech&&Number.isFinite(confidence)&&confidence<.85)){stats.uncertain++;return {kind:'uncertain',...snapshot()};}
   const current=turns[index],help=helpIntent(value);
   aside=null;reaction=null;feedbackType=null;feedbackWhy='';
   if(help){
     stats.help++;
     if(help==='slow')speed=.8;
     if(help==='normal')speed=1;
     return {kind:'help',help,...snapshot()};
   }
   if(/^(?:我)?(?:听不懂|没听懂|不明白|不懂|什么意思|这是什么意思)$/.test(value)){
     stats.hints++;needSupport();review=true;example=current.model;feedback='Вот пример ответа и перевод вопроса. Можно ответить коротко.';
     return {kind:'hint',...snapshot()};
   }
   // Explicit self-repair of a previously stated time, with an unambiguous reference.
   // Do not advance the pending turn or rewrite other fields.
   const timeRepair=value.match(/^(?:不对|说错了|我说错了|不是)(?:我)?(?:是)?(.+)$/);
   const verifySelfCorrection=()=>{
     if(!fromSpeech)return null;
     stats.recognitionChecks++;feedbackType='transcript';feedback='Проверь распознанную фразу и отправь исправленный текст.';review=false;example=null;
     return {kind:'verify',...snapshot()};
   };
   if(selectedTopic==='daily'&&lastAccepted?.timeSlot&&sessionFacts[lastAccepted.timeSlot+'Time']&&timeRepair&&timeOnly.test(timeRepair[1])&&!/[？?]/u.test(String(text))){
     const replacement=timeRepair[1],slot=lastAccepted.timeSlot;
     const period=replacement.match(/^(?:早上|上午|晚上)/)?.[0]||'';
     if(invalidClock(replacement)||(slot==='morning'&&period==='晚上')||(slot==='evening'&&/早上|上午/.test(period))||wrongPeriod(replacement,lastAccepted.turn)){
       stats.clarifications++;aside=contextClarify;review=false;feedback='';example=null;return {kind:'reciprocal',...snapshot()};
     }
     const verification=verifySelfCorrection();if(verification)return verification;
     sessionFacts[slot+'Time']=replacement;stats.context=(stats.context||0)+1;
     aside=correctionAck;review=false;feedback='';example=null;
     return {kind:'reciprocal',...snapshot()};
   }
   if(lastAccepted?.turn===STREET_CALL_TOPICS.hobby[0]&&timeRepair&&
     /^(?:我)?(?:喜欢|爱)/.test(timeRepair[1])&&STREET_CALL_TOPICS.hobby[0].answers.test(timeRepair[1])&&
     !/[？?]/u.test(String(text))){
     const verification=verifySelfCorrection();if(verification)return verification;
     const replacement=timeRepair[1];
     recapEvidence(recapFacts,lastAccepted.turn,replacement,null);
     if(!free)sessionFacts.hobby=replacement;
     aside=correctionAck;review=false;feedback='';example=null;stats.context=(stats.context||0)+1;
     return {kind:'reciprocal',...snapshot()};
   }
   if(!mission&&timeRepair&&!/[？?]/u.test(String(text))){
     const replacement=clean(timeRepair[1]);
     if(selectedTopic==='daily'&&lastAccepted?.turn===STREET_CALL_TOPICS.daily[0]&&sessionFacts.meal){
       const alias=semanticEquivalent(timeRepair[1],replacement,'meal');
       const corrected=alias?.canonical||replacement;
       if(corrected!==sessionFacts.meal&&STREET_CALL_TOPICS.daily[0].answers.test(corrected)){
         const verification=verifySelfCorrection();if(verification)return verification;
         sessionFacts.meal=corrected;stats.context=(stats.context||0)+1;aside=correctionAck;review=false;feedback='';example=null;
         return {kind:'reciprocal',...snapshot()};
       }
     }
     if(selectedTopic==='meetings'&&lastAccepted?.turn===STREET_CALL_TOPICS.meetings[0]&&sessionFacts.meetingAvailability){
       const alias=semanticEquivalent(timeRepair[1],replacement,'meeting');
       const corrected=alias?.canonical||replacement;
       if(corrected!==sessionFacts.meetingAvailability&&STREET_CALL_TOPICS.meetings[0].answers.test(corrected)){
         const verification=verifySelfCorrection();if(verification)return verification;
         const wasUnavailable=/没空|没有空|没时间|很忙|不一定|可能有空/.test(sessionFacts.meetingAvailability);
         const isUnavailable=/没空|没有空|没时间|很忙|不一定|可能有空/.test(corrected);
         sessionFacts.meetingAvailability=corrected;
         if(!wasUnavailable&&isUnavailable)turns.splice(index,Math.max(0,turns.length-index-1));
         else if(wasUnavailable&&!isUnavailable)turns.splice(index,0,...STREET_CALL_TOPICS.meetings.slice(1,-1));
         stats.context=(stats.context||0)+1;aside=correctionAck;review=false;feedback='';example=null;
         return {kind:'reciprocal',...snapshot()};
       }
     }
   }
   if(!mission&&/^(?:那)?(?:你|您)呢$/.test(value)){
     const previous=lastAccepted?.turn||current;
     const reply=reciprocalFor(selectedTopic,previous);
     if(reply){stats.questions++;stats.context=(stats.context||0)+1;aside=reply;review=false;feedback='';example=null;return {kind:'reciprocal',...snapshot()};}
   }
   if(free){
     const change=topicSwitches.find(([pattern])=>pattern.test(value));
     if(change&&!/[？?]/u.test(String(text))){
       freeTopic=change[1];
       const options=STREET_CALL_TOPICS[freeTopic].filter(t=>t!==STREET_CALL_TURNS[2]);
       freePending=options.find(t=>!answeredFree.has(t))||null;
       turns[0]=freePending||FREE_TURN;
       if(!freePending){freeTopic=null;aside={zh:'我们聊点别的吧！',py:'Wǒmen liáo diǎn bié de ba!',ru:'Давай поговорим о чём-нибудь другом!'};stats.context=(stats.context||0)+1;review=false;feedback='';example=null;return {kind:'next',...snapshot()};}
       aside={zh:'好，我们聊聊吧！',py:'Hǎo, wǒmen liáoliao ba!',ru:'Хорошо, давай поболтаем!'};
       stats.context=(stats.context||0)+1;review=false;feedback='';example=null;return {kind:'next',...snapshot()};
     }
   }
   if(selectedTopic==='greeting'&&index===0&&/^(?:你|您)呢$/.test(value)){
     stats.questions++;aside=reciprocalReply;review=false;feedback='';example=null;
     return {kind:'reciprocal',...snapshot()};
   }
   if(free&&freeGoodbye.test(value)){state='complete';return {kind:'complete',...snapshot()};}
   if(['restaurant','shop','taxi'].includes(selectedTopic)&&missionPriceQuestion.test(value)){
     // Fictional practice prices, not real quotes. Keep the pending task unchanged.
     if(selectedTopic==='restaurant')aside={zh:'这道菜二十元。',py:'Zhè dào cài èrshí yuán.',ru:'Это блюдо стоит 20 юаней (учебная цена).'};
     else if(selectedTopic==='taxi')aside={zh:'大概三十元。',py:'Dàgài sānshí yuán.',ru:'Примерно 30 юаней (учебная цена).'};
     else aside={zh:'这个十元。',py:'Zhège shí yuán.',ru:'Это стоит 10 юаней (учебная цена).'};
     stats.questions++;review=false;feedback='';example=null;return {kind:'reciprocal',...snapshot()};
   }
   const directReply=mission?null:answerLearnerQuestion(value);
   if(directReply){aside=directReply;review=false;feedback='';example=null;
     stats.questions++;if(free){freeTurns++;if(fromSpeech)voiceTurns++;}
     if(free&&directReply.zh==='我不用吃饭。你呢？'){
       aside={zh:'我不用吃饭。',py:'Wǒ bú yòng chīfàn.',ru:'Мне не нужно есть.'};
       freePending=STREET_CALL_TOPICS.daily[0];turns[0]=freePending;
       return {kind:'next',...snapshot()};
     }
     return {kind:'reciprocal',...snapshot()};
   }
   if(free){
     const interrogative=/[？?]/u.test(String(text))||/(?:吗|呢吗)$/.test(value);
     const pendingGroup=freePending===STREET_CALL_TOPICS.daily[0]?'meal':freePending===STREET_CALL_TOPICS.work[0]?'occupation':null;
     const mealAlias=semanticEquivalent(text,value,pendingGroup);
     const moodAlias=semanticEquivalent(text,value,'mood');
     const moodValue=moodAlias?.canonical||value;
     // An answer to the current follow-up takes precedence over another self-report.
     if(!interrogative&&freePending&&(freePending.answers.test(value)||(mealAlias&&freePending.answers.test(mealAlias.canonical)))){
       const answered=freePending;const answerValue=mealAlias?.canonical||value;lastAccepted={turn:answered};answeredFree.add(answered);recapEvidence(recapFacts,answered,answerValue,null);
       if(answered===STREET_CALL_TOPICS.work[0])reaction={zh:'明白了。',py:'Míngbai le.',ru:'Понятно.'};
       else if(answered===STREET_CALL_TOPICS.hobby[0])reaction=/没有爱好|没什么爱好/.test(answerValue)?reactions.private:reactions.positive;
       else if(answered===STREET_CALL_TOPICS.daily[0])reaction=/没/.test(answerValue)?reactions.hungry:reactions.positive;
       else if(/不想说/.test(value))reaction=reactions.private;
       else if(answered===tiredTurn)reaction={zh:'那你休息一下吧。',py:'Nà nǐ xiūxi yíxià ba.',ru:'Тогда немного отдохни.'};
       else if(answered===badTurn&&/生病了/.test(value))reaction=reactions.sick;
       else reaction={zh:'明白了。',py:'Míngbai le.',ru:'Понятно.'};
       freePending=null;freeTopic=null;turns[0]=FREE_TURN;freeStatements++;stats.accepted++;if(fromSpeech)voiceTurns++;
       if(mealAlias){sessionFacts.lastSemantic={...mealAlias};stats.semantic=(stats.semantic||0)+1;}
       review=false;feedback='';example=null;return {kind:'next',...snapshot()};
     }
     if(!interrogative&&/^我(?:今天|最近|现在)?/.test(value)&&STREET_CALL_TURNS[0].answers.test(moodValue)&&!/你呢|您呢/.test(value)){
       if(/累/.test(moodValue)){freePending=tiredTurn;reaction=reactions.tired;}
       else if(/不太好|不好|不怎么样|不开心|心情不好/.test(moodValue)){freePending=badTurn;reaction=reactions.negative;}
       else if(/忙/.test(moodValue)){freePending=STREET_CALL_TURNS[1];}
       else{freePending=STREET_CALL_TOPICS.plans[0];}
       turns[0]=freePending;freeStatements++;stats.accepted++;if(fromSpeech)voiceTurns++;
       if(moodAlias){sessionFacts.lastSemantic={...moodAlias};stats.semantic=(stats.semantic||0)+1;}
       review=false;feedback='';example=null;return {kind:'next',...snapshot()};
     }
     stats.hints++;review=true;example=freePending?.model||FREE_TURN.model;feedback=freePending?'Пока не уверен, что понял ответ. Можно ответить коротко или задать другой вопрос.':'Пока не знаю ответа на эту фразу. Задай простой вопрос или расскажи, как у тебя дела:';
     return {kind:'hint',...snapshot()};
   }
   const semantic=semanticEquivalent(text,value,semanticGroup(selectedTopic,index,current));
   if(semantic&&!current.answers.test(value)&&current.answers.test(semantic.canonical))value=semantic.canonical;
   const activityQuestion=selectedTopic==='daily'&&(index===1||index===2);
   const clockQuestion=activityQuestion||current===STREET_CALL_TOPICS.meetings[2]||current===planWhen;
   const conflict=current===STREET_CALL_TOPICS.workstudy[0]
     ?conflictingAnswer(text,/^(?:我)?会(?:用电脑)?$/, /^(?:我)?不(?:太)?会(?:用电脑)?$/)
     :current===STREET_CALL_TOPICS.yesterday[1]&&conflictingAnswer(text,
       /^(?:是的|对|上了|(?:我)?(?:昨天)?(?:上班|工作)了?)$/,
       /^(?:没|没有|(?:我)?(?:昨天)?没(?:有)?(?:上班|工作))$/);
   if((clockQuestion&&invalidClock(value))||conflict){
     stats.clarifications++;pendingTime=null;clarification=conflict?clarifyConflict:clarifyClock;
     review=false;feedback='';example=null;
     return {kind:'clarify',...snapshot()};
   }
   if(activityQuestion&&!wrongPeriod(value,current)&&timeOnly.test(value)){
     stats.clarifications++;pendingTime=value;clarification=index===1?clarifyActivity:clarifyEvening;
     review=false;feedback='';example=null;
     return {kind:'clarify',...snapshot()};
   }
   const daily=qualifiedDailyTime(text,value,current);
   const rawCandidate=daily?daily.action:activityQuestion?(wrongPeriod(value,current)?'':value.replace(timedActivity,'')):value;
   // Only optional sentence-final particles on a fully matched answer; never strip negation or aspect.
   const particleCandidate=rawCandidate.replace(/[呀啊呢啦吧呗]$/u,'');
   const candidate=current.answers.test(rawCandidate)?rawCandidate:current.answers.test(particleCandidate)?particleCandidate:rawCandidate;
   const allowCompound=activityQuestion||(selectedTopic==='hobby'&&index===0)||current===STREET_CALL_TOPICS.plans[0];
   const parts=allowCompound&&!current.answers.test(candidate)?compoundParts(text,current,activityQuestion):null;
   const grammar=grammarDetails(current,candidate,parts);
   const grammarAccepted=grammar?.structure==='cause';
   const invalidComparison=current===choiceCompare&&/^(?:我觉得)?(地铁|公交车)比\1(?:更)?方便$/.test(value);
   let assessment=null;
   try{assessment=assessReply?.(text,current.prompt)||null}catch{}
   const fits=!invalidComparison&&(current.answers.test(candidate)||Boolean(parts)||grammarAccepted);
   // A correction must have a reviewed source AND independently fit the pending question.
   // Accept natural variants before suggestions, except an exact reviewed rule for a real error.
   const corrected=clean(assessment?.correction?.zh||'');
   const correctedCandidate=activityQuestion?(wrongPeriod(corrected,current)?'':corrected.replace(timedActivity,'')):corrected;
   const reviewedFix=assessment?.correctionEvidence==='reviewed'&&corrected&&corrected!==clean(text)&&current.answers.test(correctedCandidate)&&!/[？?]/u.test(assessment.correction.zh)&&!(clockQuestion&&invalidClock(corrected));
   // ASR confidence is not proof of what was actually said. Ask to confirm the transcript.
   if(reviewedFix){
     review=true;example=assessment.correction;feedbackWhy=assessment.why||'';
     if(fromSpeech){
       stats.recognitionChecks++;feedbackType='transcript';
       feedback='Проверь, правильно ли распознана твоя фраза. Если текст верный, попробуй этот вариант:';
       return {kind:'verify',...snapshot()};
     }
     stats.retries++;stats.grammarErrors++;needSupport();feedbackType='grammar';
     feedback='Грамматическая ошибка. Попробуй исправленный вариант.';
     if(stats.corrections.length<5&&!stats.corrections.some(c=>c.zh===example.zh))stats.corrections.push({zh:example.zh,py:example.py||'',ru:example.ru||'',why:feedbackWhy,ruleId:assessment.ruleId||null});
     return {kind:'retry',...snapshot()};
   }
   if(!fits){
     stats.retries++;needSupport();review=true;example=current.model;
     if(assessment?.known){stats.offTopic++;feedbackType='off-topic';feedback='Я понял фразу, но сейчас нужен ответ на этот вопрос.';}
     else{stats.unrecognized++;feedbackType='unknown';feedback='Пока не уверен, что понял ответ. Попробуй сказать, например:';}
     return {kind:'retry',...snapshot()};
   }
   if(selectedTopic==='greeting'&&index===0){
     if(/累/.test(value)){turns[1]=tiredTurn;reaction=reactions.tired;sessionFacts.mood='tired';}
     else if(/不太好|不好|不怎么样|不开心|心情不好/.test(value)){turns[1]=badTurn;reaction=reactions.negative;sessionFacts.mood='negative';}
     else if(/挺好|很好|不错|还好|还可以|^(?:我)?好$/.test(value)){reaction=reactions.positive;sessionFacts.mood='positive';}
   }
   if((current===tiredTurn||current===badTurn)&&/不想说/.test(value))reaction=reactions.private;
   if(current===badTurn&&/生病了/.test(value))reaction=reactions.sick;
   if(selectedTopic==='daily'&&index===0&&/^(?:我)?(?:还没(?:吃(?:饭)?)?|没吃|没有)(?:呢)?$/.test(value))reaction=reactions.hungry;
   if(selectedTopic==='taxi'&&current===missions.taxi[0])sessionFacts.missionDestination=value;
   if(selectedTopic==='taxi'&&current===missions.taxi[1])sessionFacts.missionUrgency=value;
   if(selectedTopic==='taxi'&&current===missions.taxi[2])sessionFacts.missionStop=value;
   if(selectedTopic==='streetmeet'&&current===missions.streetmeet[0]){sessionFacts.missionName=value;aside={zh:'叫我小明就行。',py:'Jiào wǒ Xiǎomíng jiù xíng.',ru:'Зови меня Сяомин.'};}
   if(selectedTopic==='streetmeet'&&current===missions.streetmeet[2])sessionFacts.missionContact=/不|没有/.test(value)?'declined':'accepted';
   if(selectedTopic==='restaurant'&&current===missions.restaurant[0]){
     sessionFacts.missionFood=value;
     if(/面|饺子|炒饭|鸡肉|牛肉|鱼/.test(value))turns.splice(index+1,0,restaurantSpice);
   }
   if(selectedTopic==='restaurant'&&current===restaurantSpice)sessionFacts.missionSpice=value;
   if(selectedTopic==='restaurant'&&current===missions.restaurant[1])sessionFacts.missionDrink=value;
   if(selectedTopic==='restaurant'&&current===restaurantBill&&!/买单|结账|算账/.test(value)){sessionFacts.missionExtra=value;turns.splice(index+1,0,restaurantFinalBill);}
   if(selectedTopic==='shop'&&current===missions.shop[0]){
     sessionFacts.missionProduct=value;
     if(/衣服|裤子|鞋/.test(value))turns.splice(index+1,0,shopColor,shopSize);
   }
   if(selectedTopic==='shop'&&current===shopColor)sessionFacts.missionColor=value;
   if(selectedTopic==='shop'&&current===shopSize)sessionFacts.missionSize=value;
   if(selectedTopic==='transport'&&current===STREET_CALL_TOPICS.transport[0]){
     sessionFacts.transportMethod=value;
     if(/在家工作|不上班|不工作|没工作|退休/.test(value))turns.splice(index+1,1);
     else if(/坐地铁|坐公交车|坐公共汽车|坐火车/.test(value))turns.splice(index+2,0,transportTransfer);
   }
   if(selectedTopic==='transport'&&current===STREET_CALL_TOPICS.transport[1])sessionFacts.transportDuration=value;
   if(selectedTopic==='transport'&&current===transportTransfer)sessionFacts.transportTransfer=value;
   if(selectedTopic==='workstudy'&&current===STREET_CALL_TOPICS.workstudy[0])sessionFacts.computerSkill=value;
   if(selectedTopic==='workstudy'&&current===STREET_CALL_TOPICS.workstudy[1]&&!/不忙|不太忙|有空/.test(value))turns.splice(index+1,0,workTask);
   if(selectedTopic==='workstudy'&&current===workTask)sessionFacts.workTask=value;
   if(selectedTopic==='shop'&&current===missions.shop[1])sessionFacts.missionQuantity=value;
   if(selectedTopic==='shop'&&current===shopPay)sessionFacts.missionPayment=value;
   if(selectedTopic==='daily'&&index===0)sessionFacts.meal=value;
   if(activityQuestion){const slot=index===1?'morning':'evening';sessionFacts[slot]=value;const matchedTime=value.match(timedActivity)?.[0];const explicit=matchedTime?.includes('点')?matchedTime:daily?.time||matchedTime;if(explicit)sessionFacts[slot+'Time']=explicit.replace(/^我/,'');else if(pendingTime)sessionFacts[slot+'Time']=pendingTime;pendingTime=null;}
   if(selectedTopic==='directions'&&index<3)sessionFacts[['directionPlace','directionRoute','directionDistance'][index]]=value;
   if(selectedTopic==='meetings'){
     if(current===STREET_CALL_TOPICS.meetings[0]){
       sessionFacts.meetingAvailability=value;
       if(/没空|没有空|没时间|很忙|^(?:我)?(?:明天)?忙|不一定|可能有空/.test(value))turns.splice(index+1,3);
     }
     if(current===STREET_CALL_TOPICS.meetings[1]&&/不行|不方便|不想去|下次吧/.test(value))turns.splice(index+1,2);
     if(current===STREET_CALL_TOPICS.meetings[2])sessionFacts.meetingTime=value;
     if(current===STREET_CALL_TOPICS.meetings[3])sessionFacts.meetingPlace=value;
   }
   if(selectedTopic==='yesterday'&&index<3)sessionFacts[['yesterdayActivity','yesterdayWork','shanghaiExperience'][index]]=value;
   if(selectedTopic==='plans'){
     if(current===STREET_CALL_TOPICS.plans[0]){
       sessionFacts.plan=value;
       if(!parts&&/^(?:我)?(?:晚上)?(?:想|要|打算|准备)?去/.test(value))turns.splice(index+1,0,planWhen);
     }
     if(current===planWhen)sessionFacts.planTime=value;
   }
   if(selectedTopic==='work'){
     if(current===STREET_CALL_TOPICS.work[0]){if(/^(?:我)?在/.test(value))sessionFacts.workplace=value;else sessionFacts.occupation=value;}
     if(current===STREET_CALL_TOPICS.work[1]&&/工作|上班/.test(value)&&!/没有工作|没工作|不工作|退休|学生/.test(sessionFacts.occupation||'')){
       turns.splice(index+1,0,...(sessionFacts.workplace?[workHours]:[workWhere,workHours]));
     }
     if(current===workWhere)sessionFacts.workplace=value;
     if(current===workHours)sessionFacts.workHours=value;
   }
   if(selectedTopic==='greeting'&&index===0&&/(?:你|您)呢$/.test(value))aside=reciprocalReply;
   if(selectedTopic==='family'){
     if(index===0)sessionFacts.familySize=value;
     if(index===1){sessionFacts.siblings=value;if(value==='有'||value==='我有')turns.splice(index+1,0,siblingCount);}
   }
   if(selectedTopic==='hobby'&&index===0){
     sessionFacts.hobby=value;
     if(!/没有爱好|没什么爱好/.test(value))turns.splice(index+1,0,hobbyWhy);
   }
   if(selectedTopic==='intro'){
     if(index===0){sessionFacts.name=value.replace(/^(?:我叫|我的名字叫|我的名字是|叫我)/,'');aside={zh:'很高兴认识你！',py:'Hěn gāoxìng rènshi nǐ!',ru:'Очень приятно познакомиться!'};}
     if(index===1)sessionFacts.origin=value;
     if(index===2)sessionFacts.residence=value;
     if(index===3){
       sessionFacts.chineseStudy=value;
       if(!/不学|没学/.test(value)&&!/^(?:我)?不学/.test(value))turns.splice(index+1,0,learnWhy);
     }
   }
   if(semantic&&value===semantic.canonical){sessionFacts.lastSemantic={...semantic};stats.semantic=(stats.semantic||0)+1;}
   if(grammar){sessionFacts.lastGrammar=grammar;stats.grammar=(stats.grammar||0)+1;}
   if(daily)recapFacts[daily.slot]={actions:[daily.action],daily};
   else if(!mission)recapEvidence(recapFacts,current,value,parts,String(text));
   lastAccepted={turn:current,timeSlot:activityQuestion?(index===1?'morning':'evening'):null};
   stats.accepted++;if(parts)stats.compound++;
   // Short correct replies count exactly like long ones. A challenge is optional and bounded.
   if(!struggle)streak++;else streak=0;
   struggle=0;
   if(difficulty==='supported'&&streak>=2)difficulty='normal';
   if(adaptive&&!extraAdded&&selectedTopic==='daily'&&index===2&&stats.compound>0&&streak>=3){
     extraAdded=true;difficulty='extended';turns.splice(index+1,0,dailyExtra);
   }
   clarification=null;index++;review=false;feedback='';example=null;if(fromSpeech)voiceTurns++;
   if(index===turns.length){state='complete';return {kind:'complete',learner:assessment?.learner||null,...snapshot()}}
   return {kind:'next',learner:assessment?.learner||null,...snapshot()};
  }
 });
}
