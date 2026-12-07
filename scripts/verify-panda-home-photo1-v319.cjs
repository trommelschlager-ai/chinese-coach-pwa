'use strict';
/* Exact user-approved photo 1: immutable visual asset, real level hotspots, old petals */
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm'),{JSDOM}=require('jsdom');
const read=p=>fs.readFileSync(p,'utf8');
const jpeg=fs.readFileSync('assets/panda-home-approved-photo1-v319.jpg');
assert.equal(jpeg.length,479610,'The original photo must remain uncompressed and unmodified');
assert.equal(crypto.createHash('sha256').update(jpeg).digest('hex'),'cf1ea6a501ff657a504a40b2a2f44693b0ad88b6c8383dc7f1d9a57cd3406e24','Panda face and scenery cannot be changed');
assert.equal(jpeg[0],255);assert.equal(jpeg[1],216,'Original JPEG signature lost');
const js=read('assets/panda-v130.js'),css=read('assets/panda-home-photo1-v319.css'),index=read('index.html');
const sw=read('sw.js'),pack=JSON.parse(read('assets/offline-pack.json'));
const currentHomeScript=index.match(/panda-v130\.js\?v=[A-Za-z0-9._-]+/)?.[0];assert(currentHomeScript,'Updated home JS must load');
assert(index.includes('panda-home-photo1-v319.css?v=319'),'Exact image cover CSS must load');
const hasFour=js.includes('function homeLegacy(){');
const start=js.indexOf(hasFour?'function homeLegacy(){':'function home(){'),end=js.indexOf('\nfunction learn(){',start);
assert(start>=0&&end>start,'Home function not found');
const frames=[];
vm.runInNewContext(js.slice(start,end)+(hasFour?'\nhomeLegacy();':'\nhome();'),{frame:(html,cls)=>frames.push({html,cls}),esc:s=>String(s)});
assert.equal(frames.length,1);
assert(frames[0].cls.includes('pg-photo1-home'),'Photo1 visual screen not active');
const dom=new JSDOM('<main id="pg130">'+frames[0].html+'</main>');
const document=dom.window.document;
const image=document.querySelector('.pg-photo1-image');
assert.equal(image?.getAttribute('src'),'./assets/panda-home-approved-photo1-v319.jpg','Only exact original image can appear');
assert.equal(image.getAttribute('width'),'864');assert.equal(image.getAttribute('height'),'1536');
const buttons=[...document.querySelectorAll('nav.pg-hsk-level-list > a.pg-photo1-hit')];
assert.equal(buttons.length,2,'Only two working hotspots');
assert.deepEqual(buttons.map(x=>x.getAttribute('href')),['./hsk-course-cover.html','./hsk2-life-course.html?view=welcome']);
assert.deepEqual(buttons.map(x=>x.querySelector('strong')?.textContent),['Начальный уровень','Продолжающий уровень']);
assert(buttons.every(x=>x.getAttribute('aria-label')?.includes('Открыть уровень')),'Buttons must remain accessible and functional');
assert(!document.querySelector('.pg-hsk-bridge'),'No separate blurry bridge may overlay the original landscape');
assert(!document.querySelector('.pg-hsk-choice-art'),'No redrawn graphic may replace the approved screenshot');
for(const key of ['object-fit:contain','image-rendering:auto','filter:none!important','pg-photo1-hit-1{top:45.7%}','pg-photo1-hit-2{top:59.9%}','pointer-events:auto','clip-path:inset(50%)'])assert(css.includes(key),'Exact artboard or interactive overlay missing: '+key);
assert(css.includes('56.25cqh')&&css.includes('177.77778cqw'),'Cover must preserve photo aspect across Android screens');
const petals=js.slice(js.indexOf('function petalMarkup(){'),js.indexOf('// Keep the shell',js.indexOf('function petalMarkup(){')));
assert(petals.includes('length:18')&&petals.includes('pg-sakura-petal'),'Original falling petals removed');
assert(css.includes('#pg130 .pg-sakura')&&css.includes('pointer-events:none!important'),'Petals must never block navigation');
for(const file of ['hsk1-map.html','hsk2-start.html','hsk2-introduction.html'])assert(fs.existsSync(file),'Level page missing: '+file);
const hsk1Map=read('hsk1-map.html');
assert(hsk1Map.includes('pg-hsk1-v3-complete')||(hsk1Map.includes('pg-hsk1-path-v371')&&!hsk1Map.includes('localStorage.clear(')&&!hsk1Map.includes("removeItem('pg-hsk1-v3-complete'")),'HSK 1 progress must remain saved without wiping historical data');
assert(read('hsk2-start.html').includes('./hsk2-introduction.html'),'HSK 2 lesson navigation unavailable');
const shell=require('node:vm').runInNewContext(
 sw.slice(0,sw.indexOf("self.addEventListener('install'"))+'INSTALL_SHELL'
);

