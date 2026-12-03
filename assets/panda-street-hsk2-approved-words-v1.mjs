// User-approved stage 1 layout. Only exact approved MP3s are playable.
const CSS="\n*{box-sizing:border-box}:host{display:block;background:#63401e;margin:0;font:16px/1.2 system-ui,sans-serif;color:#301a0f}.stage-shell{max-width:480px;min-height:100dvh;margin:auto;padding:5px;background:linear-gradient(145deg,#fff1ce,#b67b3f 45%,#fff0c8 80%,#a56b31);display:flex}.screen{min-width:0;flex:1;display:flex;flex-direction:column;min-height:calc(100dvh - 10px);padding:10px 11px 8px;border:2px solid #fff3da;border-radius:26px;background:radial-gradient(ellipse at 30% 0%,#fffaf0 0%,#fff1dc 55%,#f1d4ae 100%);box-shadow:inset 0 0 0 2px #a67c50,0 1px 5px #442109;gap:8px}button{font:inherit;cursor:pointer}.badge{align-self:center;min-width:145px;text-align:center;padding:4px 12px;color:#fff4df;background:linear-gradient(#aa6b3e,#6f3519);box-shadow:inset 0 1px 1px #e6b47f;border-radius:25px;font-weight:800;font-size:17px}.heading{display:flex;align-items:center;gap:8px;min-width:0}.heading h1{font-size:clamp(17px,5vw,23px);line-height:1.15;margin:0;font-weight:850;letter-spacing:-.035em}.gold{background:linear-gradient(#e9b46b,#a8651f 48%,#60300e);color:#fff7e2;border:1.5px solid #ffdfa3;box-shadow:inset 0 1px 2px #fff3be,0 2px 3px #8e592e77;border-radius:24px;min-height:44px;display:grid;place-items:center;flex:none;text-shadow:0 1px 2px #6c3815}.gold:active{transform:translateY(2px);box-shadow:inset 0 0 2px #714318}.gold:focus-visible,.dot:focus-visible{outline:3px solid #1e63b9;outline-offset:2px}.book{width:47px;height:47px;display:grid;place-items:center}.book svg{width:28px;height:28px}.words{display:grid;grid-template-rows:repeat(5,minmax(0,1fr));gap:7px;flex:1;min-height:0}.word{display:grid;grid-template-columns:clamp(54px,19vw,84px) minmax(0,1fr) minmax(0,.92fr) 44px;align-items:center;gap:7px;min-width:0;min-height:68px;padding:5px;border:1px solid #dfbf92;border-radius:12px;background:linear-gradient(#fff9ee,#ffefd1);box-shadow:0 2px 3px #9b653831,inset 0 1px 1px #fff}.pic{width:100%;aspect-ratio:74/54;object-fit:cover;border-radius:9px;background:#edd4ae;display:grid;place-items:center;font-size:27px;color:#80531d}.hanzi{font:900 clamp(21px,6.8vw,32px)/1.1 \"Noto Serif CJK SC\",\"Noto Sans CJK SC\",serif;white-space:nowrap;letter-spacing:-.06em}.py{font-size:clamp(12px,3.8vw,16px);font-weight:550;margin-top:3px;overflow-wrap:anywhere}.ru{font-size:clamp(12px,3.6vw,16px);font-weight:550;overflow-wrap:normal}.audio{width:44px;height:44px;padding:0;border-radius:50%}.audio svg{width:23px;height:23px}.dots{display:flex;justify-content:center;align-items:center;gap:3px;min-height:44px}.dot{background:none;border:0;width:44px;height:44px;padding:0;display:grid;place-items:center}.dot:before{content:\"\";width:10px;height:10px;border-radius:50%;background:#dfbf83;border:1px solid #c39759;box-shadow:inset 0 1px 2px #fff5d8}.dot[aria-current=true]:before{background:#a82a18;border-color:#7e2917}.nav{display:flex;justify-content:space-between;margin-top:auto}.nav button{width:56px;height:44px;font-size:30px;font-weight:800;line-height:1}.notice{font-size:12px;text-align:center;color:#87512c;min-height:14px}.notice:empty{display:none}.words[data-page=\"1\"]{grid-template-rows:repeat(3,minmax(68px,1fr));flex:0 0 auto}.word .ru{hyphens:auto}@media(max-height:700px){.screen{gap:5px;padding:7px 8px 6px}.words{gap:5px}.word{min-height:65px}.book{width:43px;height:43px}.dots{min-height:44px}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}\n\n.write{align-self:stretch;font-size:13px;font-weight:650;min-height:44px;padding:4px 8px;color:#65361a;border:1px solid #d5af79;background:#fff2dc;border-radius:12px}.audio:disabled{opacity:.55;cursor:not-allowed}.dots{min-height:44px}.word-icon{display:block;width:100%;aspect-ratio:74/54;overflow:hidden;border-radius:9px}.word-icon svg,.word-icon img{width:100%;height:100%;object-fit:cover}.words[data-page=\"1\"]{grid-template-rows:repeat(3,minmax(68px,1fr))}";
const MARKUP="<section class=\"screen\"><div class=\"brand\"><em>Panda Street</em><strong>HSK 2</strong></div><div class=\"hero\"><span class=\"hero-art\" aria-hidden=\"true\"></span><div class=\"hero-copy\"><div class=\"badge\">Этап 1 из 8</div><h1>Новые слова<br>и иероглифы</h1><p>最近怎么样？ — Как жизнь?</p></div></div><div class=\"words\" id=\"words\"></div><div class=\"notice\" id=\"notice\" role=\"status\"></div><div class=\"dots\" id=\"dots\" aria-label=\"Страницы слов\"></div><div class=\"nav\"><button class=\"gold\" id=\"prev\" aria-label=\"Назад\">‹ Назад</button><button class=\"gold\" id=\"next\" aria-label=\"Далее\">Далее ›</button></div></section>";
const ITEMS=[
  [
    "最近",
    "zuìjìn",
    "недавно, в последнее время",
    "./panda-street-hsk2-word-zuijin.webp"
  ],
  [
    "怎么样",
    "zěnmeyàng",
    "как? как дела?",
    "./panda-street-hsk2-word-zenmeyang.webp"
  ],
  [
    "还行",
    "hái xíng",
    "нормально, вроде ничего",
    "./panda-street-hsk2-word-haixing.webp"
  ],
  [
    "忙",
    "máng",
    "занятой, в делах",
    "./panda-street-hsk2-word-mang.webp"
  ],
  [
    "累",
    "lèi",
    "уставший",
    "./panda-street-hsk2-word-lei.webp"
  ],
  [
    "有点",
    "yǒudiǎn",
    "немного",
    "./panda-street-hsk2-word-youdian.webp"
  ],
  [
    "不错",
    "búcuò",
    "неплохо",
    ""
  ],
  [
    "工作",
    "gōngzuò",
    "работа",
    ""
  ]
];
const SPEAKER='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4zM16 9q4 3 0 6M18 5q7 7 0 14"/></svg>';
const GRID_CSS = `
/* Direct visual reference: 01-words.png, 941 × 1672. Keep the actual controls live. */
.stage-shell{padding:0;background:#704011}
.screen{border-radius:0;min-height:100dvh;padding:5px;gap:5px;background:linear-gradient(145deg,#ffeac1,#ba7940 49%,#fff0c8 100%)}
.brand{display:flex;align-items:center;justify-content:space-between;background:linear-gradient(#543019,#2d1508);border:1px solid #f4ba4b;border-radius:12px;padding:4px 8px;color:#fff4d9;font-weight:900}
.brand em{font-family:Georgia,serif;font-size:19px;line-height:1;font-style:italic}.brand strong{background:linear-gradient(#fff4a8,#ed9b27);border-radius:5px;color:#3c1905;padding:3px 8px}
.hero{display:grid;grid-template-columns:32% minmax(0,1fr);align-items:center;gap:3px;background:linear-gradient(110deg,#3b2113,#6e3c18);border:1px solid #ffdc8c;border-radius:12px;overflow:hidden}
.hero-art{height:clamp(89px,14dvh,134px);background-image:url('${new URL('../docs/design-lock/references/hsk2-v1-part-01/01-words.png', import.meta.url).href}');background-size:275% auto;background-position:left 8.5%;background-repeat:no-repeat;display:block}
.hero-copy{background:linear-gradient(#fff4d8,#ffdf9a);margin:3px 3px 3px 0;padding:4px;border:1px solid #fff3bd;border-radius:12px;text-align:center;color:#551b11;box-shadow:0 1px 3px #371504}
.hero-copy .badge{min-width:0;font-size:12px;padding:2px 6px;display:inline-block}
.hero-copy h1{font-size:clamp(16px,5vw,24px);line-height:1.04;margin:4px 0;font-weight:900}.hero-copy p{font-size:12px;font-weight:700;margin:3px 0}
.words,.words[data-page="1"]{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:none;grid-auto-rows:minmax(0,auto);align-content:start;flex:0 0 auto;gap:4px;padding:3px;border:1px solid #f8d08b;border-radius:12px;background:#d99a52}
.word{display:grid;grid-template-columns:32% minmax(0,1fr);grid-template-rows:auto auto;gap:1px 4px;align-items:center;min-height:0;padding:3px;text-align:left;background:linear-gradient(120deg,#fff8eb,#ffdfab);border:1px solid #fff8df;border-radius:9px;box-shadow:0 2px 3px #91500c88}
.word>.pic{grid-column:1;grid-row:1/3;align-self:stretch;width:100%;height:auto;min-height:48px;aspect-ratio:1;object-fit:cover;border-radius:6px}
.word>.pic+div{grid-column:2;grid-row:1;min-width:0}.word .hanzi{font-size:clamp(19px,5.7vw,28px);line-height:1.03;white-space:normal;overflow-wrap:normal;color:#4b140c}
.word .py{font-size:clamp(11px,3.2vw,15px);line-height:1.1;margin-top:1px}
.word>.ru{grid-column:2;grid-row:2;font-size:clamp(11px,3.2vw,14px);line-height:1.1;align-self:start;padding-right:0}
.word>.audio{grid-column:1/-1;grid-row:3;justify-self:stretch;width:auto;height:44px;min-height:44px;border-radius:8px;display:flex;align-items:center;justify-content:center;gap:4px;font-size:12px}
.word>.audio svg{width:17px;height:17px}
.word>.audio:disabled{opacity:.55}
.write{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:4px;background:linear-gradient(#fff3d4,#edbd73);border:2px solid #fff2c4;box-shadow:0 2px 3px #86501a66;color:#45190e}
.write-title{grid-column:1/-1;display:block;background:linear-gradient(#d49b48,#71330b);border-radius:13px;color:white;font-size:15px;padding:4px;text-align:center}
.write-cell{background:#fff5da;border:1px solid #c79759;border-radius:8px;padding:3px;display:flex;align-items:center;justify-content:center;gap:3px;min-width:0}
.write-cell b{font-size:25px;font-family:serif}.write-cell span{font-size:11px;line-height:1.2}
.dots{min-height:44px}.dot[aria-current=true]:before{background:#579423;border-color:#376416}
.nav{gap:6px;margin-top:auto;align-items:center}.nav .dot{width:44px}.nav .dots{gap:0}.nav button{font-size:18px;min-height:44px;height:auto;width:auto;padding:5px 12px}.nav #next{flex:1;background:linear-gradient(#ffc05b,#b4630b 52%,#6a3107);border:2px solid #fff2a1;font-size:23px}
@media(max-height:700px){.hero-art{height:82px}.screen{gap:3px}.word>.pic{min-height:40px;max-height:46px}.word>.audio{height:44px}.write-cell b{font-size:21px}.brand{padding-block:1px}.write-title{padding-block:2px}.write-cell{padding-block:1px}}
.screen{border:2px solid #ffdc80;box-shadow:inset 0 0 0 2px #a95a18;background:radial-gradient(ellipse at 70% 40%,#fff5cf,#e9ad58 85%,#a65a25)}
.brand{border-color:#ffdc81;box-shadow:inset 0 1px #ffcd83,0 2px 3px #50230077}
.hero{background:radial-gradient(ellipse at 10% 40%,#bd6f27,#48200b 70%);box-shadow:0 2px 4px #7f3b0866}
.words,.words[data-page="1"]{border:1px solid #fff3bd;box-shadow:inset 0 0 0 1px #ac681e,0 2px 5px #985c2b77}
.word{border-color:#fffdf0;background:linear-gradient(145deg,#fff9e6,#ffdead);box-shadow:inset 0 0 0 1px #cc8e44,0 2px 3px #91500c88}
.word>.pic{object-fit:contain;filter:saturate(1.13) contrast(1.04);background:#915018}
.write-title,.nav #next{box-shadow:inset 0 0 0 1px #f4bc64,inset 0 4px 5px #ffedac77,0 3px 4px #84430a88}
.hero{flex:1;min-height:110px;grid-template-columns:39% minmax(0,1fr);background:linear-gradient(130deg,#a35317,#48200b)}
.hero-art{height:100%;min-height:110px;background:url('${new URL('./panda-street-hsk2-words-panda.webp',import.meta.url).href}') center / cover no-repeat}
.hero-copy{background:radial-gradient(ellipse at 50% 25%,#fffbe8,#ffdc9b);border:2px solid #ffdc81;outline:1px solid #c97d26;margin-right:5px}
.hero-copy h1{font-family:Georgia,serif;font-size:clamp(18px,5.2vw,28px)}
.words,.words[data-page="1"]{gap:4px}
.word{min-height:clamp(59px,10dvh,82px);grid-template-columns:35% minmax(0,1fr);grid-template-rows:auto auto}
.word>.pic{align-self:center;max-height:68px}
.word>.audio:disabled{display:none}
.word>.audio{grid-column:2;grid-row:auto;min-height:44px}
.write-cell{min-height:42px}
.nav{padding:4px 8px;background:url('${new URL('./panda-street-hsk2-words-ornament-left.webp',import.meta.url).href}') left bottom / auto 100% no-repeat,url('${new URL('./panda-street-hsk2-words-ornament-right.webp',import.meta.url).href}') right bottom / auto 100% no-repeat}
.nav #next{min-height:48px}
@media(min-height:741px){.hero{max-height:29dvh}.words{flex:1;grid-auto-rows:minmax(62px,1fr)}}

`;

