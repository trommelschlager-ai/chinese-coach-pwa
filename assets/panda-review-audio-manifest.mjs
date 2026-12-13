export const rows=Object.freeze([
 {id:'go-shufa-01',word:'书法',py:'shūfǎ',zh:'我喜欢练书法。',linePy:'Wǒ xǐhuan liàn shūfǎ.',ru:'Я люблю заниматься каллиграфией.'},
 {id:'go-paizhao-02',word:'拍照',py:'pāizhào',zh:'我周末喜欢拍照。',linePy:'Wǒ zhōumò xǐhuan pāizhào.',ru:'По выходным я люблю фотографировать.'},
 {id:'go-zuocai-03',word:'做菜',py:'zuòcài',zh:'我想学做菜。',linePy:'Wǒ xiǎng xué zuòcài.',ru:'Я хочу научиться готовить.'}
]);
export function matchRecording(name){
 if(typeof name!=='string')return null;
 const n=name.trim().toLowerCase();
 return rows.find(r=>n===r.id+'.mp3')??null;
}
export function candidateIds(text){
 if(typeof text!=='string')return [];
 const normalized=text.slice(0,160).normalize('NFKC').replace(/書法/gu,'书法');
 return rows.filter(row=>normalized.includes(row.word)).map(row=>row.id);
}
