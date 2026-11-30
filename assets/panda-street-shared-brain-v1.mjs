import {movieChoiceAnswer,normalizeAnswer} from './panda-hsk2-basic-context-v1.mjs?v=5';
import {respondToNaturalStatement,respondToCourseCityQuestion,respondToCourseFamilyQuestion,respondToCourseWorkStudyQuestion,respondToCourseRoutineQuestion,respondToCourseFoodShopQuestion,respondToCourseWellbeing,respondToCourseSocialTravel} from './panda-natural-statements-v552.mjs?v=563&rev=568';
/* Panda Street AI shared brain v1.
 * Reuses the reviewed Panda Go HSK conversation and grammar engine.
 * Keeps Street conversation state separate and does NOT provide acoustic tone grading.
 */
import {saveGrammarReview,readDayReview,getReviewCardLine,dueDayReview,dayReviewStats,practiceDayReview,clearDayReview} from './panda-hsk2-day-understanding-v1.mjs?v=6';
import {answerLive,analyzeLearner,topicPrompts} from './panda-live-dialogue-v272.mjs?v=434';
import {correctPandaGrammarV2} from './panda-grammar-hsk12-v2.mjs?v=2';
import {correctCommonPhrase} from './panda-chat-corrections-v377.mjs?v=377';
import {accessibleLessons} from './panda-nonstop-v267.mjs?v=270';
import {answerCurriculumQuestion} from './panda-curriculum-tutor.mjs';
import {mergePandaFacts435} from './panda-natural-memory-v435.mjs?v=435';
import {readSharedPandaProfile,saveSharedPandaProfile} from './panda-cross-character-memory-v1.mjs';
import {createSemanticPilot} from './panda-unified-pilot-adapter-v1.mjs';
import {pilotLearnerMetadata} from './panda-unified-pilot-metadata-v1.mjs';

const clean=s=>String(s??'').normalize('NFC').replace(/[\s，。？！?!、,.]/g,'');
const line=(zh,py,ru)=>({zh,py,ru});
const normalizeLine=r=>r?line(r.hanzi||r.panda||r.zh||'',r.pinyin||r.py||'',r.ru||r.translation||''):null;
const STREET_FIRST=line('哈喽！最近怎么样？','Hālou! Zuìjìn zěnmeyàng?','Привет! Как дела?');
const STREET_NEXT=line('你呢？','Nǐ ne?','А ты?');


