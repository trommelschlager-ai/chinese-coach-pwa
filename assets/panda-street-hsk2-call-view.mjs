import {streetReferenceArt} from './panda-street-hsk2-ref-art.mjs';

export function callPortrait(isActive) {
  const portrait = document.createElement('div');
  const height = isActive ? 657 : 748;
  const state = isActive ? 'active' : 'incoming';
  portrait.className = 'call-portrait';
  portrait.style.aspectRatio = '941 / ' + height;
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
