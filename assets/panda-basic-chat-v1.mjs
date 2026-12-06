// Reviewed HSK1/2 everyday intentions, for ungraded chat only.
// No arbitrary speech or tone inference. Questions and negative forms are not matched.
const clean=s=>String(s??'').normalize('NFC').trim().replace(/[。！!，,\s]+$/gu,'');
const rows=[
 [/^我(?:现在|今天)?想(?:跟|和)你聊天$/u,'Wǒ xiǎng gēn nǐ liáotiān.','Хочу с тобой поговорить.','你想聊什么？','Nǐ xiǎng liáo shénme?','О чём хочешь поговорить?','chat'],
 [/^我(?:现在|今天)?想(?:说|练习说|练习)中文$/u,'Wǒ xiǎng shuō Zhōngwén.','Хочу говорить по-китайски.','你想练习什么？','Nǐ xiǎng liànxí shénme?','Что хочешь потренировать?','practice'],
 [/^我(?:现在|今天)?想(?:去)?工作$/u,'Wǒ xiǎng gōngzuò.','Хочу работать.','你想做什么工作？','Nǐ xiǎng zuò shénme gōngzuò?','Кем хочешь работать?','work'],
 [/^我(?:现在|今天)?想(?:去)?睡觉$/u,'Wǒ xiǎng shuìjiào.','Хочу спать.','那你休息一下吧。','Nà nǐ xiūxi yíxià ba.','Тогда немного отдохни.','sleep'],
 [/^我(?:现在|今天)?想画画$/u,'Wǒ xiǎng huàhuà.','Хочу рисовать.','你喜欢画画吗？','Nǐ xǐhuan huàhuà ma?','Ты любишь рисовать?','drawing'],
 [/^(?:我(?:现在|今天)?想|我喜欢)?看电影$/u,'kàn diànyǐng','Смотреть фильмы.','你想看什么电影？','Nǐ xiǎng kàn shénme diànyǐng?','Какой фильм хочешь посмотреть?','movie']
];
const fallback={
 chat:['你还想聊什么？','Nǐ hái xiǎng liáo shénme?','О чём ещё хочешь поговорить?'],
 practice:['你为什么想学中文？','Nǐ wèishénme xiǎng xué Zhōngwén?','Почему хочешь учить китайский?'],
 drawing:['你经常做这件事吗？','Nǐ jīngcháng zuò zhè jiàn shì ma?','Ты часто этим занимаешься?'],
 sleep:['你晚上几点睡觉？','Nǐ wǎnshang jǐ diǎn shuìjiào?','Во сколько ты ложишься спать?']
};
const line=([hanzi,pinyin,ru])=>({hanzi,pinyin,ru});
// Compositional pet vocabulary: noun, classifier, numeral, intention,
// possession, description and yes/no question are parsed independently.
const PETS={
 狗:['gǒu','собака','собаку','собаки','собак','собак'],
 猫:['māo','кошка','кошку','кошки','кошек','кошек'],
 小狗:['xiǎogǒu','щенок','щенка','щенки','щенков','щенков'],
 小猫:['xiǎomāo','котёнок','котёнка','котята','котят','котят'],
 兔子:['tùzi','кролик','кролика','кролики','кроликов','кроликов'],
 鸟:['niǎo','птица','птицу','птицы','птиц','птиц']
};
const NUM={一:[1,'yì'],两:[2,'liǎng'],三:[3,'sān'],四:[4,'sì'],五:[5,'wǔ'],六:[6,'liù'],七:[7,'qī'],八:[8,'bā'],九:[9,'jiǔ'],十:[10,'shí']};
const DESCRIPTIONS={
 可爱:['kě’ài','милый','милая','милые'],
 漂亮:['piàoliang','красивый','красивая','красивые'],
 大:['dà','большой','большая','большие'],
 小:['xiǎo','маленький','маленькая','маленькие'],
 聪明:['cōngming','умный','умная','умные']
};
const animal=Object.keys(PETS).sort((a,b)=>b.length-a.length).join('|');
const numeral=Object.keys(NUM).join('|');
const quantified=new RegExp('^(我)(想要|想养|要|有)(?:('+numeral+')只)?('+animal+'){lookupExact=()=>null,previous=''}={}){
 const pet=petTurn(raw,lookupExact,previous);
 if(pet)return pet;
 const s=clean(raw);
 const row=rows.find(([re])=>re.test(s));
 if(!row)return null;
 let [,pinyin,translation,zh,py,ru,kind]=row;
 // Compose reviewed metadata only for the exact recognized surface form.
 const time=s.includes('现在')?' xiànzài':s.includes('今天')?' jīntiān':'';
 const prefix='Wǒ'+time;
 if(kind==='chat')pinyin=prefix+' xiǎng '+(s.includes('和')?'hé':'gēn')+' nǐ liáotiān.';
 if(kind==='practice'){
   const action=s.includes('练习说')?'liànxí shuō':s.includes('练习')?'liànxí':'shuō';
   pinyin=prefix+' xiǎng '+action+' Zhōngwén.';
   translation=action==='liànxí'?'Хочу практиковать китайский.':action==='liànxí shuō'?'Хочу практиковаться в разговорном китайском.':translation;
 }
 if(kind==='work'||kind==='sleep')pinyin=prefix+' xiǎng '+(s.includes('去')?'qù ':'')+(kind==='work'?'gōngzuò.':'shuìjiào.');
 if(kind==='drawing')pinyin=prefix+' xiǎng huàhuà.';
 if(kind==='movie'&&s.startsWith('我')){
   pinyin=prefix+(s.includes('喜欢')?' xǐhuan':' xiǎng')+' kàn diànyǐng.';
   translation=s.includes('喜欢')?'Я люблю смотреть фильмы.':'Хочу посмотреть фильм.';
 }
 if(time)translation=(time===' xiànzài'?'Сейчас: ':'Сегодня: ')+translation;
 let reply=line([zh,py,ru]);
 const alt=fallback[kind];
 // Prefer the same meaningful answer with exact existing audio, not an unrelated recorded response.
 if(!lookupExact(zh)&&alt&&lookupExact(alt[0]))reply=line(alt);
 if(kind==='work'&&clean(previous)===clean(zh)){
   reply=line(['你想在哪儿工作？','Nǐ xiǎng zài nǎr gōngzuò?','Где хочешь работать?']);
 }
 return {kind,spoken:{known:true,pinyin,translation,toneVerified:false},reply,autoplay:!!lookupExact(reply.hanzi)};
}
,'u');
const described=new RegExp('^我的(?:('+numeral+')只)?('+animal+')(很|非常|真|不太|不|太)?('+Object.keys(DESCRIPTIONS).join('|')+')(了)?{lookupExact=()=>null,previous=''}={}){
 const s=clean(raw);
 const row=rows.find(([re])=>re.test(s));
 if(!row)return null;
 let [,pinyin,translation,zh,py,ru,kind]=row;
 // Compose reviewed metadata only for the exact recognized surface form.
 const time=s.includes('现在')?' xiànzài':s.includes('今天')?' jīntiān':'';
 const prefix='Wǒ'+time;
 if(kind==='chat')pinyin=prefix+' xiǎng '+(s.includes('和')?'hé':'gēn')+' nǐ liáotiān.';
 if(kind==='practice'){
   const action=s.includes('练习说')?'liànxí shuō':s.includes('练习')?'liànxí':'shuō';
   pinyin=prefix+' xiǎng '+action+' Zhōngwén.';
   translation=action==='liànxí'?'Хочу практиковать китайский.':action==='liànxí shuō'?'Хочу практиковаться в разговорном китайском.':translation;
 }
 if(kind==='work'||kind==='sleep')pinyin=prefix+' xiǎng '+(s.includes('去')?'qù ':'')+(kind==='work'?'gōngzuò.':'shuìjiào.');
 if(kind==='drawing')pinyin=prefix+' xiǎng huàhuà.';
 if(kind==='movie'&&s.startsWith('我')){
   pinyin=prefix+(s.includes('喜欢')?' xǐhuan':' xiǎng')+' kàn diànyǐng.';
   translation=s.includes('喜欢')?'Я люблю смотреть фильмы.':'Хочу посмотреть фильм.';
 }
 if(time)translation=(time===' xiànzài'?'Сейчас: ':'Сегодня: ')+translation;
 let reply=line([zh,py,ru]);
 const alt=fallback[kind];
 // Prefer the same meaningful answer with exact existing audio, not an unrelated recorded response.
 if(!lookupExact(zh)&&alt&&lookupExact(alt[0]))reply=line(alt);
 if(kind==='work'&&clean(previous)===clean(zh)){
   reply=line(['你想在哪儿工作？','Nǐ xiǎng zài nǎr gōngzuò?','Где хочешь работать?']);
 }
 return {kind,spoken:{known:true,pinyin,translation,toneVerified:false},reply,autoplay:!!lookupExact(reply.hanzi)};
}
,'u');
const petQuestion=new RegExp('^你(?:有没有('+animal+'|宠物)|有('+animal+'|宠物)吗|喜欢('+animal+'|宠物)吗){lookupExact=()=>null,previous=''}={}){
 const s=clean(raw);
 const row=rows.find(([re])=>re.test(s));
 if(!row)return null;
 let [,pinyin,translation,zh,py,ru,kind]=row;
 // Compose reviewed metadata only for the exact recognized surface form.
 const time=s.includes('现在')?' xiànzài':s.includes('今天')?' jīntiān':'';
 const prefix='Wǒ'+time;
 if(kind==='chat')pinyin=prefix+' xiǎng '+(s.includes('和')?'hé':'gēn')+' nǐ liáotiān.';
 if(kind==='practice'){
   const action=s.includes('练习说')?'liànxí shuō':s.includes('练习')?'liànxí':'shuō';
   pinyin=prefix+' xiǎng '+action+' Zhōngwén.';
   translation=action==='liànxí'?'Хочу практиковать китайский.':action==='liànxí shuō'?'Хочу практиковаться в разговорном китайском.':translation;
 }
 if(kind==='work'||kind==='sleep')pinyin=prefix+' xiǎng '+(s.includes('去')?'qù ':'')+(kind==='work'?'gōngzuò.':'shuìjiào.');
 if(kind==='drawing')pinyin=prefix+' xiǎng huàhuà.';
 if(kind==='movie'&&s.startsWith('我')){
   pinyin=prefix+(s.includes('喜欢')?' xǐhuan':' xiǎng')+' kàn diànyǐng.';
   translation=s.includes('喜欢')?'Я люблю смотреть фильмы.':'Хочу посмотреть фильм.';
 }
 if(time)translation=(time===' xiànzài'?'Сейчас: ':'Сегодня: ')+translation;
 let reply=line([zh,py,ru]);
 const alt=fallback[kind];
 // Prefer the same meaningful answer with exact existing audio, not an unrelated recorded response.
 if(!lookupExact(zh)&&alt&&lookupExact(alt[0]))reply=line(alt);
 if(kind==='work'&&clean(previous)===clean(zh)){
   reply=line(['你想在哪儿工作？','Nǐ xiǎng zài nǎr gōngzuò?','Где хочешь работать?']);
 }
 return {kind,spoken:{known:true,pinyin,translation,toneVerified:false},reply,autoplay:!!lookupExact(reply.hanzi)};
}
,'u');
const petNegative=new RegExp('^我(没有|不喜欢|不想养)('+animal+'){lookupExact=()=>null,previous=''}={}){
 const s=clean(raw);
 const row=rows.find(([re])=>re.test(s));
 if(!row)return null;
 let [,pinyin,translation,zh,py,ru,kind]=row;
 // Compose reviewed metadata only for the exact recognized surface form.
 const time=s.includes('现在')?' xiànzài':s.includes('今天')?' jīntiān':'';
 const prefix='Wǒ'+time;
 if(kind==='chat')pinyin=prefix+' xiǎng '+(s.includes('和')?'hé':'gēn')+' nǐ liáotiān.';
 if(kind==='practice'){
   const action=s.includes('练习说')?'liànxí shuō':s.includes('练习')?'liànxí':'shuō';
   pinyin=prefix+' xiǎng '+action+' Zhōngwén.';
   translation=action==='liànxí'?'Хочу практиковать китайский.':action==='liànxí shuō'?'Хочу практиковаться в разговорном китайском.':translation;
 }
 if(kind==='work'||kind==='sleep')pinyin=prefix+' xiǎng '+(s.includes('去')?'qù ':'')+(kind==='work'?'gōngzuò.':'shuìjiào.');
 if(kind==='drawing')pinyin=prefix+' xiǎng huàhuà.';
 if(kind==='movie'&&s.startsWith('我')){
   pinyin=prefix+(s.includes('喜欢')?' xǐhuan':' xiǎng')+' kàn diànyǐng.';
   translation=s.includes('喜欢')?'Я люблю смотреть фильмы.':'Хочу посмотреть фильм.';
 }
 if(time)translation=(time===' xiànzài'?'Сейчас: ':'Сегодня: ')+translation;
 let reply=line([zh,py,ru]);
 const alt=fallback[kind];
 // Prefer the same meaningful answer with exact existing audio, not an unrelated recorded response.
 if(!lookupExact(zh)&&alt&&lookupExact(alt[0]))reply=line(alt);
 if(kind==='work'&&clean(previous)===clean(zh)){
   reply=line(['你想在哪儿工作？','Nǐ xiǎng zài nǎr gōngzuò?','Где хочешь работать?']);
 }
 return {kind,spoken:{known:true,pinyin,translation,toneVerified:false},reply,autoplay:!!lookupExact(reply.hanzi)};
}
,'u');
const petLike=new RegExp('^我喜欢('+animal+'){lookupExact=()=>null,previous=''}={}){
 const s=clean(raw);
 const row=rows.find(([re])=>re.test(s));
 if(!row)return null;
 let [,pinyin,translation,zh,py,ru,kind]=row;
 // Compose reviewed metadata only for the exact recognized surface form.
 const time=s.includes('现在')?' xiànzài':s.includes('今天')?' jīntiān':'';
 const prefix='Wǒ'+time;
 if(kind==='chat')pinyin=prefix+' xiǎng '+(s.includes('和')?'hé':'gēn')+' nǐ liáotiān.';
 if(kind==='practice'){
   const action=s.includes('练习说')?'liànxí shuō':s.includes('练习')?'liànxí':'shuō';
   pinyin=prefix+' xiǎng '+action+' Zhōngwén.';
   translation=action==='liànxí'?'Хочу практиковать китайский.':action==='liànxí shuō'?'Хочу практиковаться в разговорном китайском.':translation;
 }
 if(kind==='work'||kind==='sleep')pinyin=prefix+' xiǎng '+(s.includes('去')?'qù ':'')+(kind==='work'?'gōngzuò.':'shuìjiào.');
 if(kind==='drawing')pinyin=prefix+' xiǎng huàhuà.';
 if(kind==='movie'&&s.startsWith('我')){
   pinyin=prefix+(s.includes('喜欢')?' xǐhuan':' xiǎng')+' kàn diànyǐng.';
   translation=s.includes('喜欢')?'Я люблю смотреть фильмы.':'Хочу посмотреть фильм.';
 }
 if(time)translation=(time===' xiànzài'?'Сейчас: ':'Сегодня: ')+translation;
 let reply=line([zh,py,ru]);
 const alt=fallback[kind];
 // Prefer the same meaningful answer with exact existing audio, not an unrelated recorded response.
 if(!lookupExact(zh)&&alt&&lookupExact(alt[0]))reply=line(alt);
 if(kind==='work'&&clean(previous)===clean(zh)){
   reply=line(['你想在哪儿工作？','Nǐ xiǎng zài nǎr gōngzuò?','Где хочешь работать?']);
 }
 return {kind,spoken:{known:true,pinyin,translation,toneVerified:false},reply,autoplay:!!lookupExact(reply.hanzi)};
}
,'u');
const female=n=>['狗','猫','鸟'].includes(n);
function petTurn(raw,lookupExact,previous){
 const s=String(raw??'').normalize('NFC').replace(/[\s。！!？?，,]+$/gu,'');
 // Do not turn a question into an assertion merely by stripping punctuation.
 const questionMarked=/[？?]\s*$/u.test(String(raw??''));
 const out=(pinyin,translation,reply,kind)=>{
  const l=line(reply);
  return {kind,spoken:{known:true,pinyin,translation,toneVerified:false},reply:l,autoplay:!!lookupExact(l.hanzi)};
 };
 const likes=n=>['你喜欢'+n+'吗？','Nǐ xǐhuan '+PETS[n][0]+' ma?','Тебе нравятся '+PETS[n][3]+'?'];
 const which=n=>['你喜欢什么样的'+n+'？','Nǐ xǐhuan shénme yàng de '+PETS[n][0]+'?','Какие '+PETS[n][3]+' тебе нравятся?'];
 const number=n=>['你有几只'+n+'？','Nǐ yǒu jǐ zhī '+PETS[n][0]+'?','Сколько у тебя '+PETS[n][5]+'?'];
 let m=petQuestion.exec(s);
 if(m){
  const n=m[1]||m[2]||m[3], noun=n==='宠物'?'chǒngwù':PETS[n][0], ru=n==='宠物'?'питомцы':PETS[n][3];
  if(m[3])return out('Nǐ xǐhuan '+noun+' ma?','Тебе нравятся '+ru+'?',['我喜欢动物。你呢？','Wǒ xǐhuan dòngwù. Nǐ ne?','Мне нравятся животные. А тебе?'],'pet-question');
  const py=m[1]?'Nǐ yǒu méiyǒu '+noun+'?':'Nǐ yǒu '+noun+' ma?';
  return out(py,'У тебя есть '+(n==='宠物'?'питомцы':PETS[n][1])+'?',['我没有宠物。你呢？','Wǒ méiyǒu chǒngwù. Nǐ ne?','У меня нет домашних животных. А у тебя?'],'pet-question');
 }
 if(questionMarked)return null;
 m=quantified.exec(s);
 if(m){
  const [, ,verb,num,n]=m, p=PETS[n], count=num?NUM[num][0]:null;
  const py='Wǒ '+({'想要':'xiǎng yào','想养':'xiǎng yǎng','要':'yào','有':'yǒu'}[verb])+' '+(num?NUM[num][1]+' zhī ':'')+p[0]+'.';
  const object=count===null?(verb==='有'?p[1]:p[2]):count===1?'одн'+(female(n)?'у ':'ого ')+p[2]:count+' '+(count<=4?p[4]:p[5]);
  // Use numeral form for Russian accusative plural of animate nouns.
  const quantity=count===1&&verb==='有'?'од'+(female(n)?'на ':'ин ')+p[1]:count===1?object:count===null?object:count+' '+(verb==='有'&&count<=4?({狗:'собаки',猫:'кошки',小狗:'щенка',小猫:'котёнка',兔子:'кролика',鸟:'птицы'}[n]):p[5]);
  const tr=(verb==='有'?'У меня есть ':verb==='想养'?'Хочу завести ':'Хочу ')+quantity+'.';
  const reply=verb==='有'?(count===null?number(n):['你喜欢和它们一起玩吗？','Nǐ xǐhuan hé tāmen yìqǐ wán ma?','Любишь играть с ними?']):which(n);
  if(verb==='有'&&count===1)return out(py,tr,['你喜欢和它一起玩吗？','Nǐ xǐhuan hé tā yìqǐ wán ma?','Любишь играть с ним?'],'pet-possession');
  return out(py,tr,reply,verb==='有'?'pet-possession':'pet-wish');
 }
 m=described.exec(s);
 if(m){
  const [,num,n,degree='',adj,le='']=m;
  if(le&&degree!=='太')return null;
  const p=PETS[n], d=DESCRIPTIONS[adj], count=num?NUM[num][0]:1;
  const py='Wǒ de '+(num?NUM[num][1]+' zhī ':'')+p[0]+' '+({'很':'hěn ','非常':'fēicháng ','真':'zhēn ','不太':'bú tài ','不':'bù ','太':'tài ','':''}[degree])+d[0]+(le?' le':'')+'.';
  const subject=count===1?(female(n)?'Моя ':'Мой ')+p[1]:'Мои '+count+' '+(count<=4?({狗:'собаки',猫:'кошки',小狗:'щенка',小猫:'котёнка',兔子:'кролика',鸟:'птицы'}[n]):p[5]);
  const translation=subject+' '+({'很':'очень ','非常':'очень ','真':'действительно ','不太':'не очень ','不':'не ','太':'слишком ','':''}[degree])+(count===1?d[female(n)?2:1]:d[3])+'.';
  const reply=count===1?['它叫什么名字？','Tā jiào shénme míngzi?','Как его зовут?']:['它们叫什么名字？','Tāmen jiào shénme míngzi?','Как их зовут?'];
  return out(py,translation,reply,'pet-description');
 }
 m=petNegative.exec(s);
 if(m){
  const [,verb,n]=m,p=PETS[n];
  return out('Wǒ '+({'没有':'méiyǒu','不喜欢':'bù xǐhuan','不想养':'bù xiǎng yǎng'}[verb])+' '+p[0]+'.',({'没有':'У меня нет ','不喜欢':'Мне не нравятся ','不想养':'Не хочу заводить '}[verb])+(verb==='不喜欢'?p[3]:p[5])+'.',['你喜欢什么动物？','Nǐ xǐhuan shénme dòngwù?','Какие животные тебе нравятся?'],'pet-negative');
 }
 m=petLike.exec(s);
 if(m)return out('Wǒ xǐhuan '+PETS[m[1]][0]+'.','Мне нравятся '+PETS[m[1]][3]+'.',which(m[1]),'pet-like');
 return null;
}

