const drawings = {
  最近: '<circle cx="32" cy="33" r="23"/><circle cx="32" cy="33" r="18" fill="#fff7df" stroke="#a64d19"/><path d="M32 20v13l8 3M32 17v2m0 28v2M16 33h2m28 0h2" fill="none" stroke="#492423" stroke-width="2.8" stroke-linecap="round"/>',
  怎么样: '<path d="M54 29c0 12-10 21-23 21h-6l-12 8 2-13A20 20 0 0 1 9 30C9 18 19 9 32 9s22 8 22 20Z"/><path d="M23 27h.1m17 0h.1m-15 8q7 8 14 0" fill="none" stroke="#703612" stroke-width="4" stroke-linecap="round"/>',
  还行: '<circle cx="32" cy="32" r="24"/><path d="M20 33l8 8 16-17" fill="none" stroke="#713412" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
  有点: '<path d="M32 8c5 11 19 23 19 34a19 19 0 0 1-38 0C13 31 27 19 32 8Z"/><path d="M23 42q0 7 6 9" fill="none" stroke="#fff4b1" stroke-width="4" stroke-linecap="round"/>',
  累: '<circle cx="31" cy="35" r="22"/><path d="M17 33q5 4 9 0m10 0q5 4 9 0m-20 11q6-5 12 0" fill="none" stroke="#703612" stroke-width="3" stroke-linecap="round"/><path d="M45 8h13l-12 11h13" fill="none" stroke="#a2398a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  忙: '<path d="M23 20v-6a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v6" fill="none" stroke="#99480e" stroke-width="4"/><rect x="7" y="20" width="50" height="33" rx="8"/><path d="M8 32q23 12 48 0" fill="none" stroke="#a95113" stroke-width="2"/><rect x="28" y="34" width="8" height="9" rx="2" fill="#fff6bb"/>',
  不错: '<path d="m32 7 7 15 17 2-12 12 3 17-15-8-15 8 3-17L8 24l17-2Z"/><path d="m32 14 5 12 13 1" fill="none" stroke="#fff2b0" stroke-width="2.5" stroke-linecap="round"/>',
  工作: '<rect x="11" y="11" width="42" height="32" rx="5" fill="#263962" stroke="#593455"/><path d="M16 16h32v22H16Z" fill="#80d9ff" stroke="none"/><path d="m16 35 13-19h16L31 38H16Z" fill="#c6efff" stroke="none"/><path d="M11 43h42l7 10q0 3-5 3H9q-5 0-5-3Z"/><path d="M24 50h16" stroke="#fff2ba" stroke-width="2" stroke-linecap="round"/>',
  book: '<path d="M32 17C24 10 14 9 5 13v37c10-4 19-2 27 4 8-6 17-8 27-4V13c-9-4-19-3-27 4Z" fill="#fff4cf" stroke="#ad481d" stroke-width="3"/><path d="M32 17v36M12 22q8-2 14 2m-14 5q8-2 14 2m-14 5q8-2 14 2m12-14q6-4 14-2m-14 9q6-4 14-2m-14 9q6-4 14-2" fill="none" stroke="#bf7640" stroke-width="2" stroke-linecap="round"/>',
  paw: '<circle cx="32" cy="32" r="25"/><path d="M17 39c0-5 4-6 7-10 4-5 11-5 15 0 3 4 8 6 8 11 0 7-8 8-15 4-7 4-15 2-15-5Z" fill="#642d1c" stroke="none"/><path d="M15 25h.1m9-7h.1m15 0h.1m9 7h.1" stroke="#642d1c" stroke-width="6" stroke-linecap="round"/>',
};

export function vocabularyIcon(name) {
  const icon = document.createElement('span');
  icon.className = 'vocabulary-icon';
  icon.setAttribute('aria-hidden', 'true');
  const gradient = 'vocabulary-gold-' + Object.keys(drawings).indexOf(name);
  icon.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs><linearGradient id="${gradient}" x2=".28" y2="1">
      <stop stop-color="#fff5a8"/><stop offset=".48" stop-color="#ffc44b"/><stop offset="1" stop-color="#ed801d"/>
    </linearGradient></defs>
    <g fill="url(#${gradient})" stroke="#a5541a" stroke-width="1.7" stroke-linejoin="round">${drawings[name]}</g>
  </svg>`;
  return icon;
}
