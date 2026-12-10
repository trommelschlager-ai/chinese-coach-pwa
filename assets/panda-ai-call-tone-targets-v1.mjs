// HSK1 call research targets. Expected tones are pedagogical, not grades.
const rows=[
 ["早上好呀",["zǎo","shang","hǎo","ya"],[3,0,3,0],[3,0,3,0]],
 ["中午好呀",["zhōng","wǔ","hǎo","ya"],[1,3,3,0],[1,2,3,0]],
 ["下午好呀",["xià","wǔ","hǎo","ya"],[4,3,3,0],[4,2,3,0]],
 ["晚上好呀",["wǎn","shang","hǎo","ya"],[3,0,3,0],[3,0,3,0]],
 ["再见",["zài","jiàn"],[4,4],[4,4]],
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
 const row=rows.concat(dayRows).find(x=>x[0]===zh);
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
// Full-resolution measured points. All syllables share the same utterance baseline.
export function callMeasuredCurve(points,start,end,baseline){
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!(baseline>0))return [];
 const voiced=points.filter(p=>Number.isFinite(p.t)&&p.t>=start&&p.t<end&&Number.isFinite(p.hz)&&p.hz>0);
 if(voiced.length<4||voiced.at(-1).t-voiced[0].t<.025)return [];
 return voiced.map((p,i)=>[(p.t-start)/(end-start),12*Math.log2(p.hz/baseline),i===0||!!p.break||p.t-voiced[i-1].t>.025]);
}
export function callToneResult(target,analysis){
 const measured=analysis?.status==='candidate'&&analysis.syllables?.length===target.syllables.length&&analysis.syllables.every((x,i)=>x.token===target.syllables[i].han);
 const points=Array.isArray(analysis?.points)?analysis.points:[];
 const hz=points.filter(p=>Number.isFinite(p.hz)&&p.hz>0).map(p=>p.hz).sort((a,b)=>a-b);
 const baseline=hz.length?Math.sqrt(hz[Math.floor((hz.length-1)/2)]*hz[Math.floor(hz.length/2)]):0;
 const syllables=target.syllables.map((s,i)=>{
  const a=measured?analysis.syllables[i]:null;
  const curve=a?callMeasuredCurve(points,a.start,a.end,baseline):[];
  return {...s,guide:callToneGuide(s,i,target.syllables.length),grade:null,
   curve,voicedFrames:curve.length,
   shape:a&&Array.isArray(a.contour?.shape)?a.contour.shape.map(v=>Number.isFinite(v)?Math.max(-24,Math.min(24,v)):null):null};
 });
 return {status:syllables.some(s=>s.curve.length)?'measured':'unavailable',phrase:target.zh,syllables,reason:analysis?.status==='candidate'?'insufficient-pitch':analysis?.status||'insufficient-signal',voicedFrames:analysis?.points?.length??0,grade:null,boundaries:'estimated',canAffectProgress:false};
}

// Compensate for quiet device gain, not pitch. Keep raw diagnostic level separate.
// Never amplify digital silence; low-quality audio still goes through V6 voicing checks.
export function prepareCallToneAudio(samples){
 let peak=0;for(const value of samples){if(!Number.isFinite(value))return {samples,gain:1};peak=Math.max(peak,Math.abs(value))}
 const gain=peak>=.001&&peak<.12?Math.min(16,.12/peak):1;
 return {samples:gain===1?samples:Float32Array.from(samples,v=>v*gain),gain};
}
