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
export function callToneTarget(text,{fallback=false}={}){
 const zh=String(text??'').normalize('NFC').replace(/[\p{P}\s]/gu,'');
 const row=rows.concat(dayRows,studyRows).find(x=>x[0]===zh);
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

