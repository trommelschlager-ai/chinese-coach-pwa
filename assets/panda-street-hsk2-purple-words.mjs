// The December 3 design lock supplies the composition. The course supplies the copy and audio.
import {vocabularyIcon} from './panda-street-hsk2-purple-refined/words-3d-icons.mjs';
import {purpleArt} from './panda-street-hsk2-purple-art.mjs';

const CSS = `
*{box-sizing:border-box}
:host{display:block;width:100%;color:#35190d;font:16px/1.12 system-ui,sans-serif}
.screen.original-words-frame{
  position:relative;isolation:isolate;height:100dvh;overflow:hidden;
  display:grid;grid-template-rows:auto auto minmax(0,1fr) auto auto;
  gap:clamp(3px,.65dvh,6px);
  padding:5px 6px max(5px,env(safe-area-inset-bottom));
  border:3px solid #b87522;border-radius:20px;
  background:radial-gradient(ellipse at 50% 20%,#fff5df,#ffe9bf 78%,#f4c77c);
  box-shadow:inset 0 0 0 1px #fff3c8,inset 0 0 0 3px #ebae51;
}
.brand{
  position:relative;isolation:isolate;display:flex;align-items:center;justify-content:center;
  gap:6px;aspect-ratio:244/30;width:100%;min-width:0;overflow:hidden;
  border-radius:12px 12px 5px 5px;border:1px solid #d69a45;
  background:radial-gradient(ellipse at 98% 56%,#f29a32 0,transparent 24%),linear-gradient(115deg,#803733,#301d36 32%,#26172c 65%,#8c491f);
  box-shadow:inset 0 1px 2px #fbd8a6,0 1px 3px #85522466;
  color:#fff9e9;white-space:nowrap;
}
.brand .brand-wordmark{font:italic 800 clamp(20px,6.1vw,32px)/1 Georgia,serif;text-shadow:0 2px 3px #1c1323}
.brand .vocabulary-icon{width:clamp(23px,7vw,35px);flex:none}
.brand strong{font:800 clamp(13px,3.8vw,20px)/1 system-ui;padding:4px 8px;border:1px solid #ffdc80;border-radius:99px;background:linear-gradient(#b76e1d,#6e3511);box-shadow:inset 0 1px 1px #ffe2a8;color:#fff4db}
.brand .sakura{position:absolute;inset:0 auto 0 0;width:24%;height:100%;z-index:-1;pointer-events:none;mask-image:linear-gradient(90deg,#000 30%,transparent 100%)}
.heading{display:grid;gap:3px;min-width:0}
.badge-band{display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;min-height:clamp(24px,3.7dvh,32px);border-radius:8px;
background:radial-gradient(ellipse at 8% 52%,#fff5ab 0 2%,#ef9b34 5%,transparent 17%),radial-gradient(ellipse at 92% 52%,#fff5ab 0 2%,#ef9b34 5%,transparent 17%),linear-gradient(90deg,#a3531e,#56301f 35%,#56301f 65%,#a3531e)}
.badge{font-size:clamp(13px,4vw,18px);font-weight:850;padding:2px 18px;border:1px solid #c18b43;border-radius:99px;background:linear-gradient(#fffdf0,#ffdfa4);box-shadow:inset 0 1px 1px #fff,0 1px 2px #6c381e;white-space:nowrap}
h1{display:flex;align-items:center;justify-content:space-between;gap:5px;min-height:clamp(31px,5dvh,44px);margin:0;padding:2px 8px;font-size:clamp(18px,5.4vw,26px);font-weight:850;border:1px solid #ce8b31;border-radius:99px;background:linear-gradient(#fffdf0,#ffe9b0 55%,#ffd486);box-shadow:inset 0 1px 2px #fff,0 2px 2px #a25b2240}
h1 .vocabulary-icon{width:clamp(30px,10vw,44px);flex:none}
h1 small{font-size:.73em;white-space:nowrap}
.vocabulary-icon{display:block;line-height:0;filter:drop-shadow(0 2px 1px #9a491d30)}
.vocabulary-icon :is(svg,img){display:block;width:100%;height:auto;max-height:100%}
.words{min-height:0;display:grid;grid-template-rows:repeat(var(--rows),minmax(0,1fr));gap:clamp(3px,.45dvh,5px)}
.word{
  display:grid;grid-template-columns:clamp(39px,14vw,61px) minmax(0,1fr) clamp(48px,15vw,65px);
  align-items:center;gap:clamp(5px,2vw,9px);min-height:0;padding:1px 8px;
  border:1px solid #d4a36a;border-radius:clamp(12px,4vw,18px);
  background:linear-gradient(160deg,#fffdf4,#fff2d8 65%,#ffe4b9);
  box-shadow:inset 0 1px 2px #fff,inset 0 -1px 2px #dfaf6c55,0 2px 2px #95612c35;
}
.word .vocabulary-icon{width:min(100%,7.1dvh);justify-self:center}
.copy{display:grid;gap:1px;min-width:0;overflow-wrap:anywhere}
.hanzi{font-size:clamp(19px,3.15dvh,29px);font-weight:850;line-height:1.04}
.py{font-size:clamp(11px,1.8dvh,16px);font-weight:600;line-height:1.06}
.ru{font-size:clamp(11px,1.72dvh,15px);font-weight:550;line-height:1.06;color:#59351d}
button{font:inherit;font-weight:750;cursor:pointer;color:inherit;min-height:44px;touch-action:manipulation}
button:focus-visible{outline:3px solid #60209c;outline-offset:-2px}
button:disabled{opacity:.48;cursor:default}
button svg{display:block;width:24px;height:24px;pointer-events:none}
.audio{width:100%;display:grid;place-items:center;position:relative;isolation:isolate;border:0;background:transparent;color:#fff;padding:0}
.audio::before{content:'';position:absolute;z-index:-1;inset:4px 0;border-radius:999px;border:1px solid #7420b1;background:linear-gradient(#e0a0ff,#b044ee 28%,#850dca 65%,#65049b);box-shadow:inset 0 1px 2px #fff8,inset 0 -2px 3px #48006755,0 2px 3px #6d20894d}
.audio svg{width:26px;height:26px;filter:drop-shadow(0 1px 1px #480663)}
.gold,.write{border-radius:999px;border:1px solid #bd7b24;padding:0 10px;box-shadow:inset 0 1px 2px #fff,inset 0 -2px 3px #da9b30,0 2px 3px #9c54194d;background:linear-gradient(#fff8d3,#ffe27c 51%,#ffc64b)}
.write{display:flex;align-items:center;justify-content:space-between;gap:4px;border-radius:13px;background:linear-gradient(#fffaf0,#ffe3aa);font-size:clamp(12px,3.8vw,16px)}
.write strong{font-size:1.08em}
.nav{display:grid;grid-template-columns:minmax(62px,24%) 1fr minmax(62px,24%);align-items:center;gap:5px}
.gold{display:grid;place-items:center;color:#66340c}
.gold svg{width:25px;height:25px}
.dots{display:flex;justify-content:center;align-items:center;gap:5px}
.dot{width:9px;height:9px;border:1px solid #ac7136;border-radius:50%;background:#e7bd77}
.dot[aria-current]{border-color:#6d198c;background:radial-gradient(at 35% 20%,#edb3ff,#9620c4 60%,#5d1387)}
button:active:not(:disabled){transform:translateY(1px);filter:brightness(.93)}
.notice{position:absolute;z-index:4;bottom:98px;inset-inline:8px;padding:8px;background:#fff2db;border:1px solid #c99553;border-radius:8px;text-align:center;font-size:13px}
.notice:empty{display:none}
@media(max-height:700px){
 .screen.original-words-frame{gap:2px;padding:3px 4px 4px;border-width:2px}
 .heading{gap:2px}
 .badge-band{min-height:23px}
 h1{min-height:30px}
 .words{gap:2px}
 .word{grid-template-columns:clamp(34px,12vw,48px) minmax(0,1fr) clamp(44px,15vw,61px);gap:5px;padding:0 5px}
 .word .vocabulary-icon{width:min(100%,6.3dvh)}
 .hanzi{font-size:clamp(18px,3dvh,23px)}
 .py,.ru{font-size:clamp(10px,1.75dvh,13px)}
 .dot{width:7px;height:7px}
}

`;

