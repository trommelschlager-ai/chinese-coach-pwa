// Isolated lesson 2 draft audio. Never marks unreviewed MP3s as approved.
export const PACK_SHA='3ad5db70fb41599b941def24fcbdfe0b6aec28bc4d1c45999c8e632f76d84db6';
export const PACK_SIZE=1073031;
// Same 92 verified MP3 bytes, repacked for repository delivery.
export const REPO_PACK_SHA='404a93795e7e3625425fc0b1ba86841005867abcf726382fae40471e4697e3c3';
export const REPO_PACK_SIZE=1057994;
const supportedPacks=new Map([[PACK_SIZE,PACK_SHA],[REPO_PACK_SIZE,REPO_PACK_SHA]]);
export const PACK_PATH='./assets/panda-street-hsk2-lesson2-audio/Panda_Street_HSK2_L02_audio_pack.zip';
export const normalizePreviewText=s=>String(s??'').normalize('NFC').replace(/[\s\p{P}]/gu,'');
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
export async function sha256(bytes){return hex(await globalThis.crypto.subtle.digest('SHA-256',bytes));}
// This exact archive is ZIP_STORED: no compression, encryption, or data descriptors.
export function readStoredEntries(buffer){
 const view=new DataView(buffer),bytes=new Uint8Array(buffer),decoder=new TextDecoder('utf-8',{fatal:true});
 const files=new Map();let p=0;
 while(p+4<=bytes.length&&view.getUint32(p,true)===0x04034b50){
  if(p+30>bytes.length)throw Error('Invalid ZIP header');
  const flag=view.getUint16(p+6,true),method=view.getUint16(p+8,true);
  const size=view.getUint32(p+18,true),raw=view.getUint32(p+22,true);
  const n=view.getUint16(p+26,true),extra=view.getUint16(p+28,true);
  const start=p+30+n+extra,end=start+size;
  if((flag&~0x0800)!==0||method!==0||size!==raw||end>bytes.length)throw Error('Invalid stored ZIP entry');
  const name=decoder.decode(bytes.subarray(p+30,p+30+n));
  if(!/^(?:manifest\.json|clips\/L02-\d{3}\.mp3)$/.test(name)||files.has(name))throw Error('Invalid archive path');
  files.set(name,bytes.slice(start,end));p=end;
 }
 if(p+4>bytes.length||view.getUint32(p,true)!==0x02014b50)throw Error('ZIP directory missing');
 return files;
}
export async function verifyPreviewPack(buffer){
 if(!(buffer instanceof ArrayBuffer)||!supportedPacks.has(buffer.byteLength)||await sha256(buffer)!==supportedPacks.get(buffer.byteLength))throw Error('Архив не совпадает с проверенным пакетом урока №2.');
 const entries=readStoredEntries(buffer);
 if(entries.size!==93||!entries.has('manifest.json'))throw Error('Неполный комплект.');
 const m=JSON.parse(new TextDecoder().decode(entries.get('manifest.json')));
 if(m.lesson!==2||m.clips.length!==92)throw Error('Неверный манифест.');
 const map=new Map();
 for(let i=0;i<92;i++){
  const c=m.clips[i],id='L02-'+String(i+1).padStart(3,'0'),path='clips/'+id+'.mp3';
  const data=entries.get(path),key=normalizePreviewText(c.expected_text);
  if(c.id!==id||c.file!==path||!data||!key||map.has(key)||await sha256(data)!==c.sha256)throw Error('Запись не прошла проверку: '+id);
  map.set(key,{hanzi:c.expected_text,bytes:data,id});
 }
 return map;
}
export async function preparePreviewAudio(buffer){
 const map=await verifyPreviewPack(buffer),catalog=new Map();
 for(const [key,c] of map)catalog.set(key,Object.freeze({hanzi:c.hanzi,src:URL.createObjectURL(new Blob([c.bytes],{type:'audio/mpeg'})),voiceId:'panda-street-l02-unreviewed-preview',status:'pending_listening_review'}));
 return {lookup:text=>catalog.get(normalizePreviewText(text))??null,dispose:()=>{for(const clip of catalog.values())URL.revokeObjectURL(clip.src);catalog.clear()}};
}
export function audioPreviewRequested(search){return new URLSearchParams(search).get('audioPreview')==='1';}
export async function choosePreviewAudio(view){
 // Only the explicit preview URL can reach this path. No ordinary lesson UI changes.
 const title=document.createElement('h2');title.textContent='Урок 2 · тест озвучки';
 const notice=document.createElement('p');notice.textContent='92 новые записи. Голос и тоны ещё проверяются. Только тестовый режим.';
 const status=document.createElement('p');status.setAttribute('role','status');status.textContent='Проверяю наличие пакета…';
 const pick=document.createElement('input');pick.type='file';pick.accept='.zip,application/zip';pick.setAttribute('aria-label','Выбрать проверенный ZIP урока 2');
 const skip=document.createElement('button');skip.type='button';skip.textContent='Открыть без новых записей';
 view.replaceChildren(title,notice,status,pick,skip);
 return new Promise(resolve=>{
  let settled=false,busy=false;
  const finish=value=>{if(settled){value?.dispose();return;}settled=true;resolve(value)};
  const load=async buffer=>{if(settled||busy)return;busy=true;pick.disabled=true;status.textContent='Проверяю контрольные суммы…';
   try{finish(await preparePreviewAudio(buffer));}catch(e){if(!settled)status.textContent=e.message;}finally{busy=false;pick.disabled=false;}
  };
  skip.onclick=()=>finish(null);
  pick.onchange=async()=>{const f=pick.files?.[0];if(!f)return;if(!supportedPacks.has(f.size)){status.textContent='Выбери именно новый Panda_Street_HSK2_L02_audio_pack.zip.';return;}try{await load(await f.arrayBuffer());}catch(e){status.textContent=e.message;}};
  fetch(PACK_PATH,{cache:'no-cache'}).then(async response=>{if(settled||busy)return;if(!response.ok){status.textContent='Выбери ZIP с 92 записями на телефоне.';return;}await load(await response.arrayBuffer());}).catch(()=>{if(!settled&&!busy)status.textContent='Выбери ZIP с 92 записями на телефоне.';});
 });
}
