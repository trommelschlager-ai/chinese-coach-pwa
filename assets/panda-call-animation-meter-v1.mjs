// Read the actual MP3 envelope at its playback position, never route or record audio.
import {ENVELOPES} from './panda-live-envelope.mjs?v=live6';
const cache=new Map();
const clamp=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
export function sampleClipEnvelope(envelope,time){
 if(!envelope?.levels?.length||!(envelope.binSeconds>0)||!Number.isFinite(time)||time<0)return 0;
 const index=time/envelope.binSeconds,i=Math.floor(index),f=index-i;
 return clamp((envelope.levels[i]||0)*(1-f)+(envelope.levels[i+1]||0)*f);
}
export function measureClipEnvelope(samples,rate,binSeconds=.025){
 if(!(rate>0)||!samples?.length)return null;
 const n=Math.max(1,Math.round(rate*binSeconds)),levels=[];let peak=0;
 for(let i=0;i<samples.length;i+=n){let e=0;const end=Math.min(samples.length,i+n);for(let j=i;j<end;j++){const v=samples[j];e+=v*v;}const rms=Math.sqrt(e/(end-i));levels.push(rms);peak=Math.max(peak,rms);}
 if(!Number.isFinite(peak)||peak<.00001)return {binSeconds,levels:levels.map(()=>0)};
 return {binSeconds,levels:levels.map(v=>clamp(v/Math.max(.008,peak*.8)))};
}
async function loadEnvelope(src){
 if(ENVELOPES[src])return ENVELOPES[src];
 const url=new URL(src,document.baseURI);
 if(url.origin!==location.origin||!url.pathname.endsWith('.mp3'))return null;
 if(cache.has(url.href))return cache.get(url.href);
 const task=(async()=>{try{
 const C=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;
 if(!C)return null;
 const response=await fetch(url.href,{cache:'force-cache'});if(!response.ok)return null;
 const bytes=await response.arrayBuffer();if(bytes.byteLength>1500000)return null;
 const decoded=await new C(1,1,16000).decodeAudioData(bytes);
 if(decoded.duration>30)return null;
 return measureClipEnvelope(decoded.getChannelData(0),decoded.sampleRate);
 }catch{return null}})();
 cache.set(url.href,task);
 if(cache.size>32)cache.delete(cache.keys().next().value);
 return task;
}
export function createCallClipMeter(audio,src,{resolveEnvelope=loadEnvelope}={}){
 let envelope=ENVELOPES[src]||null,disposed=false;
 if(!envelope)Promise.resolve().then(()=>resolveEnvelope(src)).then(value=>{if(!disposed)envelope=value;}).catch(()=>{});
 return Object.freeze({level:()=>disposed||audio.paused||audio.ended||audio.muted||audio.seeking||audio.readyState<2||audio.playbackRate===0?0:sampleClipEnvelope(envelope,audio.currentTime),dispose(){disposed=true;envelope=null;}});
}
