import {referenceTheme} from './panda-street-hsk2-reference-theme.mjs';
import {approvedArt} from './panda-street-hsk2-design-components.mjs';
const CSS="\n.ref-native-root{--paper:#fff1ce;--ink:#42180b;--ornament:clamp(16px,5vw,25px);position:relative;isolation:isolate;color:var(--ink)}\n.ref-native-root .ref-ui-button:active{transform:translateY(2px);filter:brightness(.92)}\n.ref-native-root .ref-ui-button:disabled{opacity:.57}\n.ref-native-root .ref-ui-button:focus-visible{outline:3px solid #174b9e;outline-offset:1px}\n.ref-native-root .ref-ornate-panel{position:relative;isolation:isolate}\n.ref-native-root .ref-ornate-corners{position:absolute;inset:0;pointer-events:none;z-index:-1;overflow:hidden;border-radius:inherit}\n.ref-native-root .ref-ornate-corners .ref-corner{position:absolute;display:block;width:var(--ornament);height:var(--ornament);margin:0;filter:none;opacity:.92}\n.ref-native-root .ref-corner-0{left:0;top:0}.ref-native-root .ref-corner-1{right:0;top:0}.ref-native-root .ref-corner-2{left:0;bottom:0}.ref-native-root .ref-corner-3{right:0;bottom:0}\n.ref-native-root .ref-brand-live{display:flex;align-items:center;justify-content:flex-end;gap:4px;margin-left:auto}\n.ref-native-root .ref-real-badge{display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;line-height:1;padding:5px 8px;border:1px solid #ffe4a0;border-radius:999px;color:#fff4d5;background:linear-gradient(#c38327,#773405 52%,#472006);box-shadow:inset 0 1px 2px #fff0ab88;font-weight:850;font-size:clamp(10px,3vw,13px)}\n.ref-native-root .nav{gap:4px!important;align-items:center}\n.ref-native-root .nav>button{min-height:44px;font-weight:900}\n.ref-native-root .brand{display:flex;align-items:center;justify-content:space-between;gap:4px}\n.ref-native-root .hero,.ref-native-root .brand-art{border-radius:5px!important}\n.ref-native-root[data-ref-kind=cover]{background:radial-gradient(ellipse at 50% 35%,#fff5d1,#edb16c 85%,#a76420)!important}\n.ref-native-root[data-ref-kind=cover] .brand{height:clamp(32px,5.7dvh,48px)}\n.ref-native-root[data-ref-kind=cover] .brand::before{flex:none;width:49%}\n.ref-native-root[data-ref-kind=cover] .hero{border-radius:0!important}\n.ref-native-root[data-ref-kind=cover] .cover-grid{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(4,minmax(0,1fr));gap:4px}\n.ref-native-root[data-ref-kind=cover] .map-tile{grid-template-columns:clamp(32px,11.8vw,52px) minmax(0,1fr)!important;gap:4px;padding:3px!important;align-items:center}\n.ref-native-root[data-ref-kind=cover] .stage-icon{width:100%!important;max-width:52px!important;align-self:center}\n.ref-native-root[data-ref-kind=cover] .map-copy strong{font-size:clamp(11px,3.4vw,14px);line-height:1.04;font-weight:900}\n.ref-native-root[data-ref-kind=cover] .map-copy small{font-size:clamp(10px,2.9vw,13px);line-height:1.08}\n.ref-native-root[data-ref-kind=cover] .start{width:92%;font-size:clamp(22px,6.6vw,31px);border-radius:999px}\n.ref-native-root[data-ref-kind=words] .word{border-radius:14px;background:linear-gradient(#fffdf1,#ffdfa5);box-shadow:inset 0 0 0 1px #c38949,inset 0 2px 3px #fffbee,0 3px 4px #8f4b1544}\n.ref-native-root[data-ref-kind=words] .word .hanzi{font-family:\"Noto Serif CJK SC\",Georgia,serif;font-weight:900;color:#42180b}\n.ref-native-root[data-ref-kind=words] .word .py{font-weight:750}\n.ref-native-root[data-ref-kind=words] .word .ru{color:#42180b;font-weight:650}\n.ref-native-root[data-ref-kind=words] .write-cell{background:linear-gradient(#fffdf1,#ffe6b5);border-color:#e4b46c}\n.ref-native-root[data-ref-kind=words] .write-title{font-weight:900}\n.ref-native-root[data-ref-kind=words] .write-cell b{color:#43190a;font-family:\"Noto Serif CJK SC\",serif}\n.ref-native-root[data-ref-kind=words] .nav #next{font-size:clamp(18px,5.6vw,25px)}\n.ref-native-root[data-ref-kind=overview] .heading{background:linear-gradient(#d39032,#783604);color:#fff9e0;border:2px solid #ffdc81;border-radius:16px;padding:3px 5px}\n.ref-native-root[data-ref-kind=overview] .heading h1{font-size:clamp(17px,5vw,23px)}\n.ref-native-root[data-ref-kind=overview] .content{grid-template-columns:minmax(0,1.8fr) minmax(0,1fr)}\n.ref-native-root[data-ref-kind=overview] .phrase,.ref-native-root[data-ref-kind=overview] .note{border-color:#fff2c8;box-shadow:inset 0 0 0 1px #c28a43,0 2px 3px #8f4b1544;background:linear-gradient(#fffaf0,#ffe0a6)}\n.ref-native-root[data-ref-kind=overview] .hanzi{font-family:\"Noto Serif CJK SC\",Georgia,serif;color:#4b190e;font-weight:900}\n.ref-native-root[data-ref-kind=listening] .hero{background:radial-gradient(ellipse at 75% 30%,#fff8dd,#ffe1a3)!important;grid-template-columns:37% minmax(0,1fr)!important;border-color:transparent!important;box-shadow:none!important;padding:1px 3px}\n.ref-native-root[data-ref-kind=listening] .hero .panda-art{height:100%;max-height:24dvh;width:100%;object-fit:contain;object-position:center bottom}\n.ref-native-root[data-ref-kind=listening] .ref-listen-stack{min-width:0;display:grid;gap:4px;align-content:center}\n.ref-native-root[data-ref-kind=listening] .player{grid-template-columns:clamp(44px,13vw,56px) minmax(0,1fr);grid-template-rows:auto auto;align-items:center;gap:2px;border-radius:999px;padding:4px 7px}\n.ref-native-root[data-ref-kind=listening] .player .time{font-size:11px;line-height:1.05}\n.ref-native-root[data-ref-kind=listening] .ref-speed-row{display:grid;grid-template-columns:1fr 1fr;gap:5px;align-items:center}\n.ref-native-root[data-ref-kind=listening] .ref-speed-row button{min-width:0;min-height:44px;border-radius:999px;font-size:clamp(14px,4.4vw,18px);font-weight:900;color:#4b190e;background:linear-gradient(#fffdf1,#ffd993);border:2px solid #fff3cc}\n.ref-native-root[data-ref-kind=listening] .ref-speed-row button[aria-pressed=true]{outline:1px solid #9b5b1b;background:linear-gradient(#fff9da,#efbd67)}\n.ref-native-root[data-ref-kind=listening] .instruction{font-weight:900;font-size:clamp(16px,4.8vw,22px);line-height:1.08;border-radius:16px}\n.ref-native-root[data-ref-kind=listening] .quiz{gap:5px}\n.ref-native-root[data-ref-kind=listening] .choice{border-radius:999px}\n.ref-native-root[data-ref-kind=listening] .choice .ru{font-size:clamp(17px,5.5vw,23px);font-weight:900}\n.ref-native-root[data-ref-kind=tones] .phrase{grid-template-columns:32% minmax(0,1fr);align-content:center;align-items:center}\n.ref-native-root[data-ref-kind=tones] .phrase .panda-art{object-fit:contain;object-position:center bottom}\n.ref-native-root[data-ref-kind=tones] .phrase .hanzi{font-size:clamp(27px,9vw,42px);line-height:1.08;font-family:\"Noto Serif CJK SC\",Georgia,serif;font-weight:900}\n.ref-native-root[data-ref-kind=tones] .tones{gap:0;background:linear-gradient(#fff4d0,#f1f0bc 72%,#fff8d8);border:2px solid #e6b15a;border-radius:13px}\n.ref-native-root[data-ref-kind=tones] .tone{border-radius:0;border-right:1px solid #d6aa6277;background:none;box-shadow:none}\n.ref-native-root[data-ref-kind=tones] .tone:last-child{border-right:0}\n.ref-native-root[data-ref-kind=tones] .tone svg{background:repeating-linear-gradient(to bottom,transparent 0%,transparent 23%,#c9975755 24%,transparent 26%);border-radius:0}\n.ref-native-root[data-ref-kind=tones] .listen-row{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}\n.ref-native-root[data-ref-kind=tones] .listen-row button{font-weight:900;min-height:44px}\n.ref-native-root[data-ref-kind=builder] .panel,.ref-native-root[data-ref-kind=builder] .slot{border:2px solid #fff1c8;background:linear-gradient(#fffdf1,#ffdfa5);box-shadow:inset 0 0 0 1px #c38949,0 2px 3px #8f4b1544}\n.ref-native-root[data-ref-kind=builder] .word{background:linear-gradient(#fffdf1,#e2edaf);border:2px solid #a3bc5e;color:#42180b}\n.ref-native-root[data-ref-kind=builder] .word .token-py{color:#6e2918;font-weight:750}\n@media(min-height:701px){.ref-native-root[data-ref-kind=cover]{grid-template-rows:auto auto auto auto minmax(0,1fr) auto;gap:4px}.ref-native-root[data-ref-kind=words] .words[data-page=\"0\"] .word .hanzi{font-size:clamp(21px,6.2vw,28px)}}\n@media(max-height:700px){.ref-native-root[data-ref-kind=cover] .map-copy strong{font-size:11px}.ref-native-root[data-ref-kind=cover] .map-copy small{font-size:10px}.ref-native-root[data-ref-kind=listening] .player{grid-template-columns:44px minmax(0,1fr);padding:3px 5px}.ref-native-root[data-ref-kind=listening] .ref-listen-stack{gap:2px}.ref-native-root[data-ref-kind=listening] .hero .panda-art{max-height:18dvh}.ref-native-root[data-ref-kind=tones] .phrase .hanzi{font-size:clamp(24px,8.2vw,33px)}}\n";
const DOCUMENT="\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind]{background:radial-gradient(ellipse at 55% 40%,#fff5d8,#ffe8b7 60%,#edbb77)!important}\nbody[data-screen=\"lesson\"] main.ref-native-root header:not([hidden]){border-radius:6px;gap:4px;background:linear-gradient(100deg,#62300c,#361708)}\nbody[data-screen=\"lesson\"] main.ref-native-root header .brand{order:0}\nbody[data-screen=\"lesson\"] main.ref-native-root header #counter{order:1;margin-left:auto;font-weight:900}\nbody[data-screen=\"lesson\"] main.ref-native-root header #home{order:2;min-width:44px;min-height:44px;padding:3px}\nbody[data-screen=\"lesson\"] main.ref-native-root #view>h1{font-weight:900;line-height:1.08}\nbody[data-screen=\"lesson\"] main.ref-native-root .nav button{min-height:44px;font-weight:900;line-height:1.05}\nbody[data-screen=\"lesson\"] main.ref-native-root #view .street-original-topic{border-radius:5px!important}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=phrases] #view .phrase-hero-card{border:2px solid #e6b55f;background:linear-gradient(155deg,#fff8e0,#ffe0a1);border-radius:18px}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=phrases] #view .phrase-hero-card .zh{font-family:\"Noto Serif CJK SC\",Georgia,serif;font-weight:900;color:#41130b;line-height:1.04}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=phrases] #view .phrase-dialogue-scene{grid-template-columns:34% minmax(0,1fr);gap:3px;align-items:stretch}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=phrases] #view .phrase-panda-art{width:100%;object-fit:contain;object-position:left bottom}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=phrases] #view .phrase-dialogue-card{border:2px solid #e8ba6e;background:linear-gradient(#fffdf1,#ffdfa5)}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=phrases] #view .phrase-tip{border:2px solid #fff3cc;box-shadow:inset 0 0 0 1px #c38949,0 2px 3px #8f4b1544}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=secrets] #view .phrase-teaching{grid-template-columns:35% minmax(0,1fr);gap:3px}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=secrets] #view .secret-panda-art{width:100%;object-fit:contain;object-position:left bottom}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=secrets] #view :is(.secret-meaning,.secret-example){border:2px solid #fff1c8;box-shadow:inset 0 0 0 1px #c38949,0 2px 3px #8f4b1544}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=construction] #view .phrase-model{grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(10px,3.5vw,16px)}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=construction] #view .phrase-token{border:2px solid #fff1c8;background:linear-gradient(#fffdf1,#ffdfa5);box-shadow:inset 0 0 0 1px #c38949,0 3px 4px #8f4b1544}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=construction] #view .phrase-token:nth-child(2){background:linear-gradient(#fffde6,#dceca4)}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=construction] #view .phrase-token strong{font-family:\"Noto Serif CJK SC\",Georgia,serif;font-weight:900}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=practice] #view .practice-scene{grid-template-columns:31% minmax(0,1fr);border-radius:12px;background:linear-gradient(145deg,#fff8da,#ffe0a5);align-items:stretch}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=practice] #view .practice-panda{object-fit:contain;object-position:left bottom;width:100%}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=practice] #view .practice-answer{border-radius:999px;box-shadow:inset 0 0 0 1px #c38949,0 2px 3px #8f4b1544;background:linear-gradient(#fffdf1,#ffdfa5)}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=practice] #view .practice-answer strong{font-family:\"Noto Serif CJK SC\",Georgia,serif;font-weight:900}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=messages] #view .message-scene{grid-template-columns:36% minmax(0,1fr);gap:3px;align-items:stretch;background:radial-gradient(ellipse at 65% 30%,#fff5d4,#ffdfa5)}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=messages] #view .message-scene>.approved-crop{object-fit:contain;object-position:left bottom}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=messages] #view .message-learner-text{border-radius:19px;background:linear-gradient(#fffde6,#dceca4);box-shadow:inset 0 0 0 1px #a0bb51,0 3px 4px #8f4b1544}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=messages] #view .message-controls{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=challenge] #view .challenge-prompt-scene{display:grid;gap:0}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=challenge] #view .challenge-scene{border-radius:4px 4px 0 0;box-shadow:none}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=challenge] #view .challenge-question{margin-top:-2px;border-radius:18px;position:relative;background:linear-gradient(#fffaf0,#ffdfa5)}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=challenge] #view .challenge-question .zh{font-family:\"Noto Serif CJK SC\",Georgia,serif;font-weight:900;color:#41130b}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=challenge] #view .challenge-controls .challenge-mic{width:90%;font-weight:900}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=recap] #view .recap-scene{border-radius:5px;overflow:hidden}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=recap] #view .recap-story{background:linear-gradient(#fffdf1,#ffdfa5);border:2px solid #f1ca75}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=recap] #view .recap-actions{grid-template-columns:minmax(0,1fr);padding-inline:6px}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=recap] #view .recap-actions>details{border-radius:18px;background:linear-gradient(#fffdf1,#ffdfa5)}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=writing] #view .writing{border:2px solid #ffe6aa;background:linear-gradient(#fff9e6,#ffdfa5);border-radius:18px;padding:3px}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=writing] #view .writing .hanzi-paper{border:2px solid #d4a05a;box-shadow:0 2px 4px #8f4b1544}\nbody[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=writing] #view .writing .zh{font-family:\"Noto Serif CJK SC\",Georgia,serif;color:#41130b;font-weight:900}\n@media(min-height:701px) and (max-width:899px){\n body[data-screen=\"lesson\"] main.ref-native-root:is([data-ref-kind=phrases],[data-ref-kind=secrets],[data-ref-kind=construction],[data-ref-kind=practice],[data-ref-kind=messages],[data-ref-kind=challenge],[data-ref-kind=recap]) #view{gap:4px;padding:3px 5px;align-content:space-between}\n body[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=phrases] #view .phrase-hero-card .zh{font-size:clamp(39px,12vw,55px)}\n body[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=practice] #view .practice-scene .zh{font-size:clamp(27px,8.4vw,40px)}\n body[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=messages] #view .message-scene .zh{font-size:clamp(29px,9.5vw,43px)}\n body[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=challenge] #view .challenge-question .zh{font-size:clamp(34px,10.6vw,47px)}\n body[data-screen=\"lesson\"] main.ref-native-root[data-ref-kind=recap] #view .recap-actions>details>summary{font-size:clamp(17px,5vw,23px)}\n}\n@media(prefers-reduced-motion:reduce){.ref-native-root .ref-ui-button:active{transform:none}}\n";

