const endpoint='https://panda-free-text-pilot.anton-tuchinn.workers.dev/api/';
const $=id=>document.getElementById(id);
const input=$('message'),dialog=$('consent'),form=$('composer'),menu=$('menu');
const submit=form.querySelector('.send');
let key='',history=[],pending=null,auth=null;
const statuses={UNAUTHORIZED:'Код не подошёл.',DAILY_LIMIT:'Лимит теста на сегодня исчерпан.',MODEL_UNAVAILABLE:'Панда пока не ответила.',INACTIVE:'Свободный режим ещё не включён.'};
function show(line){for(const id of ['zh','py','ru'])$(id).textContent=line[id];}
const greeting={zh:'你好！',py:'Nǐ hǎo!',ru:'Привет! Спроси меня о чём-нибудь.'};
function caption(text){$('caption').textContent=text;}
function showMenu(open){menu.hidden=!open;$('more').setAttribute('aria-expanded',String(open));}
function showTips(open){$('tips').hidden=!open;$('hint').setAttribute('aria-expanded',String(open));}
function write(){showMenu(false);showTips(false);form.hidden=false;input.focus();}
function cancel(task){task?.abort();}
function end(){
 cancel(pending);cancel(auth);pending=auth=null;key='';history=[];
 dialog.close();$('asr-consent').checked=false;$('owner-code').value='';$('consent-status').textContent='';
 input.value='';form.hidden=true;submit.disabled=false;$('sent').hidden=true;$('sent').textContent='';
 showMenu(false);showTips(false);show(greeting);caption('Только текст. Микрофон выключен.');
}
async function call(route,signal,{body,code=key}={}){
 const headers={Authorization:'Bearer '+code};
 if(body){headers['Content-Type']='application/json';headers['X-Panda-Consent']='yes';}
 const response=await fetch(endpoint+route,{method:body?'POST':'GET',headers,
  body:body?JSON.stringify(body):undefined,signal:AbortSignal.any([signal,AbortSignal.timeout(14000)]),
  credentials:'omit',cache:'no-store',redirect:'error'});
 const result=await response.json();
 if(!response.ok)throw Error(statuses[result.error]||'Свободный режим недоступен.');
 return result;
}
async function send(){
 const text=input.value.trim();
 if(!text||pending)return;
 if(!key){$('consent-status').textContent='';if(!dialog.open)dialog.showModal();return;}
 showTips(false);submit.disabled=true;caption('Панда думает…');
 const ac=new AbortController();pending=ac;
 try{
  const line=await call('reply',ac.signal,{body:{text,history:history.slice(-4)}});
  if(pending!==ac)return;
  if(!['zh','py','ru'].every(k=>typeof line[k]==='string'&&line[k]))throw Error('Панда пока не ответила.');
  show(line);$('sent').textContent='Ты: '+text;$('sent').hidden=false;
  history=[...history,{role:'user',text},{role:'assistant',text:line.zh}].slice(-4);
  if(input.value.trim()===text)input.value='';caption('');
 }catch(e){if(pending===ac)caption(e.message==='Failed to fetch'?'Свободный режим недоступен.':e.message);}
 finally{if(pending===ac){pending=null;submit.disabled=false;}}
}
form.addEventListener('submit',e=>{e.preventDefault();void send();});
$('consent-form').addEventListener('submit',async e=>{
 e.preventDefault();if(auth)return;
 const code=$('owner-code').value.trim(),status=$('consent-status');
 if(!code||!$('asr-consent').checked){status.textContent='Нужен код и согласие на отправку текста.';return;}
 const ac=new AbortController();auth=ac;status.textContent='Проверяю доступ…';
 try{
  const result=await call('status',ac.signal,{code});
  if(auth!==ac||!dialog.open)return;
  if(!result.ready)throw Error('Свободный режим ещё не включён.');
  key=code;auth=null;dialog.close();write();await send();
 }catch(e){if(auth===ac&&dialog.open)status.textContent=e.message==='Failed to fetch'?'Свободный режим недоступен.':e.message;}
 finally{if(auth===ac)auth=null;}
});
dialog.addEventListener('close',()=>{if(!dialog.open){cancel(auth);auth=null;$('owner-code').value='';}});
$('cancel-consent').addEventListener('click',()=>dialog.close());
$('back').addEventListener('click',end);$('end').addEventListener('click',end);
$('mic').addEventListener('click',write);$('write').addEventListener('click',write);
$('hint').addEventListener('click',()=>showTips($('tips').hidden));$('more').addEventListener('click',()=>showMenu(menu.hidden));
window.addEventListener('pagehide',end);
