'use strict';
// Preserve all approved historical artworks, while exercising the active six-link menu.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm'),{JSDOM}=require('jsdom');
const read=p=>fs.readFileSync(p,'utf8');
const jpeg=fs.readFileSync('assets/panda-home-approved-photo1-v319.jpg');
assert.equal(jpeg.length,479610);
assert.equal(crypto.createHash('sha256').update(jpeg).digest('hex'),'cf1ea6a501ff657a504a40b2a2f44693b0ad88b6c8383dc7f1d9a57cd3406e24');
assert.equal(jpeg.subarray(0,2).toString('hex'),'ffd8');
const hashes={
 'assets/panda-home-approved-four-levels.png':'c435d52d7a1f36fa04ce9c03f75bf132b9a80527',
 'assets/panda-home-approved-39982.webp':'92513f464b4a7324848c23cdab8678ec824653bd',
 'assets/panda-go-scenic-motion-v3.webp':'74703c4ac5b5d15914f535de74590a6452fc8c5c',
 'assets/panda-home-premium-20261130(1).webp':'3db62bfd1b0305375a2536c81ed3ab30f1c34312'
};
for(const [path,sha] of Object.entries(hashes)){
 const bytes=fs.readFileSync(path);
 assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha,'Preserve approved original '+path);
}
const js=read('assets/panda-v130.js'),index=read('index.html'),sw=read('sw.js'),pack=JSON.parse(read('assets/offline-pack.json'));
const currentHomeScript=index.match(/\.\/assets\/panda-v130\.js\?v=[A-Za-z0-9._-]+/)?.[0];
assert(currentHomeScript);
const start=js.indexOf('const homeSixArt='),end=js.indexOf('\nconst homeFourArt=',start);
assert(start>=0&&end>start,'Current approved home function exists');
const frames=[];
vm.runInNewContext(js.slice(start,end)+'\nhome();',{frame:(html,cls)=>frames.push({html,cls})});
assert.equal(frames.length,1);
assert(frames[0].cls.includes('pg-premium-main-menu'));
const dom=new JSDOM('<main id="pg130">'+frames[0].html+'</main>'),d=dom.window.document;
const art=d.querySelector('.pg-six-art');
assert.equal(art.getAttribute('src'),'./assets/panda-go-scenic-motion-v3.webp');
assert.equal(art.getAttribute('width'),'844');assert.equal(art.getAttribute('height'),'1863');
const links=[...d.querySelectorAll('nav.pg-six-menu>a.pg-six-hit')];
assert.deepEqual(links.map(a=>a.getAttribute('href')),['./hsk-course-cover.html','./hsk-course-cover.html?level=2','./panda-street-hsk1-map.html','./hsk2-life-course.html?view=map','./panda-voice-pilot.html','./panda-street-ai-preview.html']);
for(const a of links){
 assert(a.getAttribute('aria-label'));
 assert(fs.existsSync(a.getAttribute('href').split('?')[0]));
 const bounds=['--x','--y','--w','--h'].map(p=>parseFloat(a.style.getPropertyValue(p)));
 assert(bounds.every(Number.isFinite)&&bounds[0]>=0&&bounds[1]>=0&&bounds[2]>0&&bounds[3]>0&&bounds[0]+bounds[2]<=100&&bounds[1]+bounds[3]<=100,'Hotspot is within approved artwork');
}
assert(d.querySelector('.pg-cover-sky'),'Decorative cloud layer is retained');
const css=read('assets/panda-approved-covers.css');
assert(css.includes('aspect-ratio: 844 / 1863')&&css.includes('object-fit: contain'));
const shell=Array.from(vm.runInNewContext(sw.match(/const INSTALL_SHELL=(\[[\s\S]*?\n\]);/)[1]));
for(const url of [currentHomeScript,'./assets/panda-approved-covers.css?v=edges-4',art.getAttribute('src')]){
 assert(shell.includes(url),'Current home install dependency '+url);
 assert(pack.files.includes(url),'Current home offline dependency '+url);
}
for(const path of ['./assets/panda-home-approved-photo1-v319.jpg',...Object.keys(hashes).map(p=>'./'+p)])assert(pack.files.includes(path),'Original art retained in explicit pack '+path);
assert(shell.length<=200);
const map=read('hsk1-map.html');
assert(map.includes('pg-hsk1-path-v371')&&!map.includes('localStorage.clear('));
dom.window.close();
console.log('PASS current six-link home, original artwork hashes, proportional hotspots, offline dependencies and historical progress protection.');
