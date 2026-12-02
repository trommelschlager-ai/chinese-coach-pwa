export function streetReferenceArt(name, className, alt = '') {
  const image = document.createElement('img');
  image.className = className;
  image.alt = alt;
  image.src = new URL('./panda-street-hsk2-ref/' + name + '.webp', import.meta.url).href;
  return image;
}
