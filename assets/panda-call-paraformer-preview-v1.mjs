// Isolated test Pages adapter; never enabled in the production course.
export const PARA_REVISION='def027084691107096b5ebba69785756d63de6c5';
export function trimCallPcm(samples){
 const frame=320,pad=3200,levels=[];
 for(let i=0;i<samples.length;i+=frame){let sum=0;const end=Math.min(i+frame,samples.length);for(let j=i;j<end;j++)sum+=samples[j]*samples[j];levels.push(Math.sqrt(sum/(end-i)));}
 const sorted=levels.slice().sort((a,b)=>a-b),peak=sorted.at(-1)||0,floor=sorted[Math.floor(sorted.length*.2)]||0;
 if(peak<.0006)return samples;
 const threshold=Math.max(.0012,Math.min(.04,peak*.16,Math.max(floor*2.8,peak*.055)));
 const first=levels.findIndex(x=>x>=threshold),last=levels.findLastIndex(x=>x>=threshold);
 if(first<0||last-first<4)return samples;
 // Only trim edges. Never delete gaps inside one conversation reply.
 return samples.slice(Math.max(0,first*frame-pad),Math.min(samples.length,(last+1)*frame+pad));
}
export function createParaformerSession({base,fetchModel=globalThis.fetch,makeWorker=url=>new Worker(url),onStatus=()=>{},decodeBlob}){
 let worker=null,pending=null,ready=null,loaded=false,meta=null;
 function dispose(reason='Модель закрыта'){
  const p=pending;pending=null;clearTimeout(p?.timer);p?.reject(Error(reason));
  const w=worker;worker=null;w?.terminate();ready=null;loaded=false;meta=null;
 }
 function exchange(w,message,expected,timeout){
  return new Promise((resolve,reject)=>{
   if(pending){reject(Error('Модель занята'));return;}
   const p={resolve,reject,expected,timer:setTimeout(()=>{if(pending===p)dispose('Время ожидания модели истекло');},timeout)};
   pending=p;
   try{if(message.samples)w.postMessage(message,[message.samples.buffer]);else w.postMessage(message);}
   catch(e){dispose(e.message);}
  });
 }
 function prepare(){
  if(loaded)return Promise.resolve(meta);
  if(ready)return ready;
  const task=(async()=>{
   const url=new URL('models.json',base);
   const response=await fetchModel(url,{cache:'no-store',credentials:'omit'});
   if(!response.ok)throw Error('Конфигурация модели недоступна');
   const config=(await response.json()).para;
   if(config?.key!=='para'||config.revision!==PARA_REVISION||! /^[a-f0-9]{64}$/.test(config.packageHash))throw Error('Неподтверждённая версия Paraformer');
   if(ready!==task)throw Error('Подготовка отменена');
   const w=makeWorker(new URL('worker.js?v=6',base));worker=w;
   w.onmessage=({data})=>{
    if(worker!==w)return;
    if(data.type==='status'){onStatus(String(data.text||''));return;}
    if(data.type==='error'){dispose(String(data.message||'Ошибка модели'));return;}
    const p=pending;if(!p||data.type!==p.expected)return;
    pending=null;clearTimeout(p.timer);p.resolve(data);
   };
   w.onerror=e=>{if(worker===w)dispose(e.message||'Ошибка WASM');};
   const info=await exchange(w,{type:'init',model:config},'ready',600000);
   if(worker!==w)throw Error('Подготовка отменена');
   loaded=true;meta={cacheHit:!!info.cacheHit,cacheSaved:!!info.cacheSaved};return meta;
  })();
  ready=task;task.catch(()=>{if(ready===task)dispose();});return task;
 }
 async function transcribe(blob){
  if(!blob?.size)return '';
  await prepare();const w=worker;
  const samples=trimCallPcm(await decodeBlob(blob));
  if(worker!==w||!loaded)throw Error('Запись отменена');
  if(samples.length<3200||samples.length>192000)return '';
  const copy=Float32Array.from(samples);
  const result=await exchange(w,{type:'decode',samples:copy,loadMs:0},'result',90000);
  // The actual transcript is returned unmodified, not matched to the question.
  return String(result.text||'').trim().slice(0,160);
 }
 return Object.freeze({prepare,transcribe,dispose,isReady:()=>loaded});
}
export async function decodeCallPcm(blob){
 const X=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;
 if(!X)throw Error('OfflineAudioContext недоступен');
 const decoded=await new X(1,1,16000).decodeAudioData(await blob.arrayBuffer());
 if(decoded.duration<.2||decoded.duration>12)return new Float32Array();
 const ctx=new X(1,Math.ceil(decoded.duration*16000),16000);
 const src=ctx.createBufferSource();src.buffer=decoded;src.connect(ctx.destination);src.start();
 return Float32Array.from((await ctx.startRendering()).getChannelData(0));
}
export function createPreviewParaformer(onStatus){
 const here=new URL(import.meta.url);
 // Same-origin, isolated Pages preview only. No production model loading.
 if(!here.pathname.includes('/panda-street-hsk2-test/call-test-v591/assets/'))throw Error('Paraformer доступен только в тестовой сборке');
 return createParaformerSession({base:new URL('../../asr-lab/',here),onStatus,decodeBlob:decodeCallPcm});
}
