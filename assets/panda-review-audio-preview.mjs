import {rows,matchRecording} from './panda-review-audio-manifest.mjs';
const $=id=>document.getElementById(id);
const db=new Promise((ok,no)=>{const r=indexedDB.open('panda-go-manual-audio-pilot-v1',1);
 r.onupgradeneeded=()=>r.result.createObjectStore('entries',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
async function io(mode,fn){
 const d=await db;
 return new Promise((ok,no)=>{const t=d.transaction('entries',mode),r=fn(t.objectStore('entries'));t.oncomplete=()=>ok(r.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error);});
}
let mode=new URLSearchParams(location.search).get('step')==='review'?'review':'list',urls=[],renderVersion=0;
function el(tag,value,cls){const e=document.createElement(tag);if(value)e.textContent=value;if(cls)e.className=cls;return e}
function say(s){$('status').textContent=s;}
function task(fn){return async(...arg)=>{try{await fn(...arg);}catch{say('Не получилось сохранить данные в этом браузере.');}}}
function btn(label,fn){const b=el('button',label,'action');b.type='button';b.onclick=task(fn);return b;}
async function render(){
 const version=++renderVersion;
 const records=new Map((await io('readonly',s=>s.getAll())).map(x=>[x.id,x]));
 if(version!==renderVersion)return;
 for(const url of urls)URL.revokeObjectURL(url);urls=[];
 $('list').setAttribute('aria-current',String(mode==='list'));$('review').setAttribute('aria-current',String(mode==='review'));
 const root=$('cards');root.replaceChildren();
 for(const row of rows){
  const saved=records.get(row.id);
  if(mode==='review'&&!saved?.audio)continue;
  const c=el('article',null,'card');c.dataset.id=row.id;
  c.append(el('h2',row.word+' · '+row.py),el('p',row.zh,'han'),el('p',row.linePy,'muted'),el('p',row.ru));
  if(mode==='list'){
   c.append(el('code',row.id+'.mp3'));
   if(!saved){
    c.append(el('br'),btn('Подтвердить слово',async()=>{await io('readwrite',s=>s.put({id:row.id}));say('Слово подтверждено. Теперь можно добавить MP3.');await render();}));
   }else{
    const f=el('input',null,'file');f.type='file';f.accept='.mp3,audio/mpeg';f.setAttribute('aria-label','Добавить MP3 для '+row.word);
    f.onchange=task(async()=>{
     const file=f.files?.[0];if(!file)return;
     if(matchRecording(file.name)?.id!==row.id){say('Для этой карточки нужен '+row.id+'.mp3.');return;}
     if(!file.size||file.size>2*1024*1024){say('Выбери MP3 размером до 2 МБ.');return;}
     const ctx=new AudioContext();
     try{await ctx.decodeAudioData(await file.arrayBuffer());}
     catch{say('Запись не открывается как аудио.');return;}
     finally{await ctx.close().catch(()=>{});}
     await io('readwrite',s=>s.put({id:row.id,audio:new Blob([file],{type:'audio/mpeg'})}));
     say('Запись сохранена на этом устройстве.');await render();
    });c.append(f);
    if(saved.audio)c.append(el('p','MP3 привязан.'));
    c.append(btn('Убрать из личного списка',async()=>{await io('readwrite',s=>s.delete(row.id));say('Слово и его запись удалены.');await render();}));
   }
  }else{
   const a=el('audio');a.controls=true;a.preload='metadata';a.setAttribute('aria-label','Послушать: '+row.zh);
   a.src=URL.createObjectURL(saved.audio);urls.push(a.src);c.append(a);
  }
  root.append(c);
 }
 if(mode==='review'&&!root.children.length)root.append(el('p','Пока нет подтверждённых слов с MP3. Добавь запись в списке.'));
}
function step(next){
 mode=next;say('');const u=new URL(location.href);u.searchParams.set('step',next);history.replaceState(null,'',u);return render();
}
$('list').onclick=task(()=>step('list'));$('review').onclick=task(()=>step('review'));
void task(render)();
