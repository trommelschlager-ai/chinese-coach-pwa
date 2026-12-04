// Approved 03 Dec 2026 purple/gold lesson 1 vocabulary layout.
// Keep curriculum, audio callbacks and handwriting from the original lesson.
import {purpleArt} from './panda-street-hsk2-purple-art.mjs';
const wordsFrame=new URL('../docs/design-lock/lesson1-purple/screens/01-words.png',import.meta.url).href;
const art = rect => purpleArt('01-words.png', [244, 482], rect);
const wordArt = {
  最近: [20, 91, 39, 36],
  怎么样: [20, 135, 40, 35],
  忙: [20, 178, 40, 35],
  工作: [20, 263, 43, 35],
  累: [20, 306, 44, 35]
};
const CSS=`
*{box-sizing:border-box}
:host{display:block;width:100%;color:#302015;font:16px/1.12 system-ui,sans-serif}
.screen{position:relative;width:100%;height:100dvh;min-height:0;display:grid;grid-template-rows:auto auto minmax(0,1fr) auto auto;gap:4px;padding:max(4px,env(safe-area-inset-top)) 7px max(5px,env(safe-area-inset-bottom));background:linear-gradient(145deg,#fff1ce,#ffe7b0 52%,#e0aa53);border:3px double #c9882d;border-radius:20px;box-shadow:inset 0 0 0 2px #fff2cc;overflow:hidden;border-image:url("${wordsFrame}") 5 / 5px stretch}
.brand{height:clamp(34px,6.4dvh,52px);position:relative;display:flex;align-items:center;justify-content:center;gap:8px;color:#fff4d9;background:#3c2117;border-radius:13px 13px 7px 7px;overflow:hidden;font:italic 900 clamp(20px,6vw,28px) Georgia,serif}
.brand strong{font:800 14px system-ui;background:#845316;color:#fff4dc;border:1px solid #ffdc7f;border-radius:99px;padding:4px 8px}
.brand .purple-art{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.heading{display:grid;justify-items:center;gap:2px}
.badge{font-size:clamp(12px,3.8vw,16px);font-weight:850;background:#fff0d4;border:1px solid #c99753;border-radius:99px;padding:2px 15px}
h1{width:100%;margin:0;display:flex;justify-content:center;align-items:center;gap:8px;text-align:center;padding:5px 3px;border:2px solid #fff3d4;border-radius:99px;background:linear-gradient(#fffdf1,#ffdfa4);box-shadow:inset 0 0 0 1px #c88d37,0 2px 3px #8f4b1544;font-size:clamp(17px,5vw,25px)}
h1 small{font-size:.77em}
h1:has(svg){position:relative;color:transparent;background:none;box-shadow:none;border:0;height:clamp(35px,8dvh,57px)}
h1>svg{position:absolute;inset:0;width:100%;height:100%}
.words{min-height:0;display:grid;grid-template-rows:repeat(var(--rows),minmax(0,1fr));gap:4px;align-content:stretch}
.word{min-height:0;display:grid;grid-template-columns:clamp(42px,18%,72px) minmax(0,1fr) clamp(56px,18vw,75px);align-items:center;gap:6px;padding:4px 8px;border:2px solid #fff4d8;border-radius:16px;background:linear-gradient(155deg,#fffdf0,#ffedcc 60%,#ffdfaa);box-shadow:inset 0 0 0 1px #c99553,0 2px 3px #8f4b1544}
.pic{width:100%;height:auto;max-height:100%;aspect-ratio:1;object-fit:contain;display:block}
.copy{min-width:0;align-content:center}.hanzi{font-size:clamp(20px,6.7vw,31px);font-weight:900;line-height:1.04}.py{font-size:clamp(12px,3.9vw,16px);font-weight:750}.ru{font-size:clamp(12px,3.6vw,16px);font-weight:650;overflow-wrap:anywhere}
button{font:inherit;font-weight:850;cursor:pointer;min-height:44px}
button:focus-visible{outline:3px solid #5420a5;outline-offset:1px}
button:disabled{opacity:.55;cursor:not-allowed}
.audio{position:relative;width:44px;height:44px;border-radius:50%;border:2px solid #e8c5ff;color:white;background:linear-gradient(#d882f9,#8b16cc 45%,#59078c);box-shadow:inset 0 2px 3px #f4cfff,0 3px 4px #6a289977;padding:0;display:grid;place-items:center}
.audio:has(.purple-art){border:0;background:none;box-shadow:none;width:100%;border-radius:0}
.audio svg{width:24px;height:24px}.audio .purple-art{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.write{display:flex;align-items:center;justify-content:space-between;gap:5px;min-height:44px;border:2px solid #fff4d8;border-radius:13px;background:linear-gradient(#fffaf0,#ffdfa4);color:#4b2514;padding:4px 8px;box-shadow:inset 0 0 0 1px #c99553}
.write span{font-size:clamp(12px,3.6vw,16px)}.write strong{font-size:clamp(16px,5vw,23px)}
.nav{display:grid;grid-template-columns:clamp(56px,22vw,85px) minmax(0,1fr) clamp(56px,22vw,85px);gap:4px;align-items:center}
.nav>button{position:relative;color:transparent;background:linear-gradient(#fff6bd,#ffd46c);border:2px solid #c88b22;border-radius:99px;box-shadow:inset 0 2px 3px #fffbee,0 2px 3px #8f4b1544;font-size:28px;padding:0}
.nav>button.svg-arrow{background:none;border:0;box-shadow:none}
.svg-arrow svg{position:absolute;inset:0;width:100%;height:100%}
.dots{display:flex;align-items:center;justify-content:center;gap:0;min-width:0}.dot{display:grid;place-items:center;width:22px;min-height:44px;padding:0;background:none;border:0}
.dot:before{content:'';width:8px;height:8px;border-radius:50%;background:#c9a56d;box-shadow:inset 0 1px 2px #9f6b2a}
.dot[aria-current=true]:before{background:#9719d0;box-shadow:inset 0 1px 2px #e6b1ff}
.notice{position:absolute;bottom:104px;left:8px;right:8px;z-index:4;padding:6px;background:#fff2db;border:1px solid #c99553;border-radius:8px;text-align:center;font-size:13px}.notice:empty{display:none}
@media(max-height:700px){.screen{gap:3px;padding-inline:5px}.word{padding:2px 5px;gap:4px}.hanzi{font-size:clamp(19px,6vw,26px)}.py,.ru{font-size:12px}.write{min-height:44px}}
.word{grid-template-columns:clamp(48px,20%,78px) minmax(0,1fr) clamp(67px,23vw,87px)}
.word .audio{height:clamp(44px,7dvh,57px)}
.word .audio:has(.purple-art){min-height:44px}
.word .hanzi{font-weight:900}
@media(max-height:700px){.word{grid-template-columns:clamp(43px,17%,65px) minmax(0,1fr) clamp(62px,22vw,78px);gap:4px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
`;
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const button=(cls,label,fn,visible=label)=>{const n=el('button',cls,visible);n.type='button';n.setAttribute('aria-label',label);n.onclick=fn;return n};
export function mountPurpleWords(host,opts){
 const shell=el('div','approved-words-host');shell.dataset.purpleApproved='yes';host.append(shell);
 const root=shell.attachShadow({mode:'open'});const style=el('style');style.textContent=CSS;root.append(style);
 const screen=el('section','screen');root.append(screen);
 const brand=el('div','brand');brand.setAttribute('aria-label','Panda Street HSK2');brand.append(art([0,0,244,29]));screen.append(brand);
 const heading=el('div','heading');heading.append(el('div','badge','Урок 1 · 1/8'));const title=el('h1','','📖 Новые слова');title.append(el('small','','新词'));title.append(art([9,48,228,37]));heading.append(title);screen.append(heading);
 const pageSize=5, count=Math.ceil(opts.words.length/pageSize),page=Math.max(0,Math.min(opts.page,count-1));
 const list=el('div','words');list.dataset.page=String(page);
 const items=opts.words.slice(page*pageSize,(page+1)*pageSize);list.style.setProperty('--rows',String(items.length));screen.append(list);
 const status=el('div','notice');status.id='notice';status.setAttribute('role','status');

 for(const item of items){const [zh,py,ru]=item;const row=el('article','word word-row');const picture=wordArt[zh]?art(wordArt[zh]):opts.art(item)||el('span','','书');picture.classList.add('pic');const copy=el('div','copy');const hanzi=el('div','hanzi',zh);hanzi.lang='zh-Hans';copy.append(hanzi,el('div','py',py),el('div','ru',ru));const audio=button('audio','Прослушать: '+zh,()=>opts.play(item,status),'🔊');audio.disabled=!opts.available(item);if(!audio.disabled){audio.textContent='';audio.append(art([178,91,56,31]));}row.append(picture,copy,audio);list.append(row)}
 const write=button('write','Письмо: '+opts.writing.map(x=>x[0]).join(' · '),opts.write,'');write.append(el('span','','Письмо иероглифов'),el('strong','',opts.writing.map(x=>x[0]).join(' · ')+' ›'));screen.append(write);
 const nav=el('nav','nav');const prev=button('gold','Назад',()=>page?opts.setPage(page-1):opts.back(),'‹');prev.id='prev';const next=button('gold','Далее',()=>page+1===count?opts.next():opts.setPage(page+1),'›');next.id='next';
 prev.classList.add('svg-arrow');prev.append(art([6,436,67,39]));
 next.classList.add('svg-arrow');next.append(art([171,436,67,39]));
 const dots=el('div','dots');dots.id='dots';for(let i=0;i<count;i++){const dot=button('dot','Страница '+(i+1),()=>opts.setPage(i),'');dot.setAttribute('aria-current',String(i===page));dots.append(dot)}nav.append(prev,dots,next);screen.append(nav,status);
 return root;
}