/* CI #271 direct comparison: the original gold street logo and neon
   street border replace generic brown rectangles. No mockup statistics
   or flattened interactive controls are introduced. */
const reference=new URL('../docs/design-lock/references/hsk2-v1-part-01/01-words.png',import.meta.url).href;
const STREET_HEADER_CSS=`
.brand{position:relative;min-height:44px;padding:0 6px;justify-content:flex-start;overflow:hidden;background:linear-gradient(100deg,#723a10,#361605);border:2px solid #ffc96a}
.brand::before{content:'';display:block;width:clamp(150px,55%,240px);aspect-ratio:463/110;max-height:40px;background:url('${new URL('../docs/design-lock/references/hsk2-v1-part-01/01-words.png',import.meta.url).href}') left top / 203.24% auto no-repeat;flex:none}
.brand em,.brand strong{position:absolute;width:1px;height:1px;padding:0;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.hero{position:relative;isolation:isolate;background:radial-gradient(ellipse at 68% 15%,#f8b854,#b66b24 55%,#5f290d)}
.hero::before{content:'';position:absolute;inset:0 0 0 auto;width:17%;background:url('${new URL('../docs/design-lock/references/hsk2-v1-part-01/01-words.png',import.meta.url).href}') right 8.7% / auto 414% no-repeat;pointer-events:none;z-index:-1}
.hero-art{position:relative;z-index:0}
.hero-copy{position:relative;z-index:1;margin-right:8px;padding:8px 4px;border-radius:20px;border:3px solid #ffdc81;background:radial-gradient(ellipse at 50% 25%,#fffdf1,#ffdfa4);box-shadow:inset 0 0 0 2px #fff3cc,0 2px 6px #70320b99}
.hero-copy .badge{background:linear-gradient(#fff7d3,#efbd67);color:#54230c;border:1px solid #c47a24;box-shadow:inset 0 1px 2px #fffdf0,0 1px 2px #8f4b1544}
.hero-copy h1{font-weight:900;color:#4b130b;line-height:1.04}
.hero-copy p{color:#672311}
@media(max-height:700px){.brand{min-height:32px}.brand::before{max-height:29px;width:135px}.hero-copy{padding:3px 4px;border-width:2px;margin-right:4px}.hero-copy h1{margin:2px 0}}

.hero{flex:0 0 auto;min-height:0;max-height:none;aspect-ratio:941/388;grid-template-columns:37% minmax(0,1fr);background:radial-gradient(ellipse at 68% 46%,#ffd089,#a0511c 70%,#53270e)}
.hero::before{display:none}
.hero-art{position:absolute;inset:0;width:auto;min-height:0;background:none;pointer-events:none}
.hero-art::before{content:'';position:absolute;top:0;left:0;width:100%;aspect-ratio:941/1672;background:url("${reference}") left top / 100% auto no-repeat;transform:translateY(-6.58%);clip-path:polygon(0 6.58%,100% 6.58%,100% 30%,96% 30%,96% 8.8%,51% 8.8%,49% 13%,42% 15%,37% 19%,35% 22%,35% 26%,39% 30%,0 30%)}
.hero-copy{position:absolute;inset:auto 5% 4% 37%;margin:0;padding:5px 3px;border-radius:22px}
.hero-copy::before{content:'Урок 1';display:block;position:absolute;left:21%;bottom:calc(100% + 4px);width:58%;border:2px solid #ffdc81;border-radius:999px;background:linear-gradient(#eaa23a,#a6550a 50%,#663008);color:#fff8e0;font-weight:850;font-size:clamp(13px,3.8vw,18px);box-shadow:inset 0 1px 2px #fff3bb,0 2px 3px #65320688}
.hero-copy h1{font-size:clamp(19px,5.5vw,28px)}
.words[data-page="0"]{flex:1;grid-auto-rows:minmax(min-content,1fr)}
.word .hanzi{font-family:"Noto Serif CJK SC",Georgia,serif;font-weight:900}
.word>.pic{filter:none;box-shadow:inset 0 0 0 1px #fff3bc,0 1px 3px #80360077}

.write-cell{background:linear-gradient(#fffef2,#ffedc5);border-color:#e4b46c;box-shadow:inset 0 0 0 1px #fff9df;gap:4px}
.write-cell b{display:grid;place-items:center;min-width:1.55em;aspect-ratio:1;border:1px solid #cd9454;border-radius:4px;font-family:"Noto Serif CJK SC",Georgia,serif;background:linear-gradient(90deg,transparent 49%,#bd734344 49% 51%,transparent 51%),linear-gradient(transparent 49%,#bd734344 49% 51%,transparent 51%),#fffaf0;color:#3e1a0b}
.write-cell span{text-align:left}
.write-title{font-size:clamp(14px,4.2vw,18px)}
.write:active{transform:translateY(1px)}

.nav #next{border-radius:999px;border:3px solid #ffdc81;box-shadow:inset 0 1px 4px #fff0ae,0 2px 4px #744010aa}
.word{position:relative;grid-template-rows:auto auto;align-content:center}
.word>.audio:not(:disabled){position:absolute;inset:0;grid-area:auto;min-height:44px;width:100%;height:100%;justify-content:flex-end;align-items:flex-start;padding:4px;background:transparent;border:0;box-shadow:none}
.word>.audio svg{width:18px;height:18px;padding:2px;color:#742e0a;background:#ffe5ad;border:1px solid #cf9147;border-radius:50%}
.word>.audio span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.word>.pic+div{padding-right:17px}
.words[data-page="0"]{flex:0 0 auto;grid-auto-rows:minmax(0,1fr)}
.words[data-page="0"] .word{min-height:clamp(63px,9.4dvh,83px)}
.word>.pic{width:100%;max-height:64px}
.write{flex:1;align-content:center;min-height:0}
.write-cell{min-height:clamp(42px,8.5dvh,72px);gap:clamp(3px,1vw,8px)}
.write-cell b{font-size:clamp(23px,6.6vw,32px)}
.write-cell span{font-size:clamp(11px,3.3vw,14px)}
.nav #next{font-size:clamp(22px,6.3vw,28px)}


@media(max-height:700px){.hero-copy{margin-bottom:3px}.hero-copy::before{font-size:12px;bottom:calc(100% + 1px)}}
`;

