// Copies only the private review entry points and runtime assets, never the repo root.
import { cpSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
export const pages = [
  'panda-grammar-lessons.html', 'panda-grammar-travel.html',
  'panda-grammar-family.html', 'panda-grammar-market.html',
  'panda-grammar-family-writing.html', 'panda-travel-tone.html',
  'panda-voice-pilot.html'
];
const extensions = new Set(['.js','.mjs','.css','.json','.png','.jpg','.jpeg','.webp','.svg','.gif','.ico','.avif','.mp3','.wav','.ogg','.m4a','.mp4','.webm','.woff','.woff2','.ttf','.otf','.wasm','.txt','.vtt']);
const out = 'grammar-preview-dist';
rmSync(out,{recursive:true,force:true});
mkdirSync(out,{recursive:true});
for (const page of pages) cpSync(page,join(out,page));
let count = pages.length;
let bytes = pages.reduce((sum,page)=>sum+statSync(page).size,0);
function copyRuntime(dir) {
  for (const entry of readdirSync(dir,{withFileTypes:true})) {
    if (entry.name.startsWith('.')) continue;
    const path = join(dir,entry.name);
    if (entry.isDirectory()) { copyRuntime(path); continue; }
    if (!entry.isFile() || !extensions.has(extname(entry.name).toLowerCase())) continue;
    if (/secret|credential|\.env|private[-_.]?key/i.test(entry.name)) continue;
    const size = statSync(path).size;
    if (size > 25*1024*1024) throw new Error('Asset exceeds upload limit: '+path);
    const destination = join(out,path);
    mkdirSync(dirname(destination),{recursive:true});
    cpSync(path,destination);
    count++;
    bytes+=size;
  }
}
copyRuntime('assets');
if (count>20000) throw new Error('Preview asset count exceeds 20,000');
console.log('Grammar preview: '+count+' files, '+Math.round(bytes/1024/1024)+' MiB');
