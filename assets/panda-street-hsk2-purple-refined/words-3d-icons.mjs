const approvedIcons = {'最近': 'clock', '怎么样': 'speech', '忙': 'briefcase', '工作': 'laptop', '累': 'tired', 'book': 'book', 'paw': 'paw-3d'};

const drawings = {
  '多大':'<circle cx="32" cy="32" r="24"/><path d="M32 17v16l12 5" fill="none" stroke="#713412" stroke-width="4"/>',
  '岁':'<rect x="12" y="18" width="40" height="32" rx="8"/><path d="M20 24h24M25 14v10M39 14v10" stroke="#713412" stroke-width="4"/>',
  '出生':'<circle cx="32" cy="24" r="13"/><path d="M14 39q18-15 36 0L42 57H22Z"/>',
  '女朋友':'<path d="M32 53C-10 24 20 4 32 22 44 4 74 24 32 53Z"/>',
  '男朋友':'<circle cx="25" cy="39" r="15"/><path d="M36 28l16-16m-12 0h12v12" fill="none" stroke="#a5541a" stroke-width="6"/>',
  '单身':'<circle cx="32" cy="20" r="11"/><path d="M12 55v-9q0-15 20-15t20 15v9Z"/>',
  '工资':'<rect x="8" y="15" width="48" height="36" rx="7"/><circle cx="32" cy="33" r="10" fill="#fff2b0"/>',
  '挣钱':'<ellipse cx="32" cy="23" rx="23" ry="10"/><path d="M9 23v20q23 20 46 0V23M9 33q23 20 46 0"/>',
  还行: '<circle cx="32" cy="32" r="24"/><path d="M20 33l8 8 16-17" fill="none" stroke="#713412" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
  有点: '<path d="M32 8c5 11 19 23 19 34a19 19 0 0 1-38 0C13 31 27 19 32 8Z"/><path d="M23 42q0 7 6 9" fill="none" stroke="#fff4b1" stroke-width="4" stroke-linecap="round"/>',
  不错: '<path d="m32 7 7 15 17 2-12 12 3 17-15-8-15 8 3-17L8 24l17-2Z"/><path d="m32 14 5 12 13 1" fill="none" stroke="#fff2b0" stroke-width="2.5" stroke-linecap="round"/>',
};

export function vocabularyIcon(name) {
  const icon = document.createElement('span');
  icon.className = 'vocabulary-icon';
  icon.setAttribute('aria-hidden', 'true');
  const aliases={'年龄':'岁','今年':'岁','生日':'出生','哪年':'岁','属':'多大','对象':'女朋友','恋爱':'女朋友','结婚':'女朋友','约会':'多大','喜欢':'女朋友','收入':'工资','一个月':'岁','多少':'多大','块':'挣钱','方便':'还行','回答':'怎么样'};
  name=aliases[name]||name;
  if(!approvedIcons[name]&&!drawings[name])name='怎么样';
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
