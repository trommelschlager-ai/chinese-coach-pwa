// Conservative, reviewed speech-only substitutions; never infer acoustic tones.
const key=s=>String(s??'').normalize('NFKC').replace(/[\p{P}\s]/gu,'');
const profession=/^(?:(?:明白了|很高兴认识你))?(?:你(?:是做什么(?:工作)?的?|做什么工作|是什么职业|是老师(?:吗|还是学生)?|是学生吗))$/u;
const greeting=/^(?:你好|您好|你好啊|你好呀|早上好|下午好|晚上好|你好吗|你今天好吗|你今天怎么样|你最近怎么样)$/u;
const studyingChinese=/^你学习中文吗$/u;
const aliases=new Map([
 ['我学习中问',['我学习中文',studyingChinese]],
 ['我式老式',['我是老师',profession]],
 ['我式老师',['我是老师',profession]],
 ['我是老式',['我是老师',profession]],
 ['泥好',['你好',greeting]],
 ['拟好',['你好',greeting]],
 ['你号',['你好',greeting]],
 ['妮好',['你好',greeting]],
 ['你豪',['你好',greeting]]
]);
export function resolveContextSpeech(raw,{previous='',confidence=null,source='speech'}={}){
 const original=String(raw??'');
 const output=(text,status)=>({raw:original,text,status,toneVerified:false});
 if(source!=='speech')return output(original,'unchanged');
 const entry=aliases.get(key(original));
 if(!entry)return output(original,'unchanged');
 if(!entry[1].test(key(previous))||(Number.isFinite(confidence)&&confidence>=.85))return output(original,'uncertain');
 return output(entry[0],'recovered');
}
