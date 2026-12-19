import fs from 'node:fs';
import path from 'node:path';
const out='lesson2-preview-dist';
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const files=new Set();
function add(p){p=path.normalize(p);if(p.startsWith('..')||path.isAbsolute(p)||files.has(p)||!fs.existsSync(p)||!fs.statSync(p).isFile())return;files.add(p);fs.mkdirSync(path.dirname(path.join(out,p)),{recursive:true});fs.copyFileSync(p,path.join(out,p));if(/\.(html|js|css)$/.test(p)){const s=fs.readFileSync(p,'utf8');for(const m of s.matchAll(/(?:\.\/)?assets\/[\w./@%-]+\.(?:js|css|mp3|ogg|wav|png|jpg|jpeg|webp|svg|woff2?|json|mp4)/g))add(m[0].replace(/^\.\//,''));for(const m of s.matchAll(/url\(\s*['"]?([^'")?#]+)\s*['"]?\)/g))add(path.join(path.dirname(p),m[1]));}}
add('hsk1-second-v203.html');fs.copyFileSync(path.join(out,'hsk1-second-v203.html'),path.join(out,'index.html'));console.log('Preview assets:',files.size);
