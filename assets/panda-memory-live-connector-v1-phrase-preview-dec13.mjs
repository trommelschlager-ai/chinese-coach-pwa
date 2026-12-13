/* Panda Go · opt-in live dialogue -> local Panda Memory v1
 * Additive hook on the existing history dialog, with NO changes to Panda
 * brain, microphone, MP3 registry, lessons, artwork or existing chat controls.
 * Browser/device-local pilot until user-account binding + privacy review exist.
 */
import {
  createPandaMemoryStore,normalizePandaChinese,
  preparePandaMemoryCandidate,fetchApprovedPandaMp3
} from './panda-offline-memory-v1-phrase-preview-dec13.mjs';
import {isPandaPersonalPhraseChat,latestPandaPhraseDraft,saveConfirmedPandaPhrase} from './panda-chat-personal-phrases-v1-phrase-preview-dec13.mjs';
import {PANDA_MEMORY_SAMPLES_V1 as APPROVED} from './panda-memory-reviewed-samples-v1.mjs';

export const PANDA_LIVE_OWNER_KEY='panda-chat-phrases-preview-owner-v1';
const MAX_CANDIDATE_CHARS=500;
const BAD_REPLY=/我没听懂|你可以用简单一点|换一种说法|请再说一遍|我不明白|听不清楚/;
const fromBase=()=>location.hostname==='panda.localhost'?
  'https://trommelschlager-ai.github.io/chinese-coach-pwa/':
  new URL('./',document.baseURI).href;

export function eligibleLivePandaPair(history){
  if(!Array.isArray(history)||history.length<2)return null;
  const tail=history[history.length-1],prev=history[history.length-2];
  // A question only, a correction example or an unknown ASR transcript
  // is not a verified learner->Panda exchange.
  if(tail?.who!=='panda'||prev?.who!=='you')return null;
  if(prev.confidence!=null&&prev.confidence<.65)return null;
  if(['unknown','extended-phrase'].includes(prev.analysis?.kind)||prev.analysis?.uncertain)return null;
  const trigger=typeof prev.hanzi==='string'?prev.hanzi.trim():'';
  const answer=typeof tail.hanzi==='string'?tail.hanzi.trim():'';
  const pinyin=typeof tail.pinyin==='string'?tail.pinyin.trim():'';
  const ru=typeof tail.ru==='string'?tail.ru.trim():'';
  if(!trigger||!answer||!pinyin||!ru||[trigger,answer,pinyin,ru].some(s=>[...s].length>MAX_CANDIDATE_CHARS))return null;
  if(!/\p{Script=Han}/u.test(trigger)||!/\p{Script=Han}/u.test(answer)||BAD_REPLY.test(answer))return null;
  if(/пока не подтвержд|возможный смысл|не поняла|не понимаю/i.test(ru))return null;
  const reviewed=APPROVED.find(x=>normalizePandaChinese(x.trigger)===normalizePandaChinese(trigger)&&
    normalizePandaChinese(x.answer)===normalizePandaChinese(answer))||null;
  return {trigger,answer,pinyin,ru,topic:reviewed?.topic||'conversation',level:'HSK2',reviewed};
}

// Submitted learner text only; never infer a translation or a tone from it.
export function eligibleUnknownPandaPhrase(history){
 const entry=history?.at(-1);
 if(entry?.who!=='you'||entry.analysis?.known!==false||entry.analysis?.uncertain===true)return null;
 if(entry.confidence!=null&&(!Number.isFinite(entry.confidence)||entry.confidence<.85))return null;
 const text=typeof entry.hanzi==='string'?entry.hanzi.trim():'';
 if(!/^[\p{Script=Han}\p{P}\s]+$/u.test(text)||Array.from(text).length>160||Array.from(normalizePandaChinese(text)).length<2)return null;
 return text;
}

