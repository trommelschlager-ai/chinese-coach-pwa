import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const pack=JSON.parse(read('assets/offline-pack.json'));
const active=[
 'hsk1-map.html','hsk1-first-v189.html','hsk1-second-v203.html',
 'hsk1-third-v212.html','hsk1-fourth-v214.html','hsk1-fifth-v227.html','hsk1-family-v231.html','hsk1-weather-v231.html',
 'hsk1-lesson.html','panda-voice-pilot.html','hsk2-life-course.html'
];
test('every versioned JS/CSS reference on active learning screens is offline',()=>{
 for(const page of active){
  const html=read(page);
  const urls=[...html.matchAll(/(?:src|href)=["'](\.\/assets\/[^"']+\.(?:m?js|css)\?v=[^"']+)["']/g)].map(x=>x[1].replace(/&amp;/g,'&'));
  if(page==='hsk1-map.html'){
   assert(pack.files.includes('./'+page),'Map document must be in offline pack');
   const dom=new JSDOM(html,{url:'https://panda.test/chinese-coach-pwa/hsk1-map.html',runScripts:'outside-only'});
   try {
    const w=dom.window,d=w.document;
    Object.defineProperty(w.navigator,'onLine',{configurable:true,value:true});
    for(const script of d.querySelectorAll('script:not([src])'))w.eval(script.textContent);
    const links=[...d.querySelectorAll('#lessons a.lesson')];
    const expected=['hsk1-first-v189.html','hsk1-second-v203.html','hsk1-third-v212.html','hsk1-fourth-v214.html','hsk1-fifth-v227.html','hsk1-family-v231.html','hsk1-weather-v231.html'];
    assert.equal(links.length,7);
    for(const [i,link] of links.entries()){
     const online=new URL(link.href);
     assert.equal(online.pathname.split('/').pop(),'panda-go-lesson-cover.html');
     assert.equal(online.searchParams.get('level'),'1');
     assert.equal(online.searchParams.get('lesson'),String(i+1));
     const route='./'+expected[i];
     assert(pack.files.includes(route),'Missing offline lesson '+route);
     assert(fs.existsSync(path.join(root,route.slice(2))));
     const art=link.querySelector('img')?.getAttribute('src');
     assert(art&&pack.files.includes(art),'Missing offline map artwork '+art);
     assert(fs.existsSync(path.join(root,art.slice(2))));
     assert.equal(link.getAttribute('aria-disabled'),String(i>0));
    }
    Object.defineProperty(w.navigator,'onLine',{configurable:true,value:false});
    w.dispatchEvent(new w.Event('offline'));
    const offlineLinks=[...d.querySelectorAll('#lessons a.lesson')];
    assert.equal(offlineLinks.length,7);
    for(const [i,link] of offlineLinks.entries()){
     const url=new URL(link.href);
     assert.equal(url.pathname.split('/').pop(),expected[i]);
     assert(pack.files.includes('./'+expected[i]),'Missing offline navigation document');
     assert.equal(link.getAttribute('aria-disabled'),String(i>0));
    }
    const blocked=new w.MouseEvent('click',{bubbles:true,cancelable:true});
    offlineLinks[1].dispatchEvent(blocked);
    assert(blocked.defaultPrevented,'Locked lesson must not navigate');
    w.localStorage.setItem('pg-hsk1-path-v371','3');
    w.dispatchEvent(new w.Event('storage'));
    assert.equal(d.querySelectorAll('#lessons a[aria-disabled="false"]').length,4);
   } finally {dom.window.close()}
  }else assert(urls.length>0,'No executable/style references found on '+page);
  for(const url of new Set(urls)){
   assert(fs.existsSync(path.join(root,url.slice(2).split('?')[0])),'Broken lesson dependency '+page+' -> '+url);
   assert(pack.files.includes(url),'Missing offline file '+page+' -> '+url);
  }
 }
});
test('active cache version matches the offline release manifest',()=>{
 const sw=read('sw.js');
 const activeVersion=Number(sw.match(/^const CACHE='chinese-coach-pwa-v(\d+)-/m)?.[1]);
 assert.equal(activeVersion,pack.version);
 assert.equal(pack.version>=434,true);
});
test('downloaded course includes the exact Panda AI and HSK2 artwork requests',()=>{
 for(const [source,request] of [
  ['assets/panda-live-v346.mjs','./assets/panda-character-clean-v349.webp?v=349'],
  ['assets/panda-ai-approved-layout-v547.css','./panda-exact-stone-v361.webp?v=361'],
  ['assets/hsk2-life-course-app-v1.js','./assets/approved-course-v390/course-map.png']
 ]){
  assert(read(source).includes(request),source+' must use the approved artwork');
  const url=request.startsWith('./assets/')?request:'./assets/'+request.slice(2);
  assert(fs.existsSync(path.join(root,url.slice(2).split('?')[0])));
  assert(pack.files.includes(url),'Offline cache must match '+url+' exactly');
 }
});
