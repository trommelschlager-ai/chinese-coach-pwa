import {demoInterval,applyDemoFlight} from './lantern-demo.mjs?v=35';
import {directionEvidence} from './lantern-direction.mjs?v=34';
import {LanternReward} from './lantern-reward.mjs?v=33';
import {LanternFlight,rounds as originals} from './lantern-flight.mjs?v=29';
import {measure} from './flight-analysis.mjs?v=6';
import {verifyFast,pcm16,mergeChunks,hasSignal} from './lantern-validation.mjs?v=32';
// The old game remains unchanged; this private route is gated by measured audio.
const rounds=originals.map(x=>x.tone===2?{...x,hanzi:'来',pinyin:'lái',ru:'приходить',audio:'lantern-lai2-verified.mp3'}:{...x,audio:x.tone===3?'lantern-shan3-verified.mp3':x.audio});
const $=id=>document.getElementById(id),canvas=$('scene'),ctx=canvas.getContext('2d'),start=$('start'),example=$('example'),audio=$('audio'),score=$('score'),status=$('status'),mic=$('mic'),hint=$('hint');
let reward=null,lastFrame=null,rewardDecision=null,pitchHistory=[],demoTiming=null;
const completed=new Set();const embedded=window.parent!==window;const from=new URLSearchParams(location.search).get("from");
function courseReturn(completedFlight=false){if(embedded){window.parent.postMessage(completedFlight?"panda-flight-complete":"panda-flight-return",location.origin);return}location.href=from==="lesson"?"../hsk1-first-v189.html":"../hsk1-map.html"}
let index=0,flight=new LanternFlight(rounds[0]),phase='idle',stream=null,ac=null,node=null,source=null,sink=null,serial=0,attemptRate=0,modelReady=false,modelWorker=null,modelSeq=0,firstVoice=-1,lastVoice=-1,voicedRun=0,chunks=[],rawCount=0,exampleAt=0,exampleFrames=[],w=0,h=0;
let sprite=new Image();sprite.src='panda.webp';const toneButtons=[...document.querySelectorAll('[data-tone]')];
let references=null;const refPromise=fetch('validated-lantern-references.json?v=31').then(r=>r.json()).then(r=>references=r).catch(()=>null);
const access=true;
const API='/api/panda-flight/score';
function resize(){let r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);w=r.width;h=r.height;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0)}new ResizeObserver(resize).observe(canvas);resize();
function setButtons(){let live=['loading','arming','recording','verifying','celebrating','demo'].includes(phase);toneButtons.forEach((b,i)=>{b.classList.toggle('active',i===index);b.disabled=live});example.disabled=['loading','arming','recording','verifying','celebrating'].includes(phase);start.disabled=['loading','verifying','celebrating','demo'].includes(phase);start.classList.toggle('recording',phase==='recording');}
function stopMic(){serial++;if(node){node.port.onmessage=null;node.disconnect();node=null}source?.disconnect();sink?.disconnect();source=sink=null;stream?.getTracks().forEach(t=>t.stop());stream=null;if(ac){ac.close().catch(()=>{});ac=null}mic.classList.remove('live')}
function loadRound(i){reward=null;rewardDecision=null;demoTiming=null;stopMic();audio.pause();index=i;phase='idle';flight=new LanternFlight(rounds[i]);let r=rounds[i];$('hanzi').textContent=r.hanzi;$('details').replaceChildren(document.createTextNode(r.pinyin),Object.assign(document.createElement('small'),{textContent:r.ru+' · '+r.name}));audio.src=r.audio;score.textContent='0 / 3';status.textContent=modelReady?'Готов к полёту':'Подготовка';mic.textContent='Микрофон выкл.';hint.textContent=access?(modelReady?'Произнеси слог. Фонарики загорятся после проверки.':'Первый запуск: загрузка речевой модели ~60 МБ.'):'Открой личную ссылку для проверки голоса. Пример доступен.';start.textContent=modelReady?'Старт':'Подготовить';setButtons();}
const pending=new Map();
function modelCall(kind,args={}){
 if(!modelWorker){modelWorker=new Worker(new URL('./lantern-pronunciada/score-worker.mjs?v=31',import.meta.url),{type:'module'});modelWorker.onmessage=e=>{let r=e.data;if(r.kind==='progress'){if(phase==='loading')hint.textContent=r.message;return}let p=pending.get(r.id);if(!p)return;clearTimeout(p.timeout);pending.delete(r.id);r.kind==='error'?p.reject(Error(r.message)):p.resolve(r)};modelWorker.onerror=()=>{for(let p of pending.values()){clearTimeout(p.timeout);p.reject(Error('model'))}pending.clear();modelWorker?.terminate();modelWorker=null;modelReady=false;}}
 const id=++modelSeq;return new Promise((resolve,reject)=>{let timeout=setTimeout(()=>{pending.delete(id);reject(Error('model-timeout'));modelWorker?.terminate();modelWorker=null;modelReady=false},kind==='init'?180000:15000);pending.set(id,{resolve,reject,timeout});modelWorker.postMessage({id,kind,...args},args.samples?[args.samples]:[])});
}
async function prepare(){
 phase='loading';setButtons();start.textContent='Загрузка…';status.textContent='Подключаю модель';hint.textContent='Первый запуск — примерно 60 МБ. Последующие запуски быстрее.';
 try{await modelCall('init');modelReady=true;loadRound(index)}catch{modelReady=false;phase='idle';status.textContent='Модель не загрузилась';hint.textContent='Нажми «Подготовить» ещё раз при стабильном интернете.';start.textContent='Подготовить';setButtons()}
}
function sample(hz,confidence,rms,dt){flight.feed(hz,confidence,rms,dt);}
function receivePitch(m,token){if(token!==serial||phase!=='recording'||!ac)return;const f=measure(m.frame,attemptRate,m.t);pitchHistory.push(f);const voice=f.hz>0&&f.confidence>=.72&&f.rms>=.0003;
 if(voice){voicedRun++;if(firstVoice<0&&voicedRun>=2)firstVoice=Math.max(0,m.t-.024);if(firstVoice>=0){lastVoice=m.t;sample(f.hz,f.confidence,f.rms,.012)}}else voicedRun=0;
 if(firstVoice>=0){mic.textContent=voice?'Голос слышен':'Слушаю…';mic.classList.toggle('live',voice);status.textContent='Ведёшь Панду';if(m.t-lastVoice>=.32||m.t-firstVoice>=2.4)void finish();}
 else if(m.t>6)void finish();
}
function collect(m,token){if(token!==serial||phase!=='recording')return;
 if(m.kind==='pcm'&&m.chunk instanceof Float32Array){chunks.push(m.chunk);rawCount+=m.chunk.length;if(rawCount>attemptRate*7.5)void finish();}
 else if(m.kind==='pitch')receivePitch(m,token);
}
async function scoreProvider(samples,target,signal){
 const controller=new AbortController(),abort=()=>controller.abort(),timer=setTimeout(abort,23000);
 if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 try{
  const res=await fetch(API+'?word='+encodeURIComponent(target),{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/octet-stream'},body:pcm16(samples),signal:controller.signal});
  if(!res.ok)return {kind:res.status===429?'busy':res.status===401?'unauthorized':'unavailable'};
  return await res.json();
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}

}
async function resample(x,rate){if(rate===16000)return x;const c=new OfflineAudioContext(1,Math.max(1,Math.ceil(x.length*16000/rate)),16000),a=c.createBuffer(1,x.length,rate),s=c.createBufferSource();a.copyToChannel(x,0);s.buffer=a;s.connect(c.destination);s.start();return (await c.startRendering()).getChannelData(0).slice()}
const reasons={word:'Это другой звук. Послушай и повтори.',tone:'Тон не совпал. Повтори спокойно.',uncertain:'Тон пока не удалось различить. Попробуй ещё раз.',silence:'Голос не слышен. Попробуй ещё раз.',model:'Модель не смогла проверить запись.',server:'Проверка недоступна. Попробуй ещё раз.'};
function fail(message,preserve=false){reward=null;rewardDecision=null;phase='idle';if(!preserve)flight=new LanternFlight(rounds[index]);else{flight.lamps.forEach(l=>l.lit=false);flight.hits=0;}score.textContent='0 / 3';status.textContent='Попробуй снова';mic.textContent='Микрофон выкл.';hint.textContent=message;start.textContent=modelReady?'Снова':'Подготовить';setButtons()}
function beginReward(decision){phase='celebrating';rewardDecision=decision;reward=new LanternReward(flight);score.textContent=flight.hits+' / 3';status.textContent='Тон верный!';mic.textContent='Готово';hint.textContent='Панда зажигает фонарики!';start.textContent='Отлично!';setButtons()}
async function finish(){
 if(phase!=='recording')return;
 const target=rounds[index].hanzi,rate=attemptRate,startVoice=firstVoice,endVoice=lastVoice,all=mergeChunks(chunks),frames=pitchHistory.filter(f=>f.t>=startVoice-.10&&f.t<=endVoice+.05);stopMic();chunks=[];pitchHistory=[];rawCount=0;const token=serial;
 if(startVoice<0||endVoice-startVoice<.045){fail(reasons.silence);return}
 const lo=Math.max(0,Math.floor((startVoice-.20)*rate)),hi=Math.min(all.length,Math.ceil((endVoice+.22)*rate));const clip=all.slice(lo,hi);
 if(clip.length<.15*rate){fail(reasons.silence);return}
 const dir=directionEvidence(frames,rounds[index].tone);
 if(dir.kind!=='match'&&dir.kind!=='not-required'){
  const message=dir.kind==='opposite'?(rounds[index].tone===4?'Ты поднял голос. Четвёртый тон должен идти вниз.':'Тон пошёл вниз. Второй тон поднимается вверх.'):'Не удалось уверенно различить направление тона. Повтори не спеша.';
  fail(message,true);return;
 }
 phase='verifying';setButtons();status.textContent='Проверяю звуки';mic.textContent='Микрофон выкл.';hint.textContent='Секунду, проверяем произношение…';start.textContent='Проверка…';
 try{
  const x=await resample(clip,rate);if(token!==serial)return;
  if(!hasSignal(x)){fail(reasons.silence);return}
  status.textContent='Проверяю слово и тон';
  const decision=await verifyFast(x,async samples=>(await modelCall('score',{target,samples:samples.slice().buffer})).value,(samples,signal)=>scoreProvider(samples,target,signal));if(token!==serial)return;
  if(!decision.pass){fail(reasons[decision.reason]||reasons.server,true);return}
  beginReward(decision)
 }catch{if(token===serial)fail(reasons.server)}
}
async function listen(){
 if(!access){hint.textContent='Для голосовой проверки открой личную ссылку.';return}
 if(phase==='won'){if(completed.size===4){courseReturn(true);return}for(let j=1;j<=4;j++){let n=(index+j)%4;if(!completed.has(n)){loadRound(n);return}}return}
 if(phase==='arming'){stopMic();loadRound(index);return}
 if(phase==='recording'){await finish();return}
 if(!modelReady){await prepare();return}
 audio.pause();flight=new LanternFlight(rounds[index]);score.textContent='0 / 3';phase='arming';setButtons();status.textContent='Подключаю микрофон';start.textContent='Отмена';hint.textContent='Разреши доступ к микрофону.';
 const token=++serial;
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error('microphone');
  const C=window.AudioContext||window.webkitAudioContext;ac=new C();attemptRate=ac.sampleRate;const a=ac;await a.resume();
  await a.audioWorklet.addModule('lantern-capture-v30.js?v=30');
  if(token!==serial)return;
  const media=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,autoGainControl:true,noiseSuppression:false}});
  if(token!==serial){media.getTracks().forEach(t=>t.stop());return}
  stream=media;source=a.createMediaStreamSource(stream);sink=a.createGain();sink.gain.value=0;sink.connect(a.destination);
  node=new AudioWorkletNode(a,'lantern-capture-v30',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
  firstVoice=lastVoice=-1;voicedRun=0;rawCount=0;chunks=[];pitchHistory=[];node.port.onmessage=e=>collect(e.data,token);source.connect(node);node.connect(sink);
  phase='recording';status.textContent='Жду голос';mic.textContent='Микрофон включён';hint.textContent='Скажи '+rounds[index].pinyin+' естественно, одним слогом.';start.textContent='Стоп';setButtons();
 }catch{if(token===serial){stopMic();fail('Не удалось включить микрофон. Разреши его в браузере.');}}
}
async function showExample(){
 if(phase==='demo'){audio.pause();loadRound(index);return}
 if(['loading','arming','recording','verifying','celebrating'].includes(phase))return;stopMic();flight=new LanternFlight(rounds[index]);demoTiming=null;score.textContent='Пример';phase='demo';status.textContent='Пример диктора';mic.textContent='Не твоя попытка';hint.textContent='Слушай образец и следи за учебным маршрутом тона.';start.textContent='Старт';setButtons();
 try{
  // Start audio in the original click gesture (important in nested mobile frames).
  audio.currentTime=0;
  const playback=audio.play();
  await playback;
  if(phase!=='demo')return;
  demoTiming=demoInterval(references?.[rounds[index].tone]||[],audio.duration);
  await refPromise;
  if(phase!=='demo')return;
  exampleFrames=references?.[rounds[index].tone]||[];
  demoTiming=demoInterval(exampleFrames,audio.duration);
 }catch{if(phase==='demo'){phase='idle';score.textContent='0 / 3';status.textContent='Пример не загрузился';hint.textContent='Нажми «Пример» ещё раз.';setButtons()}}
}
audio.addEventListener('ended',()=>{if(phase==='demo'){applyDemoFlight(flight,1);phase='demo-done';score.textContent='Пример';status.textContent='Пример завершён';hint.textContent='Теперь попробуй своим голосом.';mic.textContent='Не твоя попытка';start.textContent=modelReady?'Старт':'Подготовить';setButtons()}});
const back=document.getElementById('course-back');if(embedded&&back){back.textContent='← К уроку';back.addEventListener('click',e=>{e.preventDefault();courseReturn()})}start.addEventListener('click',listen);example.addEventListener('click',showExample);toneButtons.forEach(b=>b.addEventListener('click',()=>loadRound(+b.dataset.tone)));
function drawLantern(l,i){let x=l.x*w,y=l.y*h,r=Math.min(22,w*.062);ctx.save();ctx.translate(x,y);ctx.shadowColor=l.lit?'#ffc85c':'#56bded';ctx.shadowBlur=l.lit?28:10;const grad=ctx.createLinearGradient(-r,0,r,0);grad.addColorStop(0,l.lit?'#e89b35':'#1e5a79');grad.addColorStop(.5,l.lit?'#ffe79a':'#6ec9ec');grad.addColorStop(1,l.lit?'#e89b35':'#235273');ctx.fillStyle=grad;ctx.strokeStyle=l.lit?'#fff1b2':'#9bddfb';ctx.lineWidth=1.8;ctx.beginPath();ctx.ellipse(0,0,r*.76,r,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle=l.lit?'#c58c40':'#428aa9';ctx.lineWidth=1.3;for(let j of [-1,0,1]){ctx.beginPath();ctx.moveTo(j*r*.30,-r*.88);ctx.quadraticCurveTo(j*r*.62,0,j*r*.30,r*.88);ctx.stroke()}ctx.fillStyle=l.lit?'#f5ce77':'#8eb6c9';ctx.fillRect(-r*.42,-r-4,r*.84,5);ctx.fillRect(-r*.42,r,r*.84,5);ctx.fillRect(-1,r+5,2,8);if(l.lit){ctx.fillStyle='#fff7dc';ctx.font='800 20px system-ui';ctx.textAlign='center';ctx.fillText('✓',0,7)}ctx.restore()}
function draw(timestamp){
 const dt=lastFrame===null?1/60:Math.min(.05,Math.max(0,(timestamp-lastFrame)/1000));lastFrame=timestamp;
 if(phase==='celebrating'&&reward){
  reward.step(dt);score.textContent=flight.hits+' / 3';
  if(reward.done){reward=null;phase='won';completed.add(index);status.textContent='Тон верный!';mic.textContent='Готово';hint.textContent=rewardDecision?.reason==='local'?'Отлично! Локальная проверка подтвердила тон.':'Отлично! Слово и тон совпали.';start.textContent=completed.size===4?(embedded||from==='lesson'?'Продолжить урок':'К карте курса'):'Следующий тон';setButtons()}
 }

 if(phase==='demo'&&demoTiming){applyDemoFlight(flight,(audio.currentTime-demoTiming.begin)/Math.max(.08,demoTiming.end-demoTiming.begin))}
 ctx.clearRect(0,0,w,h);const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#081b37');sky.addColorStop(.60,'#1c5278');sky.addColorStop(1,'#456f91');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 for(let i=0;i<34;i++){let x=(i*73%337)/337*w,y=(i*53%181)/181*h*.72;ctx.fillStyle=i%3?'#d3e9ff77':'#fff2bd';ctx.beginPath();ctx.arc(x,y,i%3?.9:1.6,0,Math.PI*2);ctx.fill()}
 for(let layer=0;layer<3;layer++){ctx.fillStyle=['#487ba0','#315e82','#1d4668'][layer];ctx.beginPath();ctx.moveTo(0,h);for(let i=0;i<10;i++){ctx.lineTo(i*w/8,h*(.83+layer*.04)-h*(i%2?.03:.16+layer*.02));ctx.lineTo((i+.5)*w/8,h*(.80+layer*.045)-h*(i%2?.12:.025));}ctx.lineTo(w,h);ctx.fill()}
 ctx.save();ctx.strokeStyle='#bdefff44';ctx.lineWidth=1.5;ctx.setLineDash([4,7]);ctx.beginPath();ctx.moveTo(.14*w,rounds[index].start*h);for(let l of flight.lamps)ctx.lineTo(l.x*w,l.y*h);ctx.stroke();ctx.restore();
 const path=flight.path;if(path.length>1){ctx.strokeStyle='#65ddff70';ctx.lineWidth=3;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();path.forEach((p,i)=>i?ctx.lineTo(p.x*w,p.y*h):ctx.moveTo(p.x*w,p.y*h));ctx.stroke()}
 flight.lamps.forEach((l,i)=>drawLantern({...l,lit:["won","demo","demo-done","celebrating"].includes(phase)&&l.lit},i));
 const x=flight.x*w,y=flight.y*h,pw=Math.min(w*.22,100),ph=pw*sprite.naturalHeight/(sprite.naturalWidth||1);
 if(sprite.complete&&sprite.naturalWidth){ctx.save();ctx.shadowBlur=14;ctx.shadowColor='#051931';ctx.drawImage(sprite,x-pw*.56,y-ph*.50,pw,ph);ctx.restore()}
 requestAnimationFrame(draw);
}
requestAnimationFrame(draw);loadRound(0);
window.addEventListener('pagehide',()=>{stopMic();audio.pause();modelWorker?.terminate()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['recording','arming','verifying'].includes(phase)){stopMic();fail('Полёт остановлен.');}});

