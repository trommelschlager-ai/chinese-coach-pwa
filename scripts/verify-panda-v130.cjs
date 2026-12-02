/* End-to-end DOM regression checks for the new presentation and shared storage. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('index.html','utf8');
const dom=new JSDOM(html,{url:'https://example.test/chinese-coach-pwa/',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window,d=w.document,errors=[],played=[];
w.addEventListener('error',e=>errors.push(e.error));
w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.matchMedia=()=>({matches:true});
w.speechSynthesis={getVoices:()=>[],cancel(){},speak(u){u.onend?.()}};w.SpeechSynthesisUtterance=function(){};
w.Audio=function(url){this.src=url;this.play=()=>{played.push(url);return Promise.resolve()};this.pause=()=>{this.onpause?.()}};
const scripts=[...d.scripts].map(s=>s.src?fs.readFileSync(decodeURI(new URL(s.src).pathname.replace('/chinese-coach-pwa/','')),'utf8'):s.textContent).join('\n');
w.eval(scripts);
const spoken=[];w.__pandaGameSpeech130=parts=>{spoken.push([...parts])};
const root=d.getElementById('pg130'),q=s=>root.querySelector(s),click=s=>{const b=q(s);assert(b,'Control missing: '+s);assert(!b.disabled,'Control disabled: '+s);b.click()};
assert(!root.hidden,'Approved v132 home opens without an obsolete splash screen');
function verifyCurrentHome(){
 const links=[...root.querySelectorAll('.pg-six-hit')];
 assert.deepEqual(links.map(a=>a.getAttribute('href')),['./hsk-course-cover.html','./hsk-course-cover.html?level=2','./panda-street-hsk1-map.html','./hsk2-life-course.html?view=map','./panda-voice-pilot.html','./panda-street-ai-preview.html']);
 assert(links.every(a=>a.getAttribute('aria-label')&&fs.existsSync(a.getAttribute('href').split('?')[0])),'Six accessible destinations must exist');
 assert(q('.pg-six-art'),'Current approved home artwork must render');
 assert.equal(q('.pg-six-art').getAttribute('src'),'./assets/panda-go-scenic-motion-v3.webp');
}
d.getElementById('launch-start').click();assert(!root.hidden);verifyCurrentHome();
const hsk2Welcome=fs.readFileSync('assets/hsk2-life-course-app-v1.js','utf8');
assert.match(hsk2Welcome,/poster-welcome-program[^>]*data-view="map"/,'The HSK2 welcome must offer a route to the map');
w.eval(fs.readFileSync('assets/hsk2-life-course-data-v1.js','utf8'));
assert.equal(w.PandaLifeCourseV1.topics.length,10,'Preserve all ten HSK2 course topics');
w.__panda130.show('learn');assert.equal(root.querySelectorAll('.pg-card').length,4);
click('[data-route=words]');assert.equal(q('.pg-hanzi').textContent,'我');
click('[data-action=known]');assert(JSON.parse(w.localStorage.getItem('chinese-coach-basic-known-v1')).includes('我'));
click('[data-action=example][data-value="0"]');assert(played.at(-1).includes('/hanzi-phrases-v141/'),'Sentence example uses a complete existing phrase recording');
click('[data-action=word-play]');assert.deepEqual(spoken.at(-1),['我'],'Existing clean speaker preferred for word playback');
click('[data-action=pinyin]');assert(!q('.pg-pinyin'));assert.equal(w.localStorage.getItem('chinese-coach-show-pinyin'),'false');
click('[data-action=pinyin]');click('[data-action=word-go]');assert.equal(q('.pg-hanzi').textContent,'你');
assert(!root.querySelector('.pg-pagination'),'Approved word screen has no obsolete page-number footer');assert(!root.querySelector('.pg-route-words .pg-heading .pg-icon'),'Approved word screen hides four colored diamond logo');assert(q('[data-action=word-go]').textContent.includes('Дальше Go'),'Next Go is present');assert(q('[data-action=pinyin]').getAttribute('aria-pressed')==='true','Pinyin preference is interactive');w.__panda130.show('word-topics');assert.equal(root.querySelectorAll('[data-action=word-filter]').length,13);
click('[data-value=g09]');assert.equal(q('.pg-hanzi').textContent,'水');
w.__panda130.show('learn');assert(q('[data-action=learn-go]'),'Learn has Next Go');click('[data-action=learn-go]');assert.equal(q('.pg-heading h1').textContent,'Звуки и тоны');assert(q('[data-action=tone-go]'),'Tones have Next Go');w.__panda130.show('tones');assert.equal(q('.pg-tabs button').textContent,'Тоны','Tone tab should be first');click('[data-action=tone][data-value="2"]');assert.deepEqual(spoken.at(-1),['马'],'Third tone uses an available native speaker MP3');
click('[data-action=tone-tab][data-value="Инициали"]');click('[data-action=syllable][data-value=bo]');assert(fs.existsSync(played.at(-1).replace('./','')));assert(played.at(-1).includes('/pinyin-reading/p006.mp3'),'Initial uses the same Xiaoxiao speaker as combinations');
click('[data-action=tone-tab][data-value="Сочетания"]');assert(q('[data-action=syllable][data-value=zi] small').textContent.includes('zì'),'Combination must show toned Pinyin');click('[data-action=syllable][data-value=pai]');assert(fs.existsSync(played.at(-1).replace('./','')));
w.__panda130.show('dialogues');assert(q('[data-action=dialog-go]'),'Dialogues have Next Go');assert(q('.pg-bubble'));assert.equal(root.querySelectorAll('[data-dialog-line]').length,6,'Entire six-line transcript stays mounted');click('[data-action=dialog-tab][data-value="1"]');assert.equal(root.querySelectorAll('[data-dialog-line]').length,5,'Switch topic replaces full transcript');click('[data-action=dialog-tab][data-value="0"]');click('[data-action=dialog-notes]');assert(root.textContent.includes('Как спросить имя'));
w.__panda130.show('build');assert(q('[data-action=game-check]').disabled);assert.equal(q('.pg-token-pool').children.length,5,'Phrase bank includes two distractors');
for(const i of [0,1,2])click('[data-action=token-add][data-value="'+i+'"]');
assert.equal(q('.pg-token-pool').children.length,2,'Selected words leave two real distractors and no placeholders');assert(!q('[data-action=game-check]').disabled);
click('[data-action=token-return][data-value="1"]');assert(q('[data-action=game-check]').disabled);click('[data-action=token-add][data-value="1"]');click('[data-action=game-check]');assert(root.textContent.includes('Правильно: 我喜欢中国。'),'Wrong order is rejected');
assert(q('[data-action=game-reset]').disabled,'Checked question cannot be reset to farm score');
click('[data-action=game-next]');
for(let question=1;question<5;question++){
 const ids=[...root.querySelectorAll('[data-action=token-add]')].map(b=>Number(b.dataset.value)).filter(id=>id<Number(q('.pg-answer-box').dataset.required)).sort((a,b)=>a-b);ids.forEach(i=>click('[data-action=token-add][data-value="'+i+'"]'));click('[data-action=game-check]');assert(root.textContent.includes('Верно!'));click('[data-action=game-next]');
}
assert(root.textContent.includes('Правильных ответов: 4 из 5'));const points=w.courseProgress.readGame().points;assert.equal(points,8);assert.equal(w.courseProgress.readGame().completed,1);assert.equal(w.courseProgress.readGame().best.build,4);
w.__panda130.show('result');assert.equal(w.courseProgress.readGame().points,points,'Reopening results never grants points twice');
w.__panda130.show('quiz');assert(q('[data-action=question-check]').disabled);click('[data-action=answer][data-value="1"]');click('[data-action=question-check]');assert(root.querySelectorAll('[data-action=answer]:disabled').length===4);click('[data-action=question-next]');
w.__panda130.show('practice');click('[data-action=question-play]');assert(fs.existsSync(played.at(-1).replace('./','')));const select=q('[data-topic]');select.value='5';select.dispatchEvent(new w.Event('change',{bubbles:true}));assert.equal(q('[data-topic]').value,'5');
w.__panda130.show('build');w.__panda130.show('quiz');w.history.replaceState(null,'','#panda/build');w.dispatchEvent(new w.PopStateEvent('popstate'));w.dispatchEvent(new w.HashChangeEvent('hashchange'));assert(q('.pg-token-pool'),'Browser Back recovers a compatible game session');
w.__panda130.show('course');assert(root.hidden);w.eval("go('home')");assert(!root.hidden,'Legacy course returns to the new home');
w.__panda130.show('words');click('[data-action=word-filter][data-value="g07"]');assert.equal(q('.pg-hanzi').textContent,'妈妈');assert.equal(root.querySelectorAll('.pg-example').length,3,'Mama has three useful example sentences');assert(root.textContent.includes('Она моя мама.'));click('[data-action=example][data-value="0"]');assert(played.at(-1).includes('/pinyin-reading-v2/p086.mp3'),'Mama uses a local recorded MP3 rather than device TTS');
const allV148=w.PANDA_WORD_SENTENCES_V148,wordCards=w.__simpleSectionPreview.data.flatMap(g=>g.words);
assert.equal(Object.keys(allV148).length,193,'All 193 words have manually reviewed example sentences');
for(const word of wordCards){
 const rows=allV148[word.hz];
 assert(rows&&rows.length>=1,'Missing example for '+word.hz);
 for(const row of rows)assert(row.hz.includes(word.hz)&&row.py&&row.ru,'Untranslated or off-target example for '+word.hz);
}
click('[data-action=word-go]');
assert.equal(q('.pg-hanzi').textContent,'爸爸');
assert.equal(root.querySelectorAll('.pg-example').length,3,'Dad now has three real, translated examples');
assert(q('.pg-portrait').src.includes('/assets/meaning-man.webp'),'Father must not reuse the girl portrait');
click('[data-action=word-filter][data-value="all"]');
for(let i=0;i<7;i++)click('[data-action=word-go]');
assert.equal(q('.pg-hanzi').textContent,'你们');
assert.equal(root.querySelectorAll('.pg-example').length,3,'Plural you has three complete written example sentences');
assert(q('.pg-portrait').src.includes('/assets/meaning-group.webp'),'Plural you uses a group illustration');
assert(!root.textContent.includes('Озвученные примеры для этого слова пока не подготовлены'),'Never show a dead empty example block');
const currentCss=fs.readFileSync('assets/panda-v130.css','utf8');
assert(currentCss.includes('Panda Go v148: consolidate'),'New lesson layout must replace prior visual patches');
w.__panda130.show('unknown');verifyCurrentHome();
for(const img of root.querySelectorAll('img'))assert(fs.existsSync(new URL(img.src).pathname.replace('/chinese-coach-pwa/','')),'Asset exists: '+img.src);
assert.deepEqual(errors,[]);assert.equal(w.__simpleSectionPreview.total,193,'Original course data retained');
console.log('Panda v132 passed: actual boot, routes, 193 words, examples/audio, pinyin, 13 groups, tone recordings, dialogue paging, reorderable tokens, scoring, reward idempotency and topic switching.');
w.close();