function ownerId(storage){
  let id;
  try{id=storage.getItem(PANDA_LIVE_OWNER_KEY)}catch{}
  if(typeof id==='string'&&/^device-[a-zA-Z0-9_-]{12,90}$/.test(id))return id;
  if(!globalThis.crypto?.randomUUID)throw Error('Secure local device identity unavailable');
  id='device-'+crypto.randomUUID();
  storage.setItem(PANDA_LIVE_OWNER_KEY,id);
  return id;
}

export async function saveLivePandaPair(pair,{store,owner,baseUrl,consent,fetcher}){
  if(consent!==true)throw new Error('MEMORY_CONSENT_REQUIRED');
  if(!pair)throw new Error('Нет подходящей пары реплик для сохранения');
  const topic=pair.reviewed?.topic||'conversation';
  const draft={
    ownerId:owner,topic,level:'HSK2',trigger:pair.trigger,
    answer:pair.answer,pinyin:pair.pinyin,ru:pair.ru,consent:true
  };
  const candidate=preparePandaMemoryCandidate(draft);
  const already=await store.recall({ownerId:owner,topic,trigger:pair.trigger});
  if(already)return {status:'already-installed',offlineReady:true};
  await store.stage(draft);
  // Only content reviewed in the OWNER'S hardcoded course catalog can use
  // the approved MP3. Any other text is stored as pending, never as "correct".
  const reviewed=pair.reviewed;
  if(!reviewed)return {status:'pending-review',offlineReady:false};
  if(normalizePandaChinese(reviewed.answer)!==normalizePandaChinese(pair.answer))
    throw Error('Reviewed response mismatch');
  if(normalizePandaChinese(reviewed.pinyin)!==normalizePandaChinese(pair.pinyin)||
     reviewed.ru.trim()!==pair.ru.trim())return {status:'pending-review',offlineReady:false};
  if(reviewed.voiceId!=='voice-093')throw Error('Unapproved voice');
  const audioBlob=await fetchApprovedPandaMp3(reviewed.src,{baseUrl,fetcher});
  await store.approve({candidate,reviewRef:reviewed.reviewRef,source:'approved-course-audio',
    audioBlob,voiceId:'voice-093'});
  return {status:'offline-ready',offlineReady:true,bytes:audioBlob.size};
}

// Resolve only exact matches against the source-controlled reviewed catalog.
// Never turn a learner's own unverified text or a generated reply into approval.
// Read only exact editor-approved pairs; conflicting or pending cards cannot
// answer a conversation. No fuzzy matching, raw-text reuse or network requests.
export async function recallReviewedPandaReply(input,{store,owner,consent=false}={}){
 if(consent!==true||typeof input!=='string'||!input.trim())return null;
 const matches=APPROVED.filter(x=>normalizePandaChinese(x.trigger)===normalizePandaChinese(input));
 if(matches.length!==1)return null;
 const ref=matches[0];
 const ready=await store.recall({ownerId:owner,topic:ref.topic,trigger:ref.trigger});
 if(!ready||ready.answer!==ref.answer||ready.pinyin!==ref.pinyin||ready.ru!==ref.ru||
    ready.voiceId!==ref.voiceId||!(ready.audioBlob instanceof Blob)||!ready.audioBlob.size)return null;
 return {hanzi:ref.answer,pinyin:ref.pinyin,ru:ref.ru,audioBlob:ready.audioBlob,voiceId:ref.voiceId};
}