// Beginner introduction: two required turns, flexible answers.
const introPlaces={"中国":["Zhōngguó","Китая"],"俄罗斯":["Éluósī","России"],"俄国":["Éguó","России"],"吉尔吉斯斯坦":["Jí’ěrjísīsītǎn","Кыргызстана"],"荷兰":["Hélán","Нидерландов"],"德国":["Déguó","Германии"],"美国":["Měiguó","США"],"英国":["Yīngguó","Великобритании"],"法国":["Fǎguó","Франции"],"韩国":["Hánguó","Южной Кореи"],"日本":["Rìběn","Японии"],"哈萨克斯坦":["Hāsàkèsītǎn","Казахстана"],"乌兹别克斯坦":["Wūzībiékèsītǎn","Узбекистана"],"白俄罗斯":["Bái'éluósī","Беларуси"],"乌克兰":["Wūkèlán","Украины"],"印度":["Yìndù","Индии"],"加拿大":["Jiānádà","Канады"],"澳大利亚":["Àodàlìyà","Австралии"],"莫斯科":["Mòsīkē","Москвы"],"北京":["Běijīng","Пекина"],"上海":["Shànghǎi","Шанхая"],"深圳":["Shēnzhèn","Шэньчжэня"],"广州":["Guǎngzhōu","Гуанчжоу"],"圣彼得堡":["Shèng Bǐdébǎo","Санкт-Петербурга"],"阿姆斯特丹":["Āmǔsītèdān","Амстердама"],"比什凯克":["Bǐshíkǎikè","Бишкека"],"奥什":["Àoshí","Оша"],"鄂木斯克":["Èmùsīkè","Омска"]};
const introNames={"小明":"Xiǎomíng","小红":"Xiǎohóng","小李":"Xiǎolǐ","小王":"Xiǎowáng","小张":"Xiǎozhāng","小丽":"Xiǎolì","安东":"Āndōng","安東":"Āndōng","安冬":"Āndōng","安娜":"Ānnà","米沙":"Mǐshā","玛丽":"Mǎlì","大卫":"Dàwèi","彼得":"Bǐdé","伊万":"Yīwàn","尼古拉":"Ní gǔ lā","亚历山大":"Yàlìshāndà","谢尔盖":"Xiè'ěrgài","娜塔莎":"Nàtǎshā","李明":"Lǐ Míng","王明":"Wáng Míng","张伟":"Zhāng Wěi"};
const introNameValue=value=>clean(value).replace(new RegExp("^(?:我的名字(?:叫|是)|我(?:就)?叫|你可以叫我|你就叫我|大家都叫我|朋友都叫我|请叫我|叫我|我是|本人叫)",'u'),'').replace(/(?:就行|就可以了?|就好)$/u,'');
const introOriginValue=value=>Object.keys(introPlaces).sort((a,b)=>b.length-a.length).find(place=>value.includes(place))||'';
const streetIntroduction={
 id:2,
 steps:[
  {
   question:['你叫什么呀？','Nǐ jiào shénme ya?','Как тебя зовут?'],
   hint:['我叫小明。','Wǒ jiào Xiǎomíng.','Меня зовут Сяомин.'],
   reciprocal:['叫我熊猫就行。','Jiào wǒ Xióngmāo jiù xíng.','Зови меня просто Панда.'],
   full:new RegExp("^(?:我的名字(?:叫|是)|我(?:就)?叫|你可以叫我|你就叫我|大家都叫我|朋友都叫我|请叫我|叫我|我是|本人叫)(?:[\\p{Script=Han}]{1,8}|[a-z][a-z-]{0,24})(?:就行|就可以了?|就好)?$",'iu'),
   short:new RegExp("^(?:小明|小红|小李|小王|小张|小丽|安东|安東|安冬|安娜|米沙|玛丽|大卫|彼得|伊万|尼古拉|亚历山大|谢尔盖|娜塔莎|李明|王明|张伟|[a-z][a-z-]{1,24})$",'iu'),
   model:['我叫{answer}。','Wǒ jiào {pinyin}.','Меня зовут {answer}.'],
   vocabulary:introNames
  },
  {
   question:['你哪儿人啊？','Nǐ nǎr rén a?','Ты откуда?'],
   hint:['我是俄罗斯人。','Wǒ shì Éluósī rén.','Я из России.'],
   reciprocal:['我住在熊猫街。','Wǒ zhù zài Xióngmāo Jiē.','Я живу на улице Панды.'],
   full:new RegExp("^(?:我(?:是(?:中国|俄罗斯|俄国|吉尔吉斯斯坦|荷兰|德国|美国|英国|法国|韩国|日本|哈萨克斯坦|乌兹别克斯坦|白俄罗斯|乌克兰|印度|加拿大|澳大利亚)(?:人|的)|是(?:中国|俄罗斯|俄国|吉尔吉斯斯坦|荷兰|德国|美国|英国|法国|韩国|日本|哈萨克斯坦|乌兹别克斯坦|白俄罗斯|乌克兰|印度|加拿大|澳大利亚|莫斯科|北京|上海|深圳|广州|圣彼得堡|阿姆斯特丹|比什凯克|奥什|鄂木斯克)的|来自(?:中国|俄罗斯|俄国|吉尔吉斯斯坦|荷兰|德国|美国|英国|法国|韩国|日本|哈萨克斯坦|乌兹别克斯坦|白俄罗斯|乌克兰|印度|加拿大|澳大利亚|莫斯科|北京|上海|深圳|广州|圣彼得堡|阿姆斯特丹|比什凯克|奥什|鄂木斯克)|从(?:中国|俄罗斯|俄国|吉尔吉斯斯坦|荷兰|德国|美国|英国|法国|韩国|日本|哈萨克斯坦|乌兹别克斯坦|白俄罗斯|乌克兰|印度|加拿大|澳大利亚|莫斯科|北京|上海|深圳|广州|圣彼得堡|阿姆斯特丹|比什凯克|奥什|鄂木斯克)来(?:的)?|的家乡是(?:中国|俄罗斯|俄国|吉尔吉斯斯坦|荷兰|德国|美国|英国|法国|韩国|日本|哈萨克斯坦|乌兹别克斯坦|白俄罗斯|乌克兰|印度|加拿大|澳大利亚|莫斯科|北京|上海|深圳|广州|圣彼得堡|阿姆斯特丹|比什凯克|奥什|鄂木斯克))|我家在(?:中国|俄罗斯|俄国|吉尔吉斯斯坦|荷兰|德国|美国|英国|法国|韩国|日本|哈萨克斯坦|乌兹别克斯坦|白俄罗斯|乌克兰|印度|加拿大|澳大利亚|莫斯科|北京|上海|深圳|广州|圣彼得堡|阿姆斯特丹|比什凯克|奥什|鄂木斯克))(?:啊|呀|呢)?$",'u'),
   short:new RegExp("^(?:中国|俄罗斯|俄国|吉尔吉斯斯坦|荷兰|德国|美国|英国|法国|韩国|日本|哈萨克斯坦|乌兹别克斯坦|白俄罗斯|乌克兰|印度|加拿大|澳大利亚|莫斯科|北京|上海|深圳|广州|圣彼得堡|阿姆斯特丹|比什凯克|奥什|鄂木斯克)(?:人|的)?$",'u'),
   model:['我来自{answer}。','Wǒ láizì {pinyin}.','Я из {translation}.'],
   vocabulary:introPlaces
  }
 ],
 finish:['很高兴认识你！','Hěn gāoxìng rènshi nǐ!','Рад познакомиться!']
};

