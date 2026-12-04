// HSK1 call research targets. Expected tones are pedagogical, not grades.
const rows=[["早上好",["zǎo","shang","hǎo"],[3,0,3],[3,0,3]],["中午好",["zhōng","wǔ","hǎo"],[1,3,3],[1,2,3]],["下午好",["xià","wǔ","hǎo"],[4,3,3],[4,2,3]],["晚上好",["wǎn","shang","hǎo"],[3,0,3],[3,0,3]],["你好",["nǐ","hǎo"],[3,3],[2,3]],["我很好",["wǒ","hěn","hǎo"],[3,3,3],[null,2,3]],["我是学生",["wǒ","shì","xué","sheng"],[3,4,2,0],[3,4,2,0]]];
export function callToneTarget(text){
 const zh=String(text??'').normalize('NFC').replace(/[\p{P}\s]/gu,'');
 const row=rows.find(x=>x[0]===zh);if(!row)return null;
 return {zh,syllables:Array.from(zh,(han,i)=>({han,py:row[1][i],lexical:row[2][i],expected:row[3][i]}))};
}
export function callToneResult(target,analysis){
 const measured=analysis?.status==='candidate'&&analysis.syllables?.length===target.syllables.length&&analysis.syllables.every((x,i)=>x.token===target.syllables[i].han);
 const syllables=target.syllables.map((s,i)=>({...s,shape:measured&&Array.isArray(analysis.syllables[i].contour?.shape)?analysis.syllables[i].contour.shape.map(v=>Number.isFinite(v)?Math.max(-24,Math.min(24,v)):null):null}));
 return {status:syllables.some(s=>s.shape)?'measured':'unavailable',phrase:target.zh,syllables,grade:null,boundaries:'estimated',canAffectProgress:false};
}
