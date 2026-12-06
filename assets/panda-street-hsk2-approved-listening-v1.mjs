import {paintButton, purpleArt, streetBrand, streetIcon} from './panda-street-hsk2-purple-art.mjs';
import {streetReferenceArt} from './panda-street-hsk2-ref-art.mjs';
// Stage 3 — approved visual composition; playback and answers use real lesson data.
const CSS="\n*{box-sizing:border-box}:host{display:block;background:#63401e;margin:0;color:#301a0f;font:16px/1.2 system-ui,sans-serif}.stage-shell{max-width:480px;min-height:100dvh;margin:auto;padding:5px;background:linear-gradient(145deg,#fff1ce,#b67b3f 45%,#fff0c8 80%,#a56b31);display:flex}.screen{min-width:0;flex:1;display:flex;flex-direction:column;min-height:calc(100dvh - 10px);padding:10px 11px 8px;border:2px solid #fff3da;border-radius:26px;background:radial-gradient(ellipse at 30% 0%,#fffaf0 0%,#fff1dc 55%,#f1d4ae 100%);box-shadow:inset 0 0 0 2px #a67c50,0 1px 5px #442109;gap:8px}button{font:inherit;cursor:pointer}.badge{align-self:center;min-width:145px;text-align:center;padding:4px 12px;color:#fff4df;background:linear-gradient(#aa6b3e,#6f3519);box-shadow:inset 0 1px 1px #e6b47f;border-radius:25px;font-weight:800;font-size:17px}.heading{display:flex;align-items:center;gap:8px;min-width:0}.heading h1{font-size:clamp(17px,5vw,23px);line-height:1.15;margin:0;font-weight:850;letter-spacing:-.035em}.gold{background:linear-gradient(#e9b46b,#a8651f 48%,#60300e);color:#fff7e2;border:1.5px solid #ffdfa3;box-shadow:inset 0 1px 2px #fff3be,0 2px 3px #8e592e77;border-radius:24px;min-height:44px;display:grid;place-items:center;flex:none;text-shadow:0 1px 2px #6c3815}.gold:active{transform:translateY(2px);box-shadow:inset 0 0 2px #714318}.gold:focus-visible{outline:3px solid #1e63b9;outline-offset:2px}.book{width:47px;height:47px}.book svg{width:28px;height:28px}\n.hero{border:1px solid #d5b17b;border-radius:13px;overflow:hidden;background:#d6a86a;box-shadow:0 2px 3px #8e592e55;display:flex;flex-direction:column;flex:none}.hero img{display:block;width:100%;height:auto;aspect-ratio:250/117;object-fit:cover}.player{display:grid;grid-template-columns:52px minmax(0,1fr) auto 54px;gap:6px;align-items:center;padding:5px;background:linear-gradient(#fff9ee,#ffe8c5);border-top:1px solid #dbb783}.play{width:52px;height:44px;font-size:23px}.wave{display:flex;align-items:center;justify-content:center;gap:2px;height:30px;color:#4a2d18;overflow:hidden}.wave i{display:block;width:2px;flex:0 1 3px;border-radius:2px;background:currentColor}.time{font-size:clamp(10px,2.9vw,13px);white-space:nowrap;font-variant-numeric:tabular-nums}.speed{min-height:44px;font-size:13px;font-weight:800;border:1px solid #d7b78a;border-radius:12px;background:linear-gradient(#fffdf3,#ffe6bc);color:#542e17;box-shadow:0 2px 3px #9b653831}.instruction{font-size:clamp(15px,4.4vw,19px);font-weight:750;margin:2px 1px;line-height:1.23}.quiz{border:1px solid #deb98d;border-radius:13px;padding:8px;display:grid;gap:5px;background:linear-gradient(#fff9ed,#fff0d6);box-shadow:0 2px 3px #9b653831;flex:1;align-content:space-evenly}.quiz h2{font-size:clamp(14px,4vw,18px);margin:0 0 2px}.choice{width:100%;min-height:44px;display:grid;grid-template-columns:20px auto minmax(0,1fr);align-items:center;gap:5px;text-align:left;background:transparent;border:1px solid transparent;border-radius:10px;padding:5px;color:#321b10}.choice .radio{width:19px;height:19px;border:2px solid #b17a35;border-radius:50%;display:grid;place-items:center}.choice .cn{font-family:\"Noto Serif CJK SC\",\"Noto Sans CJK SC\",serif;font-size:clamp(17px,5vw,23px);font-weight:850;white-space:nowrap}.choice .ru{font-size:clamp(12px,3.35vw,15px);line-height:1.2}.choice[data-state=correct]{background:linear-gradient(#e9ffc8,#b8e595);border-color:#85b858;box-shadow:inset 0 1px 1px #fff}.choice[data-state=correct] .radio{background:#419f34;border-color:#3a8b2f;color:white;font-size:14px}.choice[data-state=retry]{border-color:#be765e;background:#fff0df}.notice{font-size:12px;line-height:1.25;color:#76431f;text-align:center;min-height:0;margin:0}.nav{display:flex;justify-content:space-between;margin-top:auto}.nav button{width:56px;height:44px;font-size:30px;font-weight:800;line-height:1}.gold:focus-visible,.choice:focus-visible,.speed:focus-visible{outline:3px solid #2664af;outline-offset:2px}@media(max-height:700px){.screen{gap:5px;padding:7px 8px 6px}.book{width:43px;height:43px}.hero img{max-height:24dvh;object-fit:cover}.quiz{padding:5px;gap:2px}.choice{padding:3px}.player{gap:4px;padding:4px}.instruction{margin:0}}\n\n.choice:disabled{opacity:.68;cursor:not-allowed}.text-mode{min-height:44px;background:transparent;border:0;color:#76431f;font-size:12px;text-decoration:underline}.transcript{font-size:14px;padding:5px;border:1px solid #deb98d;border-radius:10px;background:#fff9ed}.transcript[hidden]{display:none}.notice:empty{display:none}.play:disabled{opacity:.55}.wave[data-playing=true] i{animation:beat .65s ease-in-out infinite alternate}.wave[data-playing=true] i:nth-child(3n){animation-delay:.2s}@keyframes beat{to{transform:scaleY(.5)}}@media(prefers-reduced-motion:reduce){.wave i{animation:none!important}}";
const MARKUP="<section class=\"screen\"><div class=\"badge\">Этап 3 / 8</div><div class=\"heading\"><div class=\"gold book\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 14v-3a9 9 0 0 1 18 0v3M3 13h3v7H3zM18 13h3v7h-3z\"/></svg></div><h1>Аудирование</h1></div><div class=\"hero\"><img src=\"\" alt=\"Двое собеседников на вечерней улице\"><div class=\"player\"><button class=\"gold play\" id=\"play\" aria-label=\"Воспроизвести диалог\">▶</button><div class=\"wave\" aria-hidden=\"true\"><i style=\"height:5px\"></i><i style=\"height:9px\"></i><i style=\"height:16px\"></i><i style=\"height:25px\"></i><i style=\"height:12px\"></i><i style=\"height:22px\"></i><i style=\"height:28px\"></i><i style=\"height:8px\"></i><i style=\"height:18px\"></i><i style=\"height:24px\"></i><i style=\"height:12px\"></i><i style=\"height:6px\"></i><i style=\"height:20px\"></i><i style=\"height:27px\"></i><i style=\"height:17px\"></i><i style=\"height:9px\"></i><i style=\"height:14px\"></i><i style=\"height:24px\"></i><i style=\"height:12px\"></i><i style=\"height:5px\"></i><i style=\"height:11px\"></i><i style=\"height:21px\"></i><i style=\"height:15px\"></i><i style=\"height:7px\"></i></div><span class=\"time\" id=\"time\">0:00 / —:—</span><button class=\"speed\" id=\"speed\" aria-label=\"Скорость воспроизведения\">×1.0</button></div></div><p class=\"instruction\">Прослушай диалог и выбери правильный ответ.</p><div class=\"quiz\"><h2>1. Как у него дела?</h2><button class=\"choice\" data-answer=\"A\" aria-pressed=\"false\"><span class=\"radio\"></span><span class=\"cn\" lang=\"zh-Hans\">A. 很好。</span><span class=\"ru\">(Очень хорошо.)</span></button><button class=\"choice\" data-answer=\"B\" aria-pressed=\"false\"><span class=\"radio\"></span><span class=\"cn\" lang=\"zh-Hans\">B. 还行吧。</span><span class=\"ru\">(Нормально.)</span></button><button class=\"choice\" data-answer=\"C\" aria-pressed=\"false\"><span class=\"radio\"></span><span class=\"cn\" lang=\"zh-Hans\">C. 很累。</span><span class=\"ru\">(Очень устал.)</span></button></div><p class=\"notice\" role=\"status\" id=\"notice\">Макет: озвучка подключается в рабочем уроке.</p><nav class=\"nav\"><button class=\"gold\" id=\"prev\" aria-label=\"Назад\">‹</button><button class=\"gold\" id=\"next\" aria-label=\"Далее\">›</button></nav></section>";
const fmt=v=>Number.isFinite(v)?Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0'):'—:—';
export function mountApprovedListening(host,opts){
 const shell=document.createElement('div');shell.className='approved-listening-host';host.append(shell);const root=shell.attachShadow({mode:'open'});const style=document.createElement('style');style.textContent=CSS+`
.screen{padding:5px 7px;gap:7px;background:radial-gradient(ellipse at 50% 20%,#fff7dd,#f3d09a);border-radius:18px}
.brand-art{display:block;width:100%;aspect-ratio:941/232;border-radius:12px;flex:none}
.heading{background:linear-gradient(#b9772a,#723600);border:2px solid #ffc85d;border-radius:28px;color:#fff4db;min-height:44px;padding:3px 8px;box-shadow:0 2px 3px #8e592e}
.heading h1{flex:1;font-size:clamp(18px,5.7vw,27px);text-shadow:0 1px 2px #4e2108}.heading .book{width:37px;height:37px;min-height:37px}.badge{min-width:0;font-size:13px;padding:5px 9px;white-space:nowrap}
.hero{display:grid;grid-template-columns:37% minmax(0,1fr);align-items:center;border:0;background:linear-gradient(115deg,#ffd99e,#fff4d8);box-shadow:none;min-height:105px;flex:0 0 auto}
.panda-art{width:100%;height:auto;max-height:24dvh;display:block}
.player{display:grid;grid-template-columns:48px minmax(0,1fr);gap:5px;padding:5px;background:linear-gradient(#b16d25,#743400);border:2px solid #ffdc80;border-radius:20px;box-shadow:0 3px 4px #a06d3a}
.play{background:linear-gradient(#79d828,#237303);border-color:#e4ff9d;border-radius:50%;width:44px;height:44px}.wave{color:#fff7e2}.time{color:#fff0d0;grid-column:1/-1;text-align:center}.speed{grid-column:1/-1;min-height:44px}
.instruction{font-size:clamp(16px,5vw,22px);text-align:center;padding:8px 4px;border:1px solid #c99756;border-radius:12px;background:#fff0c8}
.quiz{border:0;background:none;box-shadow:none;padding:0;gap:7px;align-content:space-evenly}
.choice{grid-template-columns:24px minmax(0,1fr);min-height:52px;padding:8px 12px;border:1px solid #d6a467;background:linear-gradient(#fffdf0,#ffe4a8);border-radius:24px;box-shadow:0 3px 3px #b37a3f55}
.choice .cn{display:none}.choice .ru{font-size:clamp(17px,5.2vw,23px);font-weight:800;color:#4e190e}.choice:disabled{opacity:.83}
.quiz h2{font-size:15px;text-align:center}.text-mode{font-weight:700;font-size:15px;border:1px solid #a68c65;background:linear-gradient(#fff7df,#eed6a9);border-radius:20px;text-decoration:none}
.nav button{width:auto;min-width:105px;font-size:17px;padding:5px 14px}.nav{align-items:center;gap:6px}.nav-progress{font-size:18px;font-weight:850}
@media(min-width:900px){.screen{gap:4px}}
@media(max-height:700px){.screen{gap:4px;padding:5px 6px}.brand-art{max-height:78px}.hero{min-height:90px}.panda-art{max-height:19dvh}.instruction{padding:4px}.choice{min-height:44px;padding:5px 10px}.quiz{gap:4px}.heading{min-height:40px}}

.screen{border-color:#ffda82;box-shadow:inset 0 0 0 2px #ad651d;background:radial-gradient(ellipse at 70% 22%,#fff5ce,#efc181 75%,#c47b3a)}
.brand-art{object-fit:contain;filter:saturate(1.13) contrast(1.04);outline:1px solid #ffd47c}
.panda-art{object-fit:contain;filter:saturate(1.12) contrast(1.04)}
.heading,.nav .gold{box-shadow:inset 0 1px 2px #ffe4a8cc,0 3px 4px #88480e66}

.hero{border:1px solid #ffdc80;border-radius:16px;box-shadow:inset 0 0 0 1px #b97831,0 3px 4px #88480e45}
.player{background:linear-gradient(#c78732,#8e4308 55%,#5f2805);box-shadow:inset 0 2px 3px #f7c166,0 3px 5px #8e592e66}
.player .play{box-shadow:inset 0 2px 3px #deff90,0 2px 3px #3b2908}
.choice,.instruction{border-color:#ffe7a4;box-shadow:inset 0 0 0 1px #c38949,0 2px 3px #864b2244}
.text-mode{background:linear-gradient(#fff9e6,#f3ce88);box-shadow:inset 0 1px #fff3d4,0 2px 3px #88480e55}

/* CI #276 reference comparison: use the original portrait and make
   the live gold audio player and green play control the focal point.
   Keep the answer choices tied to the actual recording. */
.hero{grid-template-columns:39% minmax(0,1fr);gap:4px;padding:3px;border:2px solid #ffdc80;background:radial-gradient(ellipse at 30% 35%,#fff5cf,#e7b46a);border-radius:19px}
.hero .panda-art{height:100%;width:100%;object-fit:contain;max-height:24dvh}
.player{grid-template-columns:56px minmax(0,1fr);gap:4px;padding:6px;border:2px solid #ffdc81;border-radius:20px}
.player .play{width:54px;height:54px;border:3px solid #d5ef91;background:linear-gradient(#8ed234,#45880d 55%,#266009);box-shadow:inset 0 2px 3px #d8fd8b,0 3px 4px #4e6d2a55}
.player .wave{height:34px}
.player .speed{background:linear-gradient(#fff9e6,#f3ce88);border:2px solid #ffdc8d;border-radius:999px;font-size:15px;box-shadow:inset 0 1px 2px #fff3cc,0 2px 3px #5b290a88}
.player .time{font-size:13px;font-weight:750}
.instruction{font-weight:850;color:#54230c}
.quiz h2{color:#54230c;font-size:clamp(16px,4.6vw,20px)}
.choice{grid-template-columns:28px minmax(0,1fr);border:2px solid #fff3cf;border-radius:25px;background:linear-gradient(145deg,#fffdf0,#ffdfa5);box-shadow:inset 0 0 0 1px #c28a43,0 2px 3px #7f44195a}
.choice .radio{width:24px;height:24px;border:2px solid #bf8b3c;background:#fff8df}
.choice[data-state=correct]{background:linear-gradient(#e9ffc8,#b8e595);border-color:#85b858}
.choice[data-state=retry]{border-color:#be765e;background:#fff0df}
.choice[data-state=correct] .radio{background:#419f34;border-color:#3a8b2f}
.nav .gold{border:2px solid #ffdc8d;border-radius:999px}
@media(min-height:721px){.hero{min-height:180px}.hero .panda-art{max-height:26dvh}.choice{min-height:57px}}
@media(max-height:700px){.hero{padding:2px;gap:3px}.hero .panda-art{max-height:19dvh}.player{grid-template-columns:44px minmax(0,1fr);gap:3px;padding:3px}.player .play{width:44px;height:44px;border-width:2px}.player .wave{height:28px}.player .time{font-size:12px}.choice{padding:4px 9px;min-height:44px}.player .speed{font-size:13px}}

/* CI #284: recover 17px at 393x740; preserve readable text and targets. */
@media(min-height:701px) and (max-height:780px){
 .screen{gap:5px;padding-block:4px}
 .hero{min-height:155px}
 .hero .panda-art{max-height:21dvh}
 .player{padding:4px;gap:3px}
 .quiz{gap:5px}
 .choice{min-height:52px;padding-block:6px}
}

.heading .badge{background:linear-gradient(#a56a24,#65300a);border:1px solid #ffd391;color:#fff4d8;box-shadow:inset 0 1px 2px #ffd69a}
.instruction,.choice{font-weight:800}
.choice .ru{color:#4b190e}
.text-mode{color:#fff7e6;background:linear-gradient(#716352,#44392d);border-color:#e2c697;box-shadow:inset 0 1px 2px #ffecbb5e,0 2px 3px #88480e55}
`;const frame=document.createElement('div');frame.className='stage-shell';frame.innerHTML=MARKUP;root.append(style,frame);
 const screen=frame.querySelector('.screen'),heading=frame.querySelector('.heading');screen.prepend(streetReferenceArt('listening-banner','brand-art','Panda Street HSK 2 · '+opts.topic.join(' · '),opts.artwork?.['listening-banner']));heading.append(screen.querySelector('.badge'));const hero=frame.querySelector('.hero');hero.querySelector('img').replaceWith(streetReferenceArt('listening-panda','panda-art','',opts.artwork?.['listening-panda']));const nav=frame.querySelector('.nav'),counter=document.createElement('span');counter.className='nav-progress';counter.textContent='3/8';const navDots=document.createElement('span');navDots.className='nav-dots';navDots.setAttribute('aria-hidden','true');for(let i=1;i<=8;i++){const dot=document.createElement('i');dot.dataset.state=i<3?'prior':i===3?'current':'next';navDots.append(dot)}counter.append(navDots);style.textContent+="\n.nav-progress{display:grid;justify-items:center;gap:3px;line-height:1;font-size:17px}\n.nav-dots{display:flex;gap:2px}.nav-dots i{width:7px;height:7px;border-radius:50%;border:1px solid #aa783f;background:#cda16d}.nav-dots i[data-state=prior]{background:linear-gradient(#b1ed54,#39a700);border-color:#338800}.nav-dots i[data-state=current]{background:#ffd331;border-color:#d39700}\n.nav .gold{background:linear-gradient(#ffc45a,#b4610b 40%,#713006);border:2px solid #ffe18d;box-shadow:inset 0 0 0 1px #b96c13,inset 0 2px 3px #fff0ae,0 2px 3px #744010aa}\n.player .play{box-shadow:inset 0 2px 5px #efffc0,0 3px 4px #4e6d2a88}\n.player .speed{color:#59290c}\n.choice{box-shadow:inset 0 0 0 1px #c28a43,inset 0 2px 3px #fffbee,0 3px 4px #7f44195a}\n";nav.insertBefore(counter,nav.lastElementChild);nav.firstElementChild.textContent='‹ Назад';nav.lastElementChild.textContent='Далее ›';
 const status=root.getElementById('notice'),play=root.getElementById('play'),speedBtn=root.getElementById('speed'),time=root.getElementById('time'),wave=root.querySelector('.wave'),choices=[...root.querySelectorAll('.choice')];
 const nativeListeningArt=(rect)=>{
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),im=document.createElementNS(ns,'image');
   svg.setAttribute('viewBox',rect.join(' '));svg.setAttribute('preserveAspectRatio','xMidYMid meet');svg.setAttribute('class','native-listening-art');svg.setAttribute('aria-hidden','true');
   im.setAttribute('href',new URL('../docs/design-lock/references/hsk2-v1-part-01/03-listening.png',import.meta.url).href);im.setAttribute('width','941');im.setAttribute('height','1672');svg.append(im);return svg;
 };
 heading.querySelector('.book').replaceChildren(nativeListeningArt([70,235,144,132]));
 const instruction=root.querySelector('.instruction');instruction.replaceChildren(nativeListeningArt([83,778,132,107]),document.createTextNode(opts.instruction));
 if(opts.purple){
   screen.querySelector('.brand-art').replaceWith(streetBrand('brand-art'));
   heading.querySelector('.book').replaceChildren(streetIcon('headphones','gold'));
   instruction.replaceChildren(streetIcon('headphones'),document.createTextNode(opts.instruction));
   const title=document.createElement('strong');title.className='purple-listening-title';
   title.textContent='Упражнение '+(opts.listeningExercise+1);hero.before(title);
   const portrait=purpleArt('../panda-lesson1-03-listening.png',[357,444],[16,103,325,117]);
   portrait.classList.add('listening-approved-portrait');
   portrait.setAttribute('preserveAspectRatio','xMidYMin slice');
   hero.before(portrait);
   hero.querySelector('.panda-art').hidden=true;
   shell.dataset.purpleApproved='yes';
   screen.classList.add('purple-listening');
   // Retain the full live waveform instead of replacing it with a tiny static icon.
   for(const choice of choices)choice.querySelector('.radio').dataset.letter=choice.dataset.answer;
   paintButton(nav.firstElementChild,streetIcon('back','gold'));
   paintButton(nav.lastElementChild,streetIcon('next','gold'));
   style.textContent+=`
   .brand-art{height:clamp(32px,6dvh,52px);width:100%}
   .hero{display:block;min-height:0;background:#fff2c9}
   .hero .player{width:100%;background:#ffe5c0;color:#39190a}
   .hero [hidden],.listen-landscape,.listen-bamboo{display:none!important}
   .heading{background:#ffde8d;color:#39190a;text-shadow:none}
   .heading h1{color:#39190a}
   .purple-listening .heading{position:relative;background:none;border:0;box-shadow:none;min-height:44px}
   .purple-listening .heading{justify-content:center;background:linear-gradient(#fff9e7,#ffda87);border:1px solid #d5a252;border-radius:16px}.purple-listening .heading .book svg{width:32px;height:32px}.purple-listening .heading .badge{display:none}
   .listening-approved-portrait{display:block;width:100%;height:clamp(50px,13dvh,120px);flex:none;border:1px solid #d59a50;border-radius:12px;background:#4f221d}
   .purple-listening .instruction .street-live-icon{width:27px;height:27px;flex:none}
   .purple-listening .wave{color:#922ac6}
   .purple-listening .wave .street-live-icon{height:27px}
   .purple-listening .listen-lock-art{width:19px;height:19px}
   .purple-listening .purple-listening-title{display:grid;place-items:center;position:relative;min-height:44px;color:#681594;font-size:16px;border-radius:24px;background:linear-gradient(#f6d8ff,#e6aefb);border:1px solid #c17dde}
   .purple-listening-title svg{position:absolute;height:100%;width:100%}
   .purple-listening .wave > svg{display:block;width:100%;height:100%;min-height:23px}
   .purple-listening .hero .player{display:grid;grid-template-columns:clamp(54px,18vw,72px) minmax(0,1fr) max-content;gap:4px;align-items:center}
   .purple-listening .player .play{position:relative;grid-column:1;grid-row:1;width:100%;height:clamp(48px,8dvh,66px)}
   .purple-listening .player .wave{grid-column:2;grid-row:1}
   .purple-listening .player .time{grid-column:3;grid-row:1;color:#39190a;padding-inline:3px;font-size:clamp(11px,3.8vw,16px)}
   .purple-listening .player .speed{grid-column:1/-1;min-height:44px}
   .purple-listening .choice .radio{width:24px;border:0;box-shadow:none;background:none;color:inherit;font-weight:900}
   .purple-listening .choice .radio:empty::after{content:attr(data-letter)}
   .purple-listening .player .play:has(svg){background:transparent;border:0;box-shadow:none;padding:0}
   .purple-listening .player .play svg{display:block;width:100%;height:100%}
   .purple-listening .nav .purple-art-button{background:none;border:0;box-shadow:none;font-size:0;padding:0}
   .purple-listening .nav .purple-art-button svg{display:block;width:100%;height:44px}
   .purple-listening .nav-dots i[data-state=current]{background:#8c1ac6;border-color:#712b97}
   .purple-listening .hero .player{grid-template-columns:52px minmax(0,1fr) max-content 61px}
   .purple-listening .player .speed{grid-column:4;grid-row:1;min-height:44px;padding:2px}
   .purple-listening .player .time{font-size:clamp(11px,3vw,14px)}
   @media(max-height:780px){
     .purple-listening .purple-listening-title{min-height:26px}
     .listening-approved-portrait{height:clamp(55px,10.5dvh,82px)}
   }

   `;
 }
 const listeningSource='../panda-lesson1-03-listening.png';
 const listeningArt=rect=>purpleArt(listeningSource,[357,444],rect);
 if(opts.purple){
   const brand=screen.querySelector('.brand-art');
   const originalBrand=listeningArt([0,0,357,30]);
   originalBrand.dataset.listeningSkin='brand';
   originalBrand.classList.add('brand-art','original-listening-brand');
   originalBrand.setAttribute('role','img');
   originalBrand.setAttribute('aria-label','Panda Street HSK2');
   originalBrand.removeAttribute('aria-hidden');
   brand.replaceWith(originalBrand);
   const band=document.createElement('div');band.className='listening-stage-band';
   const left=listeningArt([0,30,99,29]),right=listeningArt([258,30,99,29]);
   const badge=heading.querySelector('.badge');badge.textContent='Урок '+(document.body.dataset.streetLessonNumber||'1')+' · 3/8';
   band.append(left,badge,right);heading.before(band);
   const titleIcon=listeningArt([47,58,53,37]);
   titleIcon.dataset.listeningSkin='headphones';
   heading.querySelector('.book').replaceChildren(titleIcon);
   const zh=document.createElement('span');zh.className='listening-cn-title';zh.lang='zh-Hans';zh.textContent='听力';heading.append(zh);
   const portrait=screen.querySelector('.listening-approved-portrait');
   portrait.setAttribute('preserveAspectRatio','xMidYMid slice');
   portrait.dataset.listeningSkin='portrait';
   for(const [button,rect,kind] of [[nav.firstElementChild,[23,395,64,43],'back'],[nav.lastElementChild,[269,395,64,43],'next']]){
     const art=listeningArt(rect);art.dataset.listeningSkin=kind;art.style.clipPath='inset(5% 4% 5% 4% round 99px)';button.replaceChildren(art);
   }
   screen.style.setProperty('--listening-frame','url("'+new URL('../docs/design-lock/lesson1-purple/panda-lesson1-03-listening.png',import.meta.url).href+'")');
 }
 const nativePlay=()=>{
   if(!opts.purple){play.replaceChildren(nativeListeningArt([366,472,146,146]));return}
   const art=streetIcon('play','purple');
   art.dataset.listeningSkin='play';
   play.replaceChildren(art);
 };
 nativePlay();
 style.textContent+=`
.brand-art,.panda-art{filter:none;object-fit:contain}
.heading .book{background:none;border:0;box-shadow:none;padding:0}
.heading .book .native-listening-art{width:100%;height:100%}
.player{background:linear-gradient(180deg,#f6bd51,#b87115 12%,#8d4709 52%,#652706 90%,#bb7115);box-shadow:inset 0 0 0 1px #a95b15,inset 0 2px 3px #fff3a7,0 3px 4px #76400b88}
.player .play:has(.native-listening-art){padding:0;border:0;box-shadow:none;background:none;overflow:hidden}
.player .play .native-listening-art{display:block;width:100%;height:100%}
.instruction{display:flex;align-items:center;justify-content:center;gap:6px;border:3px double #c58f4a;background:linear-gradient(#fffdf1,#ffdfa5);line-height:1.13}
.instruction .native-listening-art{width:clamp(25px,9vw,38px);height:auto;flex:none}
.choice .radio{box-shadow:inset 0 1px 3px #a4773344}
.choice .ru{font-weight:850;font-size:clamp(17px,5.2vw,23px)}
.text-mode{border-color:#ffedc5;box-shadow:inset 0 0 0 1px #a49378,inset 0 2px 3px #fff9db99,0 3px 3px #88480e66;font-weight:850}
@media(max-height:700px){.instruction{border-width:2px;gap:4px}.instruction .native-listening-art{width:25px}}
`;
let heard=false,revealed=false,running=false,rate=1,token=0;const durations=[];
 const textMode=document.createElement('button');textMode.type='button';textMode.className='text-mode';textMode.textContent='Показать текст';textMode.setAttribute('aria-label','Не воспроизводится? Открыть текст');
 const transcript=document.createElement('div');transcript.hidden=true;transcript.className='transcript';transcript.textContent=opts.lines.map(x=>x[0]+' · '+x[1]+' · '+x[2]).join(' / ');status.before(textMode,transcript);
 const lockArt=opts.purple?streetIcon('book'):nativeListeningArt([218,1392,76,88]);lockArt.classList.add('listen-lock-art');textMode.prepend(lockArt);
 const landscape=nativeListeningArt([700,366,240,92]);landscape.classList.add('listen-landscape');hero.append(landscape);
 const bamboo=nativeListeningArt([0,1331,99,167]);bamboo.classList.add('listen-bamboo');screen.append(bamboo);
 style.textContent+=`
.screen{position:relative;isolation:isolate}
.hero{position:relative;isolation:isolate;overflow:hidden}
.hero .listen-landscape{position:absolute;right:0;top:0;width:27%;height:auto;z-index:-1;pointer-events:none}
.screen .listen-bamboo{position:absolute;left:1px;bottom:55px;width:clamp(20px,7vw,32px);height:auto;z-index:-1;pointer-events:none}
.heading{background:linear-gradient(#ecaa41,#9e4c08 34%,#653006 80%,#a96012);border-color:#ffe49a;box-shadow:inset 0 0 0 1px #a95b15,inset 0 0 0 2px #ffd06a,inset 0 3px 3px #fff3c188,0 3px 4px #71360466}
.heading h1{font-size:clamp(19px,6.1vw,27px);line-height:1.04;font-weight:900}
.choice{background:linear-gradient(180deg,#fffef7,#fff1ce 42%,#ffdfa5 88%,#ffedc5);border-color:#fff8df;box-shadow:inset 0 0 0 1px #c38949,inset 0 2px 4px #fffef1,0 3px 4px #8f4b1544}
.choice[data-state=correct]{background:linear-gradient(#f5ffe2,#b8e595);border-color:#85b858}
.choice[data-state=retry]{background:#fff0df;border-color:#be765e}
.choice .ru{color:#4b160b;font-size:clamp(18px,5.7vw,25px);line-height:1.12}
.text-mode{display:flex;align-items:center;justify-content:center;gap:6px;border-radius:999px;background:linear-gradient(#a7a29a,#77736e 42%,#484540 80%,#625b50);box-shadow:inset 0 0 0 1px #9b8366,inset 0 2px 4px #fff8df88,0 3px 4px #88480e66}
.text-mode .listen-lock-art{width:24px;height:24px;flex:none}
.alternate{align-self:center;min-height:44px;padding:3px 14px;border:0;background:transparent;box-shadow:none;text-decoration:underline;color:#693428;font-size:13px;font-weight:800}

/* Reference gold enamel: layered bright rim and specular highlight, with real labels. */
.nav .gold{
 background:linear-gradient(180deg,#ffc94d 0%,#e49328 8%,#a65008 28%,#713006 61%,#542003 85%,#a8590a 100%);
 border-color:#ffe8a0;
 box-shadow:inset 0 0 0 1px #b66a12,inset 0 0 0 2px #ffc34e,inset 0 3px 4px #fff3c199,inset 0 -2px 3px #f49a20,0 3px 4px #71360477;
 color:#fff9e6;font-weight:900;text-shadow:0 1px 2px #512003;
}
.nav .gold:active{transform:translateY(1px);filter:brightness(.93)}
.nav-progress{font-weight:900;color:#4b190e}
.nav-dots i[data-state=current]{box-shadow:0 0 0 1px #ffefb0,0 0 4px #ffad00}

`;
 if(opts.purple)style.textContent+=`
   .screen.purple-listening .hero{border:2px solid #d5a252;border-radius:20px;padding:4px;background:linear-gradient(#fff9e7,#ffdfa5)}
   .screen.purple-listening .hero .player{border:2px solid #e6bc76;background:linear-gradient(#fff7df,#ffd99a);box-shadow:inset 0 1px 3px #fff,0 2px 3px #8f4b1544}
   .purple-listening .player .speed{background:linear-gradient(#fff4ff,#e2b0fa);color:#4d0093;border:2px solid #c66be4;box-shadow:inset 0 1px 2px #fff,0 2px 2px #8f4b1544}
   .purple-listening .choice .radio{color:#763394}
   .purple-listening .choice[data-state=correct] .radio{color:#236c23}
   .purple-listening .choice[data-state=retry] .radio{color:#8e3029}
   .purple-listening .text-mode{background:linear-gradient(#fff8e6,#ffdfa5);color:#54230c;border:2px solid #d5a252;text-shadow:none}
 `;
 if(opts.purple)style.textContent+=`
   .stage-shell:has(.purple-listening){padding:0;background:#ffe4ad}
   .screen.purple-listening{border:7px solid #d38c29;border-image:var(--listening-frame) 11 11 11 11 stretch;border-radius:20px;padding:0 4px 4px;gap:3px;min-height:100dvh;background:linear-gradient(90deg,#ffdfa4,#ffefcc 9%,#fff0cf 91%,#efb45e);box-shadow:none}
   .purple-listening .original-listening-brand{height:auto;max-height:none;aspect-ratio:357/30;display:block;width:calc(100% + 8px);margin:-4px -4px 0;outline:none;border-radius:0}
   .listening-stage-band{position:relative;isolation:isolate;width:100%;height:clamp(23px,3.8dvh,34px);display:flex;align-items:center;justify-content:center;flex:none;overflow:hidden;border-radius:0 0 11px 11px;background:linear-gradient(#563024,#a55b29 58%,#e0a14c)}
   .listening-stage-band>svg{position:absolute;z-index:-1;top:0;width:28%;height:100%;pointer-events:none}
   .listening-stage-band>svg:first-child{left:0}
   .listening-stage-band>svg:last-child{right:0}
   .listening-stage-band .badge{min-width:43%;white-space:nowrap;color:#39190a;font-size:clamp(14px,4.2vw,19px);padding:2px 12px;border:1px solid #b67328;background:linear-gradient(#fffdf0,#ffe5a7 70%,#ffd17f);box-shadow:inset 0 1px 2px #fff,0 1px 3px #64341b}
   .screen.purple-listening .heading{flex:none;min-height:36px;border:2px solid #d79835;border-radius:999px;background:linear-gradient(#fffdf0,#ffefbb 56%,#ffd48a);box-shadow:inset 0 1px 2px white,0 2px 2px #9f571e99;padding:1px 5px}
   .purple-listening .heading h1{font-size:clamp(18px,5.7vw,25px);text-shadow:none;text-align:center}
   .purple-listening .heading .book{width:clamp(32px,12vw,50px);height:auto;min-height:0}
   .purple-listening .heading .book svg{display:block;width:100%;height:auto}
   .listening-cn-title{font-size:clamp(14px,4.3vw,20px);font-weight:850}
   .purple-listening .purple-listening-title{min-height:27px;border-radius:999px;box-shadow:inset 0 1px 2px #fff,0 2px 3px #9f571e44}
   .purple-listening .listening-approved-portrait{height:clamp(50px,13dvh,120px);background:#4f221d}
   .screen.purple-listening .hero{padding:1px;border-radius:999px}
   .screen.purple-listening .hero .player{border-radius:999px;padding:3px}
   .purple-listening .player .play{height:48px;min-height:44px}
   .purple-listening .choice{border-radius:999px;min-height:44px;padding-block:4px}
   .purple-listening .choice[data-state=correct]{background:linear-gradient(#f2ffbe,#a9ed51 58%,#8bd832);border-color:#7bbd24}
   .purple-listening .choice[data-state=correct] .radio{color:#236c23}
   .purple-listening .text-mode{min-height:44px}
   .purple-listening .nav .purple-art-button{width:clamp(65px,27vw,105px);min-width:0}
   .purple-listening .nav .purple-art-button svg{height:44px;max-width:100%}
   @media(max-height:780px){
     .screen.purple-listening{border-width:5px;padding-inline:3px;gap:2px}
     .purple-listening .original-listening-brand{margin-top:-3px}
     .listening-stage-band{height:23px}
     .listening-stage-band .badge{font-size:14px;padding-block:1px}
     .purple-listening .listening-approved-portrait{height:clamp(50px,10.5dvh,82px)}
     .purple-listening .choice .ru{font-size:clamp(16px,4.8vw,20px)}
   }
 `;
 if(opts.purple)style.textContent+=`
   /* CI592 visual audit: full-width approved portrait and readable playback. */
   .screen.purple-listening .listening-approved-portrait{
     display:block;width:100%;height:auto;aspect-ratio:325/117;
     max-height:clamp(72px,18dvh,150px);overflow:hidden;
     border:2px solid #fff0c8;border-radius:17px;
   }
   .screen.purple-listening .player{
     grid-template-columns:clamp(47px,15vw,61px) minmax(0,1fr) max-content 61px;
     gap:3px;
   }
   .screen.purple-listening .player .wave{
     display:flex;align-items:center;justify-content:center;gap:2px;
     height:34px;color:#9718d1;min-width:0;
   }
   .screen.purple-listening .player .wave i{
     flex:1 1 3px;max-width:4px;min-width:1px;
     background:currentColor;border-radius:3px;
   }
   .screen.purple-listening .quiz{
     align-content:center;gap:clamp(8px,2.1dvh,18px);
   }
   .screen.purple-listening .choice{
     min-height:clamp(44px,6.6dvh,59px);
     grid-template-columns:27px minmax(0,1fr);
   }
   .screen.purple-listening .choice .ru{
     font-size:clamp(16px,5vw,22px);line-height:1.13;
   }
   .screen.purple-listening .instruction{
     font-size:clamp(15px,4.6vw,19px);padding:5px 6px;
   }
   @media(max-height:700px){
     .screen.purple-listening .listening-approved-portrait{height:clamp(55px,10.5dvh,82px);max-height:none}
     .screen.purple-listening .quiz{gap:5px}
     .screen.purple-listening .choice{min-height:44px}
     .screen.purple-listening .player{grid-template-columns:44px minmax(0,1fr) max-content 56px}
     .screen.purple-listening .player .wave{height:29px;gap:1px}
   }
 `;
 if(opts.purple)style.textContent+=`
   /* CI614: remove the obsolete 180px hero minimum after separating
      the portrait from the playback controls. Retain the actual controls. */
   .screen.purple-listening .hero{min-height:0;flex:0 0 auto;grid-template-columns:minmax(0,1fr)}
   .screen.purple-listening .hero .player{min-height:52px;grid-column:1/-1}
   .screen.purple-listening .hero .panda-art[hidden]{display:none}
   @media(max-height:780px){
     .screen.purple-listening .listening-approved-portrait{height:clamp(64px,12dvh,94px);max-height:94px;aspect-ratio:auto}
     .screen.purple-listening .quiz{gap:5px;align-content:space-evenly;min-height:0}
     .screen.purple-listening .choice{min-height:44px;padding-block:4px}
     .screen.purple-listening .instruction{padding-block:3px;margin:0}
     .screen.purple-listening .hero .player{padding:2px;min-height:48px}
   }
 `;
 const playLabel=opts.dialog?'Воспроизвести диалог':'Воспроизвести фразу';
 play.setAttribute('aria-label',playLabel);
 root.querySelector('.quiz h2').remove();
 choices.forEach((choice,index)=>{choice.querySelector('.ru').textContent=opts.choices[index]});
 if(opts.alternate){
   const alternate=document.createElement('button');
   alternate.type='button';alternate.className='alternate';alternate.textContent=opts.alternateLabel;
   alternate.onclick=opts.alternate;textMode.after(alternate);
 }
 const enable=()=>choices.forEach(b=>b.disabled=false);const resetPlay=()=>{running=false;nativePlay();play.setAttribute('aria-label',playLabel);wave.dataset.playing='false';speedBtn.disabled=false;};
 const showText=()=>{heard=false;revealed=true;transcript.hidden=false;enable();status.textContent='Режим чтения: результат не засчитывается как аудирование.';};textMode.onclick=showText;
 status.textContent=opts.available?'':'Озвучка пока недоступна. Можно открыть текст.';play.disabled=!opts.available;choices.forEach(b=>b.disabled=opts.available);if(!opts.available)showText();
 speedBtn.onclick=()=>{if(running)return;rate=rate===1?.9:1;speedBtn.textContent='×'+rate.toFixed(1)};
 play.onclick=()=>{if(running){token++;opts.stop();heard=false;resetPlay();return;}const id=++token;heard=false;choices.forEach(b=>b.disabled=!revealed);running=true;play.textContent='■';play.setAttribute('aria-label','Остановить воспроизведение');wave.dataset.playing='true';speedBtn.disabled=true;const ok=opts.play(status,()=>{if(id!==token)return;heard=!revealed;resetPlay();enable();},rate,()=>{if(id!==token)return;resetPlay();showText();},(index,current,duration)=>{if(id!==token)return;if(Number.isFinite(duration)&&duration>0)durations[index]=duration;const elapsed=durations.slice(0,index).reduce((a,b)=>a+(b||0),0)+current;const total=opts.lines.every((_,i)=>Number.isFinite(durations[i]))?durations.reduce((a,b)=>a+b,0):NaN;time.textContent=fmt(elapsed)+' / '+fmt(total)});if(!ok){resetPlay();showText()}};
 for(const b of choices)b.onclick=()=>{for(const other of choices){delete other.dataset.state;other.setAttribute('aria-pressed','false');other.querySelector('.radio').textContent=''}const correct=b.dataset.answer==='B';b.dataset.state=correct?'correct':'retry';b.setAttribute('aria-pressed','true');if(correct){b.querySelector('.radio').textContent='✓';if(heard&&!revealed)opts.success();revealed=true;transcript.hidden=false;status.textContent='Верно! '+opts.answer[0]+' — '+opts.answer[2];}else status.textContent='Попробуй ещё раз. Обрати внимание на ответ.';};
 root.getElementById('prev').onclick=opts.back;root.getElementById('next').onclick=opts.next;return root;
}