function el(tag, className, label) {
  const node = document.createElement(tag);
  node.className = className;
  if (label) node.textContent = label;
  return node;
}

function control(className, label, action) {
  const node = el('button', className);
  node.type = 'button';
  node.setAttribute('aria-label', label);
  node.addEventListener('click', action);
  return node;
}

const speaker = '<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path d="M15 8q4 4 0 8m3-11q7 7 0 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
const chevron = direction => `<path d="${direction === 'back' ? 'M15 4l-8 8 8 8' : 'M9 4l8 8-8 8'}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
function draw(control, markup) {
  control.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${markup}</svg>`;
}

// Original button art from the eight-row reference. The raster is a skin;
// the real accessible controls and course callbacks remain separate.
// Resolution-independent button graphics and live controls.
function skinWordButton(button,kind){
  draw(button,kind==='audio'?speaker:chevron(kind));
  button.firstElementChild.dataset.wordsSkin=kind;
}

export function mountPurpleWords(host, opts) {
  const shell = el('div', 'approved-words-host');
  shell.dataset.purpleApproved = 'yes';
  host.append(shell);

  const root = shell.attachShadow({mode: 'open'});
  const style = el('style', '', CSS);
  const screen = el('section', 'screen');
  root.append(style, screen);
  screen.classList.add('original-words-frame');
  // Build a single crisp header; only the small decorative flower detail is raster.
  const brand = el('div','brand');
  brand.dataset.wordsSkin='brand';
  brand.setAttribute('role','img');
  brand.setAttribute('aria-label','Panda Street HSK2');
  const flower=purpleArt('../panda-lesson1-01-words.png',[364,473],[0,0,65,57]);
  flower.classList.add('sakura');
  brand.append(flower,vocabularyIcon('paw'),el('span','brand-wordmark','Panda Street'),el('strong','','HSK2'));
  const heading=el('div','heading');
  const title=el('h1','');
  const chineseTitle=el('small','','新词');chineseTitle.lang='zh-Hans';
  const book=vocabularyIcon('book');book.dataset.wordsSkin='book';
  title.append(book,el('span','','Новые слова'),chineseTitle);
  const badgeBand=el('div','badge-band');
  badgeBand.append(el('div','badge','Урок '+(document.body.dataset.streetLessonNumber||'1')+' · 1/8'));
  heading.append(badgeBand,title);

  const pageSize=8;
  const pageCount=Math.max(1,Math.ceil(opts.words.length/pageSize));
  const page=Math.max(0,Math.min(pageCount-1,opts.page||0));
  const paginated=pageCount>1;
  const visible=opts.words.slice(page*pageSize,(page+1)*pageSize);
  if(paginated){
    const group=opts.wordGroups?.[page];
    title.querySelector('span').textContent=group||'Новые слова';
    title.querySelector('span').style.fontSize='clamp(13px,4.2vw,20px)';
    chineseTitle.textContent=(page+1)+'/'+pageCount;
    chineseTitle.lang='ru';
    screen.dataset.wordPage=String(page+1);
    screen.dataset.wordTotal=String(opts.words.length);
  }
  const status = el('div', 'notice');
  status.id = 'notice';
  status.setAttribute('role', 'status');
  const list = el('div', 'words');
  list.style.setProperty('--rows', String(visible.length));
  for (const item of visible) {
    const [zh, py, ru] = item;
    const row = el('article', 'word word-row');
    const copy = el('div', 'copy');
    const hanzi = el('div', 'hanzi', zh);
    hanzi.lang = 'zh-Hans';
    copy.append(hanzi, el('div', 'py', py), el('div', 'ru', ru));
    const candidate=opts.contextExamples?.[zh];
    const contextual=!opts.available(item)&&candidate&&opts.available(candidate);
    const audio=control('audio', (contextual?'Прослушать пример: ':'Прослушать: ')+zh,()=>{
      status.replaceChildren();
      if(contextual){
        const example=el('div','context-example','Пример: '+candidate[0]);
        example.lang='zh-Hans';
        const meaning=el('div','context-meaning',candidate[1]+' · '+candidate[2]);
        const playback=el('div','context-playback');
        status.append(example,meaning,playback);
        opts.play(candidate,playback);
      }else opts.play(item,status);
    });
    if(contextual){
      audio.title='Прослушать частицу в предложении: '+candidate[0];
      row.dataset.contextAudio='yes';
    }
    audio.disabled=!opts.available(item)&&!contextual;
    skinWordButton(audio,'audio');
    row.append(vocabularyIcon(zh), copy, audio);
    list.append(row);
  }

  const write = control('write', 'Письмо иероглифов', opts.write);
  write.append(el('span', '', 'Письмо иероглифов'), el('strong', '', opts.writing.map(x => x[0]).join(' · ') + ' ›'));
  const nav = el('nav', 'nav');
  nav.setAttribute('aria-label', 'Этапы урока');
  const prev = control('gold', 'Назад', () => paginated&&page>0 ? opts.setPage(page-1) : opts.back());
  const next = control('gold', 'Далее', () => paginated&&page<pageCount-1 ? opts.setPage(page+1) : opts.next());
  prev.id = 'prev';
  next.id = 'next';
  skinWordButton(prev,'back');
  skinWordButton(next,'next');
  const dots = el('div', 'dots');
  dots.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 8; i++) {
    const dot = el('span', 'dot');
    if (i === 0) dot.setAttribute('aria-current', 'step');
    dots.append(dot);
  }
  nav.append(prev, dots, next);
  screen.append(brand, heading, list, write, nav, status);
  return root;
}
