// HSK1 call research targets. Expected tones are pedagogical, not grades.
const rows=[["早上好",["zǎo","shang","hǎo"],[3,0,3],[3,0,3]],["中午好",["zhōng","wǔ","hǎo"],[1,3,3],[1,2,3]],["下午好",["xià","wǔ","hǎo"],[4,3,3],[4,2,3]],["晚上好",["wǎn","shang","hǎo"],[3,0,3],[3,0,3]],["你好",["nǐ","hǎo"],[3,3],[2,3]],["我很好",["wǒ","hěn","hǎo"],[3,3,3],[null,2,3]],["我是学生",["wǒ","shì","xué","sheng"],[3,4,2,0],[3,4,2,0]]];
// Additional reviewed HSK1 greeting and wellbeing replies; no automatic grade.
rows.push(...[["您好",["nín","hǎo"],[2,3],[2,3]],["你好呀",["nǐ","hǎo","ya"],[3,3,0],[2,3,0]],["你好朋友",["nǐ","hǎo","péng","you"],[3,3,2,0],[2,3,2,0]],["很好",["hěn","hǎo"],[3,3],[2,3]],["我也很好",["wǒ","yě","hěn","hǎo"],[3,3,3,3],[null,null,2,3]],["我不好",["wǒ","bù","hǎo"],[3,4,3],[3,4,3]],["我还好",["wǒ","hái","hǎo"],[3,2,3],[3,2,3]],["我很好谢谢",["wǒ","hěn","hǎo","xiè","xie"],[3,3,3,4,0],[null,2,3,4,0]],["我今天很好",["wǒ","jīn","tiān","hěn","hǎo"],[3,1,1,3,3],[3,1,1,2,3]],["我很好你呢",["wǒ","hěn","hǎo","nǐ","ne"],[3,3,3,3,0],[null,2,null,3,0]],["我今天很好谢谢你",["wǒ","jīn","tiān","hěn","hǎo","xiè","xie","nǐ"],[3,1,1,3,3,4,0,3],[3,1,1,2,3,4,0,3]],["我不是学生",["wǒ","bú","shì","xué","sheng"],[3,4,4,2,0],[3,2,4,2,0]],["你好我叫小明",["nǐ","hǎo","wǒ","jiào","xiǎo","míng"],[3,3,3,4,3,2],[2,3,3,4,3,2]],["你好很高兴认识你",["nǐ","hǎo","hěn","gāo","xìng","rèn","shi","nǐ"],[3,3,3,1,4,4,0,3],[2,3,3,1,4,4,0,3]],["早上好呀",["zǎo","shang","hǎo","ya"],[3,0,3,0],[3,0,3,0]],["早上好朋友",["zǎo","shang","hǎo","péng","you"],[3,0,3,2,0],[3,0,3,2,0]],["早上好很高兴见到你",["zǎo","shang","hǎo","hěn","gāo","xìng","jiàn","dào","nǐ"],[3,0,3,3,1,4,4,4,3],[3,0,3,3,1,4,4,4,3]],["中午好呀",["zhōng","wǔ","hǎo","ya"],[1,3,3,0],[1,2,3,0]],["中午好朋友",["zhōng","wǔ","hǎo","péng","you"],[1,3,3,2,0],[1,2,3,2,0]],["中午好很高兴见到你",["zhōng","wǔ","hǎo","hěn","gāo","xìng","jiàn","dào","nǐ"],[1,3,3,3,1,4,4,4,3],[1,2,3,3,1,4,4,4,3]],["下午好呀",["xià","wǔ","hǎo","ya"],[4,3,3,0],[4,2,3,0]],["下午好朋友",["xià","wǔ","hǎo","péng","you"],[4,3,3,2,0],[4,2,3,2,0]],["下午好很高兴见到你",["xià","wǔ","hǎo","hěn","gāo","xìng","jiàn","dào","nǐ"],[4,3,3,3,1,4,4,4,3],[4,2,3,3,1,4,4,4,3]],["晚上好呀",["wǎn","shang","hǎo","ya"],[3,0,3,0],[3,0,3,0]],["晚上好朋友",["wǎn","shang","hǎo","péng","you"],[3,0,3,2,0],[3,0,3,2,0]],["晚上好很高兴见到你",["wǎn","shang","hǎo","hěn","gāo","xìng","jiàn","dào","nǐ"],[3,0,3,3,1,4,4,4,3],[3,0,3,3,1,4,4,4,3]]]);
export function callToneTarget(text){
 const zh=String(text??'').normalize('NFC').replace(/[\p{P}\s]/gu,'');
 const row=rows.find(x=>x[0]===zh);if(!row)return null;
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
