import {streetReferenceArt} from './panda-street-hsk2-ref-art.mjs';

export function callPortrait(isActive, useApprovedPurple = false) {
  const portrait = document.createElement('div');
  const height = isActive ? 657 : 748;
  const state = isActive ? 'active' : 'incoming';
  portrait.className = 'call-portrait';
  portrait.style.aspectRatio = '941 / ' + height;
  if (useApprovedPurple) {
    // The source is the user's latest approved original, not the rejected
    // illustration or an independently generated replacement.
    const dims = isActive ? [864,503] : [709,610];
    portrait.classList.add('purple-locked-portrait');
    portrait.style.aspectRatio = dims.join(' / ');
    const exact = document.createElement('img');
    exact.className = 'call-panda-image';
    exact.alt = 'Panda Street в золотых очках и кожаной куртке';
    exact.width = dims[0]; exact.height = dims[1];
    exact.src = new URL('./panda-street-hsk2-purple/' + state + '-portrait.png', import.meta.url).href;
    exact.addEventListener('error', () => {
      // Fail visibly; never substitute a different character.
      portrait.classList.add('missing-approved-portrait');
      exact.hidden = true;
      const warning = document.createElement('p');
      warning.textContent = 'Оригинальное изображение звонка не загружено.';
      warning.setAttribute('role','status');
      portrait.append(warning);
    }, {once:true});
    portrait.append(exact);
    return portrait;
  }
  const image = streetReferenceArt('call-' + state + '-panda', 'call-panda-image', 'Panda Street в золотых очках и кожаной куртке');
  image.width = 941;
  image.height = height;
  portrait.append(image);
  return portrait;
}

export function callTrim(isActive) {
  return streetReferenceArt(isActive ? 'call-active-trim' : 'call-incoming-trim', 'call-native-trim');
}

export function callControlArt(kind) {
  return streetReferenceArt('call-' + kind, 'street-call-glyph');
}