const streetParticles={
 id:3,
 steps:[
  {
   question:['你今天忙吗？','Nǐ jīntiān máng ma?','Ты сегодня занят?'],
   hint:['我今天不太忙。','Wǒ jīntiān bú tài máng.','Сегодня я не очень занят.'],
   reciprocal:['我今天不忙。','Wǒ jīntiān bù máng.','Я сегодня свободен.'],
   full:/^我(?:今天)?(?:也)?(?:不太忙|不忙|很忙|有点忙)$/u,
   short:/^(?:不太忙|不忙|很忙|有点忙)$/u,
   model:['我今天{answer}。','Wǒ jīntiān {pinyin}.','Сегодня я {translation}.'],
   vocabulary:{不太忙:['bú tài máng','не очень занят'],不忙:['bù máng','свободен'],很忙:['hěn máng','очень занят'],有点忙:['yǒudiǎn máng','немного занят']}
  },
  {
   question:['哎，你去哪儿呀？','Āi, nǐ qù nǎr ya?','Эй, ты куда?'],
   hint:['我要回家啦！','Wǒ yào huí jiā la!','Я уже собираюсь домой!'],
   reciprocal:['我要回家啦！','Wǒ yào huí jiā la!','Я собираюсь домой!'],
   full:/^我(?:要|想)?(?:回家|去学校|去公园|去公司)(?:啦|了)?$/u,
   short:/^(?:回家|去学校|去公园|去公司)$/u,
   model:['我要{answer}啦！','Wǒ yào {pinyin} la!','Я уже собираюсь {translation}!'],
   vocabulary:{回家:['huí jiā','домой'],去学校:['qù xuéxiào','в школу'],去公园:['qù gōngyuán','в парк'],去公司:['qù gōngsī','на работу']}
  }
 ],
 finish:['那就明天见呗。','Nà jiù míngtiān jiàn bei.','Ну тогда до завтра.']
};
const streetCafe={
 id:4,
 steps:[
  {
   question:['吃点儿什么？','Chī diǎnr shénme?','Что будете есть?'],
   hint:['来碗面吧。','Lái wǎn miàn ba.','Мне миску лапши, пожалуйста.'],
   reciprocal:['我也想吃面。','Wǒ yě xiǎng chī miàn.','Я тоже хочу лапшу.'],
   full:/^(?:(?:给我)?来(?:一)?碗面(?:吧)?|我想吃(?:面|面条))$/u,
   short:/^(?:面|面条|一碗面)$/u,
   model:['来碗面吧。','Lái wǎn miàn ba.','Мне миску лапши, пожалуйста.'],
   vocabulary:{}
  },
  {
   question:['能吃辣吗？','Néng chī là ma?','Можешь есть острое?'],
   hint:['少放点儿辣。','Shǎo fàng diǎnr là.','Положите поменьше острого.'],
   reciprocal:['我能吃一点儿辣。','Wǒ néng chī yìdiǎnr là.','Я могу есть немного острого.'],
   full:/^(?:(?:麻烦)?少放点儿?辣(?:吧)?|我(?:能|不能|不太能|不)吃辣|不要放辣)$/u,
   short:/^(?:少辣|微辣|能|可以|不能|不行|不吃辣|不辣)$/u,
   model:['少放点儿辣。','Shǎo fàng diǎnr là.','Положите поменьше острого.'],
   models:{
    能:['我能吃辣。','Wǒ néng chī là.','Я могу есть острое.'],
    可以:['我能吃辣。','Wǒ néng chī là.','Я могу есть острое.'],
    不能:['我不能吃辣。','Wǒ bù néng chī là.','Я не могу есть острое.'],
    不行:['我不能吃辣。','Wǒ bù néng chī là.','Я не могу есть острое.'],
    不吃辣:['我不吃辣。','Wǒ bù chī là.','Я не ем острое.'],
    不辣:['不要放辣。','Bú yào fàng là.','Не добавляйте острое.']
   },
   vocabulary:{}
  }
 ],
 finish:['好的，请稍等。','Hǎo de, qǐng shāo děng.','Хорошо, подождите немного.']
};
const streetDirections={
 id:5,
 steps:[
  {
   question:['地铁站在哪儿？','Dìtiězhàn zài nǎr?','Где метро?'],
   hint:['就在前面。','Jiù zài qiánmiàn.','Прямо впереди.'],
   reciprocal:['我也在找地铁站。','Wǒ yě zài zhǎo dìtiězhàn.','Я тоже ищу метро.'],
   full:/^(?:地铁站)?(?:就)?在前面$/u,
   short:/^前面$/u,
   model:['就在前面。','Jiù zài qiánmiàn.','Прямо впереди.'],
   vocabulary:{}
  },
  {
   question:['怎么走？','Zěnme zǒu?','Как пройти?'],
   hint:['一直走。','Yìzhí zǒu.','Идите прямо.'],
   reciprocal:['我们一起走吧。','Wǒmen yìqǐ zǒu ba.','Давай пойдём вместе.'],
   full:/^(?:一直走|往前走|直走)$/u,
   short:/^(?:一直|往前)$/u,
   model:['一直走。','Yìzhí zǒu.','Идите прямо.'],
   vocabulary:{}
  }
 ],
 finish:['谢谢你啊！','Xièxie nǐ a!','Спасибо тебе!']
};
const streetWork={
 id:6,
 steps:[
  {
   question:['你在哪儿工作？','Nǐ zài nǎr gōngzuò?','Где ты работаешь?'],
   hint:['我在餐厅工作。','Wǒ zài cāntīng gōngzuò.','Я работаю в ресторане.'],
   reciprocal:['我在这里教中文。','Wǒ zài zhèlǐ jiāo Zhōngwén.','Я здесь преподаю китайский.'],
   full:/^我在(?:一家)?(?:餐厅|学校|公司|家|医院)工作$/u,
   short:/^(?:餐厅|学校|公司|家|医院)$/u,
   model:['我在{answer}工作。','Wǒ zài {pinyin} gōngzuò.','Я работаю {translation}.'],
   vocabulary:{餐厅:['cāntīng','в ресторане'],学校:['xuéxiào','в школе'],公司:['gōngsī','в компании'],家:['jiā','дома'],医院:['yīyuàn','в больнице']}
  },
  {
   question:['几点下班？','Jǐ diǎn xiàbān?','Во сколько заканчиваешь работу?'],
   hint:['六点下班。','Liù diǎn xiàbān.','Заканчиваю в шесть.'],
   reciprocal:['我没有固定的下班时间。','Wǒ méiyǒu gùdìng de xiàbān shíjiān.','У меня нет фиксированного времени окончания работы.'],
   full:/^(?:我)?(?:晚上|下午)?(?:[五六七八]|[5-8])点下班$/u,
   short:/^(?:[五六七八]|[5-8])点$/u,
   repeatKey:value=>clean(value).replace(/^我/u,'').replace(/[5-8]/gu,digit=>'五六七八'[Number(digit)-5]),
   model:['{answer}下班。','{pinyin} xiàbān.','Заканчиваю в {translation}.'],
   models:{
    '5点':['五点下班。','Wǔ diǎn xiàbān.','Заканчиваю в пять.'],
    '6点':['六点下班。','Liù diǎn xiàbān.','Заканчиваю в шесть.'],
    '7点':['七点下班。','Qī diǎn xiàbān.','Заканчиваю в семь.'],
    '8点':['八点下班。','Bā diǎn xiàbān.','Заканчиваю в восемь.']
   },
   vocabulary:{五点:['Wǔ diǎn','пять'],六点:['Liù diǎn','шесть'],七点:['Qī diǎn','семь'],八点:['Bā diǎn','восемь']}
  }
 ],
 finish:['回头聊！','Huítóu liáo!','Потом поболтаем!']
};
const streetMeeting={
 id:7,
 final:true,
 steps:[
  {
   question:['几点见？','Jǐ diǎn jiàn?','Во сколько встречаемся?'],
   hint:['七点见！','Qī diǎn jiàn!','До встречи в семь!'],
   reciprocal:['我七点有空。','Wǒ qī diǎn yǒu kòng.','Я свободен в семь.'],
   full:/^(?:我们)?(?:[六七八]|[6-8])点见$/u,
   short:/^(?:[六七八]|[6-8])点$/u,
   repeatKey:value=>clean(value).replace(/^我们/u,'').replace(/[6-8]/gu,digit=>'六七八'[Number(digit)-6]),
   model:['{answer}见！','{pinyin} jiàn!','До встречи в {translation}!'],
   models:{
    '6点':['六点见！','Liù diǎn jiàn!','До встречи в шесть!'],
    '7点':['七点见！','Qī diǎn jiàn!','До встречи в семь!'],
    '8点':['八点见！','Bā diǎn jiàn!','До встречи в восемь!']
   },
   vocabulary:{六点:['Liù diǎn','шесть'],七点:['Qī diǎn','семь'],八点:['Bā diǎn','восемь']}
  },
  {
   question:['在哪儿见？','Zài nǎr jiàn?','Где встретимся?'],
   hint:['门口见！','Ménkǒu jiàn!','Встретимся у входа!'],
   reciprocal:['门口见吧！','Ménkǒu jiàn ba!','Давай встретимся у входа!'],
   full:/^(?:我们)?(?:在)?(?:门口|学校门口|餐厅门口)见(?:面|吧)?$/u,
   short:/^(?:门口|学校门口|餐厅门口)$/u,
   model:['{answer}见！','{pinyin} jiàn!','Встретимся {translation}!'],
   vocabulary:{门口:['Ménkǒu','у входа'],学校门口:['Xuéxiào ménkǒu','у входа в школу'],餐厅门口:['Cāntīng ménkǒu','у входа в ресторан']}
  }
 ],
 finish:['好，到时候见！','Hǎo, dào shíhou jiàn!','Хорошо, до встречи!']
};
const streetLessonScenarios=new Map([[2,streetIntroduction],[3,streetParticles],[4,streetCafe],[5,streetDirections],[6,streetWork],[7,streetMeeting]]);

