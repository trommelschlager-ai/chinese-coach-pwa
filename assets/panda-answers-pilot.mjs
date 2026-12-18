import {courseHintsFor} from './panda-go-call-hints-v1.mjs';
import {classicHintsFor} from './panda-ai-classic-hints-v2.mjs';

const frame=document.querySelector('iframe');
const key=s=>String(s||'').replace(/[\p{P}\s]/gu,'');
const selections=new Map([['你在哪里工作',[3,0,2]],['你会用电脑吗',[3,4,2]],['你今天忙吗',[3,4,5]],['你好吗',[1,2,4]]]);
let mode=0, currentDoc;
function mount(doc,bar,panel){
 const make=(tag,text='')=>{const el=doc.createElement(tag);el.textContent=text;return el};
 const css=make('style',`
 #pg-classic-call .ap-box{order:-3;flex:none;pointer-events:auto}
 #pg-classic-call .ap-box[hidden],#pg-classic-call[data-fixed-tone-dock] .pgc-unified-response.ap-open>.pgc-tone-summary{display:none!important}
 #pg-classic-call .ap-box button,#pg-classic-call .ap-toggle{font:600 12px system-ui;padding:3px 6px;color:#e7eff8;border:1px solid #45556b;border-radius:10px;background:#17283e;min-height:30px;min-width:0;width:auto;height:auto;box-shadow:none}
 #pg-classic-call .ap-box button[aria-pressed=true],#pg-classic-call .ap-toggle{color:#ffe2a2;border-color:#d3a252;background:#362b20}
 #pg-classic-call .ap-toggle{margin-left:auto;flex:none}
 .ap-modes{display:flex;gap:4px}
 .ap-modes button{flex:1}
 .ap-picks{display:flex;gap:5px;margin-top:3px}
 .ap-picks button{flex:1}
 #pg-classic-call .ap-item[hidden]{display:none!important}
 .ap-item{display:grid;grid-template-columns:1fr auto;text-align:left;align-items:center;gap:5px;padding:4px 3px;color:#fbfcff;font:12px/1.22 system-ui}
 .ap-item b{display:block;font:600 17px/1.2 system-ui}
 .ap-item small{color:#ffda91;font-size:12px}
 .ap-item small{display:block}
 #pg-classic-call .ap-item button{width:36px;height:36px;border-radius:50%;font-size:15px}
 .ap-item button:disabled{opacity:.5}
 `);
 doc.head.append(css);
 const toggle=make('button','Ответы'),box=make('section'),tabs=make('div');
 toggle.className='ap-toggle';box.className='ap-box';tabs.className='ap-modes';
 box.setAttribute('aria-label','Варианты ответа');bar.append(toggle);bar.after(box);
 let question='',last='',open=true,selected=0,items=[],buttons=[];
 function render(){
  const visible=open&&items.length>0;
  toggle.hidden=!items.length;
  toggle.textContent=visible?'Тоны':'Ответы';
  toggle.setAttribute('aria-expanded',String(visible));
  panel.classList.toggle('ap-open',visible);box.hidden=!visible;
  box.replaceChildren(tabs);buttons=[];
  Array.from(tabs.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
  if(!visible)return;
  const pilot=frame.contentWindow.PandaApprovedBridge337.callPilot;
  const picks=make('div');picks.className='ap-picks';box.append(picks);
  const rows=[];
  function select(index){
   selected=index;
   rows.forEach((row,i)=>{
    row.hidden=i!==index;
    picks.children[i].setAttribute('aria-pressed',String(i===index));
   });
  }
  items.forEach(({zh,py,ru},i)=>{
   const row=make('div'),body=make('div'),han=make('b',zh);
   han.lang='zh-CN';row.className='ap-item';body.append(han);
   if(!mode)body.append(py.replace("bú gōngzuò","bù gōngzuò"),make('small',ru));
   const pick=make('button',String(i+1));pick.setAttribute('aria-label','Вариант '+(i+1));
   pick.onclick=()=>select(i);picks.append(pick);
   row.append(body);rows.push(row);
   if(pilot.hintAudio(zh)){
    const play=make('button','▶︎');play.setAttribute('aria-label','Прослушать '+zh);
    play.onclick=()=>{
     if(pilot.snapshot().voiceBusy||key(frame.contentWindow.PandaApprovedBridge337.snapshot().current?.hanzi)!==question)return;
     pilot.suspendMic?.();pilot.pause();pilot.playHint(zh);
    };
    buttons.push(play);row.append(play);
   }
   box.append(row);
  });
  select(selected);
  panel.scrollTop=0;
 }
 ['Начальный','Средний','Свободный'].forEach((label,i)=>{
  const btn=make('button',label);btn.onclick=()=>{mode=i;open=i!==2;render()};tabs.append(btn);
 });
 toggle.onclick=()=>{if(mode===2)mode=0;open=!open;render();panel.scrollTop=0};
 return ()=>{
  const bridge=frame.contentWindow.PandaApprovedBridge337,p=bridge?.callPilot;
  if(!p)return;
  const state=p.snapshot(),line=bridge.snapshot().current;
  const text=line?.hanzi||line?.panda,k=state.connected&&!state.done?key(text):'';
  const heard=p.speechLast?.()||'';
  if(k!==question){
   question=k;last=heard;selected=0;
   const pool=courseHintsFor(text,2),list=pool.length?pool:classicHintsFor(text||'');
   items=(selections.get(k)||[]).map(i=>list[i]).filter(Boolean);
   open=mode!==2;render();
  }else if(last!==heard){
   last=heard;if(heard){open=false;render();panel.scrollTop=0}
  }
  for(const b of buttons)b.disabled=!!state.voiceBusy;
 };
}
let refresh;
setInterval(()=>{
 const doc=frame.contentDocument,bar=doc?.querySelector('.pgc-unified-response .pgc-response-toolbar');
 if(!bar)return;
 if(doc!==currentDoc||!bar.querySelector(".ap-toggle")){currentDoc=doc;refresh=mount(doc,bar,bar.parentElement)}
 refresh();
},150);
