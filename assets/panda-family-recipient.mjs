const family=Object.freeze({
 妈妈:['māma','маме'],爸爸:['bàba','папе'],姐姐:['jiějie','старшей сестре'],
 哥哥:['gēge','старшему брату'],弟弟:['dìdi','младшему брату'],妹妹:['mèimei','младшей сестре']
});
export function familyRecipientReply(input){
 const text=String(input??'').normalize('NFKC').replace(/\s/gu,'').replace(/[。!.]+$/u,'');
 const m=/^(我)?给(妈妈|爸爸|姐姐|哥哥|弟弟|妹妹)打电话$/u.exec(text);
 if(!m)return null;
 const [word,recipient]=family[m[2]];
 return {known:true,pinyin:(m[1]?'Wǒ gěi ':'Gěi ')+word+' dǎ diànhuà.',translation:'Я звоню '+recipient+'.',toneVerified:false,kind:'grammar-dialogue'};
}
