import {rows} from './panda-review-audio-manifest.mjs?v=2';
let opened;
function database(){
 return opened??=(new Promise((ok,no)=>{const r=indexedDB.open('panda-go-manual-audio-pilot-v1',1);
 r.onupgradeneeded=()=>r.result.createObjectStore('entries',{keyPath:'id'});
 r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('blocked'))}));
}
export async function io(mode,fn){
 const d=await database();
 return new Promise((ok,no)=>{const t=d.transaction('entries',mode),r=fn(t.objectStore('entries'));
  t.oncomplete=()=>ok(r?.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error);
 });
}
export async function queueSelections(ids){
 const safe=rows.filter(r=>ids.has(r.id));
 if(!safe.length)return;
 await io('readwrite',store=>{
  for(const row of safe){
   const get=store.get(row.id);
   get.onsuccess=()=>{if(!get.result)store.add({id:row.id,pending:true});};
  }
 });
}
