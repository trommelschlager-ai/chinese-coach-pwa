import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hashes=['a57f01637992551b70a276e230c4da5d94c25146','4b7e4a9a70d8a9eab1ed8db4f263b37d53f452d3','346e64d7ea60f2ca1a6eae4fee36e5f8a4d712f5','ecffd0e02c165d1019682046704a255847d32923','f4714d15cb849694d6ba2b9cf84a20bd9a8f4665','e51034523126c9a61ef15faccc8826524ae8b707','182816f0fc82b6652f5bc8ce9e6d2e7b5bc4189e'];
const pack=JSON.parse(fs.readFileSync('assets/offline-pack.json','utf8'));
for(const [i,sha] of hashes.entries()){
 const file='assets/panda-street-covers/'+(i+1)+'.webp',bytes=fs.readFileSync(file);
 assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha,'Preserve exact approved cover '+file);
 assert(pack.files.includes('./'+file),'Missing offline cover '+file);
}
export async function verifyCover(page,lesson,width,height){
 const area=page.locator('#pg-content'),art=area.locator('.street-illustrated-cover img');
 await art.waitFor();assert.equal(await art.getAttribute('src'),'./assets/panda-street-covers/'+lesson+'.webp');
 await art.evaluate(i=>i.decode());
 assert(await area.locator('[data-start]').isVisible());
 assert(!(await page.locator('#pg-next').isVisible()));
 assert.equal(await area.locator('[data-stage-jump]').count(),8);
 assert.equal(await area.locator('a[href="./panda-street-hsk1-map.html"]').count(),1);
 const result=await area.locator('.street-illustrated-cover').evaluate(el=>{
  const r=el.getBoundingClientRect(),im=el.querySelector('img');
  return {x:r.x,y:r.y,w:r.width,h:r.height,ratio:im.naturalWidth/im.naturalHeight,controls:[...el.querySelectorAll('button,a')].map(b=>{const t=b.getBoundingClientRect();return {label:b.getAttribute('aria-label'),inside:t.x>=r.x-1&&t.y>=r.y-1&&t.right<=r.right+1&&t.bottom<=r.bottom+1,w:t.width,h:t.height}})};
 });
 assert(result.w<=width+1&&result.h<=height+1&&result.x>=-1&&result.y>=-1,'Cover fits viewport '+JSON.stringify(result));
 assert(Math.abs(result.w/result.h-result.ratio)<.02,'Preserve approved artwork aspect ratio');
 assert(result.controls.every(c=>c.label&&c.inside&&c.w>0&&c.h>0),'All cover hotspots usable');
}
export async function completeGuided(page,lesson){
 const area=page.locator('#pg-content'),key='panda-street-hsk1-completed-dialogues:'+lesson;
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
 const counter=area.locator('.street-conversation>p').first();
 await area.locator('#street-reply').fill('错误测试');
 await area.locator('[data-street-answer] button[type="submit"]').click();
 assert.match(await counter.textContent(),/1 \/ 2/);
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
 for(let turn=0;turn<2;turn++){
  await area.locator('[data-street-hint]').click();
  const hint=await area.locator('[data-street-model]').textContent();
  const model=hint.split(' · ')[0];
  assert.match(model,/\p{Script=Han}/u);
  await area.locator('#street-reply').fill(model);
  await area.locator('[data-street-answer] button[type="submit"]').click();
  if(turn===0)assert.match(await counter.textContent(),/2 \/ 2/);
 }
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'1');
 assert.match(await counter.textContent(),/Разговор зачтён/);
 const link=area.locator('a.street-pink-link');
 assert.equal(await link.getAttribute('href'),lesson===1?'./panda-street-ai-preview.html?call=1':lesson===3?'./panda-street-ai-preview.html?lesson=3':'./panda-street-ai-preview.html');
}
