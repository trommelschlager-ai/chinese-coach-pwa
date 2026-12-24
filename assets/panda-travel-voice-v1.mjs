// Novice learners pause to think between words. Do not apply to ordinary calls.
export const travelEndSilenceMs=1950;
export const travelText=input=>String(input??'').normalize('NFKC').replace(/[\s\p{P}]/gu,'')
 .replace(/[沒過來還從]/gu,ch=>({沒:'没',過:'过',來:'来',還:'还',從:'从'}[ch]));
export function travelReply(input){
 const text=travelText(input);
 if(/^(?:没有|没|还没有|还没)$/u.test(text))
  return {negative:true,pinyin:text==='没'?'Méi.':text==='还没'?'Hái méi.':text==='还没有'?'Hái méiyǒu.':'Méiyǒu.',short:true};
 const positive=/^(去过(?=(?:我)?(?:以前)?去过))?(我)?(以前)?去过(上海)?$/u.exec(text);
 const negative=/^(没有(?=(?:我)?(?:还|从来)?没))?(我)?(还|从来)?(没(?:有)?)去过(上海)?$/u.exec(text);
 if(!positive&&!negative)return null;
 const complete=s=>s.replace(/^./u,c=>c.toUpperCase())+'.';
 if(positive){
  const [,lead,subject,time,city]=positive;
  return {negative:false,pinyin:complete((lead?'qù guo, ':'')+(subject?'wǒ ':'')+(time?'yǐqián ':'')+'qù guo'+(city?' Shànghǎi':''))};
 }
 const [,lead,subject,time,no,city]=negative;
 return {negative:true,pinyin:complete((lead?'méiyǒu, ':'')+(subject?'wǒ ':'')+(time==='还'?'hái ':time==='从来'?'cónglái ':'')+(no==='没有'?'méiyǒu ':'méi ')+'qù guo'+(city?' Shànghǎi':''))};
}
export const isTravelVoiceAnswer=input=>!!travelReply(input);
export const isTravelSpecificAttempt=input=>/^(我)?(昨天|去年|刚才)?(?:(?:没(?:有)?去)|去了)上海$/u.test(travelText(input));

// A whole-phrase pitch trace is not comparable to a different phrase.
export function travelPitchComparison(result,heard,matchedSample){
 const unavailable={status:'unavailable',points:[]};
 const phrase=travelText(heard),same=phrase&&isTravelVoiceAnswer(phrase)&&
  matchedSample?.syllables?.length&&travelText(matchedSample.zh)===phrase;
 if(phrase&&!same)return {status:'unmatched',points:[]};
 if(!same||result?.status!=='measured'||result.provisional)return unavailable;
 if(travelText(result.phrase)!==phrase)return {status:'unmatched',points:[]};
 const points=Array.isArray(result.pitch)?result.pitch.filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&(p[1]===null||Number.isFinite(p[1]))):[];
 let voiced=0,span=0,last=null;
 for(const [x,y] of points){
  if(y===null){last=null;continue;}
  voiced++;
  if(last!==null&&x>last&&x-last<.085)span+=x-last;
  last=x;
 }
 return voiced>=10&&span>=.33?{status:'ready',points}:{status:'sparse',points:[]};
}
