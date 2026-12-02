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

// Exact fragments are tied to their question and a reviewed answer from the lesson.
const courseFragments = {
  101: [['俄罗斯|来自俄罗斯','中国|来自中国'],['莫斯科|住在莫斯科','北京|住在北京'],['听音乐','运动']],
  102: [['七|7|七点|7点','八|8|八点|8点'],['洗脸','吃早饭'],['洗脸','刷牙'],['吃|是的','不吃'],['八|8|八点|8点','不上班'],['十|10|十点|10点','十一|11|十一点|11点']],
  103: [['公司|在公司','家|在家','不工作'],['学校|在学校'],['一点|一点中文','不会']],
  104: [['听音乐','看书','跑步'],['看电影','游泳','看书'],['跑步','游泳']],
  105: [[],[],['看电影','喝咖啡','公园|去公园']],
  106: [['看电影|看了电影','听音乐|听了音乐','看书|看了书'],['跑步','游泳','没有|没运动'],['去过','没有|没去过']],
  107: [['学中文','运动|去运动','在家休息'],['北京|去北京','上海|去上海','不旅行'],['喜欢中文','去中国|想去中国','和朋友说中文']],
  108: [['衣服|一件衣服','看看','红色衣服'],['红色','蓝色','这个颜色'],[]],
  109: [['身体很好','不舒服','好多了'],['头疼','发烧','没事'],['休息','看医生','喝水']],
  110: [[],[],['咖啡馆|在咖啡馆','公园门口|在公园门口']]
};

export function courseFragmentModel(raw, topicId, questionIndex, question) {
  if (!question || /[？?]/u.test(raw)) return null;
  const fragment = normalizeAnswer(raw);
  if (!fragment || fragment.startsWith('我')) return null;
  const aliases = courseFragments[topicId]?.[questionIndex] || [];
  const explicit = aliases.findIndex(group => group.split('|').includes(fragment));
  if (explicit >= 0) return question.options[explicit] || null;
  const prefixes = /来自哪里|来自哪儿/u.test(question.q) ? ['我','我来自']
    : /住在哪里|住在哪儿/u.test(question.q) ? ['我','我住在','我现在住在']
    : /叫什么/u.test(question.q) ? ['我','我叫'] : ['我'];
  return question.options.find(([hanzi]) => prefixes.some(prefix => normalizeAnswer(hanzi) === prefix + fragment)) || null;
}

const beginnerFragments = {
  '你好吗': {好:['我很好。','Wǒ hěn hǎo.','У меня всё хорошо.'],很好:['我很好。','Wǒ hěn hǎo.','У меня всё хорошо.']},
  '你是老师吗': {是:['我是老师。','Wǒ shì lǎoshī.','Я учитель.'],老师:['我是老师。','Wǒ shì lǎoshī.','Я учитель.'],学生:['我是学生。','Wǒ shì xuésheng.','Я ученик.']},
  '今天星期几': {一:['今天星期一。','Jīntiān xīngqī yī.','Сегодня понедельник.'],星期一:['今天星期一。','Jīntiān xīngqī yī.','Сегодня понедельник.']},
  '今天几月几号': {三月五号:['今天三月五号。','Jīntiān sān yuè wǔ hào.','Сегодня пятое марта.']}
};

const weatherFragments = {
  冷:['很冷','hěn lěng','холодно'],热:['很热','hěn rè','жарко'],
  下雨:['下雨','xià yǔ','идёт дождь'],晴天:['是晴天','shì qíngtiān','ясно'],
  阴天:['是阴天','shì yīntiān','пасмурно']
};

