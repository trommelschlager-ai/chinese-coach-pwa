import {generateContext} from './context-turn.mjs';
const enc=new TextEncoder();
export function asWav(pcm){
 const wav=new Uint8Array(pcm.length+44),v=new DataView(wav.buffer);
 wav.set(enc.encode('RIFF'),0);v.setUint32(4,wav.length-8,true);wav.set(enc.encode('WAVEfmt '),8);v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);wav.set(enc.encode('data'),36);v.setUint32(40,pcm.length,true);wav.set(pcm,44);return wav;
}
const norm=s=>String(s||'').normalize('NFKC').replace(/\s+/g,'');
const getVoice=(text,bank)=>bank.find(e=>norm(e.zh)===norm(text))||null;
export async function runIntegratedCall(ai,pcm,context,bank){
 let binary='',wav=asWav(pcm);for(let i=0;i<wav.length;i+=8192)binary+=String.fromCharCode(...wav.subarray(i,i+8192));
 let start=Date.now();const result=await ai.run('@cf/openai/whisper-large-v3-turbo',{audio:btoa(binary),language:'zh',task:'transcribe',vad_filter:false});
 const heard=typeof result?.text==='string'?result.text.trim().slice(0,320):'';
 const asrMs=Date.now()-start;if(!heard)throw Error('ASR_EMPTY');
 start=Date.now();let answer;
 const command=heard.normalize('NFKC').replace(/[\p{P}\s]/gu,'').replace(/聽/g,'听').replace(/請/g,'请').replace(/說/g,'说');
 if(/^(?:我?没听清楚|我?没听懂)?(?:请)?(?:再说一遍|再说一次|重复一遍)$/.test(command)){const reply=context.question;return {heard,mode:'reply',reply,voice:getVoice(reply,bank),fallback:false,repeat:true,asrMs,contextMs:Date.now()-start};}
 try{answer=await generateContext(ai,{question:context.question,history:context.history,heard,alternatives:[]},{voiceLines:bank.map(x=>x.zh)})}catch{}
 const fallback=!answer;
 if(fallback)answer={mode:'clarify',reply:'你能解释一下吗？'};
 const voice=getVoice(answer.reply,bank);
 return {heard,...answer,voice,fallback,asrMs,contextMs:Date.now()-start};
}
