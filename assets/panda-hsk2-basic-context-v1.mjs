/* Panda AI: bounded, context-aware replies for common HSK1/2 conversation.
 * Deliberately exact and reviewed: do not guess translations, claim acoustic
 * tone verification, or silently send arbitrary learner text to a fake AI.
 * Panda's audio player will speak only when an approved exact MP3 exists.
 */
const normalize = value => String(value || '').normalize('NFC').replace(/[\p{P}\s]/gu, '');

const phrases = [
  // Asking whether Panda is free.
  ['今天你有没有空', 'Jīntiān nǐ yǒu méiyǒu kòng?', 'У тебя сегодня есть время?', 'availability'],
  ['你今天有没有空', 'Nǐ jīntiān yǒu méiyǒu kòng?', 'У тебя сегодня есть время?', 'availability'],
  ['今天你有空吗', 'Jīntiān nǐ yǒu kòng ma?', 'Ты сегодня свободен?', 'availability'],
  ['你今天有空吗', 'Nǐ jīntiān yǒu kòng ma?', 'Ты сегодня свободен?', 'availability'],
  ['你现在有空吗', 'Nǐ xiànzài yǒu kòng ma?', 'У тебя сейчас есть время?', 'availability'],
  ['现在你有空吗', 'Xiànzài nǐ yǒu kòng ma?', 'У тебя сейчас есть время?', 'availability'],
  ['你有没有空', 'Nǐ yǒu méiyǒu kòng?', 'У тебя есть время?', 'availability'],
  ['你有空吗', 'Nǐ yǒu kòng ma?', 'Ты свободен?', 'availability'],

  // Correct, natural learner statements: being busy.
  ['现在我很忙', 'Xiànzài wǒ hěn máng.', 'Сейчас я очень занят.', 'busy'],
  ['我现在很忙', 'Wǒ xiànzài hěn máng.', 'Сейчас я очень занят.', 'busy'],
  ['我很忙', 'Wǒ hěn máng.', 'Я очень занят.', 'busy'],
  ['今天我很忙', 'Jīntiān wǒ hěn máng.', 'Сегодня я очень занят.', 'busy'],
  ['我今天很忙', 'Wǒ jīntiān hěn máng.', 'Сегодня я очень занят.', 'busy'],
  ['我有点忙', 'Wǒ yǒudiǎn máng.', 'Я немного занят.', 'busy'],
  ['我现在有点忙', 'Wǒ xiànzài yǒudiǎn máng.', 'Сейчас я немного занят.', 'busy'],
  ['现在我有点忙', 'Xiànzài wǒ yǒudiǎn máng.', 'Сейчас я немного занят.', 'busy'],
  ['我没空', 'Wǒ méi kòng.', 'У меня нет свободного времени.', 'busy'],
  ['我没有空', 'Wǒ méiyǒu kòng.', 'У меня нет свободного времени.', 'busy'],
  ['我今天没空', 'Wǒ jīntiān méi kòng.', 'Сегодня я занят.', 'busy'],
  ['今天我没空', 'Jīntiān wǒ méi kòng.', 'Сегодня я занят.', 'busy'],
  ['我现在没空', 'Wǒ xiànzài méi kòng.', 'Сейчас я занят.', 'busy'],
  ['现在我没空', 'Xiànzài wǒ méi kòng.', 'Сейчас я занят.', 'busy'],
  ['我在工作', 'Wǒ zài gōngzuò.', 'Я работаю.', 'busy'],
  ['我现在在工作', 'Wǒ xiànzài zài gōngzuò.', 'Сейчас я работаю.', 'busy'],

  // Not going to work today is a normal, correct everyday statement.
  // It is NOT a grammar mistake and must not lead to "please speak simpler".
  // Reuse the already approved Xiaoxiao response and its exact MP3.
  ['我今天不工作', 'Wǒ jīntiān bù gōngzuò.', 'Сегодня я не работаю.', 'rest-today'],
  ['今天我不工作', 'Jīntiān wǒ bù gōngzuò.', 'Сегодня я не работаю.', 'rest-today'],
  ['我今天不上班', 'Wǒ jīntiān bú shàngbān.', 'Сегодня я не иду на работу.', 'rest-today'],
  ['今天我不上班', 'Jīntiān wǒ bú shàngbān.', 'Сегодня я не иду на работу.', 'rest-today'],
  ['我今天不用上班', 'Wǒ jīntiān bú yòng shàngbān.', 'Сегодня мне не нужно идти на работу.', 'rest-today'],
  ['今天我不用上班', 'Jīntiān wǒ bú yòng shàngbān.', 'Сегодня мне не нужно идти на работу.', 'rest-today'],

  // Rest, keeping the today/now distinction in the reply.
  ['今天我休息', 'Jīntiān wǒ xiūxi.', 'Сегодня я отдыхаю.', 'rest-today'],
  ['我今天休息', 'Wǒ jīntiān xiūxi.', 'Сегодня я отдыхаю.', 'rest-today'],
  ['现在我休息', 'Xiànzài wǒ xiūxi.', 'Сейчас я отдыхаю.', 'rest-now'],
  ['我现在休息', 'Wǒ xiànzài xiūxi.', 'Сейчас я отдыхаю.', 'rest-now'],
  ['现在我在休息', 'Xiànzài wǒ zài xiūxi.', 'Сейчас я отдыхаю.', 'rest-now'],
  ['我现在在休息', 'Wǒ xiànzài zài xiūxi.', 'Сейчас я отдыхаю.', 'rest-now'],

  // Day-off plans: continue the *previous topic*, do not ask the learner to speak simpler.
  // Keep this a bounded set of reviewed beginner utterances; no unverified generic translation.
  ['我想看电影', 'Wǒ xiǎng kàn diànyǐng.', 'Я хочу посмотреть фильм.', 'movie-plan'],
  ['我今天想看电影', 'Wǒ jīntiān xiǎng kàn diànyǐng.', 'Сегодня я хочу посмотреть фильм.', 'movie-plan'],
  ['今天我想看电影', 'Jīntiān wǒ xiǎng kàn diànyǐng.', 'Сегодня я хочу посмотреть фильм.', 'movie-plan'],
  ['我想去看电影', 'Wǒ xiǎng qù kàn diànyǐng.', 'Я хочу пойти посмотреть фильм.', 'movie-plan'],
  ['我想看一部电影', 'Wǒ xiǎng kàn yí bù diànyǐng.', 'Я хочу посмотреть фильм.', 'movie-plan'],

  // Next turn of the same film conversation: respond to a concrete genre.
  ['我想看喜剧片', 'Wǒ xiǎng kàn xǐjùpiàn.', 'Я хочу посмотреть комедию.', 'movie-comedy'],
  ['我喜欢喜剧片', 'Wǒ xǐhuan xǐjùpiàn.', 'Мне нравятся комедии.', 'movie-comedy'],
  ['喜剧片', 'xǐjùpiàn', 'Комедии.', 'movie-comedy'],

  // Why a comedy? Treat a valid beginner question as a reason question,
  // NOT a recognition or pronunciation error. The reason answer has no Xiaoxiao
  // recording yet; display text only until the user's exact MP3 is approved.
  ['你为什么喜欢喜剧片', 'Nǐ wèishénme xǐhuan xǐjùpiàn?', 'Почему тебе нравятся комедии?', 'movie-why'],
  ['为什么你喜欢喜剧片', 'Wèishénme nǐ xǐhuan xǐjùpiàn?', 'Почему тебе нравятся комедии?', 'movie-why'],
  ['你为什么喜欢看喜剧片', 'Nǐ wèishénme xǐhuan kàn xǐjùpiàn?', 'Почему тебе нравится смотреть комедии?', 'movie-why'],
  ['为什么喜欢喜剧片', 'Wèishénme xǐhuan xǐjùpiàn?', 'Почему нравятся комедии?', 'movie-why'],
  ['你为什么喜欢喜剧电影', 'Nǐ wèishénme xǐhuan xǐjù diànyǐng?', 'Почему тебе нравятся комедийные фильмы?', 'movie-why'],

  // A one-word topic is not automatically a grammar error.
  ['工作', 'gōngzuò', 'Работа; работать.', 'work-topic']
];
const known = new Map(phrases.map(([hanzi,pinyin,ru,intent]) =>
  [hanzi, Object.freeze({pinyin,ru,intent})]));