export function basicChatTurn(raw,{lookupExact=()=>null,previous=''}={}){
 const s=clean(raw);
 const row=rows.find(([re])=>re.test(s));
 if(!row)return null;
 let [,pinyin,translation,zh,py,ru,kind]=row;
 // Compose reviewed metadata only for the exact recognized surface form.
 const time=s.includes('现在')?' xiànzài':s.includes('今天')?' jīntiān':'';
 const prefix='Wǒ'+time;
 if(kind==='chat')pinyin=prefix+' xiǎng '+(s.includes('和')?'hé':'gēn')+' nǐ liáotiān.';
 if(kind==='practice'){
   const action=s.includes('练习说')?'liànxí shuō':s.includes('练习')?'liànxí':'shuō';
   pinyin=prefix+' xiǎng '+action+' Zhōngwén.';
   translation=action==='liànxí'?'Хочу практиковать китайский.':action==='liànxí shuō'?'Хочу практиковаться в разговорном китайском.':translation;
 }
 if(kind==='work'||kind==='sleep')pinyin=prefix+' xiǎng '+(s.includes('去')?'qù ':'')+(kind==='work'?'gōngzuò.':'shuìjiào.');
 if(kind==='drawing')pinyin=prefix+' xiǎng huàhuà.';
 if(kind==='movie'&&s.startsWith('我')){
   pinyin=prefix+(s.includes('喜欢')?' xǐhuan':' xiǎng')+' kàn diànyǐng.';
   translation=s.includes('喜欢')?'Я люблю смотреть фильмы.':'Хочу посмотреть фильм.';
 }
 if(time)translation=(time===' xiànzài'?'Сейчас: ':'Сегодня: ')+translation;
 let reply=line([zh,py,ru]);
 const alt=fallback[kind];
 // Prefer the same meaningful answer with exact existing audio, not an unrelated recorded response.
 if(!lookupExact(zh)&&alt&&lookupExact(alt[0]))reply=line(alt);
 if(kind==='work'&&clean(previous)===clean(zh)){
   reply=line(['你想在哪儿工作？','Nǐ xiǎng zài nǎr gōngzuò?','Где хочешь работать?']);
 }
 return {kind,spoken:{known:true,pinyin,translation,toneVerified:false},reply,autoplay:!!lookupExact(reply.hanzi)};
}