function createStreetLessonConversation(scenario,storage){
 let index=0,pending=null;
 const asLine=tuple=>line(...tuple);
 const current=()=>asLine(scenario.steps[index]?.question||scenario.finish);
 const start=()=>{index=0;pending=null;return current()};
 const hint=()=>pending||(scenario.steps[index]?asLine(scenario.steps[index].hint):null);
 function answer(raw){
   const key=clean(raw);
   const step=scenario.steps[index];
   const result=(panda,message,completed=false)=>({kind:'answer',panda,learner:line(raw,'',''),
     nextQuestion:null,toneVerified:false,message,completed});
   if(!step)return result(current(),scenario.final?'Финальный разговор завершён.':'Разговор завершён. Можно повторить его или открыть следующий урок.',true);
   if(scenario.id===2){
     const question=pending||current();
     if(/^(?:你好|哈喽|嗨|您好|早上好|晚上好)$/u.test(key))return result(question,index===0?'Привет! Теперь скажи своё имя: 我叫…':'Привет! Теперь скажи, откуда ты: 我来自…');
     if(/^(?:请)?(?:你)?(?:能不能|能|可以)?(?:再说一遍|再说一次|重复一下|重复一遍|说慢一点儿?|慢一点儿?说|慢点说)(?:吗|吧|好吗)?$/u.test(key))return result(question,'Повторю. Можно отвечать коротко.');
     if(/^(?:我)?(?:没听懂|听不懂|不懂|不知道|不会说|不会|不明白|没明白)(?:啊|呀)?$/u.test(key))return result(question,index===0?'Ответь: 我叫 + имя. Можно сказать только имя.':'Ответь: 我来自 + страна или город. Можно назвать только страну.');
   }
   const reciprocal=key.endsWith('你呢');
   const rawResponse=reciprocal?key.slice(0,-2):key;
   const response=scenario.id===2?rawResponse.replace(/^(?:你好|您好|哈喽|嗨)(?=.)/u,'').replace(/(?:很高兴认识你|认识你很高兴)$/u,''):rawResponse;
   const repeatKey=step.repeatKey||clean;
   const nameCandidate=scenario.id===2&&index===0?introNameValue(response):'';
   const plausible=!(scenario.id===2&&index===0&&/^(?:老师|学生|医生|俄罗斯人|中国人|好|很好|忙|很忙|开心|熊猫|不知道|什么|谁|不懂|累|很累)$/u.test(nameCandidate));
   const fullValid=plausible&&step.full.test(response);
   const equivalentName=scenario.id===2&&index===0&&pending&&fullValid&&nameCandidate===introNameValue(pending.zh);
   const equivalentOrigin=scenario.id===2&&index===1&&pending&&fullValid&&introOriginValue(response)!==''&&introOriginValue(response)===introOriginValue(pending.zh);
   const valid=pending?(repeatKey(response)===repeatKey(pending.zh)||equivalentName||equivalentOrigin):fullValid;
   if(valid){
     pending=null;
     index++;
     const completed=index===scenario.steps.length;
     if(completed){
       try{storage?.setItem('panda-street-conversation-complete-'+scenario.id,'1')}catch{}
     }
     const next=current();
     const reply=reciprocal?asLine(step.reciprocal):null;
     const panda=reply?line(reply.zh+next.zh,reply.py+' '+next.py,reply.ru+' '+next.ru):next;
     return result(panda,completed?(scenario.final?'Финальный разговор завершён.':'Разговор завершён. Следующий урок открыт.'):'Продолжаем разговор.',completed);
   }
   if(reciprocal&&!response){
     const reply=asLine(step.reciprocal),question=pending||current();
     return result(line(reply.zh+question.zh,reply.py+' '+question.py,reply.ru+' '+question.ru),'Теперь ответь на вопрос Панды.');
   }
   if(pending&&scenario.id!==2)return result(pending,'Повтори полное предложение.');
   if(step.short.test(response)){
     const value=scenario.id===2?(index===0?response:response.replace(/(?:人|的)$/u,'')):response.replace(/人$/u,'');
     const entry=Object.hasOwn(step.vocabulary,value)?step.vocabulary[value]:value;
     const [pinyin,translation]=Array.isArray(entry)?entry:[entry,value];
     const model=step.models&&Object.hasOwn(step.models,value)?step.models[value]:step.model;
     pending=asLine(model.map(part=>part.replace('{answer}',value).replace('{pinyin}',pinyin).replace('{translation}',translation)));
     return result(pending,'Повтори полным предложением.');
   }
   if(scenario.id===2)return result(pending||current(),index===0?'Скажи: 我叫 + имя. Можно назвать только имя из примеров.':'Скажи: 我来自 + страна или город. Например, 我来自俄罗斯。');
   return result(current(),'Ответь на текущий вопрос. Можно открыть подсказку.');
 }
 return {start,answer,hint};
}

