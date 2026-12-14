// HSK1 call research targets. Expected tones are pedagogical, not grades.
const rows=[
 // In these counting phrases 一 becomes yì (tone 4) before third-tone 本.
 ["一本",["yì","běn"],[1,3],[4,3]],
 ["一本书",["yì","běn","shū"],[1,3,1],[4,3,1]],
 ["你好呀",["nǐ","hǎo","ya"],[3,3,0],[2,3,0]],
 ["你好啊",["nǐ","hǎo","a"],[3,3,0],[2,3,0]],
 ["很好",["hěn","hǎo"],[3,3],[2,3]],
 ["还行",["hái","xíng"],[2,2],[2,2]],
 ["挺好",["tǐng","hǎo"],[3,3],[2,3]],
 ["我挺好",["wǒ","tǐng","hǎo"],[3,3,3],[null,2,3]],
 ["还好",["hái","hǎo"],[2,3],[2,3]],
 ["我还好",["wǒ","hái","hǎo"],[3,2,3],[3,2,3]],
 ["不太好",["bú","tài","hǎo"],[4,4,3],[2,4,3]],
 ["我不太好",["wǒ","bú","tài","hǎo"],[3,4,4,3],[3,2,4,3]],
 ["谢谢",["xiè","xie"],[4,0],[4,0]],
 ["很好谢谢",["hěn","hǎo","xiè","xie"],[3,3,4,0],[2,3,4,0]],
 ["我很好你呢",["wǒ","hěn","hǎo","nǐ","ne"],[3,3,3,3,0],[null,2,3,3,0]],
 ["早上好",["zǎo","shang","hǎo"],[3,0,3],[3,0,3]],["中午好",["zhōng","wǔ","hǎo"],[1,3,3],[1,2,3]],["下午好",["xià","wǔ","hǎo"],[4,3,3],[4,2,3]],["晚上好",["wǎn","shang","hǎo"],[3,0,3],[3,0,3]],["你好",["nǐ","hǎo"],[3,3],[2,3]],["我很好",["wǒ","hěn","hǎo"],[3,3,3],[null,2,3]],["我是学生",["wǒ","shì","xué","sheng"],[3,4,2,0],[3,4,2,0]]];