export async function resolveUnknownPandaQueue({store,owner,baseUrl,consent,fetcher,isActive=()=>true}={}){
 if(consent!==true)throw new Error('MEMORY_CONSENT_REQUIRED');
 const cards=(await store.list(owner)).filter(c=>c.status==='pending-phrase-review'&&c.topic==='unknown-phrase');
 const result={checked:cards.length,resolved:0,pending:0,failed:0};
 for(const card of cards){
  if(!isActive()){result.pending++;continue;}
  const matches=APPROVED.filter(x=>normalizePandaChinese(x.trigger)===normalizePandaChinese(card.trigger));
  if(matches.length!==1){result.pending++;continue;}
  const reviewed=matches[0];
  try{
   const saved=await saveLivePandaPair({...reviewed,reviewed},{store,owner,baseUrl,consent,fetcher});
   if(!saved.offlineReady){result.pending++;continue;}
   const ready=await store.recall({ownerId:owner,topic:reviewed.topic,trigger:reviewed.trigger});
   if(!ready||ready.answer!==reviewed.answer||ready.pinyin!==reviewed.pinyin||ready.ru!==reviewed.ru||
      ready.voiceId!==reviewed.voiceId){result.pending++;continue;}
   await store.delete({ownerId:owner,topic:'unknown-phrase',trigger:card.trigger});
   result.resolved++;
  }catch{result.failed++;}
 }
 return result;
}

