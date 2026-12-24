// Scope: explicit opt-in, owner-only, session memory only, no stored token.
const norm=s=>String(s??'').normalize('NFC').replace(/[\p{P}\s]/gu,'');
const userText=s=>String(s??'').trim().normalize('NFC');
export class LiveConversation {
 #token;#request;#generation=0;#busy=false;#abort=null;
 constructor({endpoint,token,level='HSK2',request=fetch,lookupApproved=null}){
  const u=new URL(endpoint);if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/api/turn'||u.search||u.hash)throw Error('invalid_endpoint');
  if(typeof token!=='string'||token.length<32||!['HSK1','HSK2'].includes(level))throw Error('invalid_input');
  this.endpoint=u.href;this.#token=token;this.level=level;this.#request=request;this.lookupApproved=lookupApproved;this.history=[];
 }
 seed(firstPandaPhrase){const text=userText(firstPandaPhrase);if(text&&[...text].length<=240)this.history=[{role:'assistant',text}];}
 cancel(){this.#generation++;this.#abort?.abort();this.#abort=null;this.#busy=false;}
 close(){this.cancel();this.history=[];this.#token='';}
 async turn(raw){
  if(this.#busy)throw Error('busy');
  if(!this.#token)throw Error('closed');
  const utterance=userText(raw);if(!/\p{Script=Han}/u.test(utterance)||[...utterance].length>180)throw Error('invalid_utterance');
  this.#busy=true;const generation=++this.#generation;const abort=new AbortController();this.#abort=abort;
  const timer=setTimeout(()=>abort.abort(),30000);
  try{
    const res=await this.#request(this.endpoint,{method:'POST',headers:{Authorization:'Bearer '+this.#token,'Content-Type':'application/json'},body:JSON.stringify({level:this.level,utterance,history:this.history.slice(-8)}),signal:abort.signal,cache:'no-store',credentials:'omit',redirect:'error'});
    if(generation!==this.#generation)throw Error('cancelled');
    const v=await res.json();if(!res.ok||v?.ok!==true||v?.realAI!==true)throw Error(v?.error||'AI_UNAVAILABLE');
    const r=v.reply;if(!r||!['hanzi','pinyin','ru','coachNoteRu'].every(k=>typeof r[k]==='string')||! /\p{Script=Han}/u.test(r.hanzi))throw Error('invalid_reply');
    if(generation!==this.#generation)throw Error('cancelled');
    let audio=null;
    try{const a=v.audio,u=new URL(a?.url);if(a?.provider==='luvvoice'&&a.voiceId==='voice-093'&&u.protocol==='https:'&&u.hostname==='cdn.luvvoice.com'&&!u.username&&!u.password)audio={url:u.href,voiceId:a.voiceId,source:'generated'};}catch{}
    if(!audio&&this.lookupApproved){const clip=this.lookupApproved(r.hanzi);if(clip?.zh&&norm(clip.zh)===norm(r.hanzi)&&typeof clip.src==='string'&&clip.src.startsWith('./assets/'))audio={url:clip.src,voiceId:'approved',source:'recorded'};}
    this.history=[...this.history,{role:'user',text:utterance},{role:'assistant',text:r.hanzi}].slice(-8);
    return {realAI:true,reply:r,audio,remaining:v.remaining,timing:v.timing};
  }finally{clearTimeout(timer);if(generation===this.#generation){this.#busy=false;this.#abort=null;}}
 }
}
