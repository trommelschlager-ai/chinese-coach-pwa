import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const root={};for(const p of ['assets/panda-street-engine-v1.js','assets/panda-street-ui-v1.js','assets/street-hsk2-content/lesson-1.js','assets/street-hsk2-content/lesson-2.js'])new Function('globalThis',read(p))(root);
const U=root.PandaStreetUI;
for(const n of [1,2]){
 const tasks=root.PandaStreetLessons[n].exam,profile=U.makeProfile('lesson'+n);
 test('lesson '+n+' listening answers require completed audio',()=>{const q=tasks.find(x=>x.kind==='listen');const locked=U.choiceExercise(q,profile,{heard:false});assert.equal((locked.match(/ disabled/g)||[]).length,q.choices.length);assert.equal((U.choiceExercise(q,profile,{heard:true}).match(/ disabled/g)||[]).length,0);assert.ok(U.choiceExercise(q,profile,{failed:true}).includes('без оценки'));});
 test('lesson '+n+' builder preserves correct action attributes',()=>{const q=tasks.find(x=>x.kind==='build'),picked=q.target.map(t=>q.pieces.indexOf(t));const empty=U.builderExercise(q,[],profile),filled=U.builderExercise(q,picked,profile);assert.ok(empty.includes(n===1?'data-final-build disabled':'data-action="examBuild" data-val="" disabled'));assert.ok(filled.includes(n===1?'data-final-piece':'data-action="examPick"'));assert.equal(U.builderModel(q,picked).ready,true);assert.ok(filled.includes(q.target[0]));});
 test('lesson '+n+' report excludes deferred and ungraded pronunciation',()=>{const result={0:'first',1:'retry',2:'first',3:'first',4:'deferred',5:'first',6:'first',7:'first',8:'practice',9:'first'};const html=U.examReport(tasks,result,profile);assert.ok(html.includes('7 / 8'));assert.ok(html.includes('тоны не оценены'));assert.ok(html.includes('не проверено: 1'));});
}
test('shared renderer escapes user-facing text and preserves choice index',()=>{for(const n of [1,2]){const profile=U.makeProfile('lesson'+n);const html=U.choiceExercise({kind:'word',choices:['<img src=x onerror=alert(1)>','正确']},profile);assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img'));assert.ok(html.includes(n===1?'data-final="1"':'data-val="1"'));}});
test('both lessons load shared UI and cache includes it',()=>{for(const path of ['street-hsk2-lesson1-preview/index.html','panda-street-hsk2-lesson2.html']){const html=read(path);assert.ok(html.includes('assets/panda-street-ui-v1.js'));assert.ok(html.includes('PandaStreetUI.builderExercise'));}assert.ok(read('sw.js').includes('./assets/panda-street-ui-v1.js'));});