export function mountPandaLiveMemory({
 bridge=globalThis.PandaApprovedBridge337,historyRoot=document.getElementById('history'),
 historyDialog=document.getElementById('history-dialog'),storage=localStorage,
 store=createPandaMemoryStore(),baseUrl=fromBase()
}={}){
 if(!bridge?.snapshot||!historyRoot||!historyDialog)return null;
 if(document.getElementById('panda-memory-live-controls'))return null;
 const owner=ownerId(storage);
 const standalone=isPandaPersonalPhraseChat(location);
 const controls=document.createElement('section');
 controls.id='panda-memory-live-controls';
 controls.setAttribute('aria-label','Личная офлайн-память Панды');
 controls.innerHTML=`
 <h3>🧠 Память Панды</h3>
 <p>Сохраняем полезные фразы из текущего диалога. Только на этом устройстве, не для всех учеников.</p>
 <label class="pml-consent"><input type="checkbox" id="pml-consent"> Разрешаю сохранять мои сообщения и ответы Панды на этом устройстве.</label>
 <label class="pml-consent"><input type="checkbox" id="pml-auto" disabled> Автоматически сохранять новые фразы и использовать проверенные ответы из памяти в свободном разговоре этой вкладки.</label>
 <div class="pml-actions"><button type="button" id="pml-save">💾 Сохранить последнюю пару</button><button type="button" id="pml-check">🔎 Проверить память</button><button type="button" id="pml-review">Сверить новые фразы с каталогом</button></div>
 <p id="pml-status" role="status" aria-live="polite">Сначала отметь согласие, затем говори с Пандой.</p>
 <p id="pml-count">Сохранённые фразы: проверяю…</p>
 <div id="pml-saved" role="list" aria-label="Последние сохранённые китайские фразы"></div>
 <div class="pml-actions"><button type="button" id="pml-clear">Удалить личную память этого браузера</button></div>
 <p class="pml-warning">✅ Проверенные фразы с точным MP3 Xiaoxiao работают офлайн. Новые ответы сохраняются с пометкой «Ждёт проверки» и пока не используются как правильные. Это память браузера, не привязанная к аккаунту; на общем телефоне её могут видеть другие пользователи этого браузера.</p>
 `;
 historyDialog.append(controls);
 const personal=document.createElement('section');
 personal.id='pml-personal';
 personal.hidden=true;
 personal.innerHTML=`
  <h4>Проверь, что Панда услышала</h4>
  <label for="pml-phrase-text">Китайская фраза</label>
  <textarea id="pml-phrase-text" maxlength="160" lang="zh-CN" rows="2"></textarea>
  <p>Сохраняется только текст на этом устройстве. В курс он не добавляется.</p>
  <div class="pml-actions"><button id="pml-personal-save" type="button">В мой словарь</button>
  <button id="pml-personal-retry" type="button">Поправить и отправить</button></div>
 `;
 if(standalone)controls.insertBefore(personal,controls.querySelector('.pml-consent'));
 const chip=document.createElement('button');
 chip.id='pml-phrase-chip';chip.type='button';chip.hidden=true;
 chip.textContent='Уточнить фразу';
 let personalTurn=null, personalBusy=false;
 
 const css=document.createElement('style');
 css.id='panda-memory-live-controls-css';
 css.textContent=`
 #panda-memory-live-controls{padding:12px 11px;margin:10px 0;background:#f8f3ff;border:1px solid #dfd0f0;border-radius:15px;color:#3e2f59;font:13px/1.4 system-ui,sans-serif}
 #panda-memory-live-controls h3{margin:0 0 5px;font-size:16px}
 #panda-memory-live-controls p{margin:5px 0}
 #panda-memory-live-controls .pml-consent{display:flex;align-items:flex-start;gap:9px;margin:9px 0;font-weight:600}
 #panda-memory-live-controls input{accent-color:#7755b8;width:18px;height:18px;flex:0 0 18px;margin:2px 0 0}
 #panda-memory-live-controls .pml-actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
 #panda-memory-live-controls button{min-height:42px;border-radius:10px;padding:9px 12px;background:#7452b5;color:#fff;font-weight:700;border:0;flex:1 1 120px}
 #panda-memory-live-controls button:disabled{opacity:.52}
 #panda-memory-live-controls .pml-warning{font-size:11px;color:#736482}
 #pml-status{min-height:20px;font-weight:700}
 #pml-count{font-size:12px;color:#6f5c8b}
 #pml-saved{display:grid;gap:4px;max-height:110px;overflow:auto}
 #pml-saved [role="listitem"]{border-radius:7px;background:#fff;padding:5px 8px;font-size:12px;display:flex;align-items:center;justify-content:space-between;gap:8px}
 #pml-saved .pml-play{min-height:32px;padding:5px 7px;flex:0 0 auto;font-size:11px;background:#e8dbfc;color:#5d398a}
 #pml-personal[hidden],#pml-phrase-chip[hidden]{display:none!important}
 #pml-personal{border-radius:12px;padding:9px;background:#fff;color:#3e2f59}
 #pml-personal h4{margin:0 0 4px;font-size:16px}
 #pml-personal textarea{display:block;margin-top:6px;width:100%;min-height:54px;box-sizing:border-box;font:inherit;font-size:18px;resize:vertical}
 #pg346 #pml-phrase-chip{position:absolute;z-index:21;right:4%;top:calc(var(--garden-dock,86%) - 69px);min-height:44px;padding:5px 12px;background:#fff3fa;color:#671a4b;border:1px solid #c96ba0;border-radius:999px;font:700 14px system-ui,sans-serif}
 :root[data-keyboard=true] #pg346 #pml-phrase-chip{display:none!important}
 #panda-memory-live-controls .pml-delete{flex:0 0 auto;min-height:36px;padding:6px 8px;color:#5d398a;background:#f2e8fa}
 #pml-clear{background:#f2e8fa!important;color:#6f4b82!important}
 `;
 document.head.append(css);
 const $=id=>controls.querySelector('#'+id),consent=$('pml-consent'),auto=$('pml-auto');
 const note=text=>{$('pml-status').textContent=text};
 if(standalone){
  chip.addEventListener('click',()=>{
   if(!historyDialog.open)historyDialog.showModal();
   personal.scrollIntoView?.({block:'nearest'});
  });
  const field=$('pml-phrase-text'),saveButton=$('pml-personal-save'),retry=$('pml-personal-retry');
  saveButton.addEventListener('click',async()=>{
   if(!personalTurn||personalBusy)return;
   personalBusy=true;saveButton.disabled=true;retry.disabled=true;
   try{
    const result=await saveConfirmedPandaPhrase(field.value,{store,owner,confirmed:true});
    await counts();
    note(result.status==='already-staged'?'Фраза уже в личном словаре.':'Сохранено в личном словаре. Фраза ещё не проверена преподавателем.');
   }catch(e){note(e.message||'Не удалось сохранить фразу.');}
   finally{personalBusy=false;saveButton.disabled=false;retry.disabled=false;}
  });
  retry.addEventListener('click',()=>{
   if(!personalTurn||personalBusy)return;
   const text=field.value.trim();
   if(!text||text===personalTurn.hanzi){note('Сначала поправь текст, затем отправь.');return;}
   historyDialog.close();bridge.send(text);
  });
 }
 function updatePersonal(){
  if(!standalone)return;
  const history=bridge.snapshot().history;
  const turn=latestPandaPhraseDraft(history);
  if(turn?.hanzi!==personalTurn?.hanzi||turn?.analysis?.kind!==personalTurn?.analysis?.kind)
   $('pml-phrase-text').value=turn?.hanzi??'';
  personalTurn=turn;personal.hidden=!turn;chip.hidden=!turn||history.at(-1)?.analysis?.kind==='short-retry';
  if(turn){
   chip.textContent=turn.analysis?.kind==='extended-phrase'?'В мой словарь':'Уточнить фразу';
   const stage=document.querySelector('#pg346[data-garden]');
   if(stage&&chip.parentNode!==stage)stage.append(chip);
  }
 }
 
 let lastSeen='',writing=false,savedPlayer=null,savedObjectURL=null;
 let unknownQueue=Promise.resolve(),unknownBusy=0,consentEpoch=0,lastUnknownSeen=null,reviewing=false;
 const queuedUnknown=new Set();
 let recallCache=new Map(),cacheRevision=0;
 // Only opted-in free chat can read already approved exact local replies.
 const clearRecallCache=()=>{cacheRevision++;recallCache.clear();};
 globalThis.PandaReviewedMemoryReply=input=>consent.checked&&auto.checked?recallCache.get(normalizePandaChinese(input))||null:null;
 async function refreshRecallCache(){
  const revision=++cacheRevision;recallCache.clear();
  if(!consent.checked||!auto.checked)return;
  const next=new Map();
  for(const ref of APPROVED){
   const ready=await recallReviewedPandaReply(ref.trigger,{store,owner,consent:true});
   if(ready)next.set(normalizePandaChinese(ref.trigger),ready);
  }
  if(revision===cacheRevision&&consent.checked&&auto.checked)recallCache=next;
 }
 function stopSavedPlayer(){
  if(savedPlayer){savedPlayer.onended=null;savedPlayer.onerror=null;savedPlayer.pause();savedPlayer.removeAttribute('src');savedPlayer.load();savedPlayer=null}
  if(savedObjectURL){URL.revokeObjectURL(savedObjectURL);savedObjectURL=null}
 }
 async function playSaved(card){
  stopSavedPlayer();
  try{
   const ready=await store.recall({ownerId:owner,topic:card.topic,trigger:card.trigger});
   if(!ready)return note('Запись ещё не проверена или аудио не сохранено.');
   savedObjectURL=URL.createObjectURL(ready.audioBlob);
   savedPlayer=new Audio(savedObjectURL);
   savedPlayer.onended=stopSavedPlayer;
   savedPlayer.onerror=()=>note('Не удалось открыть сохранённый MP3 Xiaoxiao.');
   await savedPlayer.play();
   note('🔊 Воспроизводится сохранённый MP3 Xiaoxiao с телефона.');
  }catch(e){stopSavedPlayer();note('Не удалось воспроизвести запись: '+e.message)}
 }
 const latest=()=>eligibleLivePandaPair(bridge.snapshot().history);
 const latestUnknown=()=>{const entry=[...bridge.snapshot().history].reverse().find(e=>e.who==='you');return eligibleUnknownPandaPhrase(entry?[entry]:[]);};
 const signature=pair=>pair?.trigger+'|'+pair?.answer+'|'+pair?.pinyin;
 async function counts(){
  try{
   const cards=await store.list(owner);
   const ready=cards.filter(c=>c.status==='offline-ready').length;
   const personalCount=cards.filter(c=>c.status==='personal-phrase').length;
   $('pml-count').textContent='На устройстве: '+cards.length+' · личный словарь: '+personalCount+' · с MP3: '+ready+' · ждут проверки: '+(cards.length-ready-personalCount);
   const list=$('pml-saved');list.replaceChildren();
   const recent=cards.slice(-6).reverse();
   const visible=standalone?[...cards.filter(c=>c.status==='personal-phrase').reverse(),...recent.filter(c=>c.status!=='personal-phrase')]:recent;
   for(const card of visible){
    const row=document.createElement('div');row.setAttribute('role','listitem');
    const text=document.createElement('span');
    text.textContent=card.trigger+' — '+(card.hasAudio?'MP3 готов':card.status==='personal-phrase'?'В личном словаре · не проверена':card.status==='pending-phrase-review'?'📝 Новая фраза · не проверена':'📝 Ждёт проверки');
    row.append(text);
    if(card.hasAudio){
     const play=document.createElement('button');play.type='button';play.className='pml-play';
     play.textContent='🔊 Офлайн';play.setAttribute('aria-label','Слушать '+card.trigger+' голосом Xiaoxiao');
     play.addEventListener('click',()=>playSaved(card));
     row.append(play);
    }
    if(card.status==='personal-phrase'&&standalone){
     const remove=document.createElement('button');remove.type='button';remove.className='pml-delete';remove.textContent='Удалить';
     remove.setAttribute('aria-label','Удалить '+card.trigger);
     remove.addEventListener('click',async()=>{
      remove.disabled=true;
      try{await store.delete({ownerId:owner,topic:'personal-phrase',trigger:card.trigger});await counts();note('Фраза удалена.');}
      catch{remove.disabled=false;note('Не удалось удалить фразу.');}
     });
     row.append(remove);
    }
    list.append(row);
   }
   await refreshRecallCache();
  }catch(e){clearRecallCache();$('pml-count').textContent='Локальная память недоступна: '+e.message}
 }
 async function save(pair,manual=false){
  if(!consent.checked){if(manual)note('Сначала подтверди согласие на сохранение.');return}
  if(!pair){if(manual)note('Нужна последняя пара «Ты → Панда» с проверенным пиньинем и переводом.');return}
  if(writing)return;
  writing=true;$('pml-save').disabled=true;
  try{
   const result=await saveLivePandaPair(pair,{store,owner,baseUrl,consent:true});
   note(result.offlineReady?'✅ Фраза и MP3 Xiaoxiao сохранены для офлайна.':
     '📝 Фраза сохранена локально, но ждёт проверки и записи Xiaoxiao.');
   await counts();
  }catch(e){
   note('Не удалось завершить сохранение: '+e.message);
  }finally{writing=false;$('pml-save').disabled=false}
 }
 consent.addEventListener('change',()=>{
  consentEpoch++;clearRecallCache();lastUnknownSeen=latestUnknown();auto.disabled=!consent.checked;
  if(!consent.checked){auto.checked=false;note('Сохранение новых фраз отключено. Ранее сохранённые записи остаются локально.')}
  else note('Согласие включено только в этой вкладке. Можно сохранить последнюю пару.');
  lastSeen=signature(latest());
 });
 auto.addEventListener('change',()=>{
  consentEpoch++;clearRecallCache();lastUnknownSeen=latestUnknown();lastSeen=signature(latest());note(auto.checked?'Новые подходящие пары будут сохраняться на устройстве.':'Автосохранение выключено.');
  if(auto.checked&&consent.checked)void reviewQueue(false);
 });
 $('pml-save').addEventListener('click',()=>save(latest(),true));
 $('pml-clear').addEventListener('click',async()=>{
  if(writing||unknownBusy||reviewing){note('Сначала дождись завершения текущего сохранения.');return;}
  if(!window.confirm('Удалить ВСЕ сохранённые фразы личной памяти этого браузера? Общая библиотека Panda Go останется.'))return;
  try{clearRecallCache();stopSavedPlayer();await store.clearOwner(owner);queuedUnknown.clear();note('Личная память этого браузера очищена. Общая память не изменена.');await counts()}
  catch(e){note('Не удалось очистить память: '+e.message)}
 });
 async function reviewQueue(manual=true){
  if(!consent.checked){note('Сначала подтверди согласие на сохранение.');return;}
  if(writing||unknownBusy||reviewing)return;
  reviewing=true;$('pml-review').disabled=true;
  try{
   const epoch=consentEpoch;
   const result=await resolveUnknownPandaQueue({store,owner,baseUrl,consent:true,isActive:()=>consent.checked&&epoch===consentEpoch});
   await counts();
   if(manual||result.checked)note('Сверено: '+result.checked+' · готово: '+result.resolved+' · ждут проверки: '+result.pending+' · ошибки загрузки: '+result.failed);
  }catch(e){note('Не удалось сверить новые фразы: '+e.message);}
  finally{reviewing=false;$('pml-review').disabled=false;}
 }
 $('pml-review').addEventListener('click',()=>reviewQueue(true));
 $('pml-check').addEventListener('click',async()=>{
  const pair=latest();
  if(!pair){note('Нет подходящей последней пары реплик.');return}
  try{
   const card=await store.recall({ownerId:owner,topic:pair.reviewed?.topic||'conversation',trigger:pair.trigger});
   note(card?'✅ Сохранён ответ «'+card.answer+'» и MP3 Xiaoxiao.':'Ещё нет готового офлайн-ответа. Непроверенную фразу нельзя озвучить как утверждённую.');
  }catch(e){note('Ошибка памяти: '+e.message)}
 });
 const observer=new MutationObserver(()=>{
  updatePersonal();
  if(!auto.checked||!consent.checked)return;
  // The bridge exposes the last three actual turns. A learner message may
  // be immediately followed by a fallback; do not depend on a valid Panda reply.
  const unknown=latestUnknown(),freshUnknown=unknown!==lastUnknownSeen;
  lastUnknownSeen=unknown;
  const unknownKey=unknown&&normalizePandaChinese(unknown);
  if(!standalone&&freshUnknown&&unknownKey&&!queuedUnknown.has(unknownKey)){
   queuedUnknown.add(unknownKey);unknownBusy++;const epoch=consentEpoch;
   unknownQueue=unknownQueue.then(async()=>{
    if(epoch!==consentEpoch||!consent.checked||!auto.checked){queuedUnknown.delete(unknownKey);return;}
    await store.stageUnknown({ownerId:owner,trigger:unknown,consent:true});
    note('📝 Незнакомая фраза сохранена на устройстве для проверки.');await counts();
   }).catch(e=>{queuedUnknown.delete(unknownKey);note('Не удалось сохранить новую фразу: '+e.message);})
    .finally(()=>{unknownBusy--});
  }
  const pair=latest(),key=signature(pair);
  if(!pair||key===lastSeen)return;
  lastSeen=key;save(pair,false);
 });
 observer.observe(historyRoot,{childList:true});
 window.addEventListener('pagehide',()=>{observer.disconnect();clearRecallCache();delete globalThis.PandaReviewedMemoryReply;stopSavedPlayer()},{once:true});
 updatePersonal();counts();
 return {controls,counts,latest};
}

if(typeof window!=='undefined'){
 let attempts=0;
 const attach=()=>{
  if(document.getElementById('panda-memory-live-controls'))return;
  if(mountPandaLiveMemory())return;
  if(++attempts<150)setTimeout(attach,100);
 };
 attach();
}

