// Persistent, bounded audio cache for explicitly reusable phrases only.
// Browser Cache Storage; no credentials, no personal conversations by default.
export function createPersistentVoiceCache({storage=globalThis.caches,origin=globalThis.location?.origin,name='panda-voice-cache-v1',maxEntries=2048,maxBytes=64*1024*1024,maxItemBytes=2*1024*1024,ttlMs=null,clock=Date.now}={}){
 const limits=[maxEntries,maxBytes,maxItemBytes,...(ttlMs===null?[]:[ttlMs])];
 if(limits.some(x=>!Number.isSafeInteger(x)||x<=0))throw new RangeError('Invalid cache limits');
 // Default: no expiry. Browser capacity or explicit deletion may still remove local copies.
 const expired=(saved,now)=>!Number.isFinite(saved)||(ttlMs!==null&&(saved>now||now-saved>=ttlMs));
 let queue=Promise.resolve();
 const serial=fn=>{const task=queue.then(fn);queue=task.catch(()=>{});return task;};
 async function request(key){
  if(typeof key!=='string'||!key||key.length>8192)throw new TypeError('Invalid key');
  const bytes=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(key));
  const hash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  return new Request(new URL('/__panda_voice_cache_v1__/'+hash,origin));
 }
 const open=()=>storage.open(name);
 const isAudio=b=>b instanceof Blob&&b.size>0&&/^audio\/(mpeg|mp3|wav|ogg|webm|mp4)(;|$)/i.test(b.type);
 async function inspect(c){
  const rows=[];const now=clock();
  for(const req of await c.keys()){
   const res=await c.match(req);
   if(!res)continue;
   const size=Number(res.headers.get('x-panda-size')),saved=Number(res.headers.get('x-panda-saved'));
   if(!Number.isSafeInteger(size)||size<=0||size>maxItemBytes||expired(saved,now)){
    await c.delete(req);continue;
   }
   rows.push({req,size,saved});
  }
  return rows.sort((a,b)=>a.saved-b.saved);
 }
 async function prune(c,extra=0,extraCount=0){
  const rows=await inspect(c);let bytes=rows.reduce((s,r)=>s+r.size,0),count=rows.length;
  for(const row of rows){
   if(bytes+extra<=maxBytes&&count+extraCount<=maxEntries)break;
   await c.delete(row.req);bytes-=row.size;count--;
  }
  return {bytes,count};
 }
 return Object.freeze({
  get(key){return serial(async()=>{try{
   const c=await open(),req=await request(key),res=await c.match(req);
   if(!res)return undefined;
   const saved=Number(res.headers.get('x-panda-saved')),size=Number(res.headers.get('x-panda-size'));
   if(expired(saved,clock())||size>maxItemBytes||size<=0){await c.delete(req);return undefined;}
   const b=await res.blob();
   if(!isAudio(b)||b.size!==size){await c.delete(req);return undefined;}
   return b;
  }catch{return undefined;}});},
  set(key,blob){return serial(async()=>{try{
   if(!isAudio(blob)||blob.size>maxItemBytes||blob.size>maxBytes)return false;
   const c=await open(),req=await request(key);
   await c.delete(req);await prune(c,blob.size,1);
   await c.put(req,new Response(blob,{headers:{'content-type':blob.type,'x-panda-size':String(blob.size),'x-panda-saved':String(clock())}}));
   return true;
  }catch{return false;}});},
  stats(){return serial(async()=>{try{return await prune(await open());}catch{return {bytes:0,count:0,unavailable:true};}});},
  clear(){return serial(async()=>{try{await storage.delete(name);return true;}catch{return false;}});}
 });
}
