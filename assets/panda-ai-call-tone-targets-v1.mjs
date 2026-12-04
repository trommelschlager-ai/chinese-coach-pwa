// HSK1 call research targets. Expected tones are pedagogical, not grades.
const rows=[["早上好",["zǎo","shang","hǎo"],[3,0,3],[3,0,3]],["中午好",["zhōng","wǔ","hǎo"],[1,3,3],[1,2,3]],["下午好",["xià","wǔ","hǎo"],[4,3,3],[4,2,3]],["晚上好",["wǎn","shang","hǎo"],[3,0,3],[3,0,3]],["你好",["nǐ","hǎo"],[3,3],[2,3]],["我很好",["wǒ","hěn","hǎo"],[3,3,3],[null,2,3]],["我是学生",["wǒ","shì","xué","sheng"],[3,4,2,0],[3,4,2,0]]];
// Additional reviewed HSK1 greeting and wellbeing replies; no automatic grade.
rows.push(...[["您好",["nín","hǎo"],[2,3],[2,3]],["你好呀",["nǐ","hǎo","ya"],[3,3,0],[2,3,0]],["你好朋友",["nǐ","hǎo","péng","you"],[3,3,2,0],[2,3,2,0]],["很好",["hěn","hǎo"],[3,3],[2,3]],["我也很好",["wǒ","yě","hěn","hǎo"],[3,3,3,3],[null,null,2,3]],["我不好",["wǒ","bù","hǎo"],[3,4,3],[3,4,3]],["我还好",["wǒ","hái","hǎo"],[3,2,3],[3,2,3]],["我很好谢谢",["wǒ","hěn","hǎo","xiè","xie"],[3,3,3,4,0],[null,2,3,4,0]],["我今天很好",["wǒ","jīn","tiān","hěn","hǎo"],[3,1,1,3,3],[3,1,1,2,3]],["我很好你呢",["wǒ","hěn","hǎo","nǐ","ne"],[3,3,3,3,0],[null,2,null,3,0]],["我今天很好谢谢你",["wǒ","jīn","tiān","hěn","hǎo","xiè","xie","nǐ"],[3,1,1,3,3,4,0,3],[3,1,1,2,3,4,0,3]],["我不是学生",["wǒ","bú","shì","xué","sheng"],[3,4,4,2,0],[3,2,4,2,0]],["你好我叫小明",["nǐ","hǎo","wǒ","jiào","xiǎo","míng"],[3,3,3,4,3,2],[2,3,3,4,3,2]],["你好很高兴认识你",["nǐ","hǎo","hěn","gāo","xìng","rèn","shi","nǐ"],[3,3,3,1,4,4,0,3],[2,3,3,1,4,4,0,3]],["早上好呀",["zǎo","shang","hǎo","ya"],[3,0,3,0],[3,0,3,0]],["早上好朋友",["zǎo","shang","hǎo","péng","you"],[3,0,3,2,0],[3,0,3,2,0]],["早上好很高兴见到你",["zǎo","shang","hǎo","hěn","gāo","xìng","jiàn","dào","nǐ"],[3,0,3,3,1,4,4,4,3],[3,0,3,3,1,4,4,4,3]],["中午好呀",["zhōng","wǔ","hǎo","ya"],[1,3,3,0],[1,2,3,0]],["中午好朋友",["zhōng","wǔ","hǎo","péng","you"],[1,3,3,2,0],[1,2,3,2,0]],["中午好很高兴见到你",["zhōng","wǔ","hǎo","hěn","gāo","xìng","jiàn","dào","nǐ"],[1,3,3,3,1,4,4,4,3],[1,2,3,3,1,4,4,4,3]],["下午好呀",["xià","wǔ","hǎo","ya"],[4,3,3,0],[4,2,3,0]],["下午好朋友",["xià","wǔ","hǎo","péng","you"],[4,3,3,2,0],[4,2,3,2,0]],["下午好很高兴见到你",["xià","wǔ","hǎo","hěn","gāo","xìng","jiàn","dào","nǐ"],[4,3,3,3,1,4,4,4,3],[4,2,3,3,1,4,4,4,3]],["晚上好呀",["wǎn","shang","hǎo","ya"],[3,0,3,0],[3,0,3,0]],["晚上好朋友",["wǎn","shang","hǎo","péng","you"],[3,0,3,2,0],[3,0,3,2,0]],["晚上好很高兴见到你",["wǎn","shang","hǎo","hěn","gāo","xìng","jiàn","dào","nǐ"],[3,0,3,3,1,4,4,4,3],[3,0,3,3,1,4,4,4,3]]]);