const responses = Object.freeze({
  availability: ['今天我有空，可以聊聊天。', 'Jīntiān wǒ yǒu kòng, kěyǐ liáoliao tiān.', 'Сегодня у меня есть время, можем поболтать.', 'conversation'],
  busy: ['好的，那你先忙吧。', 'Hǎo de, nà nǐ xiān máng ba.', 'Хорошо, тогда занимайся своими делами.', null],
  'rest-today': ['那你今天想做什么？', 'Nà nǐ jīntiān xiǎng zuò shénme?', 'Тогда что ты хочешь сегодня делать?', 'plans'],
  'rest-now': ['那你想聊聊天吗？', 'Nà nǐ xiǎng liáoliao tiān ma?', 'Тогда хочешь немного поболтать?', 'conversation'],
  'work-topic': ['你想聊聊工作吗？', 'Nǐ xiǎng liáoliao gōngzuò ma?', 'Хочешь поговорить о работе?', 'work'],
  // No approved Xiaoxiao MP3 for this new question: remain text-only until one is recorded.
  'movie-plan': ['你想看什么电影？', 'Nǐ xiǎng kàn shénme diànyǐng?', 'Какой фильм ты хочешь посмотреть?', 'movie-choice'],
  // Existing approved Xiaoxiao context clip chat03.mp3, not a newly generated voice.
  'movie-comedy': ['我喜欢喜剧片。', 'Wǒ xǐhuan xǐjùpiàn.', 'Я люблю комедии.', 'movie-topic'],
  'movie-why': ['因为喜剧片很好笑。', 'Yīnwèi xǐjùpiàn hěn hǎoxiào.', 'Потому что комедии очень смешные.', 'movie-topic']
});