// Fixed lesson phrases include only manually reviewed readings; other phrases fall back
// to the actual voice contour without any invented target tones or boundaries.
const studyRows=[
 ["是",["shì"],[4],[4]],
 ["是的",["shì","de"],[4,0],[4,0]],
 ["不是",["bú","shì"],[4,4],[2,4]],
 ["我学中文",["wǒ","xué","zhōng","wén"],[3,2,1,2],[3,2,1,2]],
 ["我学习中文",["wǒ","xué","xí","zhōng","wén"],[3,2,2,1,2],[3,2,2,1,2]],
 ["我在学中文",["wǒ","zài","xué","zhōng","wén"],[3,4,2,1,2],[3,4,2,1,2]],
 ["因为我喜欢中文",["yīn","wèi","wǒ","xǐ","huan","zhōng","wén"],[1,4,3,3,0,1,2],[1,4,2,3,0,1,2]],
 ["我喜欢中文",["wǒ","xǐ","huan","zhōng","wén"],[3,3,0,1,2],[2,3,0,1,2]],
 ["我想去中国",["wǒ","xiǎng","qù","zhōng","guó"],[3,3,4,1,2],[2,3,4,1,2]],
 ["为了工作",["wèi","le","gōng","zuò"],[4,0,1,4],[4,0,1,4]],
 ["我喜欢中国文化",["wǒ","xǐ","huan","zhōng","guó","wén","huà"],[3,3,0,1,2,2,4],[2,3,0,1,2,2,4]],
 ["我不知道",["wǒ","bù","zhī","dào"],[3,4,1,4],[3,4,1,4]],
 ["我每天学中文",["wǒ","měi","tiān","xué","zhōng","wén"],[3,3,1,2,1,2],[2,3,1,2,1,2]],
 ["我每天学习中文",["wǒ","měi","tiān","xué","xí","zhōng","wén"],[3,3,1,2,2,1,2],[2,3,1,2,2,1,2]],
 ["我不是每天都学",["wǒ","bú","shì","měi","tiān","dōu","xué"],[3,4,4,3,1,1,2],[3,2,4,3,1,1,2]]
];
const dayRows=[
 ["我早上刷牙",["wǒ","zǎo","shang","shuā","yá"],[3,3,0,1,2],[null,3,0,1,2]],
 ["我早上洗脸",["wǒ","zǎo","shang","xǐ","liǎn"],[3,3,0,3,3],[null,3,0,2,3]],
 ["我早上吃早饭",["wǒ","zǎo","shang","chī","zǎo","fàn"],[3,3,0,1,3,4],[null,3,0,1,3,4]],
 ["我每天七点起床",["wǒ","měi","tiān","qī","diǎn","qǐ","chuáng"],[3,3,1,1,3,3,2],[null,3,1,1,null,3,2]],
 ["我起床以后洗脸",["wǒ","qǐ","chuáng","yǐ","hòu","xǐ","liǎn"],[3,3,2,3,4,3,3],[null,3,2,3,4,2,3]],
 ["我起床以后刷牙",["wǒ","qǐ","chuáng","yǐ","hòu","shuā","yá"],[3,3,2,3,4,1,2],[null,3,2,3,4,1,2]],
 ["我晚上十点睡觉",["wǒ","wǎn","shang","shí","diǎn","shuì","jiào"],[3,3,0,2,3,4,4],[null,3,0,2,3,4,4]],
 ["我不是学生",["wǒ","bú","shì","xué","sheng"],[3,4,4,2,0],[3,2,4,2,0]]
];
// Exact course references: manually checked conversational phrases and existing
// HSK1 hint readings with one pinyin syllable per character. No guessed alignment.
const conversationRows=[
 ["你是老师吗",["nǐ","shì","lǎo","shī","ma"],[3,4,3,1,0],[3,4,3,1,0]],
 ["你是学生吗",["nǐ","shì","xué","sheng","ma"],[3,4,2,0,0],[3,4,2,0,0]],
 ["我是老师",["wǒ","shì","lǎo","shī"],[3,4,3,1],[3,4,3,1]],
 ["我不是老师",["wǒ","bú","shì","lǎo","shī"],[3,4,4,3,1],[3,2,4,3,1]],
 ["我也很好",["wǒ","yě","hěn","hǎo"],[3,3,3,3],[null,null,2,3]],
 ["我也很喜欢",["wǒ","yě","hěn","xǐ","huan"],[3,3,3,3,0],[null,null,null,3,0]],
 ["你今天怎么样",["nǐ","jīn","tiān","zěn","me","yàng"],[3,1,1,3,0,4],[3,1,1,3,0,4]],
 ["你最近怎么样",["nǐ","zuì","jìn","zěn","me","yàng"],[3,4,4,3,0,4],[3,4,4,3,0,4]],
 ["你好吗",["nǐ","hǎo","ma"],[3,3,0],[2,3,0]],
 ["你今天好吗",["nǐ","jīn","tiān","hǎo","ma"],[3,1,1,3,0],[3,1,1,3,0]],
 ["你呢",["nǐ","ne"],[3,0],[3,0]],
 ["我呢",["wǒ","ne"],[3,0],[3,0]],
 ["我今天很好",["wǒ","jīn","tiān","hěn","hǎo"],[3,1,1,3,3],[3,1,1,2,3]],
 ["我今天很好谢谢",["wǒ","jīn","tiān","hěn","hǎo","xiè","xie"],[3,1,1,3,3,4,0],[3,1,1,2,3,4,0]],
 ["我很好谢谢",["wǒ","hěn","hǎo","xiè","xie"],[3,3,3,4,0],[null,2,3,4,0]],
 ["我也很好谢谢",["wǒ","yě","hěn","hǎo","xiè","xie"],[3,3,3,3,4,0],[null,null,2,3,4,0]],
 ["我很不错",["wǒ","hěn","bú","cuò"],[3,3,4,4],[2,3,2,4]],
 ["不错",["bú","cuò"],[4,4],[2,4]],
 ["非常好",["fēi","cháng","hǎo"],[1,2,3],[1,2,3]],
 ["我非常好",["wǒ","fēi","cháng","hǎo"],[3,1,2,3],[3,1,2,3]],
 ["不好",["bù","hǎo"],[4,3],[4,3]],
 ["我不好",["wǒ","bù","hǎo"],[3,4,3],[3,4,3]],
 ["你喜欢中文吗",["nǐ","xǐ","huan","zhōng","wén","ma"],[3,3,0,1,2,0],[2,3,0,1,2,0]],
 ["我喜欢听音乐",["wǒ","xǐ","huan","tīng","yīn","yuè"],[3,3,0,1,1,4],[2,3,0,1,1,4]],
 ["你会说中文吗",["nǐ","huì","shuō","zhōng","wén","ma"],[3,4,1,1,2,0],[3,4,1,1,2,0]],
 ["我会说中文",["wǒ","huì","shuō","zhōng","wén"],[3,4,1,1,2],[3,4,1,1,2]],
 ["你叫什么名字",["nǐ","jiào","shén","me","míng","zi"],[3,4,2,0,2,0],[3,4,2,0,2,0]],
 ["我叫安东",["wǒ","jiào","ān","dōng"],[3,4,1,1],[3,4,1,1]],
 ["你为什么学中文",["nǐ","wèi","shén","me","xué","zhōng","wén"],[3,4,2,0,2,1,2],[3,4,2,0,2,1,2]],
 ["你为什么学习中文",["nǐ","wèi","shén","me","xué","xí","zhōng","wén"],[3,4,2,0,2,2,1,2],[3,4,2,0,2,2,1,2]],
 ["你每天学中文吗",["nǐ","měi","tiān","xué","zhōng","wén","ma"],[3,3,1,2,1,2,0],[2,3,1,2,1,2,0]],
 ["我来自俄罗斯",["wǒ","lái","zì","é","luó","sī"],[3,2,4,2,2,1],[3,2,4,2,2,1]],
 ["我来自中国",["wǒ","lái","zì","zhōng","guó"],[3,2,4,1,2],[3,2,4,1,2]],
 ["你来自哪里",["nǐ","lái","zì","nǎ","lǐ"],[3,2,4,3,3],[3,2,4,2,3]],
 ["你在哪里工作",["nǐ","zài","nǎ","lǐ","gōng","zuò"],[3,4,3,3,1,4],[3,4,2,3,1,4]],
 ["我在家工作",["wǒ","zài","jiā","gōng","zuò"],[3,4,1,1,4],[3,4,1,1,4]],
 ["我今天很忙",["wǒ","jīn","tiān","hěn","máng"],[3,1,1,3,2],[3,1,1,3,2]],
 ["我今天喝咖啡",["wǒ","jīn","tiān","hē","kā","fēi"],[3,1,1,1,1,1],[3,1,1,1,1,1]],
 ["我每天喝咖啡",["wǒ","měi","tiān","hē","kā","fēi"],[3,3,1,1,1,1],[2,3,1,1,1,1]],
 ["我想喝咖啡",["wǒ","xiǎng","hē","kā","fēi"],[3,3,1,1,1],[2,3,1,1,1]],
 ["我想休息",["wǒ","xiǎng","xiū","xi"],[3,3,1,0],[2,3,1,0]],
 ["我想睡觉",["wǒ","xiǎng","shuì","jiào"],[3,3,4,4],[2,3,4,4]],
 ["我喜欢跑步",["wǒ","xǐ","huan","pǎo","bù"],[3,3,0,3,4],[2,3,0,3,4]],
 ["我喜欢看电影",["wǒ","xǐ","huan","kàn","diàn","yǐng"],[3,3,0,4,4,3],[2,3,0,4,4,3]],
 ["我喜欢喝咖啡",["wǒ","xǐ","huan","hē","kā","fēi"],[3,3,0,1,1,1],[2,3,0,1,1,1]],
 ["我很高兴",["wǒ","hěn","gāo","xìng"],[3,3,1,4],[2,3,1,4]],
 ["很高兴认识你",["hěn","gāo","xìng","rèn","shi","nǐ"],[3,1,4,4,0,3],[3,1,4,4,0,3]],
 ["再见",["zài","jiàn"],[4,4],[4,4]],
 ["对",["duì"],[4],[4]],
 ["好的",["hǎo","de"],[3,0],[3,0]],
 ["可以",["kě","yǐ"],[3,3],[2,3]],
 ["我叫小明",["wǒ","jiào","xiǎo","míng"],[3,4,3,2],[3,4,3,2]],
 ["一个",["yí","ge"],[1,0],[2,0]],
 ["两个",["liǎng","ge"],[3,0],[3,0]],
 ["我有两个",["wó","yǒu","liǎng","ge"],[3,3,3,0],[2,3,3,0]],
 ["我有一个朋友",["wó","yǒu","yí","ge","péng","you"],[3,3,1,0,2,0],[2,3,2,0,2,0]],
 ["我有两个朋友",["wó","yǒu","liǎng","ge","péng","you"],[3,3,3,0,2,0],[2,3,3,0,2,0]],
 ["我有三个朋友",["wó","yǒu","sān","ge","péng","you"],[3,3,1,0,2,0],[2,3,1,0,2,0]],
 ["两本",["liáng","běn"],[3,3],[2,3]],
 ["三本",["sān","běn"],[1,3],[1,3]],
 ["我有一本书",["wó","yǒu","yì","běn","shū"],[3,3,1,3,1],[2,3,4,3,1]],
 ["我有两本书",["wó","yǒu","liáng","běn","shū"],[3,3,3,3,1],[2,3,2,3,1]],
 ["我有三本书",["wó","yǒu","sān","běn","shū"],[3,3,1,3,1],[2,3,1,3,1]],
 ["星期一",["xīng","qī","yī"],[1,1,1],[1,1,1]],
 ["星期三",["xīng","qī","sān"],[1,1,1],[1,1,1]],
 ["星期五",["xīng","qī","wǔ"],[1,1,3],[1,1,3]],
 ["今天星期一",["jīn","tiān","xīng","qī","yī"],[1,1,1,1,1],[1,1,1,1,1]],
 ["今天星期三",["jīn","tiān","xīng","qī","sān"],[1,1,1,1,1],[1,1,1,1,1]],
 ["今天是星期五",["jīn","tiān","shì","xīng","qī","wǔ"],[1,1,4,1,1,3],[1,1,4,1,1,3]],
 ["星期六",["xīng","qī","liù"],[1,1,4],[1,1,4]],
 ["星期天",["xīng","qī","tiān"],[1,1,1],[1,1,1]],
 ["我星期三有空",["wǒ","xīng","qī","sān","yǒu","kòng"],[3,1,1,1,3,4],[3,1,1,1,3,4]],
 ["我星期六有空",["wǒ","xīng","qī","liù","yǒu","kòng"],[3,1,1,4,3,4],[3,1,1,4,3,4]],
 ["我星期天有空",["wǒ","xīng","qī","tiān","yǒu","kòng"],[3,1,1,1,3,4],[3,1,1,1,3,4]],
 ["三月六号",["sān","yuè","liù","hào"],[1,4,4,4],[1,4,4,4]],
 ["五月十号",["wǔ","yuè","shí","hào"],[3,4,2,4],[3,4,2,4]],
 ["八月六号",["bā","yuè","liù","hào"],[1,4,4,4],[1,4,4,4]],
 ["明天三月六号",["míng","tiān","sān","yuè","liù","hào"],[2,1,1,4,4,4],[2,1,1,4,4,4]],
 ["明天五月十号",["míng","tiān","wǔ","yuè","shí","hào"],[2,1,3,4,2,4],[2,1,3,4,2,4]],
 ["明天八月六号",["míng","tiān","bā","yuè","liù","hào"],[2,1,1,4,4,4],[2,1,1,4,4,4]],
 ["二十八天",["èr","shí","bā","tiān"],[4,2,1,1],[4,2,1,1]],
 ["三十天",["sān","shí","tiān"],[1,2,1],[1,2,1]],
 ["三十一天",["sān","shí","yì","tiān"],[1,2,1,1],[1,2,4,1]],
 ["这个月有二十八天",["zhè","ge","yuè","yǒu","èr","shí","bā","tiān"],[4,0,4,3,4,2,1,1],[4,0,4,3,4,2,1,1]],
 ["这个月有三十天",["zhè","ge","yuè","yǒu","sān","shí","tiān"],[4,0,4,3,1,2,1],[4,0,4,3,1,2,1]],
 ["这个月有三十一天",["zhè","ge","yuè","yǒu","sān","shí","yì","tiān"],[4,0,4,3,1,2,1,1],[4,0,4,3,1,2,4,1]],
 ["三口人",["sān","kǒu","rén"],[1,3,2],[1,3,2]],
 ["四口人",["sì","kǒu","rén"],[4,3,2],[4,3,2]],
 ["五口人",["wú","kǒu","rén"],[3,3,2],[2,3,2]],
 ["我家有三口人",["wǒ","jiā","yǒu","sān","kǒu","rén"],[3,1,3,1,3,2],[3,1,3,1,3,2]],
 ["我家有四口人",["wǒ","jiā","yǒu","sì","kǒu","rén"],[3,1,3,4,3,2],[3,1,3,4,3,2]],
 ["我家有五口人",["wǒ","jiā","yǒu","wú","kǒu","rén"],[3,1,3,3,3,2],[3,1,3,2,3,2]],
 ["有",["yǒu"],[3],[3]],
 ["没有",["méi","yǒu"],[2,3],[2,3]],
 ["有妹妹",["yǒu","mèi","mei"],[3,4,0],[3,4,0]],
 ["我有妹妹",["wǒ","yǒu","mèi","mei"],[3,3,4,0],[3,3,4,0]],
 ["我没有妹妹",["wǒ","méi","yǒu","mèi","mei"],[3,2,3,4,0],[3,2,3,4,0]],
 ["我有一个妹妹",["wó","yǒu","yí","ge","mèi","mei"],[3,3,1,0,4,0],[2,3,2,0,4,0]],
 ["很冷",["hén","lěng"],[3,3],[2,3]],
 ["下雨",["xià","yǔ"],[4,3],[4,3]],
 ["下雪",["xià","xuě"],[4,3],[4,3]],
 ["今天很冷",["jīn","tiān","hén","lěng"],[1,1,3,3],[1,1,2,3]],
 ["今天下雨",["jīn","tiān","xià","yǔ"],[1,1,4,3],[1,1,4,3]],
 ["今天天气很好",["jīn","tiān","tiān","qì","hén","hǎo"],[1,1,1,4,3,3],[1,1,1,4,2,3]],
 ["没风",["méi","fēng"],[2,1],[2,1]],
 ["今天有风",["jīn","tiān","yǒu","fēng"],[1,1,3,1],[1,1,3,1]],
 ["今天风很大",["jīn","tiān","fēng","hěn","dà"],[1,1,1,3,4],[1,1,1,3,4]],
 ["今天没有风",["jīn","tiān","méi","yǒu","fēng"],[1,1,2,3,1],[1,1,2,3,1]]
];
export function callToneTarget(text,{fallback=false}={}){
 const zh=String(text??'').normalize('NFC').replace(/[\p{P}\s]/gu,'');
 const row=rows.concat(dayRows,studyRows,conversationRows).find(x=>x[0]===zh);
 if(!row)return fallback&&zh.length<=72?{zh,syllables:[],rawOnly:true}:null;
 return {zh,syllables:Array.from(zh,(han,i)=>({han,py:row[1][i],lexical:row[2][i],expected:row[3][i]}))};
}
// Pedagogical shapes, not measured native speaker pitch or a classifier.
// A non-final third tone is usually low/falling; final third tone can dip and rise.
export function callToneGuide(s,index,count){
 if(s.expected===1)return [3,3,3,3,3];
 if(s.expected===2)return [-3,-2,0,2,3];
 if(s.expected===3)return index===count-1?[1,-2,-3,-1,2]:[0,-1,-2,-3,-3];
 if(s.expected===4)return [3,2,0,-2,-3];
 return null;
}
// Red is reserved for a clear mismatch: all five pitch bins must be present,
// the contour must be large enough to classify, and an alternate tone must fit
// substantially better than the context-adjusted target. Neutral tones and
// unknown surface tones are deliberately never graded.
export function classifyCallTone(syllable,index,count){
 const values=syllable?.shape;
 const expected=syllable?.expected;
 if(![1,2,3,4].includes(expected)||!Array.isArray(values)||values.length!==5||values.some(v=>!Number.isFinite(v)))return 'uncertain';
 const amplitude=Math.max(...values)-Math.min(...values);
 if(amplitude<3)return 'uncertain';
 const distance=tone=>{
  const guide=callToneGuide({expected:tone},index,count);
  if(!guide)return Infinity;
  const mean=guide.reduce((a,b)=>a+b,0)/guide.length;
  return Math.sqrt(guide.reduce((sum,value,i)=>sum+(values[i]-(value-mean))**2,0)/guide.length);
 };
 const targetDistance=distance(expected);
 const alternatives=[1,2,3,4].filter(t=>t!==expected).map(distance).sort((a,b)=>a-b);
 const bestAlternative=alternatives[0];
 if(targetDistance<=1.15)return 'ok';
 if(targetDistance>=2.8&&bestAlternative<=1.15&&targetDistance-bestAlternative>=2.1)return 'error';
 return 'uncertain';
}
export function callToneResult(target,analysis,{gradeEligible=false}={}){
 const measured=analysis?.status==='candidate'&&analysis.syllables?.length===target.syllables.length&&analysis.syllables.every((x,i)=>x.token===target.syllables[i].han);
 const syllables=target.syllables.map((s,i)=>{const shape=measured&&Array.isArray(analysis.syllables[i].contour?.shape)?analysis.syllables[i].contour.shape.map(v=>Number.isFinite(v)?Math.max(-24,Math.min(24,v)):null):null;return {...s,guide:callToneGuide(s,i,target.syllables.length),grade:gradeEligible?classifyCallTone({...s,shape},i,target.syllables.length):'uncertain',shape}});
 return {status:syllables.some(s=>s.shape?.some(Number.isFinite))?'measured':'unavailable',phrase:target.zh,syllables,reason:analysis?.status==='candidate'?'insufficient-pitch':analysis?.status||'insufficient-signal',voicedFrames:analysis?.points?.length??0,grade:null,boundaries:'estimated',canAffectProgress:false};
}

// Compensate for quiet device gain, not pitch. Keep raw diagnostic level separate.
// Never amplify digital silence; low-quality audio still goes through V6 voicing checks.
export function prepareCallToneAudio(samples){
 let peak=0;for(const value of samples){if(!Number.isFinite(value))return {samples,gain:1};peak=Math.max(peak,Math.abs(value))}
 const gain=peak>=.001&&peak<.12?Math.min(16,.12/peak):1;
 return {samples:gain===1?samples:Float32Array.from(samples,v=>v*gain),gain};
}