// Native artwork composition v2: presentation only; keep every functional
// DOM element and callback. No flattened clickable screenshot. Call excluded.
const PART2=new Set(['05-messages','07-challenge','08-recap']);
function source(name,rect){
 const slice=approvedArt(PART2.has(name)?'02':'01',name+'.png',rect);
 slice.classList.replace('approved-crop','ref-native-slice');
 return slice;
}
function skin(button,type){
 if(button)button.classList.add('ref-ui-button','ref-'+type);
}
const all=(root,selector,fn)=>root.querySelectorAll(selector).forEach(fn);
const skinAll=(root,selector,type)=>all(root,selector,b=>skin(b,type));
function frame(node,name='07-challenge',rects=[[22,690,68,68],[851,690,68,68],[22,925,68,68],[851,925,68,68]]){
 if(!node||node.classList.contains('ref-ornate-panel'))return;
 node.classList.add('ref-ornate-panel');const corners=document.createElement('span');
 corners.className='ref-ornate-corners';corners.setAttribute('aria-hidden','true');
 rects.forEach((rect,i)=>{const a=source(name,rect);a.classList.add('ref-corner','ref-corner-'+i);corners.append(a)});node.prepend(corners);
}
function nativeBrand(node,label){
 if(!node||node.querySelector('.ref-brand-live'))return;
 const group=document.createElement('span'),badge=document.createElement('span');group.className='ref-brand-live';badge.className='ref-real-badge';badge.textContent=label;group.append(badge);node.append(group);
}
// Recompose the existing playback toggle into two explicit speed options.
// Preserve the actual audio state and existing rate callback.
function composeListeningSpeed(root){
 const old=root.querySelector('#speed'),player=root.querySelector('.player'),hero=root.querySelector('.hero');
 if(!old||!player||!hero||old.parentElement!==player||typeof old.onclick!=='function')return;
 const stack=document.createElement('div');stack.className='ref-listen-stack';player.before(stack);stack.append(player);
 const row=document.createElement('div');row.className='ref-speed-row';
 const normal=document.createElement('button');normal.type='button';normal.className='gold ref-speed-normal';normal.textContent='×1.0';
 normal.setAttribute('aria-label','Обычная скорость 1×');old.setAttribute('aria-label','Скорость воспроизведения');
 const toggle=old.onclick;let slow=false;
 function refresh(){normal.setAttribute('aria-pressed',String(!slow));old.setAttribute('aria-pressed',String(slow));old.textContent='×0.9';normal.disabled=old.disabled}
 function choose(value){if(old.disabled)return;if(slow!==value){toggle.call(old);slow=value}refresh()}
 old.onclick=()=>choose(true);normal.onclick=()=>choose(false);
 row.append(normal,old);stack.append(row);refresh();
 new MutationObserver(()=>{normal.disabled=old.disabled}).observe(old,{attributes:true,attributeFilter:['disabled']});
}
const CI388="\n/* CI388: compact explicit rate selection without inheriting the old\n   full-width speed-toggle rule. Use the original logo at its native ratio. */\n.ref-native-root[data-ref-kind=listening] .ref-speed-row{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;width:100%}\n.ref-native-root[data-ref-kind=listening] .ref-speed-row button{grid-column:auto!important;grid-row:auto!important;width:100%!important;max-width:none!important;margin:0!important;padding:2px!important;align-self:stretch}\n.ref-native-root[data-ref-kind=listening] .ref-speed-row #speed{grid-column:2!important}\n.ref-native-root[data-ref-kind=listening] .ref-listen-stack{align-self:center;gap:3px}\n@media(max-height:700px){.ref-native-root[data-ref-kind=listening] .hero{min-height:0!important;padding:0!important}.ref-native-root[data-ref-kind=listening] .hero .panda-art{height:clamp(72px,16dvh,108px)!important;max-height:16dvh!important}.ref-native-root[data-ref-kind=listening] .instruction{font-size:clamp(14px,4.4vw,18px);padding-block:2px}.ref-native-root[data-ref-kind=listening] .ref-listen-stack{gap:1px}}\nbody[data-screen=\"lesson\"] main.ref-native-root header .brand:has(.ref-live-logo){width:auto!important;max-width:none!important;flex:1;min-width:0;display:flex;align-items:center;justify-content:flex-start;background:none!important;font-size:0!important;line-height:0!important}\nbody[data-screen=\"lesson\"] main.ref-native-root header .brand:has(.ref-live-logo)::before,body[data-screen=\"lesson\"] main.ref-native-root header .brand:has(.ref-live-logo)::after{display:none!important}\nbody[data-screen=\"lesson\"] main.ref-native-root header .brand:has(.ref-live-logo) .street-course-name{display:none!important}\nbody[data-screen=\"lesson\"] main.ref-native-root header .ref-live-logo{display:block;width:clamp(112px,40vw,175px);height:auto;max-width:100%;max-height:40px;flex:none}\n";
const CI390="\n/* Keep the original stage-1 reference logo and its accessible live header.\n   Brand first, progress second, home third: match actual grid placement. */\nbody[data-screen=\"lesson\"] main.ref-native-root > header:not([hidden]){display:grid!important;grid-template-columns:minmax(0,1fr) auto 44px!important;align-items:center;gap:4px}\nbody[data-screen=\"lesson\"][data-stage=\"1\"] main.ref-native-root > header .brand{width:100%!important;max-width:198px!important;min-width:0;justify-self:start}\nbody[data-screen=\"lesson\"] main.ref-native-root > header .brand:has(.ref-live-logo){width:100%!important;min-width:0;max-width:100%!important}\nbody[data-screen=\"lesson\"] main.ref-native-root > header .ref-live-logo{max-width:100%;width:clamp(112px,45vw,190px)}\n";
const CONTROL_SURFACES = `
.ref-native-root .nav > button.ref-gold,
.ref-native-root[data-ref-kind=cover] .start {
  color: #fff7db;
  border: 2px solid #ffdd85;
  border-radius: 999px;
  background: linear-gradient(#e9aa4f, #a5520f 39%, #783202 73%, #a65814);
  box-shadow: inset 0 0 0 1px #914406, inset 0 3px 4px #fff2aa9c, 0 2px 3px #74410880;
  text-shadow: 0 1px 2px #4d1f04;
}
.ref-native-root .nav > button.ref-gold:focus-visible { outline-offset: 2px; }
.ref-native-root[data-ref-kind=words] .words[data-page="0"] .word .hanzi {
  font-size: clamp(22px, 7vw, 32px);
  line-height: 1.03;
}
.ref-native-root[data-ref-kind=words] .words[data-page="0"] .word .ru { line-height: 1.08; }
.ref-native-root[data-ref-kind=listening] .quiz .choice {
  border-color: #e6b56f;
  box-shadow: inset 0 1px 2px #fffae8, 0 2px 3px #9346104d;
}
.ref-native-root[data-ref-kind=tones] .tone { border-right-color: #bc934d; }
.ref-native-root[data-ref-kind=tones] .tone svg { background-color: #fff7d5; }
@media (max-height: 700px) {
  .ref-native-root[data-ref-kind=words] .words[data-page="0"] .word .hanzi {
    font-size: clamp(19px, 6vw, 24px);
  }
}
`;
/* Lesson 1 final reference pass: same original art and live controls.
   Based on the 393px capture set of run 47172896661, not a new theme. */
