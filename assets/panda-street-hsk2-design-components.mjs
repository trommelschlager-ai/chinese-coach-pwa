// Artwork is referenced by source and crop. Geometry never contains an action target.
const NS = 'http://www.w3.org/2000/svg';
const referenceRoot = '../docs/design-lock/references/hsk2-v1-part-';

export function approvedArt(part, name, rect, {stretch = false, size = [941, 1672]} = {}) {
  const svg = document.createElementNS(NS, 'svg');
  const image = document.createElementNS(NS, 'image');
  svg.setAttribute('viewBox', rect.join(' '));
  svg.setAttribute('preserveAspectRatio', stretch ? 'none' : 'xMidYMid meet');
  svg.setAttribute('overflow', 'hidden');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add('approved-crop');
  image.setAttribute('href', new URL(referenceRoot + part + '/' + name, import.meta.url).href);
  image.setAttribute('width', size[0]);
  image.setAttribute('height', size[1]);
  svg.append(image);
  return svg;
}

export function progressMarker({current, total, className, dotsClass, screen = false}) {
  const marker = document.createElement('span');
  marker.className = className;
  marker.setAttribute('aria-label', (screen ? 'Экран ' : 'Этап ') + current + ' из ' + total);
  const number = document.createElement('strong');
  number.textContent = screen ? String(current).padStart(2, '0') + '/' + String(total).padStart(2, '0') : current + '/' + total;
  const dots = document.createElement('span');
  dots.className = dotsClass;
  dots.setAttribute('aria-hidden', 'true');
  for (let index = 1; index <= total; index++) {
    const dot = document.createElement('i');
    dot.dataset.state = index < current ? 'prior' : index === current ? 'current' : 'next';
    if (screen) {
      dot.dataset.done = index < current ? 'yes' : 'no';
      dot.dataset.current = index === current ? 'yes' : 'no';
    }
    dots.append(dot);
  }
  marker.append(number, dots);
  return marker;
}

export function audioButtonArt(button, {play, wave, label}) {
  const body = document.createElement('span');
  body.className = 'street-audio-body';
  const caption = document.createElement('span');
  caption.className = 'street-audio-caption';
  caption.textContent = label;
  button.classList.add('street-audio-button');
  button.setAttribute('aria-label', label);
  play.classList.add('street-audio-play');
  wave.classList.add('street-audio-ornament');
  body.append(wave, caption);
  button.replaceChildren(play, body);
}
