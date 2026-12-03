import {approvedArt} from './panda-street-hsk2-design-components.mjs';

const incoming = '06a-incoming.png';
const active = '06b-active.png';
const art = (file, rect) => approvedArt('02', file, rect);

export function callPortrait(isActive) {
  const portrait = document.createElement('div');
  const height = isActive ? 657 : 748;
  portrait.className = 'call-portrait';
  portrait.setAttribute('role', 'img');
  portrait.setAttribute('aria-label', 'Panda Street в золотых очках и кожаной куртке');
  portrait.style.aspectRatio = '941 / ' + height;
  portrait.append(art(isActive ? active : incoming, [0, 145, 941, height]));
  return portrait;
}

export function callTrim(isActive) {
  const trim = art(isActive ? active : incoming, isActive ? [0, 1606, 941, 66] : [0, 1548, 941, 124]);
  trim.classList.add('call-native-trim');
  return trim;
}

export function callControlArt(kind) {
  const crops = {
    decline: [incoming, [130, 1257, 212, 212]],
    accept: [incoming, [599, 1257, 212, 212]],
    mic: [active, [252, 1137, 77, 104]],
    message: [active, [106, 1337, 77, 63]],
    hint: [active, [531, 1327, 79, 84]],
    hang: [active, [232, 1509, 103, 53]]
  };
  const [file, box] = crops[kind];
  const glyph=art(file, box);
  glyph.classList.add('street-call-glyph');
  return glyph;
}