const LESSON1_SHADOW = `
.ref-native-root[data-ref-kind=cover] .cover-grid .stage-icon{max-width:60px!important}
.ref-native-root[data-ref-kind=cover] .cover-grid .map-tile{grid-template-columns:clamp(35px,12.4vw,55px) minmax(0,1fr)!important;gap:4px}
.ref-native-root[data-ref-kind=cover] .map-copy strong{color:#45180a;font-weight:900}
.ref-native-root[data-ref-kind=cover] .start{border-radius:999px;max-width:94%;justify-self:center}
.ref-native-root[data-ref-kind=words] .words[data-page="1"]{flex:1;align-content:stretch;grid-template-rows:repeat(2,minmax(0,1fr))}
.ref-native-root[data-ref-kind=words] .words[data-page="1"] .word{min-height:66px;align-content:center}
.ref-native-root[data-ref-kind=words] .words[data-page="1"] .word>.pic{max-height:clamp(52px,11dvh,88px)}
.ref-native-root[data-ref-kind=words]:has(.words[data-page="1"]) .write{flex:0 0 auto;align-content:start}
.ref-native-root[data-ref-kind=words] .nav .dot{flex:none}
.ref-native-root[data-ref-kind=overview] .examples,.ref-native-root[data-ref-kind=overview] .notes{align-content:stretch}
.ref-native-root[data-ref-kind=overview] .phrase,.ref-native-root[data-ref-kind=overview] .note{border-radius:14px}
.ref-native-root[data-ref-kind=overview] .hanzi{line-height:1.13}
.ref-native-root[data-ref-kind=listening] .hero{grid-template-columns:42% minmax(0,1fr)!important;gap:3px}
.ref-native-root[data-ref-kind=listening] .hero .panda-art{object-fit:contain;object-position:left bottom;max-height:24dvh}
.ref-native-root[data-ref-kind=listening] .ref-listen-stack{align-self:center}
.ref-native-root[data-ref-kind=listening] .choice{padding-inline:10px;justify-content:start}
.ref-native-root[data-ref-kind=tones] .tone-chart{border-radius:18px;border:2px solid #e6b15a;box-shadow:inset 0 0 0 1px #fff3cc}
.ref-native-root[data-ref-kind=tones] .tone-chart .tone span{font-weight:850}
.ref-native-root[data-ref-kind=tones] .listen-row .native-tone-art{flex-shrink:0}
.ref-native-root[data-ref-kind=builder] .hero{max-height:none;aspect-ratio:941/295;object-fit:contain}
.ref-native-root[data-ref-kind=builder] .help-preview{object-fit:contain}
.ref-native-root[data-ref-kind=builder] .slot,.ref-native-root[data-ref-kind=builder] .word{border-radius:12px}
.ref-native-root[data-ref-kind=builder] .nav-count{font-size:clamp(14px,4.2vw,18px)}
@media(max-height:700px){
 .ref-native-root[data-ref-kind=cover] .cover-grid .map-tile{grid-template-columns:clamp(30px,10.5vw,41px) minmax(0,1fr)!important}
 .ref-native-root[data-ref-kind=words] .words[data-page="1"] .word{padding:4px;min-height:54px}
 .ref-native-root[data-ref-kind=listening] .hero .panda-art{max-height:19dvh}
 .ref-native-root[data-ref-kind=builder] .hero{max-height:80px}
}
/* Preserve the reference's cream cards and dimensional gold outline. */
.ref-native-root[data-ref-kind=cover] .cover-grid .map-tile{background:linear-gradient(165deg,#fffdf0,#ffedc5 54%,#ffdfa5)}
.ref-native-root[data-ref-kind=words] .write-cell b{font-size:clamp(23px,6.6vw,32px);font-weight:900}
.ref-native-root[data-ref-kind=words] .word .hanzi{line-height:1.12}
.ref-native-root[data-ref-kind=overview] .phrase .hanzi{font-weight:900}
.ref-native-root[data-ref-kind=listening] .choice .ru{line-height:1.13}
.ref-native-root[data-ref-kind=tones] .tone-chart .score{border-radius:999px}
.ref-native-root[data-ref-kind=builder] .word{border-color:#a1bb53}

/* Exact original handwriting art, with live labels and the existing write action. */
.ref-native-root[data-ref-kind=words] .write-cell:has(.ref-writing-grid){grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);gap:2px;align-items:center}
.ref-native-root[data-ref-kind=words] .write-cell b.ref-writing-glyph{display:block;position:relative;width:100%;min-width:0;max-width:70px;aspect-ratio:1;border:0;border-radius:4px;background:none;color:transparent;box-shadow:none;line-height:1;justify-self:center}
.ref-native-root[data-ref-kind=words] .ref-writing-grid{position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none}
.ref-native-root[data-ref-kind=words] .ref-writing-copy{display:grid;gap:3px;min-width:0}
.ref-native-root[data-ref-kind=words] .ref-writing-copy .ref-writing-pinyin{font-weight:850;font-size:clamp(10px,3.3vw,15px);line-height:1.04}
.ref-native-root[data-ref-kind=words] .ref-writing-copy .ref-writing-strokes{white-space:nowrap;justify-self:start;padding:2px 3px;border-radius:999px;color:#fff4d8;background:linear-gradient(#dd9a30,#8a3c06);border:1px solid #ffdc7f;font-size:clamp(8px,2.4vw,12px);font-weight:850;box-shadow:0 1px 2px #73370b55}
.ref-native-root[data-ref-kind=words] .ref-writing-caption{display:flex;align-items:center;justify-content:center;gap:2px;border-radius:999px;background:linear-gradient(#fff4d0,#f6d79d);padding:2px 1px}
.ref-native-root[data-ref-kind=words] .ref-writing-pencil{width:12px;height:12px;flex:none;pointer-events:none}
.ref-native-root[data-ref-kind=words] .nav .dots{align-items:center;justify-content:center;gap:0;min-height:44px;background:transparent}
.ref-native-root[data-ref-kind=words] .nav .dot{background:transparent!important;border:0!important;box-shadow:none!important;text-shadow:none!important;border-radius:999px!important}
@media(max-height:700px){.ref-native-root[data-ref-kind=words] .ref-writing-caption{display:none}.ref-native-root[data-ref-kind=words] .write-cell b.ref-writing-glyph{max-width:43px}.ref-native-root[data-ref-kind=words] .ref-writing-copy{gap:1px}}


/* Lesson 1 / 01-words: restore the reference footer and handwriting composition.
   The page selectors, handwriting action and existing audio stay interactive. */
.ref-native-root[data-ref-kind=words].native-words-layout .nav{display:grid;grid-template-columns:minmax(76px,.85fr) auto minmax(0,2.1fr);align-items:center;gap:4px;padding:2px 3px}
.ref-native-root[data-ref-kind=words].native-words-layout .nav > #prev{width:100%;min-width:0;min-height:44px;font-size:clamp(14px,4.2vw,18px);padding:3px}
.ref-native-root[data-ref-kind=words].native-words-layout .nav > #next{width:100%;min-width:0;padding:3px;font-size:clamp(19px,5.6vw,25px)}
.ref-native-root[data-ref-kind=words] .nav .dots{display:flex;flex-direction:row;align-items:center;justify-content:center;gap:0;padding:0;border:0;border-radius:0;background:transparent!important;box-shadow:none!important}
.ref-native-root[data-ref-kind=words] .nav .dot{display:grid;place-items:center;position:relative;width:28px;height:44px;min-height:44px;padding:0;outline-offset:-2px}
.ref-native-root[data-ref-kind=words] .nav .dot::before{width:10px;height:10px;border-radius:50%;border:1px solid #aa7735;background:linear-gradient(#f9e3b2,#c8995c);box-shadow:inset 0 1px 2px #fff3cc}
.ref-native-root[data-ref-kind=words] .nav .dot[aria-current=true]::before{border-color:#478715;background:radial-gradient(circle at 36% 25%,#dcff9e,#64ac20 60%,#317407);box-shadow:0 0 0 1px #e6ed97}
.ref-native-root[data-ref-kind=words].native-words-layout .write-cell:has(.ref-writing-grid){grid-template-rows:minmax(0,1fr) auto;grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);align-items:center}
.ref-native-root[data-ref-kind=words].native-words-layout .write-cell b.ref-writing-glyph{width:100%;max-width:clamp(38px,16vw,64px);max-height:100%;align-self:center}
.ref-native-root[data-ref-kind=words].native-words-layout .ref-writing-copy{align-content:center;justify-items:start}
.ref-native-root[data-ref-kind=words].native-words-layout .ref-writing-caption{grid-column:1/-1;align-self:end;font-weight:850}
@media(max-height:700px){.ref-native-root[data-ref-kind=words].native-words-layout .write-cell:has(.ref-writing-grid){grid-template-rows:minmax(0,1fr)}.ref-native-root[data-ref-kind=words].native-words-layout .write-cell b.ref-writing-glyph{max-width:43px}.ref-native-root[data-ref-kind=words].native-words-layout .ref-writing-caption{display:none}}
`;
const LESSON1_DOCUMENT = `
body[data-screen=lesson] main.ref-native-root[data-ref-kind] #view .street-original-topic{box-shadow:0 2px 3px #8f4b1544}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=phrases] #view .phrase-dialogue-scene{grid-template-columns:39% minmax(0,1fr);align-items:end}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=phrases] #view .phrase-dialogue-card{align-self:stretch}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .secret-scene>.secret-panda-art{object-fit:contain;object-position:left bottom}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=construction] #view .phrase-token{border-radius:14px}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=practice] #view .practice-scene{grid-template-columns:37% minmax(0,1fr);align-items:end}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=practice] #view .practice-answer{padding-inline:5px}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-scene{grid-template-columns:40% minmax(0,1fr);align-items:end}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-scene>.approved-crop{align-self:end}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-scene .cardline{align-self:stretch;align-content:center}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-controls>button{border-radius:999px}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=challenge] #view .challenge-scene{border-radius:12px 12px 0 0;overflow:hidden}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=challenge] #view .challenge-question{margin:-5px 3px 0;border-radius:20px}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=challenge] #view .challenge-question .zh{line-height:1.07}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=recap] #view .recap-story{border-radius:18px}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=recap] #view .recap-actions>details{border-radius:999px}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=recap] #view .recap-actions>details[open]{border-radius:16px}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=recap] #view .recap-actions>details>summary{min-height:44px;align-items:center}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=recap] > .nav > button.green{border-radius:999px}
/* Actual run 47175244990: reference dialogue shows all three lines;
   preserve actual learner answers, and compact the phrase screen without clipping. */
body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-learner-text:has(.message-model-line){display:grid;align-content:center;justify-items:center;gap:2px;line-height:1.13;padding:4px 6px}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-model-line{font-family:"Noto Serif CJK SC",Georgia,serif;font-size:clamp(23px,7vw,34px);line-height:1.1;font-weight:900}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-model-py{font-size:clamp(12px,3.8vw,16px);font-weight:750;color:#512511}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-model-ru{font-size:clamp(12px,3.8vw,16px);font-weight:650;color:#42180b}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-model-label{font-size:10px;line-height:1}
@media(min-height:701px) and (max-height:760px) and (max-width:899px){
 body[data-screen=lesson][data-stage="1"][data-substep="0"] main.ref-native-root[data-ref-kind=phrases] #view{gap:2px;padding-block:2px}
 body[data-screen=lesson][data-stage="1"][data-substep="0"] main.ref-native-root[data-ref-kind=phrases] #view .phrase-hero-card{padding-block:3px}
 body[data-screen=lesson][data-stage="1"][data-substep="0"] main.ref-native-root[data-ref-kind=phrases] .nav{padding-block:2px}
}
/* Reference comparison, run 47176200755, 393x740 and 1366x768.
   Keep the original art, real lesson content and 44px touch targets. */
body[data-screen=lesson] main.ref-native-root[data-ref-kind=phrases] #view .phrase-dialogue-scene{grid-template-columns:34% minmax(0,1fr)}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=phrases] #view .phrase-dialogue-row{grid-template-columns:20px minmax(0,1fr) 44px;gap:2px}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=phrases] #view .phrase-dialogue-row .zh{font-size:clamp(16px,4.7vw,21px);line-height:1.13;word-break:normal;overflow-wrap:normal}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=phrases] #view .phrase-dialogue-row .py{font-size:clamp(11px,3.3vw,14px)}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=phrases] #view .phrase-dialogue-card h2{border:1px solid #cfe58b;box-shadow:inset 0 1px 2px #e0ffba;line-height:1.08}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=practice] #view .practice-answer{border:2px solid #fff3cc;min-height:44px}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-learner-text{background:linear-gradient(150deg,#fffde6,#dceca4 80%);border:1px solid #d5e799}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-model-line{color:#42180b}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=challenge] #view .challenge-question{box-shadow:inset 0 0 0 1px #be8c42,inset 0 0 0 3px #fff3d4,0 3px 4px #a16c4055}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=recap] #view .recap-actions>details>summary{font-weight:850}
@media(min-height:800px) and (max-width:899px){
 body[data-screen=lesson] main.ref-native-root[data-ref-kind=phrases] #view .phrase-hero-card .zh{font-size:clamp(46px,13vw,60px)}
 body[data-screen=lesson] main.ref-native-root[data-ref-kind=practice] #view .practice-answer{min-height:50px}
 body[data-screen=lesson] main.ref-native-root[data-ref-kind=challenge] #view .challenge-scene .approved-crop{max-height:24dvh;object-fit:contain}
 body[data-screen=lesson] main.ref-native-root[data-ref-kind=recap] #view .recap-actions>details>summary{min-height:50px}
}
@media(min-width:900px) and (max-height:800px){
 body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view{gap:3px;padding-block:2px}
 body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-learner-text:has(.message-model-line){gap:1px;padding-block:2px}
 body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-model-line{font-size:28px}
 body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-model-py,
 body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-model-ru{font-size:13px}
}


/* Lesson 1, 02b-secrets. Match the approved scene hierarchy:
   one connected heading/character scene, separate meaning and example.
   Restrict the expanded composition to portrait phones with sufficient height. */
body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .secret-heading {
  border-radius:20px 20px 0 0;
  border-bottom:0;
  background:radial-gradient(ellipse at 42% 25%,#fffdf0,#ffe7b0 75%,#f6cc89);
  box-shadow:inset 0 2px 3px #fffbee;
}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .secret-scene {
  border:2px solid #fff4d8;
  border-top:0;
  border-radius:0 0 19px 19px;
  margin-top:-6px;
  box-shadow:0 2px 3px #a16c4055;
  background:linear-gradient(#ffe7b0,#ffefc9 55%,#f6cc89);
}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .secret-meaning dt{
  border:1px solid #ecdc89;
  border-radius:999px;
  color:#fffbe8;
  box-shadow:inset 0 1px 3px #d8f296,0 1px 2px #8f4b1544;
  padding:3px 6px;
}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .secret-meaning dd{
  align-self:center;
  font-weight:800;
  color:#42180b;
}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .secret-example .secret-red{color:#c5160d}
body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .secret-example>strong{
  box-shadow:inset 0 1px 2px #d4ef9c,0 1px 2px #8f4b1533;
}
@media(min-height:720px) and (max-width:899px){
  body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .secret-heading{
    grid-template-columns:20% minmax(0,1fr);
    min-height:clamp(87px,14dvh,118px);
  }
  body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .secret-heading h1{
    font-size:clamp(23px,7vw,34px);line-height:1;
  }
  body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .secret-scene{
    grid-template-columns:37% minmax(0,1fr);
    min-height:clamp(142px,21dvh,195px);
  }
  body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .secret-scene>.secret-panda-art{
    width:100%;height:auto;max-height:100%;align-self:end;
  }
  body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .street-secret-term .zh{
    font-size:clamp(49px,16vw,77px);
  }
  body[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .secret-example .zh{
    font-size:clamp(37px,11vw,57px);
  }
}
`;

