import {recordCloudPcm} from './speech-v5-capture.mjs';
import {encodeWav} from './speech-v6-client.mjs';
import {compareWhisper} from './whisper-context-compare-core.mjs';
const $=id=>document.getElementById(id),base='/api/whisper-context-benchmark';
let key='',current=null,busy=false,nonce=0;
const errors={UNAUTHORIZED:'Код владельца не принят.',LIMIT:'Лимит проверки исчерпан.',AUDIO_TOO_SHORT_OR_QUIET:'Запись слишком короткая или тихая. Запрос не израсходован.',AI_RESPONSE:'Модель не вернула текст.',AI_UNAVAILABLE:'Модель не ответила.',NOT_CONFIGURED:'Модель недоступна.'};
async function jsonFetch(url,opts){
 const r=await fetch(url,{...opts,cache:'no-store',signal:AbortSignal.timeout(25000)});let j={};
 try{j=await r.json()}catch{}
 return {r,j};
}
$('connect').onsubmit=async e=>{e.preventDefault();if(!$('consent').checked)return;$('connectBtn').disabled=true;const candidate=$('code').value.trim();$('state').textContent='Проверка доступа…';
 try{const {r,j}=await jsonFetch(base+'-status',{headers:{Authorization:'Bearer '+candidate}});
 if(!r.ok||j.remaining!==2)throw Error(j.error||'LIMIT');key=candidate;$('code').value='';$('setup').hidden=true;$('test').hidden=false;$('state').textContent='Нажми запись и дождись «Говори».';
 }catch(e){$('state').textContent=errors[e.message]||'Не удалось открыть проверку.'}finally{$('connectBtn').disabled=false}
};
$('record').onclick=async()=>{
 if(busy||!key)return;busy=true;const seq=++nonce;$('record').disabled=true;$('cancel').hidden=false;$('state').textContent='Подключаю микрофон…';
 const capture=recordCloudPcm({autoStop:false});current=capture;
 try{
  if(!await capture.ready)throw Error('MIC');if(seq!==nonce)return;
  $('record').hidden=true;$('finish').hidden=false;$('state').textContent='Говори. Когда договоришь, нажми «Закончить».';
  const pcm=await capture.result;if(seq!==nonce)return;current=null;$('finish').hidden=true;$('cancel').hidden=true;
  if(!pcm?.samples?.length)throw Error('AUDIO_TOO_SHORT_OR_QUIET');
  const clip=encodeWav(pcm.samples).slice(44);
  const rows=await compareWhisper(clip,async(mode,bytes)=>{
    $('state').textContent=mode==='plain'?'1/2 · обычный Whisper…':'2/2 · Whisper с контекстом…';
    const start=performance.now();try{const {r,j}=await jsonFetch(base+'?mode='+mode,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/octet-stream','X-Panda-Consent':'yes'},body:bytes});
      const elapsed=Math.round(performance.now()-start);
      return r.ok?{text:String(j.text||''),elapsed}:{error:errors[j.error]||j.error||'Ошибка',elapsed,code:j.error};
    }catch{return {error:'Не удалось получить ответ. Автоматического повтора нет.'}}
  });
  if(seq!==nonce)return;
  const report=['Panda Whisper · одна запись, два режима','Запись '+pcm.duration.toFixed(2)+' с',...rows.map(row=>(row.mode==='plain'?'Без контекста':'С контекстом')+' → '+(row.text||row.error)+(row.elapsed?' · '+(row.elapsed/1000).toFixed(2)+' с':''))].join('\n');
  $('report').textContent=report;$('copy').hidden=false;$('state').textContent='Сравнение завершено.';
  if(rows[0]?.code==='AUDIO_TOO_SHORT_OR_QUIET'){$('record').hidden=false;$('record').disabled=false}
 }catch(e){$('state').textContent=e.message==='MIC'?'Нет доступа к микрофону.':errors[e.message]||'Ошибка записи.';$('record').hidden=false;$('record').disabled=false;}
 finally{capture.cancel();if(seq===nonce){busy=false;current=null;$('finish').hidden=true;$('cancel').hidden=true}}
};
$('finish').onclick=()=>current?.stop();
$('cancel').onclick=()=>{nonce++;current?.cancel();current=null;busy=false;$('record').hidden=false;$('record').disabled=false;$('finish').hidden=true;$('cancel').hidden=true;$('state').textContent='Запись отменена.'};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('report').textContent);$('copy').textContent='Скопировано'}catch{$('copy').textContent='Выдели текст отчёта и скопируй'}};
window.addEventListener('pagehide',()=>{nonce++;current?.cancel();key=''});
