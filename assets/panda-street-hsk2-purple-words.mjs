// The December 3 design lock supplies the composition. The course supplies the copy and audio.
import {vocabularyIcon} from './panda-street-hsk2-purple-refined/words-3d-icons.mjs';
import {purpleArt} from './panda-street-hsk2-purple-art.mjs';

const CSS = `
* { box-sizing: border-box }
:host { display: block; width: 100%; color: #281509; font: 16px/1.1 system-ui, sans-serif }
.screen {
  position: relative; isolation: isolate; height: 100dvh; overflow: hidden;
  display: grid; grid-template-rows: auto auto minmax(0, 1fr) auto auto;
  gap: clamp(2px, .57dvh, 5px);
  padding: max(4px, env(safe-area-inset-top)) max(8px, env(safe-area-inset-right))
    max(5px, env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left));
  border: 2px solid #f4bb58; border-radius: 17px;
  background:
    radial-gradient(ellipse at 2% 14%, #ffad34, transparent 22%),
    radial-gradient(ellipse at 98% 15%, #ffae32, transparent 21%),
    linear-gradient(90deg, #9d501e, #f8b457 3%, #fff0c1 10% 90%, #f8b457 97%, #9d501e);
  box-shadow: inset 0 0 0 2px #884219, inset 0 0 0 4px #ffe5a0;
}
.brand {
  position: relative; isolation: isolate;
  min-height: clamp(32px, 5.7dvh, 48px);
  display: flex; align-items: center; justify-content: center; gap: 5px;
  color: #fff8df; text-shadow: 0 2px 3px #241225;
  font: italic 800 clamp(22px, 6.5vw, 30px)/1 Georgia, serif;
}
.brand::before, .brand::after {
  content: ''; position: absolute; z-index: -1; pointer-events: none;
}
.brand::before {
  inset: -5px -5px -14px; border-radius: 12px 12px 50% 50% / 12px 12px 20% 20%;
  background: radial-gradient(ellipse at 92% 70%, #fff7ac 0 2%, #fe952d 4%, transparent 14%),
    radial-gradient(ellipse at 14% 66%, #ffe994 0 3%, #e87830 6%, transparent 16%),
    linear-gradient(147deg, #9c3e42, transparent 34%),
    linear-gradient(34deg, #ac5021, #2b182f 45%, #25192d 70%, #794020);
  box-shadow: inset 0 0 0 1px #ffcf8b;
}
.brand::after {
  top: -4px; left: -7px; width: 70px; height: 58px;
  background:
    radial-gradient(ellipse at 7% 41%, #ffcae5 0 5%, transparent 7%),
    radial-gradient(ellipse at 17% 48%, #f674ae 0 6%, transparent 8%),
    radial-gradient(ellipse at 17% 18%, #ffe3f1 0 7%, transparent 8%),
    radial-gradient(ellipse at 28% 28%, #ff95c6 0 8%, transparent 10%),
    radial-gradient(ellipse at 48% 10%, #ffd1ed 0 7%, transparent 9%),
    radial-gradient(ellipse at 57% 19%, #ed72a1 0 7%, transparent 9%),
    radial-gradient(ellipse at 72% 5%, #ffd2e6 0 7%, transparent 9%),
    radial-gradient(ellipse at 6% 65%, #fa9ac6 0 5%, transparent 7%);
}
.brand strong {
  padding: 4px 8px; border: 1px solid #ffdc80; border-radius: 99px;
  background: linear-gradient(#c56e19, #673210); font: 800 14px/1 system-ui;
}
.vocabulary-icon { display: block; line-height: 0; filter: drop-shadow(0 2px 1px #9a491d4d) }
.vocabulary-icon :is(svg, img) { display: block; width: 100%; height: auto; max-height: 100% }
.brand .vocabulary-icon { width: 30px }
.heading { display: grid; justify-items: center; gap: 2px; position: relative }
.badge {
  font-size: 15px; font-weight: 850; padding: 2px 16px; border: 1px solid #d5a25c;
  border-radius: 99px; background: linear-gradient(#fff9e6, #ffe2ae);
}
h1 {
  display: flex; align-items: center; justify-content: space-evenly; gap: 6px;
  width: 100%; margin: 0; min-height: 35px; border-radius: 99px; font-size: clamp(19px, 5.7vw, 26px);
  border: 1px solid #ae641d; background: linear-gradient(#fffdf0, #ffe8ad 55%, #ffcf76);
  box-shadow: inset 0 0 0 2px #fff2c7, 0 2px 3px #78411163;
}
h1 .vocabulary-icon { width: clamp(29px, 6dvh, 44px) }
h1 small { font-size: .76em }
.words { min-height: 0; display: grid; grid-template-rows: repeat(var(--rows), minmax(0, 1fr)); gap: 2px }
.word {
  min-height: 0; display: grid; align-items: center;
  grid-template-columns: clamp(39px, 15vw, 64px) minmax(0, 1fr) clamp(62px, 22vw, 89px);
  gap: clamp(6px, 2.5vw, 13px); padding: 0 7px;
  border: 1px solid #d6a268; border-radius: 14px; background: linear-gradient(160deg, #fff8e4, #ffedcb 75%, #ffe4ba);
  box-shadow: inset 0 1px 0 #fffdf6, 0 1px 2px #a3693449;
}
.word .vocabulary-icon { width: min(100%, 7dvh); justify-self: center }
.copy { min-width: 0 }
.hanzi { font-size: clamp(19px, 3.2dvh, 28px); font-weight: 900; line-height: 1.03 }
.py, .ru { font-size: clamp(11px, 1.88dvh, 16px); font-weight: 690; line-height: 1.05 }
button { font: inherit; font-weight: 800; cursor: pointer; color: inherit; min-height: 44px; touch-action: manipulation }
button:focus-visible { outline: 3px solid #60209c; outline-offset: -2px }
button:disabled { opacity: .48; cursor: default }
button svg { width: 24px; height: 24px; display: block }
.audio {
  width: 100%; display: grid; place-items: center; position: relative;
  isolation: isolate; border: 0; background: transparent; color: white; padding: 0;
}
.audio::before {
  content: ''; position: absolute; z-index: -1; inset: 5px 0;
  border-radius: 99px; border: 1px solid #7021aa;
  background: linear-gradient(#ea9cff, #aa30ed 34%, #7808bc 57%, #630794);
  box-shadow: inset 0 0 0 1px #e6a2ff, inset 0 3px 4px #ffcafe89, 0 2px 2px #8e3b8380;
}
.audio svg { filter: drop-shadow(0 1px 1px #480663) }
.gold, .write {
  border-radius: 99px; border: 1px solid #a85810; padding: 0 10px;
  box-shadow: inset 0 0 0 2px #fff5bb, inset 0 -3px 5px #ed9e23, 0 2px 2px #9c541956;
  background: linear-gradient(#fffbd2, #ffdf71 51%, #ffbf3a);
}
.write {
  display: flex; align-items: center; justify-content: space-between; gap: 4px; border-radius: 13px;
  background: linear-gradient(#fff9e9, #ffe3aa); font-size: clamp(12px, 3.8vw, 16px);
}
.write strong { font-size: 1.13em }
.nav { display: grid; grid-template-columns: minmax(62px, 29%) 1fr minmax(62px, 29%); align-items: center; gap: 7px }
.gold { display: grid; place-items: center }
.dots { display: flex; justify-content: center; align-items: center; gap: 5px }
.dot { width: 8px; height: 8px; border: 1px solid #ac7136; border-radius: 50%; background: #e7bd77 }
.dot[aria-current] { border-color: #6d198c; background: radial-gradient(at 35% 20%, #edb3ff, #9620c4 60%, #5d1387) }
button:active:not(:disabled) { transform: translateY(2px); filter: brightness(.9) }
.notice { position: absolute; z-index: 4; bottom: 98px; inset-inline: 8px; padding: 8px; background: #fff2db; border: 1px solid #c99553; border-radius: 8px; text-align: center; font-size: 13px }
.notice:empty { display: none }
/* The source has eight rows. Keep the existing high-resolution vocabulary
   icons and live text; reproduce the approved compact button shapes. */
.word {gap:clamp(5px,2vw,9px);grid-template-columns:clamp(35px,15vw,61px) minmax(0,1fr) clamp(54px,19vw,75px)}
.word .vocabulary-icon {width:min(100%,7.8dvh)}
.word .copy {overflow-wrap:anywhere}
button.original-word-skin {background:transparent;border:0;box-shadow:none;padding:0;display:grid;place-items:center}
button.original-word-skin::before{display:none}
button.original-word-skin>svg[data-words-skin]{display:block;width:100%;height:auto;max-height:100%;pointer-events:none;filter:none}
button.audio.original-word-skin>svg{max-width:70px}
button.gold.original-word-skin>svg{max-width:84px}
@media(max-height:700px){.word{padding-inline:5px}.word .vocabulary-icon{width:min(100%,6.7dvh)}.py,.ru{font-size:clamp(10px,1.8dvh,14px)}}
/* Native reference frame, header and buttons. Only the decorative rails
   are nine-sliced; content and illustrations are never stretched. */
.screen.original-words-frame{
  border:7px solid #d38c29;border-image:var(--words-frame-art) 8 7 8 7 stretch;
  border-radius:17px;padding:0 3px 2px;gap:2px;
  background:linear-gradient(90deg,#ffdfa4,#ffefcc 9%,#fff0cf 91%,#efb45e);
  box-shadow:inset 0 0 0 1px #fff3c2;
}
.original-words-frame .brand{min-height:0;display:block;margin:-6px -3px 0;aspect-ratio:244/30}
.original-words-frame .brand::before,.original-words-frame .brand::after{display:none}
.original-words-frame .brand>svg{display:block;width:100%;height:auto}
.original-words-frame .heading{gap:2px}
.original-words-frame .badge{font-size:clamp(13px,4vw,18px);padding:1px 14px;box-shadow:0 1px 2px #8b4318aa,inset 0 1px 2px white}
.original-words-frame h1{min-height:0;padding:1px 5px;font-weight:900;justify-content:space-between;border:2px solid #d79835;box-shadow:inset 0 1px 2px white,0 2px 2px #9f571e99}
.original-words-frame h1 svg[data-words-skin=book]{width:clamp(38px,12vw,56px);height:auto;flex:none}
.original-words-frame h1 small{font-size:.76em}
.original-words-frame .words{gap:1px}
.original-words-frame .word{
  grid-template-columns:clamp(42px,17vw,71px) minmax(0,1fr) clamp(65px,23vw,95px);
  gap:clamp(5px,2vw,9px);padding:0 5px;
  border:1px solid #d4a36a;border-radius:12px;
  background:linear-gradient(150deg,#fff9e8,#fff0d6 63%,#ffdfa9);
  box-shadow:inset 0 1px 2px #fffdf6,inset 0 -2px 2px #dca35b55,0 1px 2px #95521b55;
}
.original-words-frame .word .vocabulary-icon{width:min(100%,7.8dvh);max-height:100%}
.original-words-frame .hanzi{font-size:clamp(19px,3.3dvh,29px)}
.original-words-frame .py,.original-words-frame .ru{font-size:clamp(11px,1.75dvh,15px)}
.original-words-frame button.audio.original-word-skin>svg{max-width:90px}
.original-words-frame button.gold.original-word-skin>svg{max-width:105px}
.original-words-frame .nav{grid-template-columns:29% 1fr 29%;gap:3px}
.original-words-frame .dots{gap:4px}
.original-words-frame .dot{width:clamp(7px,2.4vw,10px);height:clamp(7px,2.4vw,10px)}
.original-words-frame .write{min-height:44px}
@media(max-height:700px){
 .screen.original-words-frame{border-width:5px;padding-inline:2px;gap:1px}
 .original-words-frame .brand{margin:-4px -2px 0}
 .original-words-frame .word{grid-template-columns:clamp(37px,13vw,52px) minmax(0,1fr) clamp(59px,21vw,77px);gap:4px}
 .original-words-frame .word .vocabulary-icon{width:min(100%,6.6dvh)}
 .original-words-frame .hanzi{font-size:clamp(18px,3.1dvh,23px)}
 .original-words-frame .py,.original-words-frame .ru{font-size:clamp(10px,1.65dvh,13px)}
 .original-words-frame h1 svg[data-words-skin=book]{width:38px}
}

/* Follow the approved lantern band and rounded card profile; all lesson
   copy, progress, accessibility and audio actions stay live. */
.original-words-frame .heading{gap:2px}
.original-words-frame .badge-band{
  position:relative;isolation:isolate;width:100%;height:clamp(23px,3.8dvh,34px);
  display:flex;align-items:center;justify-content:center;overflow:hidden;
  margin-top:-1px;border-radius:0 0 11px 11px;
  background:linear-gradient(180deg,#563024 0%,#a55b29 58%,#e0a14c 100%);
}
.original-words-frame .badge-band>svg{
  position:absolute;z-index:-1;top:0;width:25%;height:100%;
  display:block;pointer-events:none;
}
.original-words-frame .badge-band>svg:first-child{left:0}
.original-words-frame .badge-band>svg:last-child{right:0}
.original-words-frame .badge{
  position:relative;white-space:nowrap;min-width:43%;text-align:center;
  font-size:clamp(14px,4.2vw,19px);padding:2px 12px;border:1px solid #b67328;
  background:linear-gradient(#fffdf0,#ffe5a7 70%,#ffd17f);
  box-shadow:inset 0 1px 2px #fff,0 1px 3px #64341b;
}
.original-words-frame h1{
  min-height:clamp(29px,4.8dvh,42px);border-radius:99px;
  background:linear-gradient(#fffdf0,#ffefbb 56%,#ffd48a);
}
.original-words-frame .word{
  border-radius:clamp(12px,4.6vw,19px);
  border-color:#c89659;
  background:linear-gradient(155deg,#fffaf0 0%,#fff0d6 64%,#ffe4b6 100%);
  box-shadow:inset 0 1px 2px #fffdf6,inset 0 -2px 3px #dca35b60,0 1px 2px #95521b55;
}
.original-words-frame .hanzi{font-weight:900;letter-spacing:-.02em}
.original-words-frame .py,.original-words-frame .ru{font-weight:620}
@media(max-height:700px){
 .original-words-frame .badge-band{height:23px}
 .original-words-frame .badge{font-size:14px;padding-block:1px}
 .original-words-frame h1{min-height:28px}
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
const wordButtonCrops={audio:[178,92,55,30],back:[8,437,65,39],next:[174,437,65,39]};
// No full-screen raster stretch: only narrow ornamental edge slices are scaled.
function skinWordButton(button,kind){
  const art=purpleArt('01-words.png',[244,482],wordButtonCrops[kind]);
  art.dataset.wordsSkin=kind;
  art.style.clipPath=kind==='audio'?'inset(5% 3% 6% 3% round 99px)':'inset(4% 3% 5% 3% round 99px)';
  button.replaceChildren(art);
  button.classList.add('original-word-skin');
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
  screen.style.setProperty('--words-frame-art',`url("${new URL('../docs/design-lock/lesson1-purple/screens/01-words.png',import.meta.url).href}")`);

  const brand = el('div', 'brand');
  // Use the original sakura, logo and HSK2 badge together, at their native ratio.
  const brandArt=purpleArt('01-words.png',[244,482],[0,0,244,30]);
  brandArt.dataset.wordsSkin='brand';
  brand.setAttribute('role','img');
  brand.setAttribute('aria-label','Panda Street HSK2');
  brand.append(brandArt);
  const heading = el('div', 'heading');
  const title = el('h1', '');
  const chineseTitle = el('small', '', '新词');
  chineseTitle.lang = 'zh-Hans';
  const book=purpleArt('01-words.png',[244,482],[18,53,47,30]);
  book.dataset.wordsSkin='book';
  title.append(book, el('span', '', 'Новые слова'), chineseTitle);
  // Preserve the lanterns flanking the progress badge without importing its obsolete 1/16 label.
  const badgeBand = el('div', 'badge-band');
  const lanternLeft = purpleArt('01-words.png',[244,482],[0,30,61,23]);
  const lanternRight = purpleArt('01-words.png',[244,482],[183,30,61,23]);
  lanternLeft.dataset.wordsSkin = 'lantern-left';
  lanternRight.dataset.wordsSkin = 'lantern-right';
  badgeBand.append(lanternLeft, el('div', 'badge', 'Урок 1 · 1/8'), lanternRight);
  heading.append(badgeBand, title);

  const status = el('div', 'notice');
  status.id = 'notice';
  status.setAttribute('role', 'status');
  const list = el('div', 'words');
  list.style.setProperty('--rows', String(opts.words.length));
  for (const item of opts.words) {
    const [zh, py, ru] = item;
    const row = el('article', 'word word-row');
    const copy = el('div', 'copy');
    const hanzi = el('div', 'hanzi', zh);
    hanzi.lang = 'zh-Hans';
    copy.append(hanzi, el('div', 'py', py), el('div', 'ru', ru));
    const audio = control('audio', 'Прослушать: ' + zh, () => opts.play(item, status));
    audio.disabled = !opts.available(item);
    skinWordButton(audio,'audio');
    row.append(vocabularyIcon(zh), copy, audio);
    list.append(row);
  }

  const write = control('write', 'Письмо иероглифов', opts.write);
  write.append(el('span', '', 'Письмо иероглифов'), el('strong', '', opts.writing.map(x => x[0]).join(' · ') + ' ›'));
  const nav = el('nav', 'nav');
  nav.setAttribute('aria-label', 'Этапы урока');
  const prev = control('gold', 'Назад', opts.back);
  const next = control('gold', 'Далее', opts.next);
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