for(const file of ['./assets/'+currentHomeScript,'./assets/panda-home-photo1-v319.css?v=319']){
 assert(shell.includes(file),'PWA install shell missing '+file);
 assert(pack.files.some(url=>url.split('?')[0]===file.split('?')[0]),'Offline pack missing corresponding asset '+file);
}
assert(shell.length<=200,'Approved two-course shell must stay reasonably bounded');
dom.window.close();
console.log('PASS v319: original photo1 verified SHA-256, lossless background, two functional level links, aspect preserved, falling petals and existing HSK1+HSK2.');

if(hasFour){
 const png=fs.readFileSync('assets/panda-home-approved-four-levels.png');
 assert.equal(crypto.createHash('sha1').update('blob '+png.length+'\0').update(png).digest('hex'),'c435d52d7a1f36fa04ce9c03f75bf132b9a80527','Approved PNG must not be modified');
 assert.equal(png.readUInt32BE(16),1024);assert.equal(png.readUInt32BE(20),1536);
 const active=new JSDOM('<main id="pg130"></main>');
 const document=active.window.document,root=document.querySelector('#pg130');
 let pending;
 class FakeImage{constructor(){pending=this}}
 const vmContext={document,root,Image:FakeImage,current:'home',esc:s=>String(s),setTimeout:()=>0,frame:(html,cls)=>{root.innerHTML=html;root.className=cls}};
 const from=js.indexOf('const homeFourArt=');
 const entry=js.includes('function homeFour(){')?'homeFour':'home';
 assert(from>=0&&from<start);
 vmContext.home=()=>vm.runInContext(entry+'()',vmContext);
 vm.createContext(vmContext);
 vm.runInContext(js.slice(from,end)+'\n'+entry+'();',vmContext);
 assert(root.querySelector('.pg-photo1-image'),'Legacy fallback remains until new art loads');
 assert.equal(pending.src,'./assets/panda-home-approved-four-levels.png');
 pending.onload();
 assert(root.classList.contains('pg-four-approved'));
 const art=root.querySelector('.pg-four-art');
 assert.equal(art.getAttribute('src'),pending.src);
 assert.equal(art.getAttribute('width'),'1024');assert.equal(art.getAttribute('height'),'1536');
 const hits=[...root.querySelectorAll('nav .pg-four-hit')];
 assert.equal(hits.length,4);
 assert.deepEqual(hits.slice(0,3).map(x=>x.getAttribute('href')),['./hsk-course-cover.html','./hsk2-life-course.html?view=welcome','./panda-street-hsk1-map.html']);
 assert(hits.every(x=>x.getAttribute('aria-label')));
 assert.equal(hits[3].tagName,'A');assert.equal(hits[3].getAttribute('href'),'./panda-street-hsk2-course.html');
 for(const p of ['hsk1-map.html','hsk2-life-course.html','panda-street-hsk1-map.html'])assert(fs.existsSync(p));
 const course=vm.runInNewContext(sw.slice(0,sw.indexOf("self.addEventListener('install'"))+'COURSE_SHELL');
 assert(course.includes('./assets/panda-home-approved-four-levels.png'));assert(course.includes('./panda-street-hsk1-map.html'));
 active.window.close();
 console.log('PASS home261: immutable four-level PNG, loading fallback, three routes and fourth-level notice.');
}

if(js.includes('const homeSixArt=')){
 const live=new JSDOM('<main id="pg130"></main>');
 const document=live.window.document,root=document.querySelector('#pg130');
 const from=js.indexOf('const homeSixArt='),to=js.indexOf('const homeFourArt=',from);
 assert(from>=0&&to>from);
 const context={document,root,frame:(html,cls)=>{root.innerHTML=html;root.className=cls}};
 vm.runInNewContext(js.slice(from,to)+'\nhome();',context);
 assert(root.classList.contains('pg-six-approved'));
 const hits=[...root.querySelectorAll('.pg-six-hit')];assert.equal(hits.length,6);
 assert.deepEqual(hits.map(x=>x.getAttribute('href')),['./hsk-course-cover.html','./hsk-course-cover.html?level=2','./panda-street-hsk1-map.html','./panda-street-hsk2-course.html','./panda-voice-pilot.html','./panda-street-ai-preview.html']);
 for(const a of hits){assert(a.getAttribute('aria-label'));assert(fs.existsSync(a.getAttribute('href').split('?')[0]));}
 const arts=[...root.querySelectorAll('img.pg-six-art')];assert.equal(arts.length,1);
 const artPath='./assets/panda-go-scenic-motion-v3.webp';
 assert.equal(arts[0].getAttribute('src'),artPath);
 assert.equal(arts[0].getAttribute('width'),'844');assert.equal(arts[0].getAttribute('height'),'1863');
 assert(fs.statSync(artPath).size>0);assert(shell.includes(artPath));assert(pack.files.includes(artPath));
 live.window.close();console.log('PASS current six-entry home: six accessible existing destinations, approved scenic art and offline coverage.');
}