export function knownBasicContext(raw) {
  const entry = known.get(normalize(raw));
  return entry ? {hanzi:String(raw).trim(),pinyin:entry.pinyin,ru:entry.ru,intent:entry.intent} : null;
}

export function replyBasicContext(raw,context=null) {
  const spoken = knownBasicContext(raw);
  if (!spoken) return null;
  const [hanzi,pinyin,ru,awaiting] = responses[spoken.intent];
  return {
    kind:'social',
    spoken:{hanzi:spoken.hanzi,pinyin:spoken.pinyin,ru:spoken.ru},
    line:{hanzi,pinyin,ru,audioKey:hanzi},
    context:{...(context || {}),awaiting,lastClarification:null}
  };
}
// Expand only responses whose meaning is established by the current question.
export const normalizeAnswer = value => String(value ?? '').normalize('NFKC')
 .replace(/[\s。！？!?，,；;]+/gu, '');

const genres = {
 喜剧:['喜剧片','xǐjùpiàn','комедию'], 喜剧片:['喜剧片','xǐjùpiàn','комедию'],
 纪录片:['纪录片','jìlùpiàn','документальный фильм'],
 动画片:['动画片','dònghuàpiàn','мультфильм'],
 动作片:['动作片','dòngzuòpiàn','боевик'],
 科幻片:['科幻片','kēhuànpiàn','научно-фантастический фильм']
};

export function movieChoiceAnswer(raw) {
 if (/[？?]/u.test(raw)) return null;
 const answer = normalizeAnswer(raw);
 if (/^(?:我)?(?:还)?没想好$/u.test(answer)) return {
  phrase:['我还没想好。','Wǒ hái méi xiǎnghǎo.','Я пока не решил(а).'],
  repeat:answer !== '我还没想好', next:['你喜欢什么电影？','Nǐ xǐhuan shénme diànyǐng?','Какие фильмы ты любишь?']
 };
 if (/^(?:我)?不想看电影$/u.test(answer)) return {
  phrase:['我不想看电影。','Wǒ bù xiǎng kàn diànyǐng.','Я не хочу смотреть фильм.'],
  repeat:answer !== '我不想看电影', next:['我们换个话题吧。','Wǒmen huàn ge huàtí ba.','Давай сменим тему.']
 };
 const match = /^(我想看(?:一部)?|想看(?:一部)?)?(.+)$/u.exec(answer);
 if (!match) return null;
 const [, opening, choice] = match;
 const genre = Object.hasOwn(genres,choice) ? genres[choice] : null;
 if (!genre && !(opening && /^《[^《》]{1,40}》$/u.test(choice))) return null;
 const [zh,py,ru] = genre || [choice,'',choice];
 const phrase = ['我想看'+zh+'。',py?'Wǒ xiǎng kàn '+py+'.':'','Я хочу посмотреть '+ru+'.'];
 return {
  phrase, repeat:!opening?.startsWith('我'), next:zh==='喜剧片'
   ?['我喜欢喜剧片。','Wǒ xǐhuan xǐjùpiàn.','Я люблю комедии.']
   :!genre
    ?['你为什么想看这部电影？','Nǐ wèishénme xiǎng kàn zhè bù diànyǐng?','Почему хочешь посмотреть этот фильм?']
    :['你为什么想看这种电影？','Nǐ wèishénme xiǎng kàn zhè zhǒng diànyǐng?','Почему хочешь посмотреть такой фильм?']
 };
}

