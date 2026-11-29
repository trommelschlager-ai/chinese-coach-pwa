import assert from 'node:assert/strict';
import fs from 'node:fs';
const out='qa/street-extra-lessons';fs.mkdirSync(out,{recursive:true});
import {chromium} from 'playwright';
import '../assets/panda-street-extra-lessons-v1.js';
import '../assets/panda-street-voice-v20261125.js';
const registry=globalThis.PandaStreetVoiceV20261125;
const exactClips=new Map();
for(const [lesson,d] of Object.entries(globalThis.PandaStreetExtraLessons)) for(const [zh] of [...d.words,...d.examples.flat()]) { const c=registry.byText(zh); assert.ok(c,`Missing clip ${lesson}: ${zh}`); exactClips.set(c.src,zh); }
const data=globalThis.PandaStreetExtraLessons,base=process.env.QA_BASE||'http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const expected=['cover','phrase','phrase','dialogue','tone','phrase','phrase','grammar',...Array(3).fill('build'),'phrase','phrase','dialogue','dialogue',...Array(5).fill('listen'),...Array(3).fill('record'),'finish','ai'];

async function verifyEmbeddedDecor(page,selectors){
 for(const selector of selectors){
  const nodes=page.locator(selector);assert(await nodes.count()>0,'Missing visual surface: '+selector);
  for(const node of await nodes.all()){
   const result=await node.evaluate(async el=>{const bg=getComputedStyle(el).backgroundImage;const sources=[...bg.matchAll(/url\(["']?(data:image\/webp;base64,[A-Za-z0-9+/=]+)["']?\)/g)].map(x=>x[1]);const sizes=await Promise.all(sources.map(async src=>{const img=new Image();img.src=src;await img.decode();return img.naturalWidth*img.naturalHeight}));return {count:sizes.length,valid:sizes.every(x=>x>400),visible:el.getBoundingClientRect().height>0}});assert(result.count===2&&result.valid&&result.visible,'Decor missing: '+selector);
  }
 }
}

let count=0;try{
 const probe=await browser.newPage();await probe.goto(base+'/panda-street-slang-lesson4-preview.html');
 for(const [src,zh] of exactClips){const result=await probe.evaluate(async src=>{const response=await fetch(src);if(!response.ok)return {status:response.status};const audio=new AudioContext();try{const decoded=await audio.decodeAudioData(await response.arrayBuffer());return {status:response.status,duration:decoded.duration}}finally{await audio.close()}},src);assert(result.status===200&&result.duration>0,`Audio decode failed: ${zh} ${src}`)}
 await probe.close();console.log('PASS browser decoded '+exactClips.size+' distinct Street lesson audio files');
for(const [width,height] of [[360,640],[393,873],[412,915]]){const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,permissions:['microphone']});for(const n of [4,5,6,7]){const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/panda-street-slang-lesson'+n+'-preview.html?welcome=1');const a=p.locator('#pg-content');for(let i=0;i<expected.length;i++){assert.equal(await a.getAttribute('data-stage'),expected[i]);assert.equal(await p.locator('#pg-counter').textContent(),String(i+1).padStart(2,'0')+' / 25');if(i>0){assert.equal(await p.locator('meta[name="panda-street-design"]').getAttribute('content'),'sakura-final-20261129');await verifyEmbeddedDecor(p,['.screenhead','#pg-content',...(expected[i]==='phrase'?['.pair-word']:expected[i]==='grammar'?['.grammar-card .rule']:[])]);}const layout=await p.evaluate(()=>({w:document.documentElement.scrollWidth,b:document.querySelector('#pg-footer').getBoundingClientRect().bottom,h:innerHeight}));assert(layout.w<=width+2&&layout.b<=height+2,'Layout '+n+'/'+i+'/'+width);if(expected[i]==='phrase'){assert.equal(await a.locator('.pair-word').count(),2);await a.locator('[data-pair-side="1"]').click();assert.equal(await a.locator('.example-row').count(),4);await a.locator('[data-pair-side="0"]').click();}if(expected[i]==='build'){const k=+await a.getAttribute('data-item');assert(await p.locator('#pg-next').isDisabled());for(const j of data[n].builds[k][2])await a.locator('[data-add="'+j+'"]').click();await a.locator('#verify').click();assert(await p.locator('#pg-next').isEnabled());}if(expected[i]==='listen'){const k=+await a.getAttribute('data-item');assert(await a.locator('[data-say]').isEnabled(),'Missing listening audio '+n+'/'+k);await a.locator('[data-say]').click();await a.locator('[data-answer]:enabled').first().waitFor();await a.locator('[data-answer="'+data[n].listen[k]+'"]').click();assert(await p.locator('#pg-next').isEnabled());}if(expected[i]==='record'&&+await a.getAttribute('data-item')===0){await a.locator('#record-start').click();await a.locator('#record-stop').waitFor();await p.waitForTimeout(500);await a.locator('#record-stop').click();await a.locator('#record-listen').waitFor();}if([0,1,5,7,9,15,20,23,24].includes(i))await p.screenshot({path:out+'/'+n+'-'+width+'-'+(i+1)+'.png',animations:'disabled'});count++;if(i<24)await p.locator(i===0?'#street-cover-start':'#pg-next').click();}assert.deepEqual(errors,[]);await p.close();}await ctx.close();}assert.equal(count,300);console.log('PASS '+count+' new lesson screens');}finally{await browser.close();}
