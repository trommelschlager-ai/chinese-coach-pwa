import {paintButton, purpleArt, streetBrand, streetIcon} from './panda-street-hsk2-purple-art.mjs';
import {approvedArt} from './panda-street-hsk2-design-components.mjs';
import {streetReferenceArt} from './panda-street-hsk2-ref-art.mjs';
 // Stage 6: live controls with original reference artwork; visual approval pending.
export function mountDraftBuilder(host,opts){
const shell=document.createElement('div');shell.className='draft-builder-host';host.append(shell);const root=shell.attachShadow({mode:'open'});const style=document.createElement('style');style.textContent="\n*{box-sizing:border-box}:host{margin:0;background:#63401e;color:#301a0f;font:16px/1.3 system-ui,sans-serif}.builder-main{max-width:480px;min-height:100dvh;margin:auto;padding:6px;display:flex;background:linear-gradient(145deg,#fff1ce,#b67b3f 45%,#fff0c8 80%,#a56b31)}.screen{flex:1;min-width:0;display:flex;flex-direction:column;gap:12px;padding:14px 12px;border:2px solid #fff3da;border-radius:26px;background:radial-gradient(ellipse at 30% 0%,#fffaf0,#fff1dc 55%,#f1d4ae);box-shadow:inset 0 0 0 2px #a67c50,0 1px 5px #442109}.badge{align-self:center;background:linear-gradient(#aa6b3e,#6f3519);color:#fff4df;padding:5px 20px;border-radius:24px;font-weight:800}h1{font-size:clamp(22px,6vw,27px);margin:0;line-height:1.15}p{margin:0}.panel{padding:12px;border-radius:16px;border:1px solid #dfbf92;background:linear-gradient(#fff9ee,#ffefd1);box-shadow:0 2px 3px #9b653831}.center{text-align:center}.prompt{font-size:20px;font-weight:750}.tokens{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.slot{min-height:66px;display:grid;place-items:center;border:1px dashed #b58b5e;border-radius:12px;background:#fff9eb;color:#714318;font-size:26px;font-weight:750;overflow-wrap:anywhere}.slot:empty:after{content:\"＋\";font-size:20px;color:#987b5c}button{font:inherit;cursor:pointer;min-height:44px;border-radius:15px;border:1px solid #dfbf92;background:linear-gradient(#fff9e8,#efd1a0);color:#301a0f;font-weight:750;box-shadow:0 2px 3px #9b653855}button:active{transform:translateY(2px);box-shadow:none}button:focus-visible{outline:3px solid #1e63b9;outline-offset:2px}button:disabled{opacity:.5;cursor:not-allowed}.word{font-size:clamp(24px,7vw,32px);min-height:66px}.gold{background:linear-gradient(#e9b46b,#a8651f 48%,#60300e);color:#fff7e2;border-color:#ffdfa3}.green{background:linear-gradient(#477b52,#285238);color:white;border-color:#285238}.row{display:grid;grid-template-columns:1fr 1fr;gap:8px}.status{min-height:45px;text-align:center;font-size:15px}.ok{color:#24573a}.bad{color:#8e3029}.nav{margin-top:auto;display:grid;grid-template-columns:1fr 1fr;gap:8px}.meta{font-size:13px;color:#714318}.zh{font-size:27px;font-weight:800}[hidden]{display:none!important}@media(max-height:780px){.screen{gap:7px;padding:9px}.panel{padding:8px}.slot,.word{min-height:48px}.status{min-height:36px}}@media(prefers-reduced-motion:reduce){button:active{transform:none}}\n";const frame=document.createElement('div');frame.className='builder-main';frame.innerHTML="<section class=\"screen\"><div class=\"badge\">Этап 6 / 8</div><h1>Конструктор предложений</h1><p class=\"meta\">Предварительный макет · визуальное утверждение не получено</p><div class=\"panel center\"><p id=\"count\" class=\"meta\"></p><p>Собери предложение по-китайски</p><p class=\"prompt\" id=\"prompt\"></p></div><section class=\"panel\"><div class=\"tokens\" id=\"slots\" aria-label=\"Твой ответ\"></div></section><div class=\"tokens\" id=\"words\" aria-label=\"Доступные слова\"></div><div class=\"row\"><button id=\"undo\">Убрать слово</button><button id=\"reset\">Сбросить</button></div><button id=\"check\" class=\"green\">Проверить</button><div id=\"status\" class=\"status\" role=\"status\" aria-live=\"polite\"></div><div id=\"hint\" class=\"panel center\" hidden><div class=\"zh\" id=\"solution\" lang=\"zh-Hans\"></div><div id=\"py\"></div></div><button id=\"back\">Назад</button><div class=\"nav\"><button id=\"help\" class=\"gold\">Подсказка</button><button id=\"next\" class=\"gold\" disabled>Далее →</button></div></section>";root.append(style,frame);
const screen=frame.querySelector('.screen'),badge=frame.querySelector('.badge');
const hero=streetReferenceArt('builder-banner','reference-art','',opts.artwork?.['builder-banner']);hero.classList.add('hero');screen.prepend(hero);
const heading=frame.querySelector('h1');heading.textContent='Конструктор предложений';
frame.querySelector('p.meta').remove();
const promptPanel=frame.querySelector('.panel.center');promptPanel.classList.add('task-prompt');
const hintPanel=frame.querySelector('#hint');hintPanel.classList.add('visual-hint');
const tired=streetReferenceArt('builder-hint','reference-art','',opts.artwork?.['builder-hint']);tired.classList.add('tired-art');hintPanel.append(tired);
const hintNote=document.createElement('p');hintNote.id='hint-note';hintPanel.prepend(hintNote);
const sound=document.createElement('button');sound.type='button';sound.id='listen';sound.append(approvedArt('01','02c-builder.png',[773,877,111,105]));sound.setAttribute('aria-label','Прослушать предложение');promptPanel.append(sound);
const voice=document.createElement('div');voice.className='voice-row';const transcript=document.createElement('input');transcript.type='text';transcript.placeholder='Распознанный текст';transcript.setAttribute('aria-label','Распознанный текст');const voiceStatus=document.createElement('p');voiceStatus.className='voice-status';voiceStatus.setAttribute('role','status');const confirm=document.createElement('button');confirm.textContent='Сверить текст';confirm.type='button';const mic=opts.speech?.(transcript,voiceStatus);
if(mic){mic.replaceChildren(approvedArt('01','02c-builder.png',[745,1327,168,166]),document.createTextNode('Говорить'));mic.setAttribute('aria-label','Говорить');transcript.hidden=true;confirm.hidden=true;const start=mic.onclick;mic.onclick=()=>{transcript.hidden=false;confirm.hidden=false;start()};voice.append(mic,transcript,confirm,voiceStatus)}else{voiceStatus.textContent='Голосовой ввод недоступен в этом браузере.';voice.append(voiceStatus)}frame.querySelector('#words').after(voice);
// Reference layout: artwork, title, assembly slots, translation, help, practice, navigation.
const titleRow=document.createElement('div');titleRow.className='builder-title';const puzzle=streetReferenceArt('builder-task','reference-art','',opts.artwork?.['builder-task']);puzzle.classList.add('puzzle-art');heading.before(titleRow);titleRow.append(puzzle,heading,badge);
const slotsPanel=frame.querySelector('#slots').parentElement;const instruction=document.createElement('p');instruction.className='instruction';instruction.textContent='Составь предложение';slotsPanel.prepend(instruction);promptPanel.before(slotsPanel);promptPanel.querySelector('p:nth-child(2)').hidden=true;
const help=qEarly('help');help.classList.add('help-toggle');help.textContent='Подсказка';const hintPreview=streetReferenceArt('builder-hint','help-preview','',opts.artwork?.['builder-hint']);help.append(hintPreview);help.setAttribute('aria-label','Подсказка');promptPanel.after(help,hintPanel);help.setAttribute('aria-expanded','false');
const practiceLabel=document.createElement('p');practiceLabel.className='instruction practice-label';practiceLabel.append(approvedArt('01','02c-builder.png',[38,1248,84,86]),document.createTextNode('Собери предложение'));frame.querySelector('#words').before(practiceLabel);
const nav=frame.querySelector('.nav');nav.prepend(qEarly('back'));const counter=document.createElement('span');counter.className='nav-count';counter.setAttribute('aria-hidden','true');nav.insertBefore(counter,qEarly('next'));
function qEarly(id){return root.getElementById(id)}
style.textContent+=`
.builder-main{min-height:100dvh;padding:3px;background:linear-gradient(145deg,#fff1ce,#aa682c,#fff0c8)}
.screen{gap:7px;padding:7px 9px;border-radius:20px;background:radial-gradient(ellipse at 30% 0%,#fffaf0,#fff1dc 55%,#f1d4ae)}
.reference-art{display:block;width:100%;overflow:hidden;border-radius:12px}
.hero{height:clamp(72px,14vh,120px);object-fit:contain;background:#f8dfaf}
.badge{align-self:flex-end;background:linear-gradient(#438b17,#164900);padding:3px 12px;font-size:12px;border:1px solid #d5ef91;margin-top:-3px}
h1{text-align:center;font-size:clamp(20px,5.5vw,25px);color:#54230c}
.task-prompt{position:relative;padding:7px 50px 7px 8px;background:linear-gradient(#fff9ee,#ffe6b7)}
.task-prompt p:nth-child(2){font-weight:800;color:#38610b;font-size:14px}
#listen{position:absolute;right:5px;bottom:6px;min-height:44px;width:44px;border-radius:50%;background:linear-gradient(#589b22,#1c4d04);color:white}
.slot,.word{min-height:52px;background:linear-gradient(#fffdf1,#ffedc9);border-radius:11px}
.slot:not(:empty){display:flex;flex-direction:column;justify-content:center;align-items:center;border:1px solid #96b844;background:linear-gradient(#f5ffdd,#d9e8a7)}
.word{border:2px solid #86a947;box-shadow:0 3px 0 #63872c;font-size:24px}
.token-py{display:block;font-size:12px;line-height:1;color:#8b2b1d;font-weight:700}
.visual-hint{position:relative;background:linear-gradient(110deg,#f4fbd9,#ffefd1);text-align:left;padding:6px}
.visual-hint .tired-art{width:37%;float:right;margin-top:-36px}
.visual-hint #hint-note{font-size:13px;font-weight:750;color:#315b0b}
.visual-hint .zh{font-size:20px}.visual-hint #py{font-size:12px}
.voice-row{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.voice-row button{min-height:44px;font-size:12px;padding:3px 6px;background:linear-gradient(#579525,#28610d);color:white}
.voice-row input{min-width:0;flex:1;font:14px system-ui;padding:5px;border:1px solid #b69a64;border-radius:8px;background:#fff9e8}
.voice-status{font-size:12px;flex-basis:100%}.voice-status:empty{display:none}
.nav{gap:6px}.nav button,#back,#check,.row button{min-height:44px;font-size:14px}
#back{background:linear-gradient(#eda743,#9b4c04,#693000);color:white}
#status{min-height:20px;font-size:13px}
@media(max-height:760px){.hero{height:70px}.screen{gap:5px;padding:5px 8px}.panel{padding:5px}.slot,.word{min-height:44px}.badge{font-size:11px}.word{font-size:22px}.nav button,#back,#check,.row button{min-height:44px}}
 
.builder-title{display:grid;grid-template-columns:42px minmax(0,1fr) auto;gap:6px;align-items:center;padding:5px;border:1px solid #d5ab73;border-radius:14px;background:linear-gradient(#fff9e6,#ffdf9c);box-shadow:0 2px 3px #8f5b3038}
.builder-title .puzzle-art{width:42px;height:42px;border-radius:50%}.builder-title h1{font-size:clamp(17px,5vw,23px);text-align:left}.builder-title .badge{align-self:center;white-space:nowrap;margin:0;padding:4px 7px;font-size:11px}
.instruction{text-align:center;font-size:17px;font-weight:850;color:#4d210a;background:linear-gradient(90deg,transparent,#dfed9d,transparent);margin:0 0 4px}
.task-prompt{display:flex;align-items:center;min-height:48px;padding:5px 52px 5px 9px}.task-prompt #count{display:none}.task-prompt .prompt{font-size:clamp(16px,5vw,22px);width:100%}
.help-toggle{background:linear-gradient(#edf8b1,#b7d763);color:#345809;min-height:44px;text-align:left;padding:5px 12px}.visual-hint{display:flow-root}.visual-hint .tired-art{float:right;margin:0 0 0 6px}
.practice-label{margin:0;background:linear-gradient(90deg,#ffdfa0,#fff3d4);border-radius:8px}.nav{grid-template-columns:1fr auto 1fr;align-items:center}.nav-count{font-size:13px;font-weight:800;text-align:center;color:#63320d}
#back,#next{background:linear-gradient(#eda743,#9b4c04,#693000);color:white;border-color:#ffe0a2}.slot:nth-child(2):not(:empty){border-color:#d6b923;background:linear-gradient(#f4f9bd,#d7e789)}
@media(max-height:760px){.builder-title{padding:3px}.builder-title .puzzle-art{width:35px;height:35px}.instruction{font-size:15px}.hero{height:65px}.screen{gap:4px}.task-prompt{min-height:44px}}
`;
 
style.textContent+=`
.hero{height:auto;aspect-ratio:941/295;max-height:16dvh;background:transparent;flex-shrink:0}
.voice-row{display:grid;grid-template-columns:1fr;gap:5px}.voice-row button{width:100%;font-size:16px;min-height:44px}
.screen{justify-content:space-between}.nav{margin-top:0}.builder-title h1{font-weight:850}.word{min-height:clamp(44px,8dvh,70px)}.slot{min-height:clamp(44px,8dvh,70px)}
@media(max-height:760px){.hero{max-height:80px}.screen{justify-content:flex-start}.nav{margin-top:auto}.voice-row button{font-size:14px}}
`;

/* CI #264 visual comparison: reference-led stage 6 layout.
   Preserve interactive slots, help disclosure, and all navigation. */
style.textContent+=`
.screen{border-color:#ffe2a0;box-shadow:inset 0 0 0 2px #b87932,inset 0 0 0 4px #fff3d4,0 1px 5px #442109}
.hero{width:100%;object-fit:contain;align-self:center;border-radius:12px;flex-shrink:0}
.builder-title{border:2px solid #e6ba70;box-shadow:inset 0 1px 2px #fff6d5,0 2px 3px #8f5b3055}
.builder-title .badge{color:#fff7c0;border-color:#cfe47b;box-shadow:inset 0 1px #b7de71}
.instruction{color:#53270e;background:linear-gradient(90deg,#fff1ce,#d9eb95,#fff1ce);border-radius:12px;line-height:1.2}
.slot{border-color:#c08a42;box-shadow:inset 0 1px 3px #dcae6544}
.word{border-color:#a1bb53;background:linear-gradient(#fffef1,#e8edb7);box-shadow:inset 0 1px 2px #fffce7,0 2px 3px #6c832855}
.word .token-py{font-size:clamp(12px,3.8vw,15px);line-height:1.2}
.help-toggle{border:2px solid #d5e791;background:linear-gradient(#f5fbdb,#c4df78);box-shadow:inset 0 1px 2px #fffef0,0 2px 3px #7f9b3455}
.voice-row button{background:linear-gradient(#7fcf25,#388809 48%,#205804);border:2px solid #d7ed91;border-radius:24px;box-shadow:inset 0 1px 3px #e0ff9b,0 3px 4px #8b5a2655}
#check{background:linear-gradient(#80c840,#3a7e20 48%,#235111);border:1px solid #c9e494}
#status:empty{display:none}
.nav button{border:2px solid #ffdc8d;border-radius:24px;box-shadow:inset 0 1px 3px #fff0bc,0 2px 3px #80500f55}
@media(min-height:720px){
  .screen{justify-content:space-between;gap:6px;padding:8px 9px}
  .hero{height:auto;max-height:clamp(100px,16dvh,145px);aspect-ratio:941/295}
  .builder-title h1{font-size:clamp(18px,5.4vw,25px)}
  .slot,.word{min-height:clamp(50px,7.8dvh,70px)}
  .task-prompt{min-height:50px}
  .nav{margin-top:0}
  .screen:has(#hint:not([hidden])),.screen:has(.voice-row input:not([hidden])){justify-content:flex-start}
}
`;

style.textContent+="\n/* Original illustration in the hint control, without exposing the answer. */\n.help-toggle{position:relative;overflow:hidden;padding-right:90px;border-radius:20px;box-shadow:inset 0 0 0 1px #91ad40,inset 0 2px 3px #fffedc,0 3px 4px #7f9b3466}\n.help-preview{position:absolute;right:2px;top:2px;height:calc(100% - 4px);width:80px;object-fit:contain;object-position:right center;border-radius:12px;pointer-events:none}\n.help-preview[hidden]{display:none}\n.word,.slot:not(:empty){font-family:\"Noto Serif CJK SC\",Georgia,serif;font-weight:850}\n.word .token-py,.slot .token-py{font-family:system-ui,sans-serif}\n.builder-title{border-radius:20px;background:linear-gradient(#fffdf0,#ffdfa5);box-shadow:inset 0 0 0 1px #c38b43,0 3px 4px #a35b2055}\n.nav button{background:linear-gradient(#ffc45a,#b4610b 40%,#713006);border:2px solid #ffe18d;box-shadow:inset 0 0 0 1px #b96c13,inset 0 2px 3px #fff0ae,0 2px 3px #744010aa}\n";
style.textContent+=`
#listen:has(svg){display:grid;place-items:center;padding:0;border:0;background:none;box-shadow:none;overflow:hidden}
#listen svg{display:block;width:100%;height:100%}
.voice-row button:has(svg),.practice-label{display:flex;align-items:center;justify-content:center;gap:6px}
.voice-row button svg,.practice-label svg{width:26px;height:26px;flex:none}
`;
const {tasks,tones}=opts;const check=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const q=id=>root.getElementById(id);q('back').onclick=opts.back;
const purpleBrand=document.createElement('div');
const taskNumber=document.createElement('p');
const taskArtwork=document.createElement('div');
const titleArtwork=document.createElement('div');
const solvedAnswer=document.createElement('div');
const builderOriginal=rect=>purpleArt('../panda-lesson1-06-builder.png',[357,473],rect);
if(opts.purple){
  purpleBrand.className='purple-builder-brand';
  taskNumber.className='purple-task-number';
  taskArtwork.className='purple-task-art';
  screen.classList.add('purple-builder');
  shell.dataset.purpleApproved='yes';
  titleArtwork.className='purple-builder-title-art';
  puzzle.remove();
  titleRow.prepend(titleArtwork);
  const puzzleSkin=builderOriginal([51,53,48,41]);puzzleSkin.dataset.builderSkin='puzzle';
  titleArtwork.append(puzzleSkin);
  heading.textContent='Конструктор';const cnTitle=document.createElement('span');cnTitle.className='builder-cn-title';cnTitle.lang='zh-Hans';cnTitle.textContent='造句';titleRow.append(cnTitle);
  badge.textContent='6/8';badge.hidden=true;
  const brandArt=builderOriginal([0,0,357,31]);brandArt.dataset.builderSkin='brand';
  brandArt.setAttribute('role','img');brandArt.setAttribute('aria-label','Panda Street HSK2');brandArt.removeAttribute('aria-hidden');
  purpleBrand.append(brandArt);
  const band=document.createElement('div');band.className='builder-stage-band';
  const stage=document.createElement('strong');stage.textContent='Урок '+(document.body.dataset.streetLessonNumber||'1')+' · 6/8';
  band.append(builderOriginal([0,31,104,25]),stage,builderOriginal([253,31,104,25]));
  screen.style.setProperty('--builder-frame','url("'+new URL('../docs/design-lock/lesson1-purple/panda-lesson1-06-builder.png',import.meta.url).href+'")');
  const panda=builderOriginal([24,303,145,111]);panda.dataset.builderSkin='panda';
  taskArtwork.append(panda);
  const audioSkin=builderOriginal([283,239,51,43]);audioSkin.dataset.builderSkin='audio';audioSkin.style.clipPath='ellipse(47% 47%)';sound.replaceChildren(audioSkin);
  if(mic)mic.querySelector('svg')?.remove();
  help.querySelector('.help-preview')?.remove();
  solvedAnswer.className='purple-solved-answer';
  solvedAnswer.hidden=true;
  solvedAnswer.setAttribute('aria-label','Правильное предложение');
  slotsPanel.append(solvedAnswer);
  hero.replaceWith(purpleBrand,band);
  titleRow.after(taskNumber);
  const feedback=document.createElement('div');
  feedback.className='purple-builder-feedback';
  const status=root.getElementById('status');
  status.before(feedback);
  feedback.append(taskArtwork,status);
  practiceLabel.hidden=true;
  const tokens=root.getElementById('words');
  tokens.before(promptPanel);
  tokens.after(slotsPanel);
  style.textContent+=`
    .builder-live-brand{height:100%;min-height:0}
    .purple-builder-brand{height:clamp(35px,8dvh,60px);width:100%;flex:none;display:grid}
    .purple-builder .builder-title{display:flex;align-items:center;min-height:44px;gap:4px;padding:2px 6px}
    .purple-builder .builder-title > .purple-builder-title-art{display:block;width:36px;height:36px;flex:none}
    .purple-builder .builder-title-art svg{display:block;width:100%;height:100%}
    .purple-builder .nav #back.purple-art-button,.purple-builder .nav #next.purple-art-button{background:transparent;border:0;box-shadow:none;padding:0}
    .purple-builder .nav #back.purple-art-button{justify-self:start;width:min(100%,104px)}
    .purple-builder .nav #next.purple-art-button{justify-self:end;width:min(100%,104px)}
    .purple-builder .nav{grid-template-columns:1fr auto 1fr}
    .purple-builder .slot:not(:empty){border:1px solid #d5aa62;background:linear-gradient(#fffdf1,#ffedc9);color:#47220c}
    .purple-builder .purple-builder-feedback{min-height:clamp(44px,9dvh,78px);border:1px solid #e3b46e;border-radius:16px;background:#fff2d6;padding:4px 6px}
    .purple-builder .purple-builder-feedback .status{font-size:clamp(14px,4.2vw,18px);font-weight:750}
    .purple-builder .purple-builder-feedback:has(.status:empty){visibility:hidden}
    .purple-builder .task-prompt .prompt{font-size:clamp(18px,5.6vw,23px)}
    .purple-builder .word{font-size:clamp(22px,6.6vw,29px)}

    .purple-builder-title-art{width:100%;height:42px}
    .purple-builder-title-art svg{display:block;width:100%;height:100%}
    .purple-builder .word{background:linear-gradient(#fff0fb,#e3acfa);border-color:#a85fbc;color:#460355;box-shadow:0 2px 3px #8f4b1544}
    .purple-builder .nav .purple-art-button{background:none;border:0;box-shadow:none;font-size:0;padding:0}
    .purple-builder .nav .purple-art-button svg{display:block;width:100%;height:44px;pointer-events:none}
    .purple-task-number{align-self:center;background:#efc6fa;font-size:16px;font-weight:850;padding:4px 18px;border:1px solid #ca8738;border-radius:20px;margin:0}
    .purple-task-art{height:clamp(35px,7dvh,62px);display:flex;align-items:end;justify-content:start}
    .purple-task-art svg{width:62px;height:100%}
    .purple-builder-feedback{display:flex;align-items:center;gap:4px}
    .purple-builder-feedback .status{width:auto;flex:1}
    @media(max-height:700px){
      .screen.purple-builder{gap:3px;padding:4px 7px}
      .purple-builder .purple-builder-brand{height:34px}
      .purple-builder .purple-task-number{padding-block:2px;font-size:15px}
      .purple-builder .purple-task-art{height:28px}
      .purple-builder .purple-builder-feedback{min-height:44px;padding:2px 4px}
      .purple-builder .purple-builder-feedback .status{min-height:0;font-size:14px;line-height:1.2}
      .purple-builder .task-prompt .prompt{font-size:17px}
      .purple-builder .instruction{margin-bottom:2px}
    }
    .purple-builder .nav{margin-top:auto}
    .purple-builder .voice-row button,.purple-builder #check{background:#7611aa;color:white}
    .purple-builder .help-toggle[aria-expanded=false]{background:#fff1c8}
    /* Use the larger approved stand-alone builder art, not enlarged pieces
       of the tiny multi-screen collage. Text is live and crisp. */
    .purple-builder .builder-title{
      display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:4px;
      align-items:center;background:linear-gradient(#fff9e7,#ffda83);
      border:2px solid #d5a252;border-radius:20px;padding:3px 6px;
      box-shadow:inset 0 1px 2px #fff,0 2px 3px #8f4b1544;
    }
    .purple-builder .builder-title > h1,.purple-builder .builder-title > .badge{
      position:static;width:auto;height:auto;overflow:visible;clip-path:none;
    }
    .purple-builder .builder-title h1{font-size:clamp(16px,5vw,24px);text-align:center;line-height:1.12}
    .purple-builder .builder-title .badge{background:#ffdf91;color:#54230c;border-color:#c98c38}
    .purple-builder .purple-builder-title-art{height:34px;width:34px}
    .purple-builder .purple-builder-brand svg{width:100%;height:100%;display:block}
    .purple-builder .task-prompt{border:2px solid #d5a252;border-radius:18px}
    .purple-builder .word{border:2px solid #c66be4;border-radius:14px;box-shadow:0 3px 0 #b16ace,inset 0 1px 2px #fff;background:linear-gradient(#fff3ff,#e6aefb);color:#4d0093}
    .purple-builder .word:disabled{opacity:.48}
    .purple-builder .slot:not(:empty){font-family:system-ui,sans-serif}
    .purple-builder .purple-solved-answer{text-align:center;padding:5px 7px;display:grid;gap:2px}
    .purple-builder .purple-solved-answer strong{font-size:clamp(22px,7vw,34px);line-height:1.1;color:#291707}
    .purple-builder .purple-solved-answer span{font-size:clamp(13px,3.8vw,17px);line-height:1.15}
    .purple-builder .purple-builder-feedback{background:none;border:0;padding:0;gap:6px;min-height:0}
    .purple-builder .purple-task-art{height:clamp(35px,10dvh,100px);flex:none}
    .purple-builder .purple-task-art svg{width:auto;height:100%;aspect-ratio:140/109}
    .purple-builder .purple-builder-feedback .status{font-size:clamp(15px,4.7vw,20px)}
    .purple-builder .purple-builder-feedback:has(.status:empty){display:none}
    .purple-builder .purple-builder-feedback:has(.status.bad) .purple-task-art{display:none}
    .purple-builder .purple-builder-feedback .status.ok{color:#168020}
    .purple-builder .purple-task-art{height:clamp(58px,13dvh,109px)}
    .purple-builder .voice-row button,.purple-builder #check{
      border:2px solid #e6aaff;border-radius:24px;
      background:linear-gradient(#c54bff,#8104ce 50%,#590099);
      box-shadow:inset 0 1px 2px #f4d3ff,0 2px 3px #8f4b1544;color:white;
    }
    .purple-builder .help-toggle[aria-expanded=false]{background:linear-gradient(#fff9e7,#ffdf9c);border-color:#d5a252;box-shadow:none;padding:4px 12px;color:#54230c}
    .purple-builder .nav #back.purple-art-button,.purple-builder .nav #next.purple-art-button{width:clamp(70px,24vw,105px)}
    @media(max-height:780px){
      .screen.purple-builder{gap:4px;padding-block:5px}
      .purple-builder .purple-builder-brand{height:38px}
      .purple-builder .purple-task-art{height:clamp(46px,9dvh,64px)}
      .purple-builder .purple-builder-feedback .status{font-size:14px}
      .purple-builder .purple-solved-answer{padding:2px;gap:1px}
      .purple-builder .purple-solved-answer strong{font-size:22px}
      .purple-builder .purple-solved-answer span{font-size:12px}
      .purple-builder .builder-title{padding:2px 4px;min-height:40px}
    }
    /* Preserve 44px touch targets on short Android displays. */
    @media(max-height:680px){
      .screen.purple-builder{gap:2px;padding-block:4px}
      .purple-builder .purple-builder-brand{height:34px}
      .purple-builder .word,.purple-builder .slot{min-height:44px}
      .purple-builder .tokens{gap:4px}
      .purple-builder .instruction{margin-bottom:1px}
      .purple-builder .panel{padding-block:4px}
    }
  `;
}
if(opts.purple)style.textContent+=`
  .builder-main:has(.purple-builder){padding:0;background:#ffe4ad}
  .screen.purple-builder{border:6px solid #d38c29;border-image:var(--builder-frame) 11 11 11 11 stretch;border-radius:20px;padding:0 4px 4px;gap:4px;background:linear-gradient(90deg,#ffdfa4,#ffefcc 9%,#fff0cf 91%,#efb45e);box-shadow:none}
  .purple-builder .purple-builder-brand{height:auto;aspect-ratio:357/31;width:calc(100% + 8px);margin:-4px -4px 0}
  .purple-builder .purple-builder-brand svg{width:100%;height:auto}
  .builder-stage-band{position:relative;isolation:isolate;width:100%;height:clamp(23px,3.8dvh,33px);display:flex;align-items:center;justify-content:center;flex:none;overflow:hidden;border-radius:0 0 11px 11px;background:linear-gradient(#563024,#a55b29 58%,#e0a14c)}
  .builder-stage-band>svg{position:absolute;z-index:-1;top:0;width:29%;height:100%;pointer-events:none}
  .builder-stage-band>svg:first-child{left:0}.builder-stage-band>svg:last-child{right:0}
  .builder-stage-band strong{min-width:43%;white-space:nowrap;color:#39190a;text-align:center;font-size:clamp(14px,4.2vw,19px);padding:2px 12px;border:1px solid #b67328;border-radius:999px;background:linear-gradient(#fffdf0,#ffe5a7 70%,#ffd17f);box-shadow:inset 0 1px 2px #fff,0 1px 3px #64341b}
  .purple-builder .builder-title{grid-template-columns:clamp(32px,12vw,47px) minmax(0,1fr) auto;min-height:36px;border-radius:999px;background:linear-gradient(#fffdf0,#ffefbb 56%,#ffd48a)}
  .purple-builder .builder-title .badge[hidden]{display:none!important}
  .builder-cn-title{font-size:clamp(14px,4.3vw,20px);font-weight:850}
  .purple-builder .builder-title h1{white-space:nowrap;min-width:0;font-size:clamp(15px,4.8vw,23px)}
  .purple-builder .builder-cn-title{white-space:nowrap}
  .purple-builder .builder-title .purple-builder-title-art{width:100%;height:auto}
  .purple-builder .purple-builder-title-art svg{height:auto}
  .purple-builder .purple-task-number{background:linear-gradient(#fff1ff,#e7b6f7);box-shadow:inset 0 1px 2px #fff,0 2px 3px #8f4b1544}
  .purple-builder .word{border-radius:clamp(13px,5vw,20px);background:linear-gradient(#fff1ff,#e9b3fa);box-shadow:inset 0 1px 2px #fff,0 2px 0 #b16ace,0 3px 4px #8f4b1544}
  .purple-builder .purple-solved-answer strong{font-weight:900}
  .purple-builder .purple-task-art svg{aspect-ratio:145/111}
  .purple-builder .purple-builder-feedback .status.ok{font-weight:900;color:#078719}
  .purple-builder #listen svg{width:100%;height:100%}
  @media(max-height:780px){.screen.purple-builder{border-width:5px;padding:0 3px 3px;gap:2px}.purple-builder .purple-builder-brand{margin-top:-3px}.builder-stage-band{height:22px}.builder-stage-band strong{font-size:14px;padding-block:1px}.purple-builder .builder-title{min-height:32px}.purple-builder .purple-task-number{padding-block:1px}.purple-builder .purple-task-art{height:clamp(38px,8dvh,60px)}}
`;

let index=0,chosen=[],solved=false,assisted=false;const completed=new Map();
function render(){const t=tasks[index];
if(opts.purple&&purpleBrand.dataset.index!==String(index)){
  purpleBrand.dataset.index=String(index);
  for(const id of ['back','next']){
    const control=q(id);
    if(id==='back')control.setAttribute('aria-label','Назад');
    control.replaceChildren();
    const skin=builderOriginal(id==='back'?[22,410,64,43]:[280,410,65,43]);
    skin.dataset.builderSkin=id;skin.style.clipPath='inset(5% 4% 5% 4% round 99px)';
    paintButton(control,skin);
  }
  taskNumber.textContent='Задание '+(index+1)+'/'+tasks.length;
  // One stable approved panda illustration for all three tasks.
}q('count').textContent=(index+1)+' / '+tasks.length;counter.textContent=(index+1)+' / '+tasks.length;q('prompt').textContent=t.line[2];q('hint-note').textContent=t.hint;tired.hidden=index!==0;hintPreview.hidden=index!==0;sound.disabled=!opts.available?.(t.line);sound.title=sound.disabled?'Утверждённая озвучка пока недоступна':'Прослушать';q('slots').replaceChildren();q('words').replaceChildren();for(let i=0;i<t.target.length;i++){const slot=document.createElement('span');slot.className='slot';slot.lang='zh-Hans';slot.textContent=chosen[i]===undefined?'':t.tokens[chosen[i]];if(chosen[i]!==undefined){const py=document.createElement('span');py.className='token-py';py.textContent=tones[t.tokens[chosen[i]]]||'';slot.append(py)}q('slots').append(slot)}t.tokens.forEach((word,i)=>{const b=document.createElement('button');b.className='word';b.lang='zh-Hans';b.textContent=word;b.setAttribute('aria-label',word);const py=document.createElement('span');py.className='token-py';py.textContent=tones[word]||'';b.append(py);b.disabled=solved||chosen.length>=t.target.length||chosen.includes(i);b.onclick=()=>{
  if(solved||chosen.length>=t.target.length||chosen.includes(i))return;
  const moveFocus=b.matches(':focus-visible');
  chosen.push(i);
  q('status').textContent='';
  render();
  if(moveFocus){
    const target=q('words').querySelector('.word:enabled')||q('check');
    target.focus({preventScroll:true});
  }
};q('words').append(b)});q('undo').disabled=solved||!chosen.length;q('reset').disabled=!chosen.length;q('check').disabled=solved||chosen.length!==t.target.length;q('next').disabled=!solved;const nextLabel=index===tasks.length-1?'К Street Challenge':'Далее →';if(opts.purple)q('next').setAttribute('aria-label',nextLabel);else q('next').textContent=nextLabel;q('solution').textContent=t.target.join('');q('py').textContent=t.line[1];
if(opts.purple){
  solvedAnswer.hidden=!solved;
  q('slots').hidden=solved;
  instruction.hidden=solved;
  if(solved){q('hint').hidden=true;q('help').setAttribute('aria-expanded','false')}
  if(solved){
    const hanzi=document.createElement('strong');hanzi.lang='zh-Hans';hanzi.textContent=t.line[0];
    const py=document.createElement('span');py.textContent=t.line[1];
    const ru=document.createElement('span');ru.textContent=t.line[2];
    solvedAnswer.replaceChildren(hanzi,py,ru);
  }else solvedAnswer.replaceChildren();
}
}
sound.onclick=()=>{const t=tasks[index];opts.play?.(t.line,voiceStatus)};confirm.onclick=()=>{const raw=transcript.value.replace(/[\s。！？,.!?，]/g,'');const expected=tasks[index].target.join('');voiceStatus.textContent=raw===expected?'Текст совпадает. Тоны не оценивались.':'Текст не совпал. Проверь распознавание и повтори.'};function reset(){opts.stop?.();transcript.value='';transcript.hidden=true;confirm.hidden=true;voiceStatus.textContent=mic?'':'Голосовой ввод недоступен в этом браузере.';chosen=[];solved=false;q('status').textContent='';q('hint').hidden=true;q('help').setAttribute('aria-expanded','false');render()}
q('undo').onclick=()=>{chosen.pop();q('status').textContent='';render()};q('reset').onclick=reset;q('help').onclick=()=>{q('hint').hidden=!q('hint').hidden;q('help').setAttribute('aria-expanded',String(!q('hint').hidden));if(!q('hint').hidden)assisted=true};
q('check').onclick=()=>{const t=tasks[index];solved=check(chosen.map(i=>t.tokens[i]),t.target);q('status').className='status '+(solved?'ok':'bad');q('status').textContent=solved?(opts.purple?'✓ Правильно!':'✓ Правильно! '+t.line[1]):'Проверь порядок слов и попробуй снова.';if(solved)completed.set(index,!assisted);render()};
q('next').onclick=()=>{if(!solved)return;opts.stop?.();if(index<tasks.length-1){index++;assisted=false;reset()}else{q('status').className='status ok';q('status').textContent='Готово: '+completed.size+'/'+tasks.length+'. Самостоятельно: '+[...completed.values()].filter(Boolean).length;opts.complete({total:completed.size,independent:[...completed.values()].filter(Boolean).length});opts.next()}};render();

}