const hourHanzi=['零','一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','二十一','二十二','二十三'];
const hourPinyin=['líng','yī','liǎng','sān','sì','wǔ','liù','qī','bā','jiǔ','shí','shíyī','shí’èr','shísān','shísì','shíwǔ','shíliù','shíqī','shíbā','shíjiǔ','èrshí','èrshíyī','èrshí’èr','èrshísān'];
const dayParts={早上:['zǎoshang','утра'],上午:['shàngwǔ','утра'],下午:['xiàwǔ','дня'],晚上:['wǎnshang','вечера']};
const routineActions={
 睡觉:['shuìjiào','ложусь спать'],起床:['qǐchuáng','встаю'],
 吃饭:['chīfàn','ем'],吃早饭:['chī zǎofàn','завтракаю'],吃晚饭:['chī wǎnfàn','ужинаю'],
 去上班:['qù shàngbān','иду на работу'],上班:['shàngbān','начинаю работу'],下班:['xiàbān','заканчиваю работу'],
 工作:['gōngzuò','работаю'],休息:['xiūxi','отдыхаю'],学习:['xuéxí','занимаюсь']
};
const routineActionPattern=Object.keys(routineActions).join('|');
const routineStatement=new RegExp('^我(.+?)('+routineActionPattern+')$','u');
const routineQuestion=new RegExp('^你(?:通常|一般|每天)?(早上|上午|下午|晚上)?(?:通常|一般|每天)?几点('+routineActionPattern+')$','u');
const nextQuestion=['你今天想做什么？','Nǐ jīntiān xiǎng zuò shénme?','Что хочешь сегодня делать?'];
const habitQuestion=['你每天都这样吗？','Nǐ měitiān dōu zhèyàng ma?','У тебя так каждый день?'];
const dayPartQuestion=['你说的是早上还是晚上？','Nǐ shuō de shì zǎoshang háishi wǎnshang?','Ты имеешь в виду утро или вечер?'];
const clockPattern=/^(早上|上午|下午|晚上)?([0-9]{1,2}|[零一二两三四五六七八九十]{1,3})点(半)?$/u;

function readRoutineTime(text){
 const match=clockPattern.exec(text);
 if(!match)return null;
 const [,part='',rawHour,half]=match;
 const hour=/^\d+$/u.test(rawHour)?Number(rawHour):hourHanzi.indexOf(rawHour==='两'?'二':rawHour);
 if(hour<0||hour>23)return null;
 return {part,hour,half:!!half};
}

function clockWords({part,hour,half}){
 const [py,ru]=dayParts[part]||['',''];
 return [
  part+(hour===2?'两':hourHanzi[hour])+'点'+(half?'半':''),
  [py,hourPinyin[hour]+' diǎn'+(half?' bàn':'')].filter(Boolean).join(' '),
  hour+':'+(half?'30':'00')+(ru?' '+ru:'')
 ];
}

export const normalizeRoutineRepeat=raw=>normalizeAnswer(raw).replace(/(\d{1,2}|二|两)点/gu,(whole,time)=>{
 const clock=readRoutineTime(time+'点');
 return clock?clockWords(clock)[0]:whole;
});

function routineModel(clock,action){
 const [zh,py,ru]=clockWords(clock);
 const [verb,translation]=routineActions[action];
 return ['我'+zh+action+'。','Wǒ '+py+' '+verb+'.','Я '+translation+' в '+ru+'.'];
}

