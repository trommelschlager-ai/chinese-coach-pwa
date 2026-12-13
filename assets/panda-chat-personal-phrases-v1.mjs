// Personal text and restricted semantic fallback for standalone Panda Chat.
export function isPandaPersonalPhraseChat({pathname,search}) {
 const p=new URLSearchParams(search);
 return pathname.endsWith('/panda-voice-pilot.html')&&p.get('phraseMemory')==='1'&&
  p.get('call')!=='1'&&p.get('garden')!=='0'&&
  !['scenario','practice','from','topic','lesson'].some(key=>p.has(key));
}

function validatedText(value) {
 if(typeof value!=='string')return null;
 const text=value.trim();
 const han=text.match(/\p{Script=Han}/gu);
 return /^[\p{Script=Han}\p{P}\s]+$/u.test(text)&&[...text].length<=160&&han?.length>=2?text:null;
}

export async function saveConfirmedPandaPhrase(text,{store,owner,confirmed=false}={}) {
 if(confirmed!==true)throw Error('CONFIRMATION_REQUIRED');
 const trigger=validatedText(text);
 if(!trigger)throw TypeError('Проверь китайскую фразу: от 2 иероглифов, до 160 знаков.');
 return store.stagePersonalPhrase({ownerId:owner,trigger,consent:true});
}

export function latestPandaPhraseDraft(history) {
 const turn=[...(history||[])].reverse().find(entry=>entry?.who==='you');
 if(!turn||!validatedText(turn.hanzi))return null;
 return turn.analysis?.kind==='extended-phrase'||turn.analysis?.known===false?turn:null;
}

export function replyToExtendedPandaPhrase(input) {
 if(typeof input!=='string'||/[？?吗嘛吧]$/u.test(input.trim().replace(/[。！!]+$/u,'')))return null;
 const plain=input.trim().replace(/[。！!]+$/u,'');
 if(/^我对(?:中国历史|书法|中国文化|汉字|中国电影|中文歌)感兴趣$/u.test(plain))
  return {hanzi:'你想了解什么？',pinyin:'Nǐ xiǎng liǎojiě shénme?',ru:'Что ты хочешь узнать?'};
 if(/^我打算去(?:西安|北京|上海|成都|杭州|南京|广州|中国)(?:旅行)?$/u.test(plain))
  return {hanzi:'你打算什么时候去？',pinyin:'Nǐ dǎsuàn shénme shíhou qù?',ru:'Когда ты собираешься поехать?'};
 if(/^我最近在学(?:书法|画画|做中国菜|写汉字|说中文)$/u.test(plain))
  return {hanzi:'你每天都练习吗？',pinyin:'Nǐ měitiān dōu liànxí ma?',ru:'Ты занимаешься каждый день?'};
 return null;
}