const LESSON1_ORIGINAL_ART_CSS = "\n/* Lesson 1 uses the actual approved raster control artwork, rather than a\n   visually weaker reconstruction. The original HTML buttons remain the\n   focusable, accessible and clickable controls; only their paint changes. */\n.ref-native-root .ref-original-control {\n  position:relative!important;\n  isolation:isolate;\n  overflow:hidden;\n  color:transparent!important;\n  text-shadow:none!important;\n  background:transparent!important;\n  border-color:transparent!important;\n  box-shadow:none!important;\n}\n.ref-native-root .ref-original-control > :not(.ref-original-art) {opacity:0!important}\n.ref-native-root .ref-original-art{\n  position:absolute!important;inset:0!important;width:100%!important;height:100%!important;\n  max-width:none!important;max-height:none!important;margin:0!important;display:block!important;\n  pointer-events:none!important;z-index:1;filter:none!important;transform:none!important;\n}\n.ref-native-root .ref-original-heading{\n  position:relative!important;isolation:isolate;overflow:hidden;\n  min-height:clamp(38px,12.5vw,54px)!important;\n  height:clamp(38px,12.5vw,54px)!important;\n  padding:0!important;border:0!important;box-shadow:none!important;\n  background:transparent!important;color:transparent!important;text-shadow:none!important;\n}\n.ref-native-root .ref-original-heading > :not(.ref-original-art){position:absolute!important;opacity:0!important;pointer-events:none}\n.ref-native-root .ref-original-heading > .ref-original-art{opacity:1!important}\n@media(min-height:720px) and (max-width:899px){\n  .ref-native-root[data-ref-kind=listening] .quiz .choice .ru{font-size:clamp(20px,5.7vw,25px);font-weight:900;line-height:1.04}\n  .ref-native-root[data-ref-kind=listening] .instruction{font-size:clamp(17px,5.2vw,24px)}\n  .ref-native-root[data-ref-kind=tones] .phrase .hanzi{font-size:clamp(31px,9.5vw,44px)}\n  body[data-screen=lesson] main.ref-native-root[data-ref-kind=challenge] #view .challenge-question .zh{font-size:clamp(36px,11vw,49px)}\n  body[data-screen=lesson] main.ref-native-root[data-ref-kind=messages] #view .message-scene .zh{font-size:clamp(32px,9.2vw,44px)}\n  body[data-screen=lesson] main.ref-native-root[data-ref-kind=recap] #view .recap-actions>details>summary{font-size:clamp(17px,5.1vw,22px)}\n}\n@media(max-height:700px){.ref-native-root .ref-original-heading{min-height:40px!important;height:40px!important}}\n";
const LESSON1_STAGE2_SOURCE_CSS = "\n/* Lesson-one phrase substeps: fixed source headings and larger live learning text.\n   Original raster is used only for static ornaments/labels, not learner input. */\nbody[data-screen=lesson] main.ref-native-root:is([data-ref-kind=phrases],[data-ref-kind=secrets],[data-ref-kind=construction],[data-ref-kind=practice]) #view .ref-original-heading {\n display:block!important;width:100%;margin:0;align-self:stretch;\n}\nbody[data-screen=lesson] main.ref-native-root[data-ref-kind=secrets] #view .secret-heading.ref-original-heading{\n height:clamp(77px,12.7dvh,108px)!important;\n min-height:clamp(77px,12.7dvh,108px)!important;\n}\nbody[data-screen=lesson] main.ref-native-root[data-ref-kind=construction] #view >h1.ref-original-heading{\n height:clamp(44px,7.3dvh,65px)!important;min-height:44px!important;\n}\nbody[data-screen=lesson] main.ref-native-root[data-ref-kind=practice] #view >h1.ref-original-heading{\n height:clamp(48px,8.5dvh,77px)!important;min-height:48px!important;\n}\n@media(min-height:720px) and (max-width:899px){\n body[data-screen=lesson] main.ref-native-root[data-ref-kind=phrases] #view .phrase-hero-card .zh{\n   font-size:clamp(43px,13.2vw,58px);font-weight:900;\n }\n body[data-screen=lesson] main.ref-native-root[data-ref-kind=practice] #view .phrase-focus .zh{\n   font-size:clamp(32px,9vw,42px);line-height:1.04;font-weight:900;\n }\n body[data-screen=lesson] main.ref-native-root[data-ref-kind=construction] #view .phrase-token strong{\n   font-size:clamp(30px,9vw,42px);line-height:1;\n }\n body[data-screen=lesson] main.ref-native-root[data-ref-kind=construction] #view .street-builder-translation{\n   font-size:clamp(18px,5.3vw,24px);font-weight:900;\n }\n}\n@media(max-height:700px){\n body[data-screen=lesson] main.ref-native-root[data-ref-kind=practice] #view >h1.ref-original-heading{height:48px!important;}\n}\n";
const LESSON1_CROP_FIX_CSS = "\n/* CI 444 comparison: keep the original lesson banner inside its allotted\n   area so the Russian subtitle is not clipped on 393×740. */\nbody[data-screen=lesson] main.ref-native-root[data-ref-kind=construction] #view .street-original-topic {\n display:flex;align-items:center;justify-content:center;overflow:hidden;\n background:linear-gradient(125deg,#613013,#fff1ce 42%,#c58a42);\n}\nbody[data-screen=lesson] main.ref-native-root[data-ref-kind=construction] #view .street-original-topic>svg {\n display:block!important;width:100%!important;height:100%!important;max-height:100%!important;\n object-fit:contain!important;flex:0 1 auto;\n}\nbody[data-screen=lesson] main.ref-native-root[data-ref-kind=practice] #view>h1.ref-original-heading{\n aspect-ratio:895/204;\n}\n@media(min-height:720px) and (max-width:899px){\n body[data-screen=lesson] main.ref-native-root[data-ref-kind=practice] #view>h1.ref-original-heading{\n  height:clamp(72px,20.8vw,95px)!important;\n  min-height:clamp(72px,20.8vw,95px)!important;\n }\n}\n";
const ORIGINAL_HEADINGS = {
 phrases:['02a-phrases',[26,240,900,124]],
 secrets:['02b-secrets',[22,339,899,230]],
 construction:['02c-builder',[26,382,900,161]],
 practice:['02d-practice',[23,211,895,204]],
 listening:['03-listening',[8,233,925,135]],
 tones:['04-tones',[8,219,925,135]],
 messages:['05-messages',[9,236,925,139]],
 challenge:['07-challenge',[9,222,925,140]],
 recap:['08-recap',[9,219,925,139]]
};
function putOriginalArt(node,name,rect,heading=false){
 if(!node||node.querySelector('.ref-original-art'))return;
 const art=approvedArt(PART2.has(name)?'02':'01',name+'.png',rect,{stretch:!heading});
 art.classList.add('ref-original-art');
 node.classList.add(heading?'ref-original-heading':'ref-original-control');
 node.append(art);
}
function exactLessonOnePaint(root,kind){
 if(document.body.dataset.streetLessonOne!=='yes')return;
 all(root,'.nav > button',b=>{
  const label=(b.getAttribute('aria-label')||b.textContent).replace(/[\s‹›«»←→❮❯▶]/g,'');
  if(label==='Назад')putOriginalArt(b,'03-listening',[7,1516,310,139]);
  else if(label==='Далее'){
   if(kind==='words')putOriginalArt(b,'01-words',[72,1480,796,163]);
   else putOriginalArt(b,'03-listening',[620,1516,314,139]);
  }else if(label==='Завершитьурок')putOriginalArt(b,'08-recap',[45,1536,851,128]);
 });
 const config=ORIGINAL_HEADINGS[kind];
 if(config){
  const node=root.querySelector(kind==='listening'||kind==='tones'?'.heading':kind==='secrets'?'#view .secret-heading':'#view > h1');
  if(node&&!node.querySelector('button,a,input,select,textarea'))putOriginalArt(node,config[0],config[1],true);
 }
}

