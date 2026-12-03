export function streetReferenceArt(name, className, alt = '', source = './panda-street-hsk2-ref/' + name + '.webp') {
  const image = document.createElement('img');
  image.className = className;
  image.alt = alt;
  image.src = new URL(source, import.meta.url).href;
  return image;
}
