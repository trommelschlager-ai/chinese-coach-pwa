import {createScorer} from './index.mjs';
const BASE=new URL('./',import.meta.url);
const SHAS={'model.onnx':'b1daf6225cd93a792c7ea2b7159eb8fed11945a38a0af4deaabea06884228308','pronunciada-zh.data':'258c4d71dd23563ddfaa9b7a05f7d6500c68fa887b72d71d63e527d3164e449b'};
let scorer,targets,loading;
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function file(name){
 const url=new URL(name,BASE).href;
 let cache;try{cache=await caches.open('panda-pronunciation-v30')}catch{}
 let response=await cache?.match(url);
 let bytes;
 if(response)bytes=await response.arrayBuffer();
 else if(name==='model.onnx'){
  const parts=[];let sum=0;
  for(let i=0;i<3;i++){
   const res=await fetch(new URL('model.part'+i+'.data',BASE));if(!res.ok)throw Error('model-download');
   const a=new Uint8Array(await res.arrayBuffer());parts.push(a);sum+=a.length;
   postMessage({kind:'progress',message:'Загрузка модели: '+Math.min(100,Math.round(sum/52300000*100))+'%'});
  }
  const out=new Uint8Array(sum);let n=0;for(let p of parts){out.set(p,n);n+=p.length}bytes=out.buffer;
 }else{response=await fetch(url);if(!response.ok)throw Error('model-download');bytes=await response.arrayBuffer()}
 if(hex(await crypto.subtle.digest('SHA-256',bytes))!==SHAS[name]){await cache?.delete(url);throw Error('model-integrity')}
 try{await cache?.put(url,new Response(bytes.slice(0)))}catch{}
 return bytes;
}
async function init(){
 if(scorer)return;
 loading??=(async()=>{
   postMessage({kind:'progress',message:'Загружаю речевую модель (около 60 МБ)…'});
   const [model,bundle,ts]=await Promise.all([file('model.onnx'),file('pronunciada-zh.data'),fetch(new URL('./targets.json?v=31',import.meta.url)).then(r=>r.json())]);
   targets=ts;postMessage({kind:'progress',message:'Запускаю проверку звуков…'});
   scorer=await createScorer({lang:'zh',model,bundle,threads:1});
 })().catch(e=>{loading=null;throw e});
 await loading;
}
self.onmessage=async e=>{
 const {id,kind,target,samples}=e.data||{};
 try{
  await init();
  if(kind==='init'){postMessage({id,kind:'ready'});return}
  if(kind!=='score'||!Object.hasOwn(targets,target))throw Error('invalid-target');
  const a=new Float32Array(samples);
  if(a.length<3200||a.length>64000)throw Error('invalid-audio');
  const r=scorer.score(a,targets[target]);const w=r.words?.[0],s=w?.syllables?.[0];
  if(!w||!s)throw Error('no-word');
  postMessage({id,kind:'score',value:{present:w.present_prob,sounds:w.sounds_prob,heard:s.tone_heard,expected:s.tone_expected,toneProb:s.tone_prob}});
 }catch(e){postMessage({id,kind:'error',message:'Речевая модель не готова. Попробуй снова.'})}
}