export function beginnerFragmentModel(raw, question) {
  if (/[？?]/u.test(raw)) return null;
  const fragment = normalizeAnswer(raw), prompt = normalizeAnswer(question);
  const options = beginnerFragments[prompt];
  if (options && Object.hasOwn(options, fragment)) return options[fragment];
  if (prompt === '你几岁') {
    const age = fragment.replace(/岁$/u, '');
    const validAge = /^(?:[1-9][0-9]?|1[01][0-9]|120|[一二三四五六七八九十]|[二三四五六七八九]?十[一二三四五六七八九]?)$/u;
    if (validAge.test(age)) return ['我'+age+'岁。','','Назови свой возраст полной фразой.'];
  }
  const family = /^你有(哥哥|姐姐|弟弟|妹妹)吗$/u.exec(prompt);
  if (family && (fragment === '有' || fragment === '没有')) {
    const relatives = {
      哥哥:['gēge','старший брат','старшего брата'],
      姐姐:['jiějie','старшая сестра','старшей сестры'],
      弟弟:['dìdi','младший брат','младшего брата'],
      妹妹:['mèimei','младшая сестра','младшей сестры']
    };
    const [pinyin, present, absent] = relatives[family[1]];
    const hasRelative = fragment === '有';
    return ['我'+fragment+family[1]+'。', 'Wǒ '+(hasRelative?'yǒu':'méiyǒu')+' '+pinyin+'.',
      hasRelative?'У меня есть '+present+'.':'У меня нет '+absent+'.'];
  }
  const weather = /^(今天|明天)天气怎么样$/u.exec(prompt);
  if (weather && Object.hasOwn(weatherFragments,fragment)) {
    const [hanzi,pinyin,ru] = weatherFragments[fragment];
    const today = weather[1] === '今天';
    return [weather[1]+hanzi+'。',(today?'Jīntiān':'Míngtiān')+' '+pinyin+'.',(today?'Сегодня ':'Завтра ')+ru+'.'];
  }
  return null;
}


// Bounded clock/action vocabulary reconciled from PR #304. Only explicit
// clock fragments are parsed; no day-part or action is inferred.
const routineDigits=['零','一','二','三','四','五','六','七','八','九'];
const routinePy=['líng','yī','èr','sān','sì','wǔ','liù','qī','bā','jiǔ'];
function routineNumber(n){
 if(n<10)return [routineDigits[n],routinePy[n]];
 const tens=Math.floor(n/10),units=n%10;
 return [(tens===1?'':routineDigits[tens])+'十'+(units?routineDigits[units]:''),
 (tens===1?'':routinePy[tens])+'shí'+(units?(units===2?'’':'')+routinePy[units]:'')];
}
function parseRoutineNumber(raw,max){
 if(/^\d{1,2}$/u.test(raw)){const n=Number(raw);return n<=max?n:null;}
 const key=raw.replace(/两/u,'二');
 for(let n=0;n<=max;n++)if(routineNumber(n)[0]===key||(n<10&&'零'+routineDigits[n]===key))return n;
 return null;
}
export function parseRoutineClock(raw){
 const m=normalize(raw).match(/^([0-9]{1,2}|[零一二两三四五六七八九十]{1,3})点(?:(半)|([0-9]{1,2}|[零一二两三四五六七八九十]{1,3})分)?$/u);
 if(!m)return null;
 const h=parseRoutineNumber(m[1],23),min=m[2]?30:m[3]?parseRoutineNumber(m[3],59):0;
 if(h===null||min===null)return null;
 const [hz,hpy]=h===2?['两','liǎng']:routineNumber(h);
 const [mz,mpy]=routineNumber(min);
 const suffix=m[2]?['半',' bàn']:m[3]?[(min<10?'零':'')+mz+'分',(min<10?' líng ':' ')+mpy+' fēn']:['',''];
 return {hour:h,minute:min,zh:hz+'点'+suffix[0],py:hpy+' diǎn'+suffix[1],ru:h+':'+String(min).padStart(2,'0')};
}
const routineActivityRows={
 睡觉:['shuìjiào','ложишься спать','Ложусь спать.'],起床:['qǐchuáng','встаёшь','Встаю.'],
 吃饭:['chīfàn','ешь','Ем.'],吃早饭:['chī zǎofàn','завтракаешь','Завтракаю.'],
 吃晚饭:['chī wǎnfàn','ужинаешь','Ужинаю.'],上班:['shàngbān','начинаешь работать','Начинаю работать.'],
 去上班:['qù shàngbān','идёшь на работу','Иду на работу.'],下班:['xiàbān','заканчиваешь работу','Заканчиваю работу.'],
 工作:['gōngzuò','работаешь','Работаю.'],学习:['xuéxí','занимаешься','Занимаюсь.'],
 休息:['xiūxi','отдыхаешь','Отдыхаю.'],学中文:['xué Zhōngwén','учишь китайский','Учу китайский.']
};
export function routineActivity(raw){
 const key=normalize(raw),verb=key.replace(/^我/u,'');
 if(!Object.hasOwn(routineActivityRows,verb))return null;
 const [py,ru,first]=routineActivityRows[verb];
 return {zh:verb,py,ru,learnerPy:(key.startsWith('我')?'Wǒ '+py:py.charAt(0).toUpperCase()+py.slice(1))+'.',learnerRu:first};
}
