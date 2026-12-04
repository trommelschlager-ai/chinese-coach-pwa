const approvedIcons = {'最近': 'clock', '怎么样': 'speech', '忙': 'briefcase', '工作': 'laptop', '累': 'tired', 'book': 'book', 'paw': 'paw-3d'};

const drawings = {
  还行: '<circle cx="32" cy="32" r="24"/><path d="M20 33l8 8 16-17" fill="none" stroke="#713412" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
  有点: '<path d="M32 8c5 11 19 23 19 34a19 19 0 0 1-38 0C13 31 27 19 32 8Z"/><path d="M23 42q0 7 6 9" fill="none" stroke="#fff4b1" stroke-width="4" stroke-linecap="round"/>',
  不错: '<path d="m32 7 7 15 17 2-12 12 3 17-15-8-15 8 3-17L8 24l17-2Z"/><path d="m32 14 5 12 13 1" fill="none" stroke="#fff2b0" stroke-width="2.5" stroke-linecap="round"/>',
};

export function vocabularyIcon(name) {
  const icon = document.createElement('span');
  icon.className = 'vocabulary-icon';
  icon.setAttribute('aria-hidden', 'true');
  const approved = approvedIcons[name];
  if (approved) {
    const image = document.createElement('img');
    image.src = new URL('./' + approved + '.webp', import.meta.url).href;
    image.alt = '';
    image.width = 256;
    image.height = 256;
    icon.append(image);
    return icon;
  }
  const gradient = 'vocabulary-gold-' + Object.keys(drawings).indexOf(name);
  icon.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs><linearGradient id="${gradient}" x2=".28" y2="1">
      <stop stop-color="#fff5a8"/><stop offset=".48" stop-color="#ffc44b"/><stop offset="1" stop-color="#ed801d"/>
    </linearGradient></defs>
    <g fill="url(#${gradient})" stroke="#a5541a" stroke-width="1.7" stroke-linejoin="round">${drawings[name]}</g>
  </svg>`;
  return icon;
}
