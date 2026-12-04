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
