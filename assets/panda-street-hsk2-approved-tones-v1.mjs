import {estimatePitch, analyseContour} from './panda-tone-analytics-v457.mjs';
import {analyseRecordedBlob} from './panda-tone-recording-analysis-v465.mjs';
import {paintButton, purpleArt, streetBrand, streetIcon} from './panda-street-hsk2-purple-art.mjs';
import {streetReferenceArt} from './panda-street-hsk2-ref-art.mjs';
// Approved Stage 4. Recording is local, scores stay unavailable until a verified acoustic assessor is integrated.
const CSS="\n*{box-sizing:border-box}:host{display:block;background:#63401e;margin:0;color:#301a0f;font:16px/1.2 system-ui,sans-serif}.stage-shell{max-width:480px;min-height:100dvh;margin:auto;padding:5px;background:linear-gradient(145deg,#fff1ce,#b67b3f 45%,#fff0c8 80%,#a56b31);display:flex}.screen{min-width:0;flex:1;display:flex;flex-direction:column;min-height:calc(100dvh - 10px);padding:10px 11px 8px;border:2px solid #fff3da;border-radius:26px;background:radial-gradient(ellipse at 30% 0%,#fffaf0 0%,#fff1dc 55%,#f1d4ae 100%);box-shadow:inset 0 0 0 2px #a67c50,0 1px 5px #442109;gap:8px}button{font:inherit;cursor:pointer}.badge{align-self:center;min-width:145px;text-align:center;padding:4px 12px;color:#fff4df;background:linear-gradient(#aa6b3e,#6f3519);box-shadow:inset 0 1px 1px #e6b47f;border-radius:25px;font-weight:800;font-size:17px}.heading{display:flex;align-items:center;gap:8px;min-width:0}.heading h1{font-size:clamp(17px,5vw,23px);line-height:1.15;margin:0;font-weight:850;letter-spacing:-.035em}.gold{background:linear-gradient(#e9b46b,#a8651f 48%,#60300e);color:#fff7e2;border:1.5px solid #ffdfa3;box-shadow:inset 0 1px 2px #fff3be,0 2px 3px #8e592e77;border-radius:24px;min-height:44px;display:grid;place-items:center;flex:none;text-shadow:0 1px 2px #6c3815}.gold:active{transform:translateY(2px);box-shadow:inset 0 0 2px #714318}.gold:focus-visible{outline:3px solid #2664af;outline-offset:2px}.book{width:47px;height:47px}.book svg{width:28px;height:28px}.tones{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid #dfbf92;border-radius:12px;overflow:hidden;background:linear-gradient(#fff9ee,#ffefd1);box-shadow:0 2px 3px #9b653831}.tone{padding:9px 3px 7px;text-align:center;min-width:0;font-weight:800;border-right:1px solid #dfbf92}.tone:last-child{border:0}.tone span{display:block;color:#301a0f;font-size:15px}.tone svg{display:block;width:100%;height:64px;max-height:12dvh;margin:auto}.tone small{font-size:12px;display:block;line-height:1}.phrase{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:82px;padding:4px 0}.hanzi{font:900 clamp(29px,9vw,43px)/1.15 \"Noto Serif CJK SC\",\"Noto Sans CJK SC\",serif;letter-spacing:-.05em;white-space:nowrap}.py{font-size:clamp(18px,5vw,23px);font-weight:550}.record{display:grid;grid-template-columns:minmax(0,1fr) clamp(82px,25vw,112px) minmax(0,1fr);align-items:center;justify-items:center;gap:5px}.mic{width:100%;aspect-ratio:1;border-radius:50%;border:3px solid #ffecbb;box-shadow:0 0 0 2px #9e6027,inset 0 0 0 3px #ca924e,0 3px 6px #7f4b24aa}.mic svg{width:53%;height:53%}.mic[data-recording=true]{background:linear-gradient(#e9896d,#a23422);box-shadow:0 0 0 2px #a23422,inset 0 0 0 3px #f4bb98,0 3px 6px #7f4b24aa}.wave{display:flex;gap:3px;align-items:center;justify-content:center;color:#bc884a;width:100%;height:48px}.wave i{display:block;width:3px;border-radius:2px;background:currentColor}.wave[data-recording=true] i{animation:beat .55s infinite alternate}.wave i:nth-child(3n){animation-delay:.2s}@keyframes beat{to{transform:scaleY(.35)}}.score{width:clamp(64px,21vw,88px);aspect-ratio:1;border-radius:50%;border:3px solid #ac9067;box-shadow:inset 0 0 0 2px #fff8e6,0 2px 3px #9b653831;background:linear-gradient(#fffaf0,#f4e3bf);display:flex;align-items:center;justify-content:center;flex-direction:column;color:#695132}.score strong{font-size:25px;line-height:1}.score span{font-size:11px;line-height:1.1;text-align:center}.listen{margin:3px auto 0;width:78%;font-size:16px;font-weight:800;padding:6px}.tip{display:flex;align-items:center;gap:6px;font-size:clamp(12px,3.45vw,15px);line-height:1.24;background:#fff0d6;border:1px solid #dfbf92;border-radius:10px;padding:8px;color:#573419}.tip b{color:#a33625;font-size:20px;flex:none}.notice{font-size:12px;text-align:center;color:#76431f;margin:0;line-height:1.2}.notice:empty{display:none}.recorded{width:100%;height:44px}.recorded[hidden]{display:none}.nav{display:flex;justify-content:space-between;margin-top:auto}.nav button{width:56px;height:44px;font-size:30px;font-weight:800;line-height:1}@media(max-height:700px){.screen{gap:5px;padding:7px 8px 6px}.book{width:43px;height:43px}.tone{padding:5px 3px}.tone svg{height:48px}.phrase{min-height:70px}.tip{padding:5px}.record{grid-template-columns:1fr 79px 1fr}.score{width:66px}.listen{margin-top:0}}@media(prefers-reduced-motion:reduce){.wave i{animation:none!important}}\n\n.listen-row{display:flex;align-items:center;gap:6px;justify-content:center}.listen-row .listen{margin:0;width:auto;flex:1}.rate{min-width:55px}.extra{background:none;border:0;color:#76431f;font-size:12px;min-height:44px;text-decoration:underline}.listen:disabled,.mic:disabled{opacity:.55;cursor:not-allowed}.hanzi{white-space:normal;text-align:center}.py{text-align:center}.recorded{display:block}.recorded[hidden]{display:none}";
const MARKUP="<section class=\"screen\"><div class=\"badge\">Этап 4 / 8</div><div class=\"heading\"><div class=\"gold book\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\"><rect x=\"9\" y=\"3\" width=\"6\" height=\"12\" rx=\"3\"/><path d=\"M5 11v1a7 7 0 0 0 14 0v-1M12 19v3M8 22h8\"/></svg></div><h1>Произношение и тоны</h1></div><div class=\"tones\" aria-label=\"Четыре тона\"><div class=\"tone\"><span>1-й</span><small style=\"color:#245eb7\">ˉ</small><svg viewBox=\"0 0 70 60\" role=\"img\" aria-label=\"Высокий ровный тон\"><path d=\"M8 22H62\" stroke=\"#245eb7\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/></svg></div><div class=\"tone\"><span>2-й</span><small style=\"color:#228244\">´</small><svg viewBox=\"0 0 70 60\" role=\"img\" aria-label=\"Восходящий тон\"><path d=\"M8 49Q32 37 62 12\" stroke=\"#228244\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/></svg></div><div class=\"tone\"><span>3-й</span><small style=\"color:#d27d24\">ˇ</small><svg viewBox=\"0 0 70 60\" role=\"img\" aria-label=\"Низкий тон, в изоляции нисходяще-восходящий\"><path d=\"M8 24Q34 73 62 24\" stroke=\"#d27d24\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/></svg></div><div class=\"tone\"><span>4-й</span><small style=\"color:#b82e2d\">`</small><svg viewBox=\"0 0 70 60\" role=\"img\" aria-label=\"Резко нисходящий тон\"><path d=\"M8 11Q43 19 62 51\" stroke=\"#b82e2d\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/></svg></div></div><div class=\"phrase\"><div class=\"hanzi\" lang=\"zh-Hans\">最近怎么样？</div><div class=\"py\">Zuìjìn zěnmeyàng?</div></div><div class=\"record\"><div class=\"wave\" id=\"wave\" aria-hidden=\"true\"><i style=\"height:8px\"></i><i style=\"height:14px\"></i><i style=\"height:25px\"></i><i style=\"height:35px\"></i><i style=\"height:19px\"></i><i style=\"height:11px\"></i><i style=\"height:26px\"></i><i style=\"height:39px\"></i><i style=\"height:19px\"></i><i style=\"height:10px\"></i><i style=\"height:5px\"></i></div><button class=\"gold mic\" id=\"mic\" aria-label=\"Записать произношение\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\"><rect x=\"8\" y=\"2\" width=\"8\" height=\"14\" rx=\"4\"/><path d=\"M4 10v2a8 8 0 0 0 16 0v-2M12 20v3M7 23h10\"/></svg></button><div class=\"score\" aria-label=\"Оценка пока недоступна\"><strong>—</strong><span>Нет<br>оценки</span></div></div><button class=\"gold listen\" id=\"listen\">▶ &nbsp; Слушать эталон</button><audio class=\"recorded\" id=\"recorded\" controls hidden></audio><p class=\"notice\" role=\"status\" id=\"status\"></p><div class=\"tip\"><b>💋</b><span><strong>Совет:</strong> zěn (3-й тон) — держи голос низко, me — нейтральный тон, yàng (4-й тон) — чёткое падение.</span></div><nav class=\"nav\"><button class=\"gold\" id=\"prev\" aria-label=\"Назад\">‹</button><button class=\"gold\" id=\"next\" aria-label=\"Далее\">›</button></nav></section>";
export function mountApprovedTones(host,opts){
 const shell=document.createElement('div');shell.className='approved-tones-host';host.append(shell);const root=shell.attachShadow({mode:'open'});const style=document.createElement('style');style.textContent=CSS+`
.screen{padding:5px 7px;gap:7px;background:radial-gradient(ellipse at 50% 20%,#fff7dd,#f3d09a);border-radius:18px}
.brand-art{width:100%;aspect-ratio:941/232;display:block;border-radius:12px;flex:none}.heading{background:linear-gradient(#b9772a,#723600);border:2px solid #ffc85d;border-radius:28px;color:#fff4db;min-height:44px;padding:3px 6px}.heading h1{flex:1;font-size:clamp(16px,4.6vw,23px)}.heading .book{width:35px;height:35px;min-height:35px}.badge{min-width:0;font-size:12px;padding:5px 8px;white-space:nowrap}
.phrase{display:grid;grid-template-columns:30% minmax(0,1fr);gap:4px 8px;align-content:center;min-height:90px;flex:1;border:1px solid #dcac62;border-radius:14px;background:#fff3d4;padding:5px;justify-items:center}
.panda-art{grid-row:1/4;display:block;width:100%;max-height:19dvh}.hanzi,.py,.translation{grid-column:2}.hanzi{font-size:clamp(23px,7vw,36px)}.py{background:#e2edaf;padding:2px 6px;border-radius:12px;font-size:clamp(15px,4.4vw,20px)}.translation{font-size:16px;font-weight:750;text-align:center}
.tones{border:2px solid #d9ad68}.tone svg{height:48px}.record{display:flex;justify-content:center;gap:8px}.record .wave{height:25px;max-width:90px}.score{width:auto;aspect-ratio:auto;border-radius:14px;padding:4px 8px;flex-direction:row;gap:5px}.score strong{font-size:17px}.score span br{display:none}
.listen-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.listen-row button{width:100%;height:auto;min-height:44px;aspect-ratio:auto;border-radius:18px;font-size:15px;font-weight:800;padding:6px}.listen-row .mic{display:flex;gap:5px;align-items:center;justify-content:center;border:1px solid #b2d76a;background:linear-gradient(#a0d938,#3a7c12);box-shadow:0 2px 3px #a16c40}.listen-row .mic svg{width:22px;height:22px}
.listen-row .listen{background:linear-gradient(#9bce2a,#438517);color:#fff}.listen-row .rate,.listen-row .analysis{background:linear-gradient(#fff8df,#ffde9e);color:#51290f;border:1px solid #d2a361;text-shadow:none}
.recorded{display:none!important}.record-preview{min-height:44px;border-radius:18px;background:linear-gradient(#fff8df,#ffde9e);border:1px solid #d2a361;font-weight:750;color:#51290f}.record-preview[hidden],.tip[hidden],.py[hidden]{display:none}
.nav button{width:auto;min-width:100px;font-size:16px;padding:5px 12px}.nav{align-items:center;gap:5px}.nav-progress{font-size:18px;font-weight:850}.extra{min-height:44px}
@media(max-height:700px){.screen{gap:4px;padding:5px 6px}.brand-art{max-height:78px}.phrase{min-height:75px}.panda-art{max-height:15dvh}.tone{padding:3px}.tone svg{height:36px}.extra{min-height:44px}}

.screen{border-color:#ffda82;box-shadow:inset 0 0 0 2px #ad651d;background:radial-gradient(ellipse at 70% 22%,#fff5ce,#efc181 75%,#c47b3a)}
.brand-art{object-fit:contain;filter:saturate(1.13) contrast(1.04);outline:1px solid #ffd47c}
.panda-art{object-fit:contain;filter:saturate(1.12) contrast(1.04)}
.heading,.nav .gold{box-shadow:inset 0 1px 2px #ffe4a8cc,0 3px 4px #88480e66}

.phrase,.tones{border-color:#ffe7a4;background:linear-gradient(145deg,#fff9e9,#ffe4b2);box-shadow:inset 0 0 0 1px #b97831,0 3px 5px #864b2255}
.hanzi{font-size:clamp(29px,8.5vw,41px);color:#4b190e}
.listen-row :is(.listen,.mic){border-color:#e4ff9d;background:linear-gradient(#8bc943,#3f7919);box-shadow:inset 0 1px 2px #d8fd8b,0 2px 3px #4e6d2a55}
.tone-guide{font-size:13px;font-weight:800;text-align:center;color:#45651a;margin:0}

/* CI #276 visual comparison: syllable-level lexical tone guide, never
   a fabricated F0 measurement. Larger portrait and original gold controls. */
.phrase{grid-template-columns:34% minmax(0,1fr);gap:3px 5px}
.phrase .panda-art{height:100%;max-height:24dvh;object-fit:contain}
.phrase .hanzi{font-size:clamp(29px,8.5vw,41px);line-height:1.13}
.tone-guide{border:1px solid #c7d878;border-radius:999px;background:linear-gradient(#f5fad1,#dce89a);padding:3px 5px;color:#36530e;line-height:1.15}
.tones{grid-template-columns:repeat(var(--syllables,4),minmax(0,1fr));border-radius:14px}
.tone{padding:5px 2px}
.tone span{font-size:clamp(17px,4.7vw,21px);line-height:1.12;color:#4b190e}
.tone small{font-size:11px;font-weight:750;margin:3px 0;padding:2px 1px;border-radius:8px;background:#ffe8b6;color:#63320d!important}
.tone[data-lexical-tone="2"] small{background:#e2edaf}
.tone svg{height:48px}
.tone[data-lexical-tone="0"] small{background:#eee3d1}
.listen-row :is(.listen,.mic){border:2px solid #e4ff9d;border-radius:19px;background:linear-gradient(#8ed234,#45880d 55%,#266009);box-shadow:inset 0 1px 3px #d8fd8b,0 3px 4px #4e6d2a55}
.listen-row :is(.rate,.analysis){border:2px solid #ffdc8d;box-shadow:inset 0 1px 2px #fff3cc,0 2px 3px #8f4b1544}
@media(max-height:700px){.phrase .panda-art{max-height:15dvh}.tone-guide{padding:2px 3px;font-size:12px}.tone{padding:3px 1px}.tone span{font-size:17px}.tone small{margin:2px 0;font-size:10px}.tone svg{height:34px}}

/* CI #284: desktop uses the same bounded lesson column; remove decorative
   height, not syllable labels or interactive controls. */
@media(min-width:900px) and (max-height:850px){
 .screen{gap:4px;padding-block:4px}
 .brand-art{max-height:94px}
 .phrase .panda-art{max-height:18dvh}
 .tone svg{height:42px}
 .tone{padding-block:3px}
 .tone-guide{padding-block:2px}
}

.heading .badge{background:linear-gradient(#6ba836,#2e610b);border:1px solid #e1ef9c;color:#fff4d8;box-shadow:inset 0 1px 2px #f3ffc188}
.phrase .py{justify-self:center;border-radius:999px;padding-inline:8px;background:linear-gradient(90deg,#eef2bd,#dbe79e,#eef2bd)}
.phrase .hanzi{font-family:"Noto Serif CJK SC",Georgia,serif}
.tone-guide{color:#fffbea;background:linear-gradient(#679428,#3a680d);border-color:#daef91}
.tone svg{background:linear-gradient(transparent 24%,#d1aa6636 25% 27%,transparent 28% 49%,#d1aa6636 50% 52%,transparent 53% 74%,#d1aa6636 75% 77%,transparent 78%)}
`;const frame=document.createElement('div');frame.className='stage-shell';frame.innerHTML=MARKUP;root.append(style,frame);
 const mic=root.getElementById('mic'),status=root.getElementById('status'),wave=root.getElementById('wave'),player=root.getElementById('recorded'),listen=root.getElementById('listen');
 const screen=frame.querySelector('.screen'),heading=frame.querySelector('.heading'),phrase=frame.querySelector('.phrase');screen.prepend(streetReferenceArt('tones-banner','brand-art','Panda Street HSK 2 · '+opts.topic.join(' · '),opts.artwork?.['tones-banner']));heading.append(screen.querySelector('.badge'));phrase.prepend(streetReferenceArt('tones-panda','panda-art','',opts.artwork?.['tones-panda']));const translation=document.createElement('div');translation.className='translation';phrase.append(translation);const tones=frame.querySelector('.tones');const guide=document.createElement('h2');guide.className='tone-guide';guide.textContent='График тонов';
 const graph=document.createElement('section');graph.className='tone-chart';
 const record=frame.querySelector('.record'),score=record.querySelector('.score');
 score.textContent='Здесь появится твоя запись.';
 score.removeAttribute('aria-label');
 phrase.after(graph);graph.append(guide,tones,record);
 const toneTemplates=[...tones.querySelectorAll('.tone')].map(node=>node.cloneNode(true));
 const syllableReadings=new Map();
 function paintMeasuredTone(card, reading){
   const label=document.createElement('small');
   label.className='observed-tone';
   label.textContent=reading.label;
   card.append(label);
   const plot=card.querySelector('svg');
   const [x,y,width,height]=plot.viewBox.baseVal?[
     plot.viewBox.baseVal.x,plot.viewBox.baseVal.y,plot.viewBox.baseVal.width,plot.viewBox.baseVal.height
   ]:[0,0,70,60];
   if(reading.points.length<2||width<=0||height<=0)return;
   const path=document.createElementNS('http://www.w3.org/2000/svg','path');
   path.classList.add('observed-pitch');
   path.setAttribute('d',reading.points.map(({t,st},i)=>{
     const px=x+width*Math.min(1,t/1.2);
     const py=y+height*Math.max(.04,Math.min(.96,.5-st/14));
     return (i===0?'M':'L')+px.toFixed(1)+' '+py.toFixed(1);
   }).join(' '));
   plot.append(path);
 }
 function renderLexicalGuide(item){
   const syllables=opts.lexicalGuides[item[0]];
   if(!syllables){tones.replaceChildren(...toneTemplates.map(node=>node.cloneNode(true)));tones.style.setProperty('--syllables','4');tones.setAttribute('aria-label','Четыре словарных тона');return;}
   tones.style.setProperty('--syllables',String(syllables.length));tones.setAttribute('aria-label','Словарные тоны слогов, не измеренная интонация');
   tones.replaceChildren(...syllables.map(([syllable,tone],i)=>{
     const node=toneTemplates[tone? tone-1:0].cloneNode(true);node.dataset.lexicalTone=String(tone);
     node.querySelector('span').textContent=syllable;
     if(opts.purple){
       const hanzi=document.createElement('span');
       hanzi.lang='zh-Hans';hanzi.className='hanzi-syllable';hanzi.textContent=[...item[0]][i]??'';
       node.prepend(hanzi);
     }
     node.querySelector('small').textContent=tone?String(tone)+'-й тон':'Нейтр.';
     node.setAttribute('aria-label',syllable+' — '+(tone?String(tone)+'-й словарный тон':'нейтральный тон'));
     if(tone===0){const svg=node.querySelector('svg');svg.setAttribute('aria-label','Нейтральный тон: высота зависит от контекста');svg.replaceChildren();const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');dot.setAttribute('cx','35');dot.setAttribute('cy','30');dot.setAttribute('r','4');dot.setAttribute('fill','#967144');svg.append(dot);}
     const reading=syllableReadings.get(item[0])?.get(i);
     if(reading)paintMeasuredTone(node,reading);
     return node;
   }));
 }const nav=frame.querySelector('.nav'),counter=document.createElement('span');counter.className='nav-progress';counter.textContent='4/8';const navDots=document.createElement('span');navDots.className='nav-dots';navDots.setAttribute('aria-hidden','true');for(let i=1;i<=8;i++){const dot=document.createElement('i');dot.dataset.state=i<4?'prior':i===4?'current':'next';navDots.append(dot)}counter.append(navDots);style.textContent+="\n.nav-progress{display:grid;justify-items:center;gap:3px;line-height:1;font-size:17px}\n.nav-dots{display:flex;gap:2px}.nav-dots i{width:7px;height:7px;border-radius:50%;border:1px solid #aa783f;background:#cda16d}.nav-dots i[data-state=prior]{background:linear-gradient(#b1ed54,#39a700);border-color:#338800}.nav-dots i[data-state=current]{background:#ffd331;border-color:#d39700}\n.nav .gold{background:linear-gradient(#ffc45a,#b4610b 40%,#713006);border:2px solid #ffe18d;box-shadow:inset 0 0 0 1px #b96c13,inset 0 2px 3px #fff0ae,0 2px 3px #744010aa}\n.tone{background:linear-gradient(#fffdf1,#ffedc5);border-radius:8px;box-shadow:inset 0 1px #fff9e6}\n.listen-row :is(.listen,.mic){box-shadow:inset 0 1px 4px #eaffaa,0 3px 4px #4e6d2a66}\n.listen-row :is(.rate,.analysis){border-radius:18px;background:linear-gradient(#fffdf0,#ffdfaa);box-shadow:inset 0 0 0 1px #cf9855,0 2px 3px #a35b2055}\n";nav.insertBefore(counter,nav.lastElementChild);nav.firstElementChild.textContent='‹ Назад';nav.lastElementChild.textContent='Далее ›';
 let rec=null,stream=null,preview=null,timer=null,starting=false,disposed=false,rate=1,selected=0;
 let selectedSyllable=null, recordingVersion=0;
 const row=document.createElement('div');row.className='listen-row';listen.before(row);row.append(listen);
 const speed=document.createElement('button');speed.type='button';speed.className='gold rate';speed.textContent='×1.0';speed.setAttribute('aria-label','Скорость эталона');row.append(mic,speed);const micLabel=document.createElement('span');micLabel.textContent='Говорить';mic.append(micLabel);const analysis=document.createElement('button');analysis.type='button';analysis.className='gold analysis';analysis.textContent='Подробный разбор';analysis.setAttribute('aria-expanded','false');const tip=root.querySelector('.tip');
 const explanation=document.createElement('div');explanation.className='tone-explanation';
 explanation.id='tone-explanation';explanation.hidden=true;
 analysis.setAttribute('aria-controls',explanation.id);
 tip.before(explanation);explanation.append(tip);
 tip.querySelector('b').remove();
 analysis.onclick=()=>{explanation.hidden=!explanation.hidden;analysis.setAttribute('aria-expanded',String(!explanation.hidden))};row.append(analysis);const toggle=document.createElement('button');toggle.type='button';toggle.className='gold';toggle.style.minWidth='35px';toggle.textContent='汉';toggle.setAttribute('aria-label','Показать или скрыть пиньинь');toggle.setAttribute('aria-pressed','true');toggle.classList.add('tone-pinyin-toggle');graph.append(toggle);toggle.onclick=()=>{const py=root.querySelector('.py');py.hidden=!py.hidden;toggle.setAttribute('aria-pressed',String(!py.hidden))};const previewButton=document.createElement('button');previewButton.type='button';previewButton.className='record-preview';previewButton.hidden=true;previewButton.textContent='▶ Моя запись';player.after(previewButton);previewButton.onclick=()=>{if(player.paused){opts.stopAudio();player.play().catch(()=>{status.textContent='Не удалось воспроизвести запись.'})}else player.pause()};player.onplay=()=>{previewButton.textContent='■ Остановить запись'};player.onpause=player.onended=()=>{previewButton.textContent='▶ Моя запись'};

 const nativeToneArt=(rect)=>{
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),im=document.createElementNS(ns,'image');
   svg.setAttribute('viewBox',rect.join(' '));svg.setAttribute('preserveAspectRatio','xMidYMid meet');svg.setAttribute('class','native-tone-art');svg.setAttribute('aria-hidden','true');
   im.setAttribute('href',new URL('../docs/design-lock/references/hsk2-v1-part-01/04-tones.png',import.meta.url).href);im.setAttribute('width','941');im.setAttribute('height','1672');svg.append(im);return svg;
 };
 heading.querySelector('.book').replaceChildren(nativeToneArt([41,224,139,125]));
 const badge=heading.querySelector('.badge');badge.replaceChildren(document.createTextNode('Этап'),document.createElement('strong'));
 badge.lastElementChild.textContent='4/8';
 const sample=document.createElement('button');
 sample.type='button';sample.className='tone-sample';sample.setAttribute('aria-label','Воспроизвести образец');
 sample.append(nativeToneArt([522,632,138,129]));phrase.append(sample);

 listen.replaceChildren(opts.purple?streetIcon('headphones'):nativeToneArt([54,1224,118,92]),document.createTextNode('Слушать образец'));
 mic.querySelector('svg')?.remove();mic.prepend(nativeToneArt([529,1215,79,105]));
 analysis.prepend(opts.purple?streetIcon('book'):nativeToneArt([510,1376,115,95]));
 const updateSpeed=()=>{
   speed.setAttribute('aria-pressed',String(rate!==1));
   speed.replaceChildren(opts.purple?streetIcon('chart'):nativeToneArt([50,1376,125,94]),document.createTextNode(rate===1?'Медленнее':'Обычная скорость'));
 };
 updateSpeed();
 style.textContent+=`
.brand-art,.panda-art{filter:none;object-fit:contain}
.heading .book{background:none;border:0;box-shadow:none;padding:0}
.heading .book .native-tone-art{width:100%;height:100%}
.tones{background:linear-gradient(180deg,#fff8dc,#ecedb4 80%,#fff5cd);border:2px solid #e8ba6e;box-shadow:inset 0 0 0 1px #fff3cc,0 2px 3px #8f4b1544}
.tone{background:linear-gradient(#fffdf1,#fff5d5 52%,#e0eab5)}
.tone[data-lexical-tone="3"] svg path{stroke:#33831b}
.tone[data-lexical-tone="2"] svg path{stroke:#dc7b15}
.listen-row button{display:flex;align-items:center;justify-content:center;gap:4px;padding-inline:5px;font-weight:850;font-size:clamp(13px,3.8vw,16px)}
.listen-row .native-tone-art,.listen-row .mic .native-tone-art{display:block;width:clamp(21px,7vw,31px);height:clamp(21px,7vw,31px);flex:none}
.listen-row :is(.listen,.mic){color:#36570d;text-shadow:none;background:linear-gradient(#fbffe4,#dceca4 52%,#b4d35c);border:2px solid #fff9d6;box-shadow:inset 0 0 0 1px #a0bb51,inset 0 2px 4px #fffbe4,0 3px 4px #7f44195a}
.listen-row :is(.rate,.analysis){border:2px solid #fff3cc;box-shadow:inset 0 0 0 1px #c38b43,inset 0 2px 3px #fffbee,0 3px 4px #7f44195a}
@media(max-height:700px){.listen-row .native-tone-art,.listen-row .mic .native-tone-art{width:22px;height:22px}}
`;
 const pagoda=nativeToneArt([778,639,159,108]);pagoda.classList.add('tone-landscape');phrase.append(pagoda);
 const leaves=nativeToneArt([0,1085,76,102]);leaves.classList.add('tone-bamboo');screen.append(leaves);
 style.textContent+=`
.screen{position:relative;isolation:isolate}
.phrase{position:relative;isolation:isolate;overflow:hidden;background:radial-gradient(ellipse at 68% 32%,#fffdf2,#ffe3a8);border:2px solid #ffedc1;box-shadow:inset 0 0 0 1px #c89352,inset 0 2px 3px #fff9e0,0 3px 4px #8f4b1544}
.phrase .tone-landscape{position:absolute;right:0;bottom:0;width:24%;height:auto;z-index:-1;pointer-events:none;opacity:.38;mask-image:linear-gradient(90deg,transparent 0%,#000 85%)}
.phrase .translation{position:relative;z-index:1;align-self:center;max-width:100%;padding:1px 5px;border-radius:7px;background:#fff2ce;box-shadow:0 0 0 1px #ffedc1;overflow-wrap:normal}
.phrase .hanzi,.phrase .py{position:relative;z-index:1}
.screen .tone-bamboo{position:absolute;left:1px;bottom:26%;width:clamp(17px,5vw,25px);height:auto;z-index:-1;pointer-events:none}
.heading{background:linear-gradient(#ecaa41,#9e4c08 34%,#653006 80%,#a96012);border-color:#ffe49a;box-shadow:inset 0 0 0 1px #a95b15,inset 0 0 0 2px #ffd06a,inset 0 3px 3px #fff3c188,0 3px 4px #71360466}
.heading h1{font-size:clamp(15px,4.35vw,22px);font-weight:900;line-height:1.04}
.phrase .hanzi{font-size:clamp(27px,9vw,39px);line-height:1.04;font-weight:900;color:#41130b}
.phrase .translation{font-weight:850;font-size:clamp(15px,4.5vw,20px)}
.tone-sample{grid-column:2;display:grid;place-items:center;width:44px;height:44px;min-height:44px;padding:0;border:0;border-radius:50%;overflow:hidden;background:none;box-shadow:none}
.tone-sample svg{display:block;width:100%;height:100%}
.phrase .panda-art{grid-row:1/5}
.tone-guide{font-weight:900;background:linear-gradient(#93cf32,#438b0c 46%,#275906);border-color:#e4eea2;box-shadow:inset 0 1px 2px #ebffb1,0 2px 3px #8f4b1544}
.tones{position:relative;padding-left:17px}
.tones::before{content:"5\\A 4\\A 3\\A 2\\A 1";white-space:pre;position:absolute;left:3px;bottom:5px;font:800 9px/9px system-ui;color:#5a210d}
.tone svg{border-bottom:1px solid #bd975d88}
.listen-row button{font-weight:900}
.listen-row :is(.listen,.mic){background:linear-gradient(#fffde6,#ecf5ac 45%,#c7e46a 85%,#ddf289);color:#4d210d;border-color:#fff9d6;box-shadow:inset 0 0 0 1px #9fbd48,inset 0 2px 3px #fffef1,0 3px 4px #8f4b1544}
@media(max-height:700px){.screen{gap:3px}.phrase{gap:2px}.record .wave{height:20px}.tones::before{font-size:7px;line-height:6px;bottom:5px}.phrase .hanzi{font-size:clamp(25px,8.5vw,32px)}.phrase .translation{font-size:15px}}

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


/* Match the reference hierarchy: portrait and phrase, chart, then four actions. */
.screen.ref-native-root[data-ref-kind=tones] {
  gap: clamp(4px,.75dvh,7px);
  padding: 3px 4px 5px;
}
.screen[data-ref-kind=tones] .heading {
  position: relative;
  min-height: 48px;
  margin-right: 17%;
  padding: 1px 5px 1px 2px;
  gap: 5px;
}
.screen[data-ref-kind=tones] .heading .book {
  width: clamp(40px,11vw,56px);
  height: clamp(40px,11vw,56px);
}
.screen[data-ref-kind=tones] .heading h1 {
  font-size: clamp(15px,4.4vw,23px);
  letter-spacing: -.025em;
}
.screen[data-ref-kind=tones] .heading .badge {
  position: absolute;
  left: calc(100% + 4px);
  display: grid;
  align-content: center;
  min-width: 17%;
  min-height: 42px;
  padding: 3px 7px;
  line-height: 1;
  background: linear-gradient(160deg,#79af29,#245908 68%,#194608);
}
.screen[data-ref-kind=tones] .badge strong {
  font-size: clamp(19px,5.5vw,27px);
  color: #ffea5d;
}
.screen.ref-native-root[data-ref-kind=tones] .phrase {
  flex: 1 0 auto;
  grid-template-columns: 37% minmax(0,1fr);
  min-height: clamp(147px,26dvh,245px);
  padding: 3px 1px 6px 0;
  gap: 3px;
  overflow: hidden;
  border-radius: 12px 16px 3px 3px;
}
.screen.ref-native-root[data-ref-kind=tones] .phrase .panda-art {
  position: absolute;
  grid-area: auto;
  left: 0;
  bottom: 0;
  width: 42%;
  height: 100%;
  max-height: none;
  object-fit: cover;
  object-position: center bottom;
  mask-image: linear-gradient(90deg, #000 89%, transparent);
}
.screen.ref-native-root[data-ref-kind=tones] .phrase .hanzi {
  font-size: clamp(30px,min(11.9vw,6.8dvh),55px);
  line-height: 1.06;
}
.screen[data-ref-kind=tones] .phrase .py {
  font-size: clamp(14px,4.7vw,23px);
  font-weight: 850;
  line-height: 1.1;
}
.screen[data-ref-kind=tones] .phrase .translation {
  font-size: clamp(14px,4.5vw,22px);
  font-weight: 900;
}
.screen[data-ref-kind=tones] .phrase .tone-landscape { width: 32%; opacity: .8; }
.screen[data-ref-kind=tones] .tone-sample {
  width: clamp(44px,12vw,57px);
  height: clamp(44px,12vw,57px);
}
.tone-chart {
  position: relative;
  display: grid;
  justify-items: center;
  min-width: 0;
  padding: 22px 4px 5px;
  margin-top: -6px;
  border: 2px solid #fff0c8;
  border-radius: 16px;
  background: linear-gradient(#fff9e4,#ffe5b1);
  box-shadow: inset 0 0 0 1px #c0853e,0 2px 3px #8f4b1544;
}
.screen[data-ref-kind=tones] .tone-guide {
  position: absolute;
  z-index: 1;
  top: -5px;
  padding: 2px 15px;
  font-size: clamp(15px,5.15vw,24px);
}
.tone-chart .tone-pinyin-toggle {
  position: absolute;
  top: -8px;
  right: 3px;
  z-index: 1;
  min-height: 44px;
  min-width: 44px !important;
  color: #fffbea;
  border: 2px solid #f7e6a3;
  background: linear-gradient(#78b91e,#255906);
}
.screen[data-ref-kind=tones] .tone-chart .tones {
  width: 100%;
  padding-top: 6px;
  border: 0;
  border-radius: 7px;
  box-shadow: none;
}
.screen[data-ref-kind=tones] .tone-chart .tone {
  padding: 2px 2px 0;
  border-radius: 0;
}
.screen[data-ref-kind=tones] .tone-chart .tone span {
  font-size: clamp(16px,5.2vw,24px);
}
.screen[data-ref-kind=tones] .tone-chart .tone svg {
  height: clamp(36px,8.2dvh,75px);
}
.tone-chart .tones::before {
  bottom: 0;
  font: 850 10px/clamp(7px,1.52dvh,14px) system-ui;
}
.tone-chart .record { width: 100%; margin-top: 4px; }
.tone-chart .record .wave { display: none; }
.tone-chart .record .wave[data-recording=true] { display: flex; }
.tone-chart .score {
  gap: 6px;
  justify-content: center;
  padding: 1px 11px;
  border: 1px solid #fff5d5;
  background: #ffe4ad;
  color: #4a190b;
  font-size: clamp(11px,3.55vw,16px);
  font-weight: 850;
  text-align: center;
}
.tone-chart .score svg { width: 21px; height: 23px; flex: none; }
.screen[data-ref-kind=tones] .listen-row button {
  min-height: clamp(44px,8.35dvh,77px);
  font-size: clamp(14px,4.8vw,23px);
  line-height: 1;
}
.screen[data-ref-kind=tones] .listen-row .native-tone-art {
  width: clamp(24px,8.5vw,41px);
  height: clamp(24px,8.5vw,41px);
}
.tone-explanation[hidden] { display: none; }
.tone-explanation {
  padding: 6px;
  background: #ffe7b9;
  border: 1px solid #c89759;
  border-radius: 12px;
}
.tone-chart-note { margin: 0 0 5px; font-size: 13px; font-weight: 750; }
.tone-explanation .extra { width: 100%; }
 .screen[data-ref-kind=tones] .nav .gold { min-width: 32%; font-size: clamp(15px,4.6vw,23px); }
.screen[data-ref-kind=tones] .nav {
  background: linear-gradient(#fff7df,#ffdba3);
  border: 1px solid #fff3cb;
  border-radius: 999px;
  padding: 3px;
}
.screen[data-ref-kind=tones] .nav-progress { font-size: clamp(18px,5.8vw,25px); }
@media(max-height:700px) {
  .screen[data-ref-kind=tones] .heading .book { width: 36px; height: 36px; }
  .screen[data-ref-kind=tones] .heading { min-height: 42px; }
  .screen[data-ref-kind=tones] .tone-chart { padding-top: 17px; }
  .screen[data-ref-kind=tones] .tone-chart .tone span { font-size: 17px; }
}

`;
 if(opts.purple){
   const source='../panda-lesson1-04-pronunciation.png';
   const art=rect=>purpleArt(source,[364,444],rect);
   const brand=art([0,0,364,31]);brand.classList.add('brand-art','original-tone-brand');
   brand.dataset.toneSkin='brand';brand.setAttribute('role','img');brand.setAttribute('aria-label','Panda Street HSK2');brand.removeAttribute('aria-hidden');
   screen.querySelector('.brand-art').replaceWith(brand);
   const band=document.createElement('div');band.className='tone-stage-band';
   const left=art([0,31,104,27]),right=art([260,31,104,27]);
   badge.textContent='Урок '+(document.body.dataset.streetLessonNumber||'1')+' · 4/8';band.append(left,badge,right);heading.before(band);
   screen.style.setProperty('--tone-frame','url("'+new URL('../docs/design-lock/lesson1-purple/panda-lesson1-04-pronunciation.png',import.meta.url).href+'")');
   phrase.querySelector('.panda-art').remove();
   mic.querySelector('svg')?.replaceWith(streetIcon('mic','purple'));
   mic.classList.add('purple-tone-mic');
   screen.classList.add('purple-tones');
   shell.dataset.purpleApproved='yes';
   const micRow=document.createElement('div');
   micRow.className='purple-tone-mic-row';
   micRow.append(streetIcon('waves'),mic,streetIcon('waves'));
   phrase.after(micRow);
   heading.querySelector('.book').replaceChildren(streetIcon('mic','gold'));
   paintButton(nav.firstElementChild,streetIcon('back','gold'));
   paintButton(nav.lastElementChild,streetIcon('next','gold'));
   sample.replaceChildren(streetIcon('audio','purple'));
   const titleIcon=art([53,54,39,42]);titleIcon.dataset.toneSkin='title';
   heading.querySelector('.book').replaceChildren(titleIcon);
   heading.querySelector('h1').textContent='Произношение';
   const zh=document.createElement('span');zh.className='tone-cn-title';zh.lang='zh-Hans';zh.textContent='发音';heading.append(zh);
   const micArt=art([131,194,101,93]);micArt.dataset.toneSkin='mic';micArt.style.clipPath='ellipse(47% 47%)';
   mic.querySelector('svg')?.replaceWith(micArt);
   for(const [button,rect] of [[nav.firstElementChild,[29,400,60,37]],[nav.lastElementChild,[278,400,61,37]]]){
     const skin=art(rect);skin.style.clipPath='inset(5% 4% 5% 4% round 99px)';button.replaceChildren(skin);
   }
   style.textContent+=`
   .stage-shell:has(.purple-tones){padding:0;background:#ffe4ad}
   .screen.purple-tones{border:6px solid #d38c29;border-image:var(--tone-frame) 11 11 11 11 stretch;border-radius:20px;padding:0 4px 4px;gap:3px;min-height:100dvh;background:linear-gradient(90deg,#ffdfa4,#ffefcc 9%,#fff0cf 91%,#efb45e);box-shadow:none}
   .purple-tones .original-tone-brand{height:auto;max-height:none;aspect-ratio:364/31;display:block;width:calc(100% + 8px);margin:-4px -4px 0;outline:none;border-radius:0}
   .tone-stage-band{position:relative;isolation:isolate;width:100%;height:clamp(22px,3.8dvh,33px);display:flex;align-items:center;justify-content:center;flex:none;overflow:hidden;border-radius:0 0 11px 11px;background:linear-gradient(#563024,#a55b29 58%,#e0a14c)}
   .tone-stage-band>svg{position:absolute;z-index:-1;top:0;width:28%;height:100%;pointer-events:none}
   .tone-stage-band>svg:first-child{left:0}.tone-stage-band>svg:last-child{right:0}
   .tone-stage-band .badge{min-width:43%;white-space:nowrap;color:#39190a;font-size:clamp(14px,4.2vw,19px);padding:2px 12px;border:1px solid #b67328;background:linear-gradient(#fffdf0,#ffe5a7 70%,#ffd17f);box-shadow:inset 0 1px 2px #fff,0 1px 3px #64341b}
   .tone-cn-title{font-size:clamp(14px,4.3vw,20px);font-weight:850}
   .screen.purple-tones .heading .book{width:clamp(30px,10vw,42px);height:auto;min-height:0}
   .screen.purple-tones .heading .book svg{display:block;width:100%;height:auto}
   .screen.purple-tones .purple-tone-mic[data-recording=true]{outline:3px solid #b72b35;outline-offset:-3px;border-radius:50%}
   .screen.purple-tones .purple-tone-mic[data-recording=true] span{background:#a41b2d}
   .screen.purple-tones .nav .purple-art-button{width:clamp(65px,27vw,105px);min-width:0}
   @media(max-height:780px){.screen.purple-tones{border-width:5px;padding-inline:3px;gap:2px}.purple-tones .original-tone-brand{margin-top:-3px}.tone-stage-band{height:22px}.tone-stage-band .badge{font-size:14px;padding-block:1px}}
   `;
   record.querySelector('svg')?.replaceWith(streetIcon('mic'));
   style.textContent+=`
   .brand-art{width:100%;height:clamp(32px,6dvh,52px);object-fit:contain}
   .heading{background:#ffde8d;color:#39190a;text-shadow:none}
   .heading h1{color:#39190a}
   .purple-tones .heading{position:relative;background:none;border:0;box-shadow:none;padding:0}
   .purple-tones .heading{display:flex;justify-content:center;gap:6px;background:linear-gradient(#fff9e7,#ffda87);border:1px solid #d5a252;border-radius:16px}.purple-tones .heading .book svg{width:32px;height:32px}.purple-tones .heading .badge{display:none}
   .purple-tones .listen-row .street-live-icon,.purple-tones .record .street-live-icon{width:20px;height:20px;flex:none}
   .purple-tones .nav .purple-art-button{background:none;border:0;box-shadow:none;font-size:0;padding:0}
   .purple-tones .nav .purple-art-button svg{display:block;width:100%;height:44px}
   .purple-tone-mic-row{display:flex;align-items:center;justify-content:center;gap:4px}
   .purple-tone-mic-row > svg{color:#9726d0;width:24%;height:34px}
   .purple-tones .phrase{display:grid;grid-template-columns:minmax(0,1fr) 44px;text-align:center;padding:5px;min-height:0}
   .purple-tones .phrase .hanzi{white-space:normal;overflow-wrap:anywhere}
   .purple-tones .phrase :is(.py,.translation){background:none}
   .purple-tones .phrase :is(.hanzi,.py,.translation){grid-column:1;grid-row:auto}
   .purple-tones .phrase .tone-sample{grid-column:2;grid-row:1/4;align-self:center}
   .purple-tones .purple-tone-mic{position:relative;display:grid;place-items:center;align-self:center;width:clamp(80px,23vw,110px);height:clamp(62px,13dvh,100px);padding:0;border:0;background:transparent;box-shadow:none}
   .purple-tone-mic svg{width:100%;height:100%}
   .purple-tone-mic span{position:absolute;bottom:0;background:#7d08b0;border-radius:9px;color:white;padding:2px 5px}
   .purple-tone-panda{position:absolute;top:-7px;left:2px;width:44px;height:40px}
   .purple-tones .tone-landscape,.purple-tones .tone-bamboo{display:none}
   @media(max-height:700px){
     .screen.purple-tones .listen-row{
       grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;
     }
     .screen.purple-tones .listen-row button{
       min-width:0;font-size:12px;padding-inline:3px;
     }
   }
   @media(max-height:800px){
     .screen.purple-tones .phrase{
       min-height:0;gap:3px;padding:5px 8px;align-content:center;
     }
     .screen.purple-tones .phrase .hanzi{
       font-size:clamp(25px,8vw,32px);line-height:1.04;
     }
     .screen.purple-tones .phrase .py,
     .screen.purple-tones .phrase .translation{
       font-size:clamp(13px,4vw,16px);line-height:1.13;
     }
     .purple-tones .purple-tone-mic{height:clamp(55px,10dvh,68px)}
   }
   .purple-tones .tone-chart .tone span.hanzi-syllable{font-size:clamp(15px,4.7vw,22px);font-weight:850}
   .purple-tones .tone .observed-tone{font-size:10px;overflow-wrap:anywhere}
   .purple-tones .tone svg path.observed-pitch{stroke:#8326b4;stroke-width:2px;fill:none}
   .screen.purple-tones .heading{margin-right:0;min-height:44px}
   .screen.purple-tones .phrase{background:linear-gradient(#fff9e6,#ffe7b6);border:2px solid #d5a252;border-radius:17px;box-shadow:inset 0 1px 2px #fff}
   .screen.purple-tones .tone-chart{border-color:#e4b46e;border-radius:17px;background:linear-gradient(#fff9e7,#ffe5b5)}
   .screen.purple-tones .tone-chart .tone-pinyin-toggle,
   .screen.purple-tones .listen-row button{background:linear-gradient(#d277fa,#8a15c9 52%,#5f0796);color:#fff;border:2px solid #e8c5ff;box-shadow:inset 0 1px 2px #f4cfff,0 2px 3px #8f4b1544}
   .screen.purple-tones .tone-chart .tone span.hanzi-syllable{color:#4b230e}
   .screen.purple-tones .tone-pinyin-toggle[aria-pressed=false]{background:linear-gradient(#fff7df,#ffd99a);color:#54230c;border-color:#d5a252}

   `;
 }
 if(opts.purple)style.textContent+=`
   /* CI592: compact the oversized phrase card and give the microphone
      and live lexical/measured tone graph the visual emphasis. */
   .screen.purple-tones .phrase{flex:1 1 0;min-height:84px;max-height:clamp(105px,22dvh,180px);align-content:center}
   .screen.purple-tones .phrase .hanzi{font-size:clamp(28px,9vw,43px)}
   .screen.purple-tones .purple-tone-mic-row{flex:none;gap:6px;min-height:0}
   .screen.purple-tones .purple-tone-mic{width:clamp(88px,33vw,132px);height:clamp(80px,15dvh,125px);aspect-ratio:auto}
   .screen.purple-tones .purple-tone-mic svg{width:100%;height:100%}
   .screen.purple-tones .purple-tone-mic span{bottom:0;font-size:clamp(11px,3.8vw,15px);font-weight:750}
   .screen.purple-tones .purple-tone-mic-row>svg{width:26%;height:clamp(32px,6dvh,48px)}
   .screen.purple-tones .tone-chart{flex:1 0 auto;align-content:center;gap:2px;min-height:0}
   .screen.purple-tones .tone-chart .tones{width:100%;min-height:0}
   .screen.purple-tones .tone-chart .tone svg{height:clamp(36px,8dvh,68px)}
   .screen.purple-tones .tone-chart .tone span{font-size:clamp(16px,5vw,23px)}
   .screen.purple-tones .listen-row{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
   .screen.purple-tones .listen-row button{min-width:0;min-height:44px;font-size:clamp(11px,3.4vw,14px);padding:3px;line-height:1.13}
   .screen.purple-tones .listen-row .street-live-icon{width:17px;height:17px}
   @media(max-height:700px){
     .screen.purple-tones .phrase{max-height:110px;min-height:74px}
     .screen.purple-tones .phrase .hanzi{font-size:clamp(25px,8vw,32px)}
     .screen.purple-tones .purple-tone-mic{width:90px;height:78px}
     .screen.purple-tones .purple-tone-mic-row>svg{height:30px}
     .screen.purple-tones .tone-chart{padding-block:17px 3px}
     .screen.purple-tones .tone-chart .tone svg{height:34px}
     .screen.purple-tones .listen-row button{font-size:11px}
   }
 `;
 const extra=document.createElement('button');extra.type='button';extra.className='extra';extra.textContent='Другой пример';explanation.append(extra);
 const chartNote=document.createElement('p');chartNote.className='tone-chart-note';
 chartNote.textContent=opts.purple
   ? 'Для измерения контура выбери отдельный слог. В целой фразе высота и длительность меняются, а границы слогов не определяются автоматически.'
   : 'График показывает схемы словарных тонов. Акустическая оценка не подключена.';
 explanation.prepend(chartNote);
 score.prepend(nativeToneArt([529,1215,79,105]));
 const syllablePicker=document.createElement('label');
 syllablePicker.textContent='Что записать: ';
 const syllableChoice=document.createElement('select');
 syllablePicker.append(syllableChoice);
 if(opts.purple)explanation.append(syllablePicker);
 syllableChoice.onchange=()=>{
   if(starting||rec?.state==='recording')return;
   clearPreview();
   selectedSyllable=syllableChoice.value===''?null:Number(syllableChoice.value);
   status.textContent=selectedSyllable===null?'': 'Произнеси слог: '+opts.lexicalGuides[opts.items[selected][0]][selectedSyllable][0];
 };
 function updateSyllablePicker(item){
   if(!opts.purple)return;
   selectedSyllable=null;
   const options=(opts.lexicalGuides[item[0]]??[]).map(([name],index)=>new Option(name,String(index)));
   syllableChoice.replaceChildren(new Option('Целая фраза',''),...options);
 }
 async function showSyllableContour(blob, syllableIndex, version){
   const item=opts.items[selected];
   const syllable=opts.lexicalGuides[item[0]][syllableIndex][0];
   status.textContent='Измеряю контур слога '+syllable+'…';
   try {
     const {result}=await analyseRecordedBlob(blob,{
       estimatePitch,analyseContour,AudioContextClass:window.AudioContext||window.webkitAudioContext
     });
     if(disposed||version!==recordingVersion)return;
     const readings=syllableReadings.get(item[0])??new Map();
     readings.set(syllableIndex,result);
     syllableReadings.set(item[0],readings);
     renderLexicalGuide(item);
     status.textContent=syllable+' · '+result.label+'. '+result.reason;
   } catch {
     if(!disposed&&version===recordingVersion)status.textContent='График высоты голоса недоступен. Запись можно прослушать.';
   }
 }
 const release=()=>{clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());stream=null;mic.dataset.recording='false';wave.dataset.recording='false';syllableChoice.disabled=false;mic.setAttribute('aria-label','Записать произношение');mic.disabled=disposed||!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder;};
 const stop=()=>{if(rec?.state==='recording')rec.stop()};
 const clearPreview=()=>{recordingVersion++;player.pause();player.hidden=true;previewButton.hidden=true;player.removeAttribute('src');if(preview){URL.revokeObjectURL(preview);preview=null}};
 function update(){updateSyllablePicker(opts.items[selected]);score.lastChild.textContent='Здесь появится твоя запись.';const item=opts.items[selected];root.querySelector('.hanzi').textContent=item[0];root.querySelector('.py').textContent=item[1];translation.textContent=item[2];renderLexicalGuide(item);listen.disabled=sample.disabled=!opts.available(item);extra.textContent=selected?'Вернуться к основной фразе':'Другой пример';root.querySelector('.tip span').textContent=!selected?'Совет: 我、有、点 — словарные третьи тоны. В сочетании 有点 первый слог произносится со вторым тоном (yóu diǎn); произношение 我 зависит от группировки. Перед máng третий тон 点 обычно низкий, без полного подъёма. Слушай эталон.':'Совет: zěn (3-й тон) — держи голос низко, me — нейтральный тон, yàng (4-й тон) — чёткое падение.';status.textContent=listen.disabled?'Эталонная запись пока недоступна.':'';}
 speed.onclick=()=>{rate=rate===1?.9:1;updateSpeed()};
 extra.onclick=()=>{if(starting||rec?.state==='recording')return;opts.stopAudio();clearPreview();selected=(selected+1)%opts.items.length;update()};
 sample.onclick=listen.onclick=()=>{if(starting||rec?.state==='recording')return;player.pause();opts.play(opts.items[selected],status,rate)};
 player.addEventListener('play',()=>opts.stopAudio());
 mic.onclick=async()=>{if(disposed||starting)return;if(rec?.state==='recording'){stop();return}if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status.textContent='Микрофон недоступен в этом браузере.';return}starting=true;mic.disabled=true;opts.stopAudio();clearPreview();try{const acquired=await navigator.mediaDevices.getUserMedia({audio:true});if(disposed){acquired.getTracks().forEach(t=>t.stop());return}stream=acquired;const current=new MediaRecorder(stream);rec=current;const chunks=[];const syllable=selectedSyllable;const version=recordingVersion;syllableChoice.disabled=true;current.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};current.onerror=()=>{if(rec!==current)return;rec=null;release();if(!disposed)status.textContent='Ошибка записи. Попробуй ещё раз.'};current.onstop=()=>{if(rec!==current)return;rec=null;release();if(disposed)return;if(!chunks.length){status.textContent='Запись пуста. Попробуй ещё раз.';return}const blob=new Blob(chunks,{type:current.mimeType});preview=URL.createObjectURL(blob);player.src=preview;player.hidden=false;previewButton.hidden=false;score.lastChild.textContent='Сравни запись с образцом.';if(syllable!==null)void showSyllableContour(blob,syllable,version);else status.textContent=opts.purple?'Запись готова. Сравни фразу с эталоном.':'Запись готова. Акустическая оценка не подключена.'};current.start();mic.disabled=false;mic.dataset.recording='true';wave.dataset.recording='true';mic.setAttribute('aria-label','Остановить запись');status.textContent='Идёт запись…';timer=setTimeout(stop,30000)}catch{rec=null;release();if(!disposed)status.textContent='Нет доступа к микрофону.'}finally{starting=false}};
 const cleanup=()=>{disposed=true;const active=rec;rec=null;if(active?.state==='recording'){try{active.stop()}catch{}}release();clearPreview()};opts.registerCleanup(cleanup);
 root.getElementById('prev').onclick=opts.back;root.getElementById('next').onclick=opts.next;update();mic.disabled=!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder;return root;
}