// Reviewed course vocabulary, with explicit syllable boundaries. Do not infer
// readings of unknown characters or ambiguous polyphones from spelling alone.
const vocabulary={
 '我':'wǒ','对':'duì','对的':'duì de','好的':'hǎo de','行':'xíng','真':'zhēn','太':'tài','一般':'yì bān','还可以':'hái kě yǐ','早安':'zǎo ān','晚安':'wǎn ān','再会':'zài huì','认识你':'rèn shi nǐ','谢谢你':'xiè xie nǐ','工作':'gōng zuò','上学':'shàng xué','同学':'tóng xué','明白':'míng bai','懂':'dǒng','问题':'wèn tí','回答':'huí dá','你':'nǐ','您':'nín','他':'tā','她':'tā','它':'tā','我们':'wǒ men','你们':'nǐ men','他们':'tā men','她们':'tā men','它们':'tā men',
 '是':'shì','学生':'xué sheng','老师':'lǎo shī','医生':'yī shēng','好':'hǎo','很':'hěn','也':'yě','还':'hái','不':'bù','吗':'ma','呢':'ne','呀':'ya','啊':'a','的':'de','了':'le','叫':'jiào','小明':'xiǎo míng','安东':'ān dōng',
 '人':'rén','口':'kǒu','木':'mù','日':'rì','妈':'mā','麻':'má','马':'mǎ','骂':'mà','学':'xué','生':'shēng','早':'zǎo','中':'zhōng','午':'wǔ','下':'xià','上':'shàng','晚':'wǎn',
 '早上':'zǎo shang','中午':'zhōng wǔ','下午':'xià wǔ','晚上':'wǎn shang','上午':'shàng wǔ','朋友':'péng you','谢谢':'xiè xie','高兴':'gāo xìng','认识':'rèn shi','见到':'jiàn dào','再见':'zài jiàn','对不起':'duì bu qǐ','没关系':'méi guān xi','不客气':'bú kè qi','请':'qǐng','请问':'qǐng wèn','名字':'míng zi','什么':'shén me','怎么样':'zěn me yàng','最近':'zuì jìn','忙':'máng','累':'lèi','开心':'kāi xīn','不错':'bú cuò','可以':'kě yǐ','没有':'méi yǒu','有':'yǒu','没':'méi','中国':'zhōng guó','中文':'zhōng wén','俄罗斯':'é luó sī','学习':'xué xí','喜欢':'xǐ huan','说':'shuō','会':'huì','住':'zhù','在':'zài','哪里':'nǎ lǐ','哪里人':'nǎ lǐ rén','中国人':'zhōng guó rén',
 '零':'líng','一':'yī','二':'èr','三':'sān','四':'sì','五':'wǔ','六':'liù','七':'qī','八':'bā','九':'jiǔ','十':'shí','百':'bǎi','一百':'yì bǎi','两':'liǎng','个':'ge','一个':'yí ge','两个':'liǎng ge','两个人':'liǎng ge rén','几':'jǐ','岁':'suì','多大':'duō dà','多少':'duō shao',
 '星期':'xīng qī','星期一':'xīng qī yī','星期二':'xīng qī èr','星期三':'xīng qī sān','星期四':'xīng qī sì','星期五':'xīng qī wǔ','星期六':'xīng qī liù','星期天':'xīng qī tiān','星期日':'xīng qī rì','今天':'jīn tiān','明天':'míng tiān','昨天':'zuó tiān','现在':'xiàn zài','每天':'měi tiān','年':'nián','月':'yuè','号':'hào','一月':'yī yuè','十一月':'shí yī yuè','十二月':'shí èr yuè',
 '妈妈':'mā ma','爸爸':'bà ba','哥哥':'gē ge','姐姐':'jiě jie','弟弟':'dì di','妹妹':'mèi mei','家':'jiā','这':'zhè','那':'nà',
 '天气':'tiān qì','冷':'lěng','热':'rè','晴':'qíng','阴':'yīn','下雨':'xià yǔ','下雪':'xià xuě','风':'fēng','春天':'chūn tiān','夏天':'xià tiān','秋天':'qiū tiān','冬天':'dōng tiān',
 '点':'diǎn','半':'bàn','起床':'qǐ chuáng','刷牙':'shuā yá','吃':'chī','早饭':'zǎo fàn','饭':'fàn','都':'dōu','以后':'yǐ hòu','洗脸':'xǐ liǎn','看书':'kàn shū','上班':'shàng bān','休息':'xiū xi','做饭':'zuò fàn','先':'xiān','再':'zài','去':'qù','听':'tīng','音乐':'yīn yuè','常常':'cháng cháng','经常':'jīng cháng','通常':'tōng cháng','电影':'diàn yǐng','看':'kàn','做':'zuò','见':'jiàn'
};
const markTone=p=>{const n=p.normalize('NFD');return n.includes('\u0304')?1:n.includes('\u0301')?2:n.includes('\u030c')?3:n.includes('\u0300')?4:0};
const words=Object.keys(vocabulary).sort((a,b)=>b.length-a.length);
const curated=new Map(rows.map(r=>[r[0],r]));
// Compose only from reviewed lexical entries. Long third-tone chains are
// deliberately left unspecified instead of claiming a unique sandhi pattern.
function composeToneTarget(text){
 const groups=String(text??'').normalize('NFC').split(/[，。！？?!,.;；、：:\s]+/u).filter(Boolean);
 const result=[];
 for(const group of groups){
  const syllables=[];let rest=group;
  while(rest){const word=words.find(w=>rest.startsWith(w));if(!word)return null;
   const py=vocabulary[word].split(' '),han=Array.from(word);if(py.length!==han.length)return null;
   for(let i=0;i<han.length;i++){const lexical=han[i]==='不'?4:han[i]==='一'?1:markTone(py[i]);syllables.push({han:han[i],py:py[i],lexical,expected:markTone(py[i]),word});}
   rest=rest.slice(word.length);
  }
  for(let i=0;i<syllables.length;i++){const s=syllables[i],next=syllables[i+1];if(s.han==='不'&&next){s.expected=next.lexical===4?2:4;}
   // 一 in dates, serial numbers and open compounds can differ; retain
   // explicitly reviewed word readings, otherwise no fixed guide in context.
   if(s.han==='一'&&s.word==='一'&&next)s.expected=null;
  }
  for(let i=0;i<syllables.length;){if(syllables[i].lexical!==3){i++;continue;}let end=i+1;while(end<syllables.length&&syllables[end].lexical===3)end++;if(end-i===2)syllables[i].expected=2;else if(end-i>2)for(let k=i;k<end-1;k++)syllables[k].expected=null;i=end;}
  result.push(...syllables.map(({word,...s})=>s));
 }
 if(!result.length||result.length>32)return null;
 return {zh:result.map(s=>s.han).join(''),syllables:result};
}

