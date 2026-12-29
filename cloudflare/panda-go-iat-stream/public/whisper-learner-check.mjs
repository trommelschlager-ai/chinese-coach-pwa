import {recordCloudPcm} from './speech-v5-capture.mjs';
import {encodeWav} from './speech-v6-client.mjs';
const $=id=>document.getElementById(id);
const prompts=[['我刷牙。','Я чищу зубы.'],['我早上七点起床，然后刷牙，喝咖啡。','Утром я встаю в семь, затем чищу зубы и пью кофе.']];
let key='',remaining=0,index=0,current=null,controller=null,busy=false,rows=[],nonce=0;
const errors={UNAUTHORIZED:'Код владельца не принят.',LIMIT:'Лимит проверки исчерпан.',AUDIO_TOO_SHORT_OR_QUIET:'Слишком короткая или тихая запись. Можно попробовать ещё раз, запрос не потрачен.',AI_RESPONSE:'Whisper вернул пустой результат.',AI_UNAVAILABLE:'Whisper не ответил. Не повторяем запрос автоматически.',ORIGIN:'Открой страницу напрямую в Chrome.',NOT_CONFIGURED:'Модель недоступна.',CONSENT_OR_FORMAT:'Не получено согласие или формат не поддерживается.'};
function screen(name){for(const id of ['setup','test','result'])$(id).hidden=id!==name}
function render(){
 $('counter').textContent=(index+1)+' / 2 · доступно '+remaining;
 $('prompt').textContent=prompts[index][0];$('translation').textContent=prompts[index][1];
 $('state').textContent='Нажми запись, говори после надписи «Говори». Затем закончи фразу.';$('heard').textContent='';$('time').textContent='';
 $('record').hidden=false;$('record').disabled=remaining<1;$('finish').hidden=true;$('cancel').hidden=true;$('next').hidden=true;$('report').hidden=rows.length===0;
}
async function status(k){
 const r=await fetch('/api/whisper-benchmark-status',{headers:{Authorization:'Bearer '+k},cache:'no-store',signal:AbortSignal.timeout(10000)});
 const d=await r.json();if(!r.ok)throw Error(d.error||'NOT_CONFIGURED');return d.remaining;
}
$('connect').onsubmit=async e=>{e.preventDefault();const candidate=$('code').value.trim();if(!candidate||!$('consent').checked)return;$('connectBtn').disabled=true;$('setupStatus').textContent='Проверка доступа…';
 try{remaining=await status(candidate);if(!Number.isInteger(remaining)||remaining<1)throw Error('LIMIT');key=candidate;$('code').value='';render();screen('test')}
 catch(e){$('setupStatus').textContent=errors[e.message]||'Не удалось открыть проверку.'}finally{$('connectBtn').disabled=false}};
async function record(){
 if(busy||!key||remaining<1)return;busy=true;const serial=++nonce;
 $('record').disabled=true;$('state').textContent='Подключаю микрофон…';$('cancel').hidden=false;$('heard').textContent='';$('time').textContent='';
 const capture=recordCloudPcm({autoStop:false});current=capture;
 try{
  if(!await capture.ready)throw Error('MIC');if(serial!==nonce)return;
  $('record').hidden=true;$('finish').hidden=false;$('state').textContent='Говори. До 16 секунд.';
  const pcm=await capture.result;if(serial!==nonce)return;current=null;
  $('finish').hidden=true;$('cancel').hidden=true;
  if(!pcm?.samples?.length)throw Error('AUDIO_TOO_SHORT_OR_QUIET');
  const wav=encodeWav(pcm.samples);controller=new AbortController();const t=setTimeout(()=>controller?.abort(),25000);
  let response,data,elapsed;
  const started=performance.now();$('state').textContent='Whisper распознаёт…';
  try{response=await fetch('/api/whisper-benchmark',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/octet-stream','X-Panda-Consent':'yes'},body:wav.slice(44),signal:controller.signal});data=await response.json();elapsed=Math.round(performance.now()-started);}
  finally{clearTimeout(t);controller=null}
  if(serial!==nonce)return;
  if(Number.isInteger(data.remaining))remaining=data.remaining;
  if(!response.ok){if(data.error==='AUDIO_TOO_SHORT_OR_QUIET')throw Error(data.error);rows.push({prompt:prompts[index][0],text:'',error:errors[data.error]||data.error||'Ошибка',seconds:pcm.duration,elapsed});$('state').textContent=rows.at(-1).error}
  else{rows.push({prompt:prompts[index][0],text:String(data.text||''),seconds:pcm.duration,elapsed});$('heard').textContent=data.text;$('state').textContent='Распознано';$('time').textContent=(elapsed/1000).toFixed(2)+' с после записи · '+pcm.duration.toFixed(2)+' с речи'}
  $('report').hidden=false;$('next').hidden=!(index===0&&remaining>0);$('next').textContent='Следующая фраза';$('record').hidden=true;
 }catch(e){if(serial!==nonce)return;
  $('state').textContent=errors[e.message]||(e.message==='MIC'?'Нет доступа к микрофону. Разреши микрофон в Chrome.':'Не удалось получить ответ. Повторять автоматически не будем.');
  if(e.message==='AUDIO_TOO_SHORT_OR_QUIET'||e.message==='MIC'){$('record').hidden=false;$('record').disabled=false}
  else{$('record').hidden=true;$('report').hidden=false;rows.push({prompt:prompts[index][0],text:'',error:$('state').textContent})}
 }finally{capture.cancel();if(serial===nonce){busy=false;current=null;$('finish').hidden=true;$('cancel').hidden=true}}
}
$('record').onclick=record;$('finish').onclick=()=>{if(current){$('finish').disabled=true;current.stop();$('finish').disabled=false}};
$('cancel').onclick=()=>{nonce++;current?.cancel();current=null;controller?.abort();busy=false;render()};
$('next').onclick=()=>{if(!busy&&index===0&&remaining>0){index=1;render()}};
$('report').onclick=()=>{const result=rows.map(r=>r.prompt+' → '+(r.text||r.error||'Нет ответа')+(Number.isFinite(r.seconds)?' · запись '+r.seconds.toFixed(2)+' с':'')+(Number.isFinite(r.elapsed)?' · после записи '+(r.elapsed/1000).toFixed(2)+' с':'')).join('\n');const report='Panda Whisper Large V3 Turbo\n'+result;$('summary').textContent=result;$('reportText').value=report;screen('result')};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('reportText').value);$('copy').textContent='Скопировано'}catch{$('reportText').hidden=false;$('reportText').select()}};
window.addEventListener('pagehide',()=>{nonce++;current?.cancel();controller?.abort();key=''});
