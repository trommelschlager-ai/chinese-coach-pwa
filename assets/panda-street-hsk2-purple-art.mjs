const svgNamespace = 'http://www.w3.org/2000/svg';

export function purpleArt(file, dimensions, rectangle) {
  const svg = document.createElementNS(svgNamespace, 'svg');
  const window = document.createElementNS(svgNamespace, 'svg');
  const image = document.createElementNS(svgNamespace, 'image');
  const [, , width, height] = rectangle;
  svg.setAttribute('viewBox', [0,0,width,height].join(' '));
  window.setAttribute('width', width);
  window.setAttribute('height', height);
  window.setAttribute('viewBox', rectangle.join(' '));
  window.setAttribute('overflow', 'hidden');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('purple-art');
  image.setAttribute('href', new URL('../docs/design-lock/lesson1-purple/screens/' + file, import.meta.url).href);
  image.setAttribute('width', dimensions[0]);
  image.setAttribute('height', dimensions[1]);
  window.append(image);
  svg.append(window);
  return svg;
}

const active = {
  pinyin: [27, 826, 164, 174],
  translation: [192, 826, 161, 174],
  repeat: [352, 826, 159, 174],
  hint: [510, 826, 160, 174],
  rate: [671, 826, 164, 174],
  mic: [28, 1200, 199, 205],
  sound: [230, 1200, 201, 205],
  message: [433, 1200, 200, 205],
  hang: [635, 1200, 200, 205],
  trim: [0, 1416, 864, 120],
  brand: [0, 46, 864, 63]
};

export function purpleCallArt(kind) {
  if (kind === 'decline' || kind === 'accept' || kind === 'incoming-brand') {
    const rect = kind === 'decline' ? [40, 976, 285, 259]
      : kind === 'accept' ? [380, 976, 285, 259] : [0, 0, 709, 87];
    return purpleArt('11-incoming.webp', [709, 1536], rect);
  }
  const art = purpleArt('12-active.webp', [864, 1536], active[kind]);
  if(kind !== 'trim' && kind !== 'brand')art.classList.add('round-call-art');
  return art;
}

export function paintButton(control, art) {
  control.classList.add('purple-art-button');
  if (!control.hasAttribute('aria-label')) control.setAttribute('aria-label', control.textContent.trim());
  control.prepend(art);
  return control;
}

// Live interface artwork. Character illustration crops remain separate.
const strokes = {
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  mic: 'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11v1a7 7 0 0 0 14 0v-1M12 19v3m-4 0h8',
  audio: 'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  play: 'M7 4l13 8-13 8z',
  waves: 'M2 11v2m4-5v8m4-12v16m4-13v10m4-9v8m4-5v2',
  book: 'M12 6C8 3 4 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-2-1-6-2-10 1v14',
  speech: 'M5 4h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H9l-5 4v-4a3 3 0 0 1-2-3V7a3 3 0 0 1 3-3zM7 11h.1m5 0h.1m5 0h.1',
  check: 'M4 12l5 5L20 6',
  chart: 'M3 20h18M6 17v-4m6 4V9m6 8V5',
  pen: 'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
  bulb: 'M8 16v-2a6 6 0 1 1 8 0v2zM9 20h6',
  person: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21a8 8 0 0 1 16 0z',
  trophy: 'M7 3h10v8a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 5v5m-4 0h8',
  headphones: 'M3 13v-2a9 9 0 0 1 18 0v2M3 12h4v8H3zm14 0h4v8h-4z',
};