export function callToneTarget(text){
 const zh=String(text??'').normalize('NFC').replace(/[\p{P}\s]/gu,'');
 const row=curated.get(zh);if(!row)return composeToneTarget(text);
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
export function callToneResult(target,analysis){
 const measured=analysis?.status==='candidate'&&analysis.syllables?.length===target.syllables.length&&analysis.syllables.every((x,i)=>x.token===target.syllables[i].han);
 const syllables=target.syllables.map((s,i)=>({...s,guide:callToneGuide(s,i,target.syllables.length),grade:null,shape:measured&&Array.isArray(analysis.syllables[i].contour?.shape)?analysis.syllables[i].contour.shape.map(v=>Number.isFinite(v)?Math.max(-24,Math.min(24,v)):null):null}));
 return {status:syllables.some(s=>s.shape?.some(Number.isFinite))?'measured':'unavailable',phrase:target.zh,syllables,reason:analysis?.status==='candidate'?'insufficient-pitch':analysis?.status||'insufficient-signal',voicedFrames:analysis?.points?.length??0,grade:null,boundaries:'estimated',canAffectProgress:false};
}

// Compensate for quiet device gain, not pitch. Keep raw diagnostic level separate.
// Never amplify digital silence; low-quality audio still goes through V6 voicing checks.
export function prepareCallToneAudio(samples){
 let peak=0;for(const value of samples){if(!Number.isFinite(value))return {samples,gain:1};peak=Math.max(peak,Math.abs(value))}
 const gain=peak>=.001&&peak<.12?Math.min(16,.12/peak):1;
 return {samples:gain===1?samples:Float32Array.from(samples,v=>v*gain),gain};
}
