const base='./';
const protectedGo='https://panda-go-hsk1-security-pilot.anton-tuchinn.workers.dev/';
const home=document.querySelector('#home'),drawer=document.querySelector('#drawer'),shade=document.querySelector('#shade'),menu=document.querySelector('#menuOpen'),panel=document.querySelector('#panel');
let previousFocus=null;let panelFocus=null; const qs=s=>document.querySelector(s);
const targets={grammar:{title:'Грамматика',links:[['Правила HSK 1–2',base+'panda-go-grammar.html'],['50 уроков · закрытый предпросмотр','https://panda-ai-grammar-private-preview.anton-tuchinn.chatgpt.site/panda-grammar-50.html']]},go:{title:'Panda Go',links:[['HSK 1',protectedGo+'hsk1-map.html'],['HSK 2',base+'hsk2-life-course.html?view=map']]},street:{title:'Panda Street',links:[['HSK 1',base+'panda-street-hsk1-map.html'],['HSK 2',base+'panda-street-hsk2-course.html?view=map'],['Живые эмоции · мини-урок',base+'panda-street-emotions.html']]},tones:{title:'Тоны',links:[['Четыре тона',base+'panda-tone-course.html'],['Поймёшь голосовое? · 30 уроков',base+'panda-tone-voice-note.html?series=1'],['Полёт Панды',protectedGo+'panda-flight/validated-lanterns.html?from=map']]}};
function openDrawer(){previousFocus=document.activeElement;drawer.hidden=false;shade.hidden=false;home.inert=true;document.body.classList.add('lock');menu.setAttribute('aria-expanded','true');qs('#closeDrawer').focus()}
function closeDrawer(restore=true){drawer.hidden=true;shade.hidden=true;home.inert=false;document.body.classList.remove('lock');menu.setAttribute('aria-expanded','false');if(restore)previousFocus?.focus()}
function openPanel(name){panelFocus=drawer.hidden?document.activeElement:menu;closeDrawer(false);qs('#panelTitle').textContent=name==='ai'?'Панда AI':targets[name]?.title||'Загадки';const body=qs('#panelBody');body.replaceChildren();if(name==='ai'){
const modes=[
 ['Panda Go AI','Китайский с нуля · грамматика и произношение',base+'panda-voice-pilot.html?call=1&from=hsk1-course&lesson=1','ai-go'],
 ['Panda Street AI','Живой китайский · разговорные ситуации',base+'panda-street-slang-lesson1-preview.html?stage=ai','ai-street']
];
for(const [title,desc,call,klass] of modes){
 const card=document.createElement('section');card.className='ai-mode '+klass;
 const heading=document.createElement('h3');heading.textContent=title;
 const p=document.createElement('p');p.textContent=desc;
 const actions=document.createElement('div');actions.className='ai-actions ai-single';
 for(const [label,href] of [['Общаться',call]]){
  const a=document.createElement('a');a.href=href;a.textContent=label;a.setAttribute('aria-label',title+' — '+label);actions.append(a)
 }
 card.append(heading,p,actions);body.append(card)
}
}else if(name==='riddles'){const intro=document.createElement('p');intro.className='panel-note';intro.textContent='17 загадок в двух сериях · все 17 озвучены.';body.append(intro);for(const [label,href] of [['Угадай превращение · 5 загадок','https://panda-go-menu-preview-dec24.anton-tuchinn.chatgpt.site/riddles-optical.html?v=12'],['Книжка с секретом · 12 загадок','https://panda-go-menu-preview-dec24.anton-tuchinn.chatgpt.site/riddles-book-curated.html?v=19']]){const link=document.createElement('a');link.className='panel-link';link.href=href;link.textContent=label;body.append(link)}}else{for(const [label,href] of targets[name].links){const a=document.createElement('a');a.className='panel-link';a.textContent=label;a.href=href;body.append(a)}}panel.showModal()}
menu.onclick=openDrawer;qs('#openAI').onclick=()=>openPanel('ai');qs('#closeDrawer').onclick=()=>closeDrawer();shade.onclick=()=>closeDrawer();qs('#closePanel').onclick=()=>panel.close();document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!drawer.hidden){e.preventDefault();closeDrawer()}if(e.key==='Tab'&&!drawer.hidden){const f=[...drawer.querySelectorAll('button,a')];if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus()}}});drawer.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>closeDrawer(false)));panel.addEventListener('close',()=>{panel.querySelectorAll('video').forEach(v=>v.pause());panelFocus?.focus()});

if ('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('./sw.js').catch(()=>{});