export function mountApprovedWords(host,opts){
 const shell=document.createElement('div');shell.className='approved-words-host';host.append(shell);const root=shell.attachShadow({mode:'open'});const style=document.createElement('style');style.textContent=CSS+GRID_CSS+STREET_HEADER_CSS+"\n/* CI 325: expand the six vocabulary cards instead of the empty writing area. */\n@media(min-height:720px){\n.words[data-page=\"0\"]{flex:1;grid-auto-rows:minmax(0,1fr);align-content:stretch}\n.words[data-page=\"0\"] .word{min-height:0;padding:4px;align-content:center}\n.words[data-page=\"0\"] .word>.pic{max-height:clamp(64px,11dvh,88px);object-fit:contain}\n.write{flex:0 0 auto;align-content:start;padding:4px}\n.write-cell{min-height:clamp(48px,7dvh,62px)}\n}\n.word{border:2px solid #fff3cc;box-shadow:inset 0 0 0 1px #bd7933,inset 0 2px 3px #fffbee,0 3px 4px #81450b66}\n.write-title{border:2px solid #ffdc81;border-radius:999px}\n.nav #next{background:linear-gradient(#ffce65,#b8650a 40%,#713006);border:3px solid #ffdb7b}\n";const frame=document.createElement('div');frame.className='stage-shell';frame.innerHTML=MARKUP;root.append(style,frame);
 const heroArt=root.querySelector('.hero-art');
 const heroSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');heroSvg.setAttribute('viewBox','0 104 941 386');heroSvg.setAttribute('preserveAspectRatio','xMidYMid meet');heroSvg.setAttribute('class','words-reference-crop');heroSvg.setAttribute('role','img');heroSvg.setAttribute('aria-label','Урок 1. Новые слова и иероглифы. 最近怎么样？ — Как жизнь?');
 const heroImage=document.createElementNS('http://www.w3.org/2000/svg','image');heroImage.setAttribute('href',new URL('../docs/design-lock/references/hsk2-v1-part-01/01-words.png',import.meta.url).href);heroImage.setAttribute('width','941');heroImage.setAttribute('height','1672');heroSvg.append(heroImage);heroArt.replaceChildren(heroSvg);
 style.textContent+=`.hero{aspect-ratio:941/386!important}.hero-art{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-height:0!important;background:none!important}.hero-art::before{display:none!important}.words-reference-crop{display:block;width:100%;height:100%;object-fit:fill}.hero-copy{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}`;
 const list=root.getElementById('words'),status=root.getElementById('notice'),dots=root.getElementById('dots');const page=opts.page;list.dataset.page=String(page);
 // Restore the last passing geometry. Only paint-level refinements here.
 style.textContent+=`
.word>.pic{filter:none;object-fit:contain}
.write{box-shadow:inset 0 0 0 1px #bc7b32,inset 0 2px 3px #fff3cc,0 3px 4px #88501a77}
.write-cell{background:linear-gradient(145deg,#fffdf0,#ffdfa5);box-shadow:inset 0 0 0 1px #d19b54,0 2px 3px #8f4b1544}
.write-cell b{box-shadow:0 1px 2px #b07a4d55}
.nav #next{background:linear-gradient(#ffce65 0%,#ed972a 14%,#ac4f05 50%,#6a2b04 91%,#8d4a0c);border-color:#ffdf83;box-shadow:inset 0 0 0 1px #b76a14,inset 0 2px 5px #fff2aab0,0 3px 4px #77400d99}
`;

 const order=['最近','怎么样','还行','有点','累','忙','不错','工作'];const ordered=ITEMS.slice().sort((a,b)=>order.indexOf(a[0])-order.indexOf(b[0])).map(([zh,py,ru,src])=>({item:opts.words.find(x=>x[0]===zh),zh,py,ru,src}));if(ordered.some(x=>!x.item)||ordered.length!==opts.words.length)throw Error('Approved vocabulary no longer matches lesson data');
 for(const {item,zh,py,ru,src} of ordered.slice(page===0?0:6,page===0?6:8)){const row=document.createElement('article');row.className='word word-row';const pic=src?document.createElement('img'):opts.art(item);pic.classList.add('pic');if(src){pic.src=new URL(src,import.meta.url).href;pic.alt='';pic.dataset.artKey='approved-stage1:'+zh;}const txt=document.createElement('div');const a=document.createElement('div');a.className='hanzi';a.lang='zh-Hans';a.textContent=zh;const b=document.createElement('div');b.className='py';b.textContent=py;txt.append(a,b);const t=document.createElement('div');t.className='ru';t.textContent=ru;const btn=document.createElement('button');btn.className='gold audio';btn.type='button';btn.innerHTML=SPEAKER+'<span>Слушать</span>';btn.disabled=!opts.available(item);btn.setAttribute('aria-label',(btn.disabled?'Озвучка пока недоступна: ':'Прослушать: ')+zh);btn.onclick=()=>opts.play(item,status);row.append(pic,txt,t,btn);list.append(row);}
 for(let i=0;i<2;i++){const b=document.createElement('button');b.type='button';b.className='dot';b.setAttribute('aria-label','Страница '+(i+1));b.setAttribute('aria-current',String(i===page));b.onclick=()=>opts.setPage(i);dots.append(b)}
 const write=document.createElement('button');write.type='button';write.className='write';write.setAttribute('aria-label','Письмо: 忙 · 累 · 近');write.innerHTML='<span class="write-title">Письмо иероглифов</span><span class="write-cell"><b>忙</b><span>máng<br>6 черт</span></span><span class="write-cell"><b>累</b><span>lèi<br>11 черт</span></span><span class="write-cell"><b>近</b><span>jìn<br>7 черт</span></span>';write.onclick=opts.write;dots.before(write);
 if(page===0){
   const screen=root.querySelector('.screen');screen.classList.add('native-words-layout');
   const facts=document.createElement('div');facts.className='word-facts';facts.textContent='6 слов  ·  3 иероглифа  ·  ≈ 3–4 мин';write.after(facts);
   const captions=['Порядок черт','Пиши по образцу','Порядок черт'];
   [...write.querySelectorAll('.write-cell')].forEach((cell,i)=>{const label=document.createElement('small');label.textContent=captions[i];cell.append(label)});
   style.textContent+=`
/* Allocate the available viewport to the original composition instead of
   adding an unbounded handwriting section to the vocabulary flex column. */
.native-words-layout{height:100dvh;min-height:0;gap:3px;padding:4px;display:grid;grid-template-rows:clamp(29px,5.6dvh,44px) auto minmax(0,1.52fr) minmax(0,.84fr) auto auto;align-content:stretch}
.native-words-layout .brand{min-height:0;max-height:44px}
.native-words-layout .hero{min-height:0}
.native-words-layout .words[data-page="0"]{min-height:0;grid-template-rows:repeat(3,minmax(0,1fr));grid-auto-rows:unset;gap:3px;padding:3px}
.native-words-layout .word{min-height:0;padding:3px;grid-template-columns:37% minmax(0,1fr);grid-template-rows:auto auto;gap:1px 3px}
.native-words-layout .word>.pic{min-height:0;max-height:100%;height:auto;aspect-ratio:1;align-self:center}
.native-words-layout .word .hanzi{font-size:clamp(18px,5.5vw,27px);line-height:1}
.native-words-layout .word .py{font-size:clamp(11px,3.2vw,14px)}
.native-words-layout .word .ru{font-size:clamp(10px,2.9vw,13px);line-height:1.04}
.native-words-layout .write{min-height:0;padding:3px;grid-template-rows:auto minmax(0,1fr);align-content:stretch;gap:3px}
.native-words-layout .write-title{padding:2px 3px;font-size:clamp(13px,3.9vw,17px)}
.native-words-layout .write-cell{min-height:0;padding:2px;gap:2px;display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto}
.native-words-layout .write-cell b{min-width:0;width:clamp(31px,10vw,43px);font-size:clamp(22px,6.8vw,32px);align-self:center}
.native-words-layout .write-cell span{font-size:clamp(10px,2.8vw,12px);align-self:center}
.native-words-layout .write-cell small{grid-column:1/-1;font-size:clamp(8px,2.5vw,11px);font-weight:750;text-align:center;line-height:1}
.native-words-layout .word-facts{padding:3px 4px;border:2px solid #fff0c7;border-radius:999px;background:linear-gradient(#fffdf0,#ffdf9e);box-shadow:inset 0 0 0 1px #b77c33;text-align:center;font-size:clamp(10px,3vw,13px);font-weight:800}
.native-words-layout .notice:empty{display:none}
.native-words-layout .notice:not(:empty){position:absolute;bottom:65px;left:8px;right:8px;z-index:3;background:#fff3d4;padding:4px;border-radius:8px}
.native-words-layout{position:relative}
.native-words-layout .nav{margin:0;padding:2px 4px;gap:3px}
.native-words-layout .nav #next{min-height:50px}
.native-words-layout .nav #prev{font-size:14px;padding:4px 8px}
.native-words-layout .dots{min-height:44px}.native-words-layout .dot{width:26px}
@media(max-height:700px){.native-words-layout .write-cell small{display:none}.native-words-layout .write-cell{grid-template-rows:minmax(0,1fr)}.native-words-layout .word-facts{font-size:10px;padding:2px}.native-words-layout .nav #next{min-height:44px}.native-words-layout .word>.audio:not(:disabled){min-height:44px}}
@media(min-width:900px){.native-words-layout .hero{max-height:150px}.native-words-layout .word .hanzi{font-size:25px}.native-words-layout .word .ru{font-size:12px}}
`;
 }
 root.querySelector('.nav').insertBefore(dots,root.getElementById('next'));
 root.getElementById('prev').onclick=()=>page?opts.setPage(0):opts.back();root.getElementById('next').onclick=()=>page?opts.next():opts.setPage(1);return root;
}