export function createStreetBrain({storage=(()=>{try{return globalThis.localStorage}catch{return null}})(),curriculum=[],unified=false,lookupMale=null,practiceDialogs=[],lessonConversation=0}={}){
 const practiceTurns=new Map(),practiceQuestions=new Map();
 for(const dialogue of practiceDialogs){
   if(dialogue.length>1)practiceQuestions.set(clean(dialogue[0].zh),{learner:dialogue[0],reply:dialogue[1]});
   for(let i=1;i+1<dialogue.length;i+=2){
     practiceTurns.set(clean(dialogue[i-1].zh)+':'+clean(dialogue[i].zh),
       {learner:dialogue[i],reply:dialogue[i+1]});
   }
 }
 const scenario=streetLessonScenarios.has(lessonConversation)?createStreetLessonConversation(streetLessonScenarios.get(lessonConversation),storage):null;
 const state={turn:0,mode:'nonstop',prompt:null,pending:null,topic:1,
  questions:[],profile:{...readSharedPandaProfile(storage),recentQuestions:[]},recent:[]};
 const semantic=createSemanticPilot({enabled:unified,lookupExact:typeof lookupMale==='function'?lookupMale:null,metadata:pilotLearnerMetadata,allowTextOnly:true,livingConversation:true,storage});
 let previousPanda=null,naturalAwaiting=null,fullAnswer=null;
 const observe=(p,linked=false)=>{if(p?.zh)previousPanda=p.zh;if(unified&&state.mode==='nonstop'&&p?.zh)semantic.observePanda({hanzi:p.zh,pinyin:p.py,ru:p.ru},{continuesLearnerTurn:linked});};
 const allowed=()=>{try{return accessibleLessons(storage,1)}catch{return [1]}};
 const remember=(input,result)=>{
   if(!result?.spoken?.known||result.spoken.correction)return;
   state.profile=mergePandaFacts435(state.profile,result.spoken);
   state.profile.recentQuestions=state.questions.slice(-30);
   saveSharedPandaProfile(storage,state.profile);
 };
 function start(mode='nonstop'){
   if(scenario)return scenario.start();
   state.mode=mode==='short'?'short':'nonstop';
   const opening=practiceDialogs[0]?.[0]||STREET_FIRST;
   state.prompt={hanzi:opening.zh,lesson:1,instruction:practiceDialogs.length?'Ответь на вопрос Панды.':'Ответь, как у тебя дела.'};
   state.pending=null;state.topic=1;
   state.questions.push(opening.zh);
   semantic.reset();naturalAwaiting=null;fullAnswer=null;observe(opening);
   return opening;
 }
 function setPrompt(prompt){
   const p=normalizeLine(prompt);
   if(p?.zh){
     naturalAwaiting=null;
     fullAnswer=null;
     state.prompt={hanzi:p.zh,lesson:prompt.lesson||1,instruction:'Ответь на вопрос Панды.'};
     state.questions.push(p.zh);observe(p);
   }
 }
 function nextQuestion(){
   if(state.pending){
     const p=state.pending;state.pending=null;setPrompt(p);return normalizeLine(p);
   }
   const topics=allowed();
   const lesson=topics[(Math.max(0,state.turn))%topics.length]||1;
   const pool=topicPrompts(lesson,new Date(),state.profile);
   const selected=pool.find(x=>!state.questions.some(y=>clean(y)===clean(x.hanzi)))||pool[0];
   if(selected){setPrompt(selected);state.topic=lesson;return normalizeLine(selected)}
   return start(state.mode);
 }
 function answer(input,{mode=state.mode,fromSpeech=false,confidence=null}={}){
   const raw=String(input??'').trim(),s=clean(raw);
   if(!raw)return {kind:'empty',message:'Напиши или скажи фразу по-китайски.'};
   if(fromSpeech&&Number.isFinite(confidence)&&confidence<.85)return {kind:'uncertain',message:'Речь распознана неуверенно. Проверь текст или повтори. Тоны не оценивались.',toneVerified:false};
   if(scenario)return scenario.answer(raw);
   state.turn++;
   state.mode=mode==='short'?'short':'nonstop';
   if(practiceQuestions.size){
     const turn=practiceTurns.get(clean(state.prompt?.hanzi)+':'+s)||practiceQuestions.get(s);
     if(turn){
       state.pending=null;
       setPrompt(turn.reply);
       return {kind:'answer',learner:line(raw,turn.learner.py,turn.learner.ru),
         panda:turn.reply,nextQuestion:null,toneVerified:false,message:'Ответ по смыслу подходит.'};
     }
   }
   const answerKey=normalizeAnswer(raw);
   if(fullAnswer){
     const {model,next}=fullAnswer;
     const matched=answerKey===normalizeAnswer(model.zh);
     if(!matched)return {kind:'answer',panda:model,learner:line(raw,'',''),nextQuestion:null,
       toneVerified:false,message:'Повтори полное предложение.'};
     setPrompt(next);
     return {kind:'answer',panda:next,learner:line(raw,model.py,model.ru),
       nextQuestion:null,toneVerified:false,message:'Полное предложение получилось.'};
   }
   const movie=normalizeAnswer(previousPanda||'')==='你想看什么电影'?movieChoiceAnswer(raw):null;
   if(movie){
     const model=line(...movie.phrase);
     const next=/[？?]$/u.test(movie.next[0])?line(...movie.next):
       line('你喜欢什么电影？','Nǐ xǐhuan shénme diànyǐng?','Какие фильмы ты любишь?');
     state.pending=null;
     if(movie.repeat){
       fullAnswer={model,next};
       return {kind:'answer',panda:model,learner:line(raw,'',''),nextQuestion:null,
         toneVerified:false,message:'Повтори полным предложением.'};
     }
     setPrompt(next);
     return {kind:'answer',panda:next,learner:line(raw,model.py,model.ru),nextQuestion:null,toneVerified:false};
   }
   const learned=allowed();
   if(state.mode==='short')semantic.reset();
   // Preserve the established Street greeting and reviewed correction behavior.
   // Unified responses are limited to reviewed metadata and the common allowlist.
   if(unified&&state.mode==='nonstop'){
     const planned=semantic.plan(raw,{mode:'free-chat',confidence:fromSpeech&&Number.isFinite(confidence)?confidence:null,allowMemoryWrite:!fromSpeech});
     if(planned?.spoken){
       const p=normalizeLine(planned.line);
       state.pending=null;state.prompt=null;naturalAwaiting=null;
       observe(p,planned.continuesLearnerTurn===true);
       return {kind:'answer',panda:p,learner:line(raw,planned.spoken.pinyin,planned.spoken.translation),nextQuestion:null,
         unified:true,voiceStatus:planned.voiceStatus,toneVerified:false,expression:fromSpeech?'neutral':planned.expression||'neutral',
         message:planned.kind==='living-adaptive'?(planned.semantic.help?'Упростили вопрос. Это не оценка произношения.':planned.semantic.level==='extended'?'Попробуй ответить с 因为.':'Диалог: простой вопрос. Тоны не оценивались.'):planned.kind==='living-summary'?'Рассказ только по твоим ответам. Тоны не оценивались.':planned.semantic?.slot==='next'?'Хочешь рассказ о своём дне? Скажи: 说说我的一天。':planned.kind==='explain-exact'?'Значение предыдущей реплики показано в переводе. Тоны не оценивались.':'Панда поняла смысл. Тоны не оценивались.'};
     }
   }
   const natural=respondToCourseCityQuestion(raw,previousPanda)||
     respondToCourseFamilyQuestion(raw,previousPanda)||respondToCourseWorkStudyQuestion(raw)||
     respondToCourseRoutineQuestion(raw)||respondToCourseFoodShopQuestion(raw)||
     respondToCourseWellbeing(raw)||respondToCourseSocialTravel(raw,previousPanda)||
     respondToNaturalStatement(raw,{awaiting:naturalAwaiting,previousPanda});
   if(natural?.reply&&natural.spoken?.known){
     const panda=normalizeLine(natural.reply);
     naturalAwaiting=natural.next||null;
     state.pending=null;
     state.prompt={hanzi:panda.zh,lesson:state.topic};
     observe(panda);
     remember(raw,natural);
     return {kind:'answer',panda,learner:line(raw,natural.spoken.pinyin||'',natural.spoken.translation||''),
       nextQuestion:null,toneVerified:false,message:natural.message};
   }
   // A standalone time does not identify an activity. Keep contextual time answers in the normal engine.
   if(/^(?:[01]?\d|2[0-3]|[零一二两三四五六七八九十]{1,3})点(?:半|[零一二三四五六七八九十\d]{1,3}分)?$/u.test(s)&&
      !/几点|什么时候|什么时间/u.test(previousPanda||'')){
     const panda=line('八点做什么？','Bā diǎn zuò shénme?','Что ты делаешь в восемь?');
     const question=/^(?:0?8|八)点$/u.test(s)?panda:
       line('那个时间你做什么？','Nàge shíjiān nǐ zuò shénme?','Что ты делаешь в это время?');
     setPrompt(question);
     state.pending=null;
     return {kind:'question',panda:question,learner:line(raw,'','Ответ о времени'),
       nextQuestion:null,toneVerified:false,message:'Уточни, какое действие ты имеешь в виду.'};
   }
   // A natural, valid statement is a conversation turn, not a grammar explanation.
   // Do not persist temporary busyness in the shared learner profile and never
   // claim acoustic tone assessment for text entry.
   if(['我有点忙','我很忙','我现在有点忙'].includes(s)){
     const variants={
       '我有点忙':['Wǒ yǒudiǎn máng.','Я немного занят.'],
       '我很忙':['Wǒ hěn máng.','Я очень занят.'],
       '我现在有点忙':['Wǒ xiànzài yǒudiǎn máng.','Сейчас я немного занят.']
     };
     state.pending=null;
     return {kind:'answer',
       learner:line(raw,...variants[s]),
       panda:line('好，那你先忙吧！','Hǎo, nà nǐ xiān máng ba!','Хорошо, тогда занимайся своими делами.'),
       nextQuestion:null,
       message:'Панда поняла твою реплику. Проверки тонов по звуку не было.'};
   }
   // Street-specific vocabulary supplements the SAME HSK engine.
   if(['哈喽','嗨','早啊'].includes(s)){
     const p=STREET_FIRST;
     setPrompt({...p,lesson:1});
     return {kind:'question',panda:p,learner:line(raw,s==='哈喽'?'Hālou':s==='嗨'?'Hāi':'Zǎo a','Привет!'),message:'Уличное приветствие · разговорная речь.'};
   }
   if(['还行吧','挺好的','还好','不错','一般'].includes(s)&&
      /最近怎么样|你好吗|今天怎么样/.test(clean(state.prompt?.hanzi||''))){
     const meaning={'还行吧':'Нормально вроде.','挺好的':'Вполне хорошо.','还好':'Нормально.','不错':'Неплохо.','一般':'Так себе.'};
     const py={'还行吧':'Hái xíng ba.','挺好的':'Tǐng hǎo de.','还好':'Hái hǎo.','不错':'Búcuò.','一般':'Yìbān.'};
     state.pending={...STREET_NEXT,lesson:1};
     return {kind:'answer',panda:line('挺好的！','Tǐng hǎo de!','Вполне хорошо!'),
       learner:line(raw,py[s],meaning[s]),nextQuestion:normalizeLine(state.pending),message:'Ответ по смыслу подходит.'};
   }
   const prompt=state.prompt;
   let result;
   try {
     result=correctPandaGrammarV2(raw,{prompt})||correctCommonPhrase(raw)||
       answerLive(raw,{allowed:learned,topic:state.topic,prompt,curriculum,date:new Date(),
         turn:state.turn,profile:{...state.profile,recentQuestions:state.questions.slice(-30)}});
   }catch(e){console.error('Street brain failed:',e);return {kind:'error',message:'Не удалось проверить фразу. Попробуй ещё раз.'};}
   const learner=result.spoken?.known?
     line(raw,result.spoken.pinyin||'',result.spoken.translation||''):
     line(raw,'',result.spoken?.probable||'Распознано; смысл пока не подтверждён');
   if(['correction','clarify','locked','empty','error'].includes(result.kind)){
     const fix=result.spoken?.correction;
     return {kind:result.kind,learner,message:result.message||'Попробуй уточнить фразу.',
       correction:fix?normalizeLine(fix):null,
       reviewCorrection:!fromSpeech&&fix?.category==='grammar'&&!fix.uncertain?{category:'grammar',hanzi:fix.hanzi,pinyin:fix.pinyin,ru:fix.ru}:null,
       why:fix?.why||result.message||''};
   }
   if(result.spoken?.known)remember(raw,result);
   if(result.lesson&&learned.includes(result.lesson))state.topic=result.lesson;
   let panda=normalizeLine(result.reply);
   const followup=result.followup&&learned.includes(result.followup.lesson||state.topic)?result.followup:null;
   if(followup&&state.mode==='nonstop'){
     state.pending=followup;
   }else if(state.mode==='nonstop'&&['answer','statement'].includes(result.kind)){
     const next=topicPrompts(state.topic,new Date(),state.profile)
       .find(x=>!state.questions.some(q=>clean(q)===clean(x.hanzi)));
     if(next)state.pending=next;
   }
   if(!panda&&result.kind==='explanation'){
     const explanation=result.explanation||result.message||'Проверь грамматику этой фразы.';
     return {kind:'explanation',learner,message:explanation};
   }
   if(!panda){
     return {kind:result.kind,learner,message:result.message||
       'Фраза разобрана, но для неё пока нет готового ответа.',nextQuestion:null};
   }
   // Return the real reviewed engine reply; the next question is offered separately.
   observe(panda);
   return {kind:result.kind,panda,learner,message:result.message||'',
     nextQuestion:state.mode==='nonstop'?normalizeLine(state.pending):null,
     explanation:result.explanation||''};
 }
 // A call introduction is isolated from other lesson progress. In lesson 2,
 // reuse the actual name step so the next topical question is origin, not name again.
 function createCallIntroduction(){
   const intro=lessonConversation===2&&scenario?scenario:createStreetLessonConversation(streetIntroduction,null);
   intro.start();
   const greeting=line('你好！我叫小明，你呢？','Nǐ hǎo! Wǒ jiào Xiǎomíng, nǐ ne?','Привет! Меня зовут Сяомин, а тебя?');
   const question=line('我叫小明，你呢？','Wǒ jiào Xiǎomíng, nǐ ne?','Меня зовут Сяомин, а тебя?');
   return {greeting,question,hint:()=>intro.hint(),answer(raw){
     const key=clean(raw);
     if(/^(?:你呢|你叫什么|你叫什么名字|你叫什么呀|怎么称呼你|你是谁)$/u.test(key))return {accepted:false,panda:question,message:'Теперь назови своё имя.'};
     const r=intro.answer(raw);
     const accepted=r.panda?.zh===streetIntroduction.steps[1].question[0]||r.panda?.zh?.endsWith(streetIntroduction.steps[1].question[0]);
     if(accepted)return {accepted:true,learner:r.learner,next:lessonConversation===2?line(...streetIntroduction.steps[1].question):null};
     const panda=r.panda?.zh===streetIntroduction.steps[0].question[0]?question:r.panda;
     return {accepted:false,panda,message:r.message,learner:r.learner};
   }};
 }
 return {allowed,start,setPrompt,nextQuestion,answer,createCallIntroduction,lessonHint:()=>scenario?.hint()||null,
   review:{save:(c,consent)=>saveGrammarReview(storage,c,consent),cards:()=>readDayReview(storage).map(x=>({...x,line:getReviewCardLine(x)})),due:()=>dueDayReview(storage).map(x=>({...x,line:getReviewCardLine(x)})),stats:()=>dayReviewStats(storage),practice:(zh,answer,consent)=>practiceDayReview(storage,zh,answer,consent),clear:()=>clearDayReview(storage)},
   getState:()=>({mode:state.mode,topic:state.topic,turn:state.turn,allowed:allowed()}),
   askCurriculum:(question,lesson=1)=>answerCurriculumQuestion(question,lesson,curriculum)};
}
