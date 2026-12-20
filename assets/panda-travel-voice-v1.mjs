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
