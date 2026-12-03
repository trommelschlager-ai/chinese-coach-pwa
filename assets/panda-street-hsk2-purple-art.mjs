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