let symbolSerial = 0;
export function streetIcon(name, palette) {
  const svg = document.createElementNS(svgNamespace, 'svg');
  const wide = name === 'back' || name === 'next';
  const w = wide ? 84 : 46;
  svg.setAttribute('viewBox', palette ? '0 0 '+w+' 46' : '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('street-live-icon');
  const gradient = 'street-symbol-' + ++symbolSerial;
  const colors = palette === 'gold' ? ['#fff8c4','#ffcb52','#bf7418'] : ['#eca0ff','#9731e4','#520685'];
  const rim = palette === 'gold' ? '#fff1aa' : '#f6d5ff';
  const face = palette ? `<defs><linearGradient id="${gradient}" x2="0" y2="1"><stop stop-color="${colors[0]}"/><stop offset=".49" stop-color="${colors[1]}"/><stop offset="1" stop-color="${colors[2]}"/></linearGradient></defs><rect x="2" y="2" width="${w-4}" height="42" rx="20" fill="url(#${gradient})" stroke="${rim}" stroke-width="2"/><path d="M12 12Q${w/2} 4 ${w-12} 12" fill="none" stroke="#fff" opacity=".53" stroke-width="2" stroke-linecap="round"/>` : '';
  svg.innerHTML = face + `<path transform="translate(${palette?(w-24)/2:0} ${palette?11:0})" d="${strokes[name]}" fill="${name==='play'?'currentColor':'none'}" stroke="${palette==='gold'?'#432006':'currentColor'}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
  if (palette === 'purple') svg.style.color = 'white';
  return svg;
}

export function streetBrand(className = '') {
  const brand = document.createElement('div');
  brand.className = 'street-live-brand ' + className;
  const paw = document.createElement('img');
  paw.src = new URL('./panda-street-hsk2-purple-refined/paw-3d.webp', import.meta.url);
  paw.alt = '';
  paw.style.cssText = 'height:72%;width:auto;aspect-ratio:1;object-fit:contain';
  const name = document.createElement('span');
  name.textContent = 'Panda Street';
  const level = document.createElement('strong');
  level.textContent = 'HSK2';
  level.style.cssText = 'font:800 .53em system-ui;background:#8e4713;border:1px solid #ffd587;border-radius:20px;padding:3px 7px';
  brand.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:6px;flex:none;border-radius:13px;border:1px solid #e8ab57;background:radial-gradient(ellipse at 12% 105%,#ef8d28,transparent 36%),radial-gradient(ellipse at 92% 105%,#ef8d28,transparent 30%),linear-gradient(115deg,#492038,#231a35 70%,#62301e);color:#fff3dd;font:italic 800 clamp(20px,6vw,29px)/1 Georgia,serif;text-shadow:0 2px 3px #160912';
  brand.append(paw,name,level);
  return brand;
}

// Original raster components, sampled without rewriting approved source files.
const originalLayers = {
  'cover-start': ['00-cover', [357,470], [69,419,234,44], 'inset(0 round 24px)'],
  'cover-clock': ['00-cover', [357,470], [94,328,25,24]],
  'cover-heart': ['00-cover', [357,470], [94,351,25,21]],
  'cover-pin': ['00-cover', [357,470], [95,373,23,19]],
  'cover-briefcase': ['00-cover', [357,470], [94,391,25,20]],
  'challenge-mic': ['07-challenge', [364,473], [130,326,106,100], 'ellipse(47% 49%)'],
  'challenge-audio': ['07-challenge', [364,473], [312,208,37,33], 'ellipse(48% 48%)'],
  'challenge-back': ['07-challenge', [364,473], [25,409,61,41], 'inset(0 round 22px)'],
  'challenge-next': ['07-challenge', [364,473], [281,409,60,41], 'inset(0 round 22px)'],
  'challenge-trophy': ['07-challenge', [364,473], [40,51,50,43]],
};
export function lockedArt(key) {
  const [file, dimensions, rectangle, clip] = originalLayers[key];
  const art = purpleArt('../panda-lesson1-'+file+'.png', dimensions, rectangle);
  art.dataset.originalLayer = key;
  art.style.pointerEvents = 'none';
  if (clip) art.style.clipPath = clip;
  return art;
}


/* Lesson-wide visual primitives. Decorative illustrations remain independent
   from interface labels; no reference screenshot is used as a frame or control. */
export function applyStreetVisualSystem(screen){
  if(!screen||screen.classList.contains('cover')||screen.classList.contains('original-words-frame'))return;
  const root=screen.getRootNode();
  if(root===document||root.querySelector('[data-street-visual-system]'))return;
  screen.classList.add('street-unified');
  const brandSelector='.original-listening-brand,.original-tone-brand,.purple-builder-brand,.teaching-original-brand,.recap-original-brand,.final-brand,.brand';
  const oldBrand=screen.querySelector(brandSelector);
  if(oldBrand){
    const brand=streetBrand();
    brand.classList.add('unified-brand');
    brand.setAttribute('role','img');
    brand.setAttribute('aria-label','Panda Street HSK2');
    oldBrand.replaceWith(brand);
  }
  for(const band of screen.querySelectorAll('.phrase-stage-band,.listening-stage-band,.tone-stage-band,.builder-stage-band,.final-stage-band,.teaching-stage-band,.recap-stage-band')){
    band.classList.add('unified-stage');
    for(const art of band.querySelectorAll(':scope > svg'))art.remove();
  }
  // The actual buttons, names and listeners are untouched. Only decorative
  // graphics are replaced with resolution-independent icons.
  function replaceIcon(old,name,palette){
    const icon=streetIcon(name,palette);
    for(const [key,value] of Object.entries(old.dataset))icon.dataset[key]=value;
    old.replaceWith(icon);
    return icon;
  }
  for(const old of screen.querySelectorAll('[data-phrase-skin="audio"],[data-phrase-skin="back"],[data-phrase-skin="next"],[data-phrase-skin="title-icon"],[data-listening-skin="headphones"],[data-listening-skin="back"],[data-listening-skin="next"],[data-tone-skin="title"],[data-tone-skin="mic"],[data-builder-skin="puzzle"],[data-builder-skin="audio"],[data-builder-skin="back"],[data-builder-skin="next"],[data-result-skin="chart"],[data-result-skin="speech"],[data-result-skin="headphones"],[data-result-skin="mic"]')){
    const name=old.dataset.phraseSkin||old.dataset.listeningSkin||old.dataset.toneSkin||old.dataset.builderSkin||old.dataset.resultSkin;
    const icon=({'title-icon':'speech',title:'mic',puzzle:'book'})[name]||name;
    replaceIcon(old,icon,['audio','mic','speech','headphones'].includes(icon)?'purple':'gold');
  }
  // Cover and actual character artwork are deliberately outside this skin.
  for(const button of screen.querySelectorAll('nav button,.nav button')){
    const label=button.getAttribute('aria-label')||button.textContent;
    const name=/назад/i.test(label)?'back':/далее|к street challenge/i.test(label)?'next':null;
    const old=button.querySelector('svg');
    if(name&&old&&!old.classList.contains('street-live-icon'))replaceIcon(old,name,'gold');
  }
  const style=document.createElement('style');style.dataset.streetVisualSystem='v1';
  style.textContent=`
    .screen.street-unified{border:3px solid #b87522!important;border-image:none!important;border-radius:20px!important;padding:5px 6px max(5px,env(safe-area-inset-bottom))!important;gap:clamp(3px,.65dvh,6px)!important;background:radial-gradient(ellipse at 50% 20%,#fff5df,#ffe9bf 78%,#f4c77c)!important;box-shadow:inset 0 0 0 1px #fff3c8,inset 0 0 0 3px #ebae51!important}
    .street-unified>.unified-brand{display:flex!important;flex:none!important;align-items:center;justify-content:center;aspect-ratio:244/30;width:100%!important;height:auto!important;min-height:32px!important;max-height:52px!important;margin:0!important;overflow:hidden;border-radius:12px 12px 5px 5px!important}
    .street-unified>.unified-brand img{max-height:35px;max-width:35px}
    .street-unified>.unified-stage{min-height:24px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:8px;margin:0;background:radial-gradient(ellipse at 8% 52%,#fff5ab 0 2%,#ef9b34 5%,transparent 17%),radial-gradient(ellipse at 92% 52%,#fff5ab 0 2%,#ef9b34 5%,transparent 17%),linear-gradient(90deg,#a3531e,#56301f 35%,#56301f 65%,#a3531e)}
    .street-unified>.unified-stage :is(.stage,.badge,strong){font-size:clamp(13px,4vw,18px);font-weight:850;padding:2px 18px;border:1px solid #c18b43;border-radius:99px;background:linear-gradient(#fffdf0,#ffdfa4);box-shadow:inset 0 1px 1px #fff,0 1px 2px #6c381e;white-space:nowrap;color:#35190d}
    .street-unified :is(h1,.heading,.builder-title,.final-title){color:#35190d!important;text-shadow:none!important}
    .street-unified>:is(h1,.heading,.builder-title,.final-title){min-height:32px;border:1px solid #ce8b31!important;border-radius:99px!important;background:linear-gradient(#fffdf0,#ffe9b0 55%,#ffd486)!important;box-shadow:inset 0 1px 2px #fff,0 2px 2px #a25b2240!important}
    .street-unified .heading h1{background:none!important;border:0!important;box-shadow:none!important}
    .street-unified :is(h1,.heading,.builder-title) .street-live-icon{max-height:36px;width:36px;flex:none}
    .street-unified .phrases li{grid-template-columns:clamp(25px,9vw,35px) minmax(0,1fr) clamp(44px,15vw,65px)!important;gap:5px!important;border-radius:14px!important;background:linear-gradient(160deg,#fffdf4,#fff2d8 65%,#ffe4b9)!important}
    .street-unified .phrases .hear{width:100%;height:44px!important;min-height:44px}
    .street-unified .phrases .hear svg{width:100%!important;height:100%!important;max-height:44px!important}
    .street-unified :is(.nav,nav) button:has(>svg.street-live-icon){padding:0!important;border:0!important;box-shadow:none!important;background:transparent!important;min-height:44px}
    .street-unified :is(.nav,nav) button>svg.street-live-icon{width:100%;height:44px;max-height:44px}
    .street-unified .teaching-row,.street-unified .final-metric,.street-unified .results-list li{background:linear-gradient(160deg,#fffdf4,#fff2d8 65%,#ffe4b9)!important;border-color:#d4a36a!important}
    .street-unified .final-metric>svg.street-live-icon,.street-unified .final-title>svg.street-live-icon{mask-image:none;mix-blend-mode:normal}
    .street-unified .purple-tone-mic>svg.street-live-icon{max-height:none;width:100%;height:100%}
    @media(max-height:700px){.screen.street-unified{gap:2px!important;padding:3px 4px 4px!important;border-width:2px!important}.street-unified>.unified-stage{min-height:22px}.street-unified>.unified-stage :is(.stage,.badge,strong){padding-block:1px;font-size:13px}}
  `;
  root.append(style);
}
