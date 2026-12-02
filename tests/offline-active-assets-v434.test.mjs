import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const pack=JSON.parse(read('assets/offline-pack.json'));
const active=[
 'hsk1-map.html','hsk1-first-v189.html','hsk1-second-v203.html',
 'hsk1-third-v212.html','hsk1-fourth-v214.html','hsk1-fifth-v227.html',
 'hsk1-lesson.html','panda-voice-pilot.html','hsk2-life-course.html'
];
test('every versioned JS/CSS reference on active learning screens is offline',()=>{
 for(const page of active){
  const html=read(page);
  const urls=[...html.matchAll(/(?:src|href)=["'](\.\/assets\/[^"']+\.(?:m?js|css)\?v=[^"']+)["']/g)].map(x=>x[1]);
  if(page==='hsk1-map.html' && !urls.length){
   assert.match(html,/<style>[\s\S]+?<\/style>/,'New HSK1 map must have inline styles');
   assert.match(html,/<script>[\s\S]+?<\/script>/,'New HSK1 map must have inline logic');
   continue; // Its actual rendered routes and media are checked below.
  }
  assert(urls.length>0,'No executable/style references found on '+page);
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

test('current inline HSK1 map preserves seven routes, sequential locks and offline media',()=>{
 const html=read('hsk1-map.html');
 const script=html.match(/<script>([\s\S]+?)<\/script>/)?.[1];
 assert(script,'Current map must contain executable lesson logic');
 const routes=['hsk1-first-v189.html','hsk1-second-v203.html','hsk1-third-v212.html','hsk1-fourth-v214.html','hsk1-fifth-v227.html','hsk1-family-v231.html','hsk1-weather-v231.html'];
 function mount(saved,search=''){
  const list={innerHTML:'',addEventListener(name,fn){this[name]=fn}};
  const notice={textContent:''},events={};let redirected=null;
  vm.runInNewContext(script,{
   document:{getElementById:id=>id==='lessons'?list:notice},
   localStorage:{getItem:key=>{assert.equal(key,'pg-hsk1-path-v371');return String(saved)}},
   location:{search,replace:url=>{redirected=url}},URLSearchParams,
   addEventListener:(name,fn)=>{events[name]=fn},clearTimeout:()=>{},setTimeout:()=>1
  });
  return {list,notice,events,redirected};
 }
 const ensureOffline=url=>{
  const canonical=url.split(/[?#]/)[0];
  assert(fs.existsSync(path.join(root,canonical.slice(2))),'Broken HSK1 map dependency '+url);
  assert(pack.files.includes(canonical),'Missing HSK1 map offline dependency '+canonical);
 };
 for(const completed of [0,1,6,7]){
  const {list,notice}=mount(completed);
  const links=[...list.innerHTML.matchAll(/<a class="lesson" href="([^"]+)" data-index="(\d+)" aria-disabled="(true|false)">/g)];
  assert.equal(links.length,7);
  assert.deepEqual(links.map(x=>x[1]),routes.map(x=>'./'+x+'?v=440'));
  for(const [index,link] of links.entries()){
   assert.equal(Number(link[2]),index);
   assert.equal(link[3],String(index>completed));
   ensureOffline(link[1]);
  }
  const images=[...list.innerHTML.matchAll(/<img src="([^"]+)"/g)].map(x=>x[1]);
  assert.equal(new Set(images).size,7,'Seven distinct lesson artworks must render');
  images.forEach(ensureOffline);
  if(completed===0){
   let prevented=false;
   list.click({target:{closest:()=>({dataset:{index:'1'}})},preventDefault:()=>{prevented=true}});
   assert(prevented,'Locked lesson click must be blocked');
   assert(notice.textContent.includes('1'),'Learner must see prerequisite notice');
  }
 }
 for(const match of html.matchAll(/href="(\.\/[^"$]+\.html)(?:[?#][^"]*)?"/g))ensureOffline(match[1]);
 ensureOffline('./hsk1-map.html');
 assert.equal(mount(0,'?start=1').redirected,'./'+routes[0]+'?v=440');
 assert.equal(mount(3,'?start=1').redirected,'./'+routes[3]+'?v=440');
 assert.equal(mount(7,'?start=1').redirected,'./'+routes[6]+'?v=440');
});