function routineReply(question,spoken,context=null){
 return {question,spoken,context};
}

export function planRoutineClarification(raw,previous,context=null){
 if(/[？?]/u.test(raw))return null;
 const input=normalizeAnswer(raw),prior=normalizeAnswer(previous);
 if(/^(?:我)?(?:现在|今天)?(?:很|有点|太|真)?饿(?:了)?$/u.test(input)){
  const hungerPy=input
   .replace(/^我/u,'wǒ ').replace('现在','xiànzài ').replace('今天','jīntiān ')
   .replace('很','hěn ').replace('有点','yǒudiǎn ').replace('太','tài ')
   .replace('真','zhēn ').replace('饿','è').replace('了',' le');
  return routineReply(['你想吃什么？','Nǐ xiǎng chī shénme?','Что хочешь съесть?'],
   [hungerPy.charAt(0).toUpperCase()+hungerPy.slice(1)+'.',input.includes('有点')?'Я немного проголодался(-ась).':/[太真]/u.test(input)?'Я очень голоден (голодна).':'Я голоден (голодна).']);
 }
 if(/^(?:我)?不想(?:休息(?:一下)?)?$/u.test(input)&&
    /^(?:那你休息一下吧|你(?:想|要|需要)休息(?:一下)?吗|你要不要休息一下)$/u.test(prior)){
  const withRest=input.includes('休息');
  const words=(input.startsWith('我')?'Wǒ bù xiǎng':'Bù xiǎng')+
   (withRest?' xiūxi':'')+(input.endsWith('一下')?' yíxià':'')+'.';
  return {...routineReply(nextQuestion,[words,'Не хочу отдыхать.']),
   ...(withRest?{}:{model:['我不想休息。','Wǒ bù xiǎng xiūxi.','Я не хочу отдыхать.']})};
 }
 if(input==='不想'||input==='我不想')return routineReply(
  ['你不想做什么？','Nǐ bù xiǎng zuò shénme?','Что ты не хочешь делать?'],
  [input.startsWith('我')?'Wǒ bù xiǎng.':'Bù xiǎng.','Не хочу.']);
 const action=Object.hasOwn(routineActions,input)?input:null;
 if(action&&context?.kind==='action'&&prior===normalizeAnswer(context.question)){
  return {...routineReply(habitQuestion,[routineActions[action][0],routineActions[action][1]]),model:routineModel(context.clock,action)};
 }
 if(Object.hasOwn(dayParts,input)&&context?.kind==='daypart'&&prior===normalizeAnswer(dayPartQuestion[0])){
  const [py,ru]=dayParts[input];
  return {...routineReply(habitQuestion,[py,ru]),model:routineModel({...context.clock,part:input},context.action)};
 }
 const clock=readRoutineTime(input);
 if(clock){
  const previousSentence=String(previous??'').trim().replace(/[。！？!?]+$/u,'').split(/[。！？!?]+/u).at(-1);
  const prompt=routineQuestion.exec(normalizeAnswer(previousSentence));
  const [zh,py,ru]=clockWords(clock);
  if(prompt)return {...routineReply(habitQuestion,[py,'В '+ru+'.']),boundAction:true,
   model:routineModel({...clock,part:clock.part||(clock.hour<=12?prompt[1]:'')||''},prompt[2])};
  const question=['你'+zh+'做什么？','Nǐ '+py+' zuò shénme?','Что ты делаешь в '+ru+'?'];
  return routineReply(question,[py,'В '+ru+'.'],{kind:'action',clock,question:question[0]});
 }
 const match=routineStatement.exec(input);
 const explicitClock=match&&readRoutineTime(match[1]);
 if(!explicitClock)return null;
 const verb=match[2];
 const [,py,ru]=routineModel(explicitClock,verb);
 if(explicitClock.part||explicitClock.hour>12||explicitClock.hour===0)return routineReply(habitQuestion,[py,ru]);
 const question=[...dayPartQuestion.slice(0,2),'Это '+clockWords(explicitClock)[2]+' утра или вечера?'];
 return routineReply(question,[py,ru],{kind:'daypart',clock:explicitClock,action:verb});
}