function mountStyle(root,plain=false){
 const style=document.createElement('style');style.dataset.referenceLayout='v2';
 style.textContent=CSS+(plain?DOCUMENT:'')+CI388+CI390+referenceTheme+CONTROL_SURFACES+(document.body.dataset.streetLessonOne==='yes'?(plain?LESSON1_DOCUMENT:LESSON1_SHADOW)+LESSON1_ORIGINAL_ART_CSS+LESSON1_STAGE2_SOURCE_CSS+LESSON1_CROP_FIX_CSS:'');root.append(style);
}
const shadowKinds=[
 ['.approved-cover-host','cover'],['.approved-words-host','words'],
 ['.approved-constructions-host','overview'],['.approved-listening-host','listening'],
 ['.approved-tones-host','tones'],['.draft-builder-host','builder']
];
function composeShadow(host,kind){
 if(host.dataset.purpleApproved==='yes')return; // do not paint the rejected brown theme over the new approved renderer
 const root=host.shadowRoot,screen=root?.querySelector('.screen,.cover');if(!screen)return;
 screen.classList.add('ref-native-root');screen.dataset.refKind=kind;mountStyle(root);
 skinAll(root,kind==='words'?'.nav > button':'.nav button','gold');
 if(kind==='words'){
  nativeBrand(root.querySelector('.brand'),'1/8');frame(root.querySelector('.write'));
  if(document.body.dataset.streetLessonOne==='yes'){
   const grids={'忙':[37,1148,150,151],'累':[340,1148,150,151],'近':[644,1148,150,151]};
   all(root,'.write-cell',cell=>{
    const glyph=cell.querySelector('b'),copy=cell.querySelector('span'),caption=cell.querySelector('small');
    const rect=grids[glyph?.textContent?.trim()];if(!rect||!copy||!caption||glyph.querySelector('svg'))return;
    const art=source('01-words',rect);art.classList.add('ref-writing-grid');
    glyph.classList.add('ref-writing-glyph');glyph.append(art);
    const pieces=Array.from(copy.childNodes).filter(node=>node.nodeType===3).map(node=>node.textContent.trim()).filter(Boolean);
    if(pieces.length===2){
     const py=document.createElement('span'),count=document.createElement('span');
     py.className='ref-writing-pinyin';py.textContent=pieces[0];
     count.className='ref-writing-strokes';count.textContent=pieces[1];
     copy.classList.add('ref-writing-copy');copy.replaceChildren(py,count);
    }
    caption.classList.add('ref-writing-caption');
    const pencil=source('01-words',[62,1306,38,34]);pencil.classList.add('ref-writing-pencil');caption.prepend(pencil);
   });
  }
 }
 else if(kind==='overview'){all(root,'.note',n=>frame(n))}
 else if(kind==='listening'){composeListeningSpeed(root);frame(root.querySelector('.instruction'))}
 else if(kind==='tones'){frame(root.querySelector('.tones'));skinAll(root,'.listen-row .listen,.listen-row .mic','lime');skinAll(root,'.listen-row .rate,.listen-row .analysis','pale')}
 else if(kind==='builder'){skinAll(root,'.row button','pale');skin(root.querySelector('#check'),'green')}
 exactLessonOnePaint(root,kind);
}
export function clearReferenceLayout(){
 const main=document.querySelector('main');
 main?.classList.remove('ref-native-root');if(main)delete main.dataset.refKind;
 document.querySelectorAll('style[data-reference-layout=v2]').forEach(n=>n.remove());
 document.querySelectorAll('header .ref-live-logo').forEach(n=>n.remove());
}
export function applyReferenceLayout(){
 if(document.body.dataset.screen!=='lesson')return;
 const main=document.querySelector('main'),view=document.getElementById('view');if(!main||!view)return;
 for(const [selector,kind] of shadowKinds){const host=view.querySelector(selector);if(host){composeShadow(host,kind);return}}
 const stage=document.body.dataset.stage,sub=document.body.dataset.substep;
 const kind=stage==='0'?'writing':stage==='1'?['phrases','secrets','construction','practice'][Number(sub)]:stage==='4'?'messages':stage==='6'?'challenge':stage==='7'?'recap':null;
 if(!kind)return;main.classList.add('ref-native-root');main.dataset.refKind=kind;mountStyle(view,true);
 const brand=main.querySelector('header .brand');
 if(stage!=='1'&&brand&&!brand.querySelector('.ref-live-logo')){const logo=source('00-cover',[0,0,444,104]);logo.classList.add('ref-live-logo');brand.append(logo)}

 skinAll(main,'.nav button:not(.green)','gold');
 if(kind==='phrases'){
  frame(view.querySelector('.phrase-hero-card'),'02a-phrases',[[30,363,62,69],[844,363,66,69],[30,801,62,67],[844,801,66,67]]);
  skinAll(view,'.phrase-controls button:not(.phrase-say)','pale');skinAll(view,'.phrase-controls .phrase-say','lime');
 }else if(kind==='secrets'){frame(view.querySelector('.secret-example'))}
 else if(kind==='construction'){frame(view.querySelector('.phrase-builder-note'))}
 else if(kind==='practice'){frame(view.querySelector('.native-practice-actions'));skinAll(view,'.practice-actions button:not(.practice-mic)','pale')}
 else if(kind==='messages'){frame(view.querySelector('.message-scene .cardline'));skinAll(view,'.message-controls>button:not(:first-child)','pale');skin(view.querySelector('.message-controls>button:first-child'),'lime')}
 else if(kind==='challenge'){all(view,'.challenge-corner',n=>n.remove());frame(view.querySelector('.challenge-question'));skin(view.querySelector('.challenge-mic'),'green');skinAll(view,'.challenge-controls button:not(.challenge-mic)','pale')}
 else if(kind==='recap'){frame(view.querySelector('.recap-story'));skin(main.querySelector('.nav button.green'),'green')}
 exactLessonOnePaint(main,kind);
}
