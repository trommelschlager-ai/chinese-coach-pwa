import {recordCloudPcm} from './speech-v5-capture.mjs';
import {encodeWav} from './speech-v6-client.mjs';
const $=x=>document.getElementById(x),endpoint='/api/integrated-call';
let key='',remaining=0,question='',history=[],voice=null,phase='locked',capture=null,seq=0,controller=null,rows=[],ttsAvailable=false;
const audio=new Audio();audio.preload='auto';
const err={UNAUTHORIZED:'Код не принят.',LIMIT:'Лимит звонка исчерпан.',AUDIO_TOO_SHORT_OR_QUIET:'Запись слишком тихая, запрос не потрачен.',ASR_EMPTY:'Речь не распознана.',ASR_UNAVAILABLE:'Распознавание сейчас недоступно.'};
const status=t=>$('status').textContent=t;
function state(p){phase=p;$('speak').disabled=['speaking','processing','connecting','ended'].includes(p)||(p==='ready'&&remaining===0);$('speak').textContent=p==='intro'?'Начать разговор':p==='recording'?'Отправить':p==='processing'?'Панда думает…':'Говорить';$('speak').classList.toggle('red',p==='recording');$('replay').disabled=!voice||p!=='ready';$('counter').textContent='Осталось голосовых ответов: '+remaining}
function display(text,v){question=text;voice=v||null;$('hanzi').textContent=text;$('pinyin').textContent=v?.pinyin||'';$('translation').textContent=v?.ru||'';$('voiceNote').textContent=v?.origin==='luvvoice-pilot'?'Пробная озвучка Xiaoxiao':v?'':'Новая реплика: утверждённой озвучки пока нет.'}
async function play(){
 if(!voice?.audioBase64){state('ready');status('Панда ответила текстом. Можно продолжить.');return;}
 const token=seq;state('speaking');status('Панда говорит…');audio.src='data:audio/mpeg;base64,'+voice.audioBase64;
 try{await new Promise((resolve,reject)=>{const timer=setTimeout(()=>finish(false),15000);function finish(ok){clearTimeout(timer);audio.onended=audio.onerror=null;ok?resolve():reject(Error('play'))}audio.onended=()=>finish(true);audio.onerror=()=>finish(false);audio.play().catch(()=>finish(false));});if(token===seq){state('ready');status('Твой ответ. Нажми «Говорить».')}}
 catch{if(token===seq){state('ready');status('Если звук не начался, нажми 🔊. Можно продолжить.')}}
}
$('connect').onsubmit=async e=>{e.preventDefault();if(!$('consent').checked)return;$('connectBtn').disabled=true;status('Проверка доступа…');const candidate=$('code').value.trim();try{
 const r=await fetch(endpoint+'-status',{headers:{Authorization:'Bearer '+candidate},cache:'no-store',signal:AbortSignal.timeout(10000)});const j=await r.json();if(!r.ok||j.remaining<1)throw Error(j.error||'LIMIT');key=candidate;remaining=j.remaining;ttsAvailable=j.ttsAvailable===true;$('ttsConsent').checked=false;$('ttsChoice').hidden=!ttsAvailable;$('code').value='';$('setup').hidden=true;$('call').hidden=false;display(j.intro.zh,j.intro);state('intro');status('Готово к звонку.');
 }catch(e){status(err[e.message]||'Не удалось открыть звонок.')}finally{$('connectBtn').disabled=false}};
$('speak').onclick=async()=>{if(phase==='intro'){await play();return}if(phase==='recording'){capture?.stop();return}if(phase!=='ready'||remaining<=0)return;
 const token=++seq;state('connecting');status('Подключаю микрофон…');const mic=recordCloudPcm({autoStop:false});capture=mic;
 try{if(!await mic.ready)throw Error('MIC');if(token!==seq)return;state('recording');status('Говори. Нажми «Отправить», когда закончишь.');const pcm=await mic.result;if(token!==seq)return;capture=null;
 if(!pcm?.samples?.length)throw Error('AUDIO_TOO_SHORT_OR_QUIET');state('processing');status('Панда слушает ответ…');const clip=encodeWav(pcm.samples).slice(44);controller=new AbortController();const timer=setTimeout(()=>controller?.abort(),35000);let j,r;try{r=await fetch(endpoint+'-turn',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/octet-stream','X-Panda-Consent':'yes','X-Panda-TTS-Consent':ttsAvailable&&$('ttsConsent').checked?'yes':'no','X-Panda-Call-Context':encodeURIComponent(JSON.stringify({question,history:history.slice(-8)}))},body:clip,signal:controller.signal});j=await r.json()}finally{clearTimeout(timer);controller=null}
 if(token!==seq)return;if(Number.isInteger(j.remaining))remaining=j.remaining;if(!r.ok)throw Error(j.error||'ASR_UNAVAILABLE');const prev=question;history.push({role:'assistant',text:prev},{role:'user',text:j.heard});$('heard').textContent='Распознано: '+j.heard;display(j.reply,j.voice);if(j.ttsUnavailable)$('voiceNote').textContent='Пробная озвучка временно недоступна. Ответ сохранён текстом.';
 rows.push({heard:j.heard,reply:j.reply,voice:j.voice?.origin==='luvvoice-pilot'?'dynamic':j.voice?'approved':'text',mode:j.mode,fallback:j.fallback,ms:j.asrMs+j.contextMs+(j.ttsMs||0)});$('copy').hidden=false;
 await play();if(remaining===0&&token===seq)status('Три хода завершены. Можно скопировать результат.');
 }catch(e){if(token===seq){state('ready');status(e.message==='MIC'?'Разреши доступ к микрофону в Chrome.':err[e.message]||'Не удалось получить ответ. Повтора автоматически нет.')}}
 finally{mic.cancel();if(token===seq)capture=null}
};
$('replay').onclick=()=>{if(phase==='ready')play()};
$('end').onclick=()=>{seq++;capture?.cancel();controller?.abort();audio.pause();audio.onended=audio.onerror=null;key='';history=[];state('ended');status('Звонок завершён.');};
$('copy').onclick=async()=>{const t=['Panda · интегрированный звонок',...rows.map(x=>x.heard+' → '+x.reply+' · '+(x.voice==='dynamic'?'пробный Xiaoxiao':x.voice==='approved'?'утверждённый голос':'только текст')+' · '+(x.ms/1000).toFixed(2)+' с'+(x.fallback?' · запасное уточнение':''))].join('\n');try{await navigator.clipboard.writeText(t);$('copy').textContent='Скопировано'}catch{$('report').value=t;$('report').hidden=false;$('report').select()}};
window.addEventListener('pagehide',()=>{seq++;capture?.cancel();controller?.abort();audio.pause();key=''});
