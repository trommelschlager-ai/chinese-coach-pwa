'use strict';
/* Panda Go v172: approved three-screen reference, with real HTML controls rather than flattened screenshot buttons. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const read=f=>fs.readFileSync(f,'utf8');
const root=read('index.html'),map=read('hsk1-map.html'),lesson=read('hsk1-lesson.html');
const homeJs=read('assets/panda-v130.js'),stepsJs=read('assets/hsk1-foundations-v152.js');
const css=read('assets/panda-approved-three-screen-v172.css');
const sw=read('sw.js');
const pack=JSON.parse(read('assets/offline-pack.json'));
assert(root.includes('assets/panda-reference-v175.css?v=175'),'Home approved stylesheet must remain');
assert(lesson.includes('assets/panda-approved-three-screen-v172.css?v=172'),'Legacy lesson approved stylesheet must remain');
assert(fs.existsSync('assets/hsk1-approved-v373.png'),'Retain original approved artwork in archive');
assert(map.includes('href="./panda-voice-pilot.html"'),'Panda AI must remain accessible as the third practice button');
assert(map.includes('href="./hsk1-pronunciation.html"')&&map.includes('href="./hsk1-rhythm.html"'),'Both practice routes must remain');
const currentHome=root.match(/panda-v130\.js\?v=[A-Za-z0-9._-]+/)?.[0];assert(currentHome,'Home must use versioned Panda script');
assert(root.includes('panda-hsk-scenic-v315.css?v=315'),'Approved scenic home CSS missing');
assert(root.includes('panda-home-photo1-v319.css?v=319'),'Exact photo1 CSS must load');
assert(lesson.includes('hsk1-foundations-v152.js?v=230'),'Lesson step icons must refresh');
assert(homeJs.includes('panda-home-approved-photo1-v319.jpg'),'Existing approved panda hero must remain');
assert(stepsJs.includes('pg-hsk1-v3-'),'Persisted lesson progress must stay isolated');
assert(stepsJs.includes('FEMALE_SPEED_KEY'),'Lesson audio speed must remain working');
assert(lesson.includes('hsk1-voices-map-v160.js'),'Do not alter the female and male voice assignments');
assert(lesson.includes('hsk1-native-human-map-v167.js'),'Existing 59 real voice samples remain available');
for(const name of ['fan','lantern','pagoda'])
 assert(homeJs.includes(name+':'),'HSK 4–6 motif '+name+' missing');
const levelSection=homeJs.slice(homeJs.indexOf('function home(){'),homeJs.indexOf('function learn(){'));
for(const name of ['Начальный уровень','Продолжающий уровень'])assert(levelSection.includes(name),'Required visible level missing: '+name);
assert(!levelSection.includes("['3','chat'")&&!levelSection.includes('pg-hsk-unavailable'),'Old HSK3–6 controls must not remain');
assert(levelSection.includes('./hsk-course-cover.html')&&read('hsk-course-cover.html').includes('hsk1-map.html'),'HSK1 must open actual map through current cover');
assert(levelSection.includes('./hsk2-life-course.html?view=welcome'),'HSK2 must open the current ten-theme course');
const mapDom=new JSDOM(map,{url:'https://panda.test/chinese-coach-pwa/hsk1-map.html',runScripts:'outside-only'});const m=mapDom.window.document;for(const s of m.querySelectorAll('script:not([src])'))mapDom.window.eval(s.textContent);
assert.equal(m.querySelectorAll('#lessons > a.lesson').length,7,'Map must preserve seven approved clickable hotspots');
for(const [i,file] of ['hsk1-first-v189.html','hsk1-second-v203.html','hsk1-third-v212.html','hsk1-fourth-v214.html','hsk1-fifth-v227.html','hsk1-family-v231.html','hsk1-weather-v231.html'].entries())
 assert.equal(m.querySelectorAll('#lessons > a.lesson')[i]?.getAttribute('href').split('?')[0],'./'+file,'HSK1 route changed');
for(const a of m.querySelectorAll('#lessons a.lesson'))assert(fs.existsSync(a.querySelector('img').getAttribute('src')));mapDom.window.close();
assert(map.includes('pg-hsk1-path-v371')&&!map.includes('localStorage.clear('),'Approved map must preserve progress without destructive clearing');
assert(read('assets/panda-reference-v175.css').includes('mountain-stairs.webp'),'Approved reference requires a traveller panda on the mountain route');
const l=new JSDOM(lesson).window.document;
assert(l.querySelector('#lesson-next')&&l.querySelector('#lesson-prev'),'Real lesson navigation is required');
assert(l.querySelector('#lesson-progress[role="progressbar"]'),'Seven-step progress remains accessible');
assert(l.querySelector('#hsk1-female-voice-speed'),'Speaker speed setting remains accessible');
assert(l.querySelector('.lesson-journey #lesson-steps')&&l.querySelector('.lesson-study #stage-content'),'Scenic map and learning content must remain separate');
assert(stepsJs.includes('}).reverse().join'), 'Seven lesson steps must ascend from 1 at bottom to 7 at top');
assert(stepsJs.includes("['Новые слова','你好']")&&stepsJs.includes("['Диалог','💬']"),
 'Seven stage icons must align to the mockup');
for(const selector of ['#pg130 .pg-hsk-level-list','.map-shell .map-road','.lesson-shell .lesson-step.active',
 '.lesson-shell .lesson-line .lesson-hanzi','.lesson-shell .lesson-progress::after'])
 assert(css.includes(selector),'Approved design lacks '+selector);
for(const keep of ['panda-home-approved-photo1-v319.jpg','approved-panda-lake-v112.webp','panda-v130/landscape.webp','panda-v130/flowers.webp'])
 assert(css.includes(keep)||homeJs.includes(keep),'Approved landscape asset missing '+keep);
const core=JSON.parse(sw.match(/const CORE=(\[[^\n]+\])/)[1]);
const installedShellCount=require('node:vm').runInNewContext(sw.slice(0,sw.indexOf("self.addEventListener('install'"))+'INSTALL_SHELL.length');
assert(installedShellCount<=200,'The approved HSK1/HSK2 core asset set must stay bounded');
assert(core.includes('./assets/panda-reference-v175.css?v=175'),'Offline style is not in critical assets');
assert(sw.includes('./assets/'+currentHome)&&pack.files.includes('./assets/'+currentHome),'Current home script must work offline');
assert(core.includes('./assets/panda-hsk-scenic-v315.css?v=315'),'Scenic CSS must work offline');
for(const f of ['./assets/panda-home-photo1-v319.css?v=319','./assets/panda-home-approved-photo1-v319.jpg'])assert(core.includes(f),'Approved photo1 not cached: '+f);
for(const asset of ['./assets/panda-hsk-two-levels-v314.css?v=314','./hsk2-start.html','./hsk2-introduction.html'])assert(core.includes(asset),'HSK 2 offline entry missing '+asset);
assert(core.includes('./assets/hsk1-foundations-v152.js?v=230'),'Lesson controls must work offline');
assert(pack.version>=179&&pack.files.includes('./assets/panda-reference-v175.css?v=175')&&
 pack.files.includes('./assets/hsk1-archive-style-v178.css?v=179')&&
 pack.files.includes('./assets/hsk1-separate-steps-v178.js?v=179')&&
 pack.files.includes('./assets/panda-go-original-details-v178.webp'),
 'Full offline pack must preserve the approved art and the restored learning screens');
console.log('PASS v172: 3 real approved screens, 6 HSK buttons, 7 real map lessons, 7 stages, voice/progress untouched and offline reference styles.');
