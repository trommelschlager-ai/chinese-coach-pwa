import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const voices=JSON.parse(fs.readFileSync('assets/panda-street-voice-v20261125/manifest.json','utf8')).clips;
assert.equal(voices.length,69);
assert.equal(new Set(voices.map(v=>v.file)).size,69);
for(const v of voices){const b=fs.readFileSync('assets/panda-street-voice-v20261125/'+v.file);if(v.sha256)assert.equal(createHash('sha256').update(b).digest('hex'),v.sha256,'Audio hash '+v.file);}
assert.equal(voices.find(v=>v.file==='54.mp3').hanzi,'你为什么想学中文？');
assert.equal(voices.find(v=>v.file==='55.mp3').hanzi,'你打算什么时候去？');
assert.equal(voices.find(v=>v.file==='68.mp3').hanzi,'好久不见！');
assert.equal(voices.find(v=>v.file==='69.mp3').hanzi,'没啥。');

const sakuraAssets={"card-left.webp":"554bbd35c5bd4ddf87278b4760d5bfda71fb19ff","card-right.webp":"2a4be44cf4da15b6921be7e725572abb58cc6802","cover.webp":"91cf226e7260d37a2fe4078616f72db0cbea556b","footer-left.webp":"a8baecbf33977f115c477e32f5f90ecadb1c6a72","footer-right.webp":"a6cc66d7701b44f7acd44ad5e78c475facdeb415","header-left.webp":"cf28923bb97718693cbc923f2b1be49d2e4fc2a3","header-right.webp":"b7e58a8d5bc3078403954580e539b4e155f90944","map.webp":"cd74bd516a0135a5a550a5bda7e0a666ffd02a5c"};
for(const [name,sha] of Object.entries(sakuraAssets)){const data=fs.readFileSync('assets/panda-street-sakura-v1/'+name);assert.equal(createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),sha,'Approved Sakura image '+name);}
const base=process.env.QA_BASE||'http://127.0.0.1:4173',out='qa/street-approved-v588';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});

async function verifySakuraVisible(page,stage,step,width){
 const selectors=stage==='phrase'?['.screenhead','#pg-content','.pair-word']:stage==='grammar'?['.screenhead','#pg-content','.grammar-card .rule']:['.screenhead','#pg-content'];
 for(const selector of selectors){
  const matches=page.locator(selector);
 for(let k=0;k<await matches.count();k++){
 const el=matches.nth(k);
  const result=await el.evaluate(async e=>{
   const style=getComputedStyle(e),bg=style.backgroundImage,uris=[...bg.matchAll(/url\(["']?(data:image\/webp;base64,[A-Za-z0-9+/=]+)["']?\)/g)].map(m=>m[1]);
   const decoded=await Promise.all(uris.map(async src=>{const im=new Image();im.src=src;await im.decode();return [im.naturalWidth,im.naturalHeight]}));
   return{bgCount:uris.length,decoded,visible:e.getBoundingClientRect().height>0,style:style.backgroundColor}
  });
  assert.equal(result.bgCount,2,'Decor not applied '+selector+' at '+width+'/'+step);
  assert(result.visible&&result.decoded.every(([w,h])=>w>20&&h>20),'Decor not decoded '+selector);
  if(stage==='phrase'||stage==='grammar'){
   // Real rendered pixel difference, not merely checking a stylesheet link.
   const before=await el.screenshot({animations:'disabled'});
   const previous=await el.evaluate(e=>{const p=e.getAttribute('style');const original=getComputedStyle(e).backgroundImage;const undecorated=original.replace(/url\(["']?data:image\/webp;base64,[A-Za-z0-9+/=]+["']?\)\s*,\s*/g,'');e.style.setProperty('background-image',undecorated,'important');return p;});
   const after=await el.screenshot({animations:'disabled'});
   await el.evaluate((e,p)=>p===null?e.removeAttribute('style'):e.setAttribute('style',p),previous);
   const ratio=await page.evaluate(async ({a,b})=>{
    const load=async s=>{const im=new Image();im.src='data:image/png;base64,'+s;await im.decode();return im;};
    const [ia,ib]=await Promise.all([load(a),load(b)]);const canvas=document.createElement('canvas');canvas.width=ia.width;canvas.height=ia.height;const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(ia,0,0);const x=c.getImageData(0,0,canvas.width,canvas.height).data;c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(ib,0,0);const y=c.getImageData(0,0,canvas.width,canvas.height).data;let changed=0;for(let i=0;i<x.length;i+=4){if(Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2])>30)changed++}return changed/(x.length/4);
   },{a:before.toString('base64'),b:after.toString('base64')});
   assert(ratio>.002,'Decor visually absent '+selector+' '+k+' '+ratio);
  }
 }
 }
 if(stage==='phrase'){
  const fit=await page.locator('.pair-word').evaluateAll(cards=>cards.map(e=>{const r=e.getBoundingClientRect(),t=e.querySelector('.pair-ru').getBoundingClientRect();return {h:r.height,overflow:t.bottom>r.bottom-4}}));assert.equal(fit.length,2);assert(Math.abs(fit[0].h-fit[1].h)<3&&fit.every(x=>!x.overflow),'Paired cards must be equal, text inside');
 }
}

const areaText=page=>page.locator('#pg-content').textContent();
const expected=['cover','phrase','phrase','dialogue','tone','phrase','phrase','grammar',...Array(3).fill('build'),'phrase','phrase','dialogue','dialogue',...Array(5).fill('listen'),...Array(3).fill('record'),'finish','ai'];
const orders={1:[[2,3,1,0],[1,2,0],[2,1,0]],2:[[3,2,0,1],[2,1,0],[1,2,0]]};let count=0;
try{for(const [width,height] of [[360,640],[393,873],[412,915]]){
 const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,permissions:['microphone']});
 for(const n of [1,2]){const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/panda-street-slang-lesson'+n+'-preview.html?welcome=1');await page.locator('#pg-content[data-stage]').waitFor();
 if(n===1){assert.equal(await page.locator('link[href*="panda-street-sakura-v1.css"]').count(),1);assert((await page.locator('.cover').evaluate(el=>getComputedStyle(el).backgroundImage)).includes('cover.webp'));assert(!(await areaText(page)).includes('От первых фраз'));}else assert.equal(await page.locator('link[href*="panda-street-sakura-v1.css"]').count(),1);
 for(let k=0;k<expected.length;k++){const stage=expected[k],area=page.locator('#pg-content');assert.equal(await area.getAttribute('data-stage'),stage);assert.equal(await page.locator('#pg-counter').textContent(),String(k+1).padStart(2,'0')+' / '+expected.length);
 if(stage!=='cover'){assert.equal(await page.locator('meta[name="panda-street-design"]').getAttribute('content'),'sakura-final-20261129');await verifySakuraVisible(page,stage,k+1,width);}
 const layout=await page.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();return{w:document.documentElement.scrollWidth,h:innerHeight,b:r('#pg-footer').bottom,ct:r('#pg-content').top,cb:r('#pg-content').bottom,ft:r('#pg-footer').top,hb:r('[data-pg-hsk1-header]').bottom}});
 assert(layout.w<=width+2&&(stage==='cover'?layout.ct<=2&&layout.cb>=height-2:layout.b<=height+2&&layout.cb<=layout.ft+2&&layout.hb<=layout.ct+2),'Layout '+n+'/'+k+'/'+width);
 if(['phrase','dialogue','tone','grammar','listen','record'].includes(stage)){const disabled=await area.locator('[data-say]:disabled').count();assert.equal(disabled,0,'Missing audio '+n+'/'+k+'/'+width);}
 if(['grammar','dialogue'].includes(stage)){const fit=await area.evaluate(el=>({scroll:el.scrollHeight,visible:el.clientHeight,buttons:[...el.querySelectorAll('button[data-say]')].every(b=>{const r=b.getBoundingClientRect();return r.width>=43&&r.height>=43})}));assert(fit.scroll<=fit.visible+2,'Content overflow '+n+'/'+k+'/'+width+': '+JSON.stringify(fit));assert(fit.buttons,'Audio touch target '+n+'/'+k+'/'+width);if(stage==='dialogue'&&height>=700&&await area.locator('.dialogue-line').count()===2){const size=await area.locator('.dialogue-line .hanzi').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize));assert(size>=24,'Readable dialogue');}}
 if(stage==='grammar'&&height>=741){const fit=await area.evaluate(el=>{const c=el.querySelector('.grammar-card').getBoundingClientRect(),r=el.getBoundingClientRect();return{gap:r.bottom-c.bottom,size:parseFloat(getComputedStyle(el.querySelector('.rule p')).fontSize)}});assert(fit.gap<=22,'Grammar must fill available height: '+JSON.stringify(fit));assert(fit.size>=18,'Full-height grammar text');}
 if(stage==='grammar'){const size=await area.locator('.rule p').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize));assert(size>=14,'Enlarged grammar');}
 if(stage==='cover'){if(n===1){const coverFit=await page.locator('#pg-content').evaluate(el=>{const c=el.querySelector('.cover').getBoundingClientRect(),r=el.getBoundingClientRect();return {ratio:c.width/c.height,top:c.top-r.top,bottom:r.bottom-c.bottom,topArt:getComputedStyle(el,'::before').backgroundImage.includes('data:image/webp'),bottomArt:getComputedStyle(el,'::after').backgroundImage.includes('data:image/webp'),rows:getComputedStyle(el).gridTemplateRows};});assert(Math.abs(coverFit.ratio-9/16)<.008&&Math.abs(coverFit.top-coverFit.bottom)<3&&coverFit.topArt&&coverFit.bottomArt,'Cover must retain ratio, centered with decorated extensions: '+JSON.stringify(coverFit));}assert(await page.locator('#street-cover-start').isVisible());assert(!(await page.locator('#pg-next').isVisible()));assert.equal(await area.locator('[data-stage-jump]').count(),9);assert.equal(await area.locator('a[href="./panda-street-ai-preview.html"]').count(),1);assert(await area.locator('.hero>img').evaluate(i=>i.complete&&i.naturalWidth>=300));}
 if(stage==='phrase'){assert.equal(await area.locator('.pair-word').count(),2);assert.equal(await area.locator('.pair-word [data-say]:enabled').count(),2);assert.equal(await area.locator('img.pair-art').count(),0);const size=await area.locator('.pair-zh').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize));assert(size>=30,'Enlarged vocabulary');}
 if(stage==='build'){const i=Number(await area.getAttribute('data-item'));assert(await page.locator('#pg-next').isDisabled());await page.locator('#verify').click();assert(await page.locator('#pg-next').isDisabled());for(const j of orders[n][i])await page.locator('[data-add="'+j+'"]').click();await page.locator('#verify').click();assert(await page.locator('#pg-next').isEnabled());}
 if(stage==='listen'){const i=Number(await area.getAttribute('data-item')),a=page.locator('[data-say]');if(await a.isEnabled()){await a.click();await page.locator('[data-answer]:enabled').first().waitFor();const correct=(n===1?[0,1,2,6,7]:[0,2,7,9,11])[i];const wrong=page.locator('[data-answer]:not([data-answer="'+correct+'"])').first();await wrong.click();assert(await page.locator('#pg-next').isDisabled());await page.locator('[data-answer="'+correct+'"]').click();assert(await page.locator('#pg-next').isEnabled());}else assert(await page.locator('#pg-next').isEnabled());}
 if(stage==='phrase'){
 const counter=await page.locator('#pg-counter').textContent();
 const swipe=async(dx)=>area.evaluate((el,dx)=>{const target=el.querySelector('.pair-sheet');const init={pointerId:1,isPrimary:true,pointerType:'touch',clientY:100,button:0,bubbles:true};target.dispatchEvent(new PointerEvent('pointerdown',{...init,clientX:dx<0?250:70}));target.dispatchEvent(new PointerEvent('pointerup',{...init,clientX:dx<0?70:250}));},dx);
 await swipe(-1);assert.equal(await area.getAttribute('data-side'),'1');assert.equal(await area.locator('.example-row').count(),4);assert.equal(await area.locator('img.pair-art').count(),0);assert.equal(await page.locator('#pg-counter').textContent(),counter);if(height>=700){const sizes=await area.locator('.example-row').first().evaluate(el=>({zh:parseFloat(getComputedStyle(el.querySelector('strong')).fontSize),ru:parseFloat(getComputedStyle(el.querySelector('.example-ru')).fontSize)}));assert(sizes.zh>=19&&sizes.ru>=14,'Readable examples');}const reverseFit=await area.evaluate(el=>({scroll:el.scrollHeight,visible:el.clientHeight}));assert(reverseFit.scroll<=reverseFit.visible+2,'Examples overflow '+n+'/'+width+': '+JSON.stringify(reverseFit));
 await swipe(1);assert.equal(await area.getAttribute('data-side'),'0');assert.equal(await area.locator('.pair-word').count(),2);assert.equal(await page.locator('#pg-counter').textContent(),counter);
 await page.waitForTimeout(360);await area.locator('[data-pair-side="1"]').click();assert.equal(await area.getAttribute('data-side'),'1');await area.locator('[data-pair-side="0"]').click();assert.equal(await area.getAttribute('data-side'),'0');
 }
 if(stage==='record'){const before=await area.evaluate(el=>({scroll:el.scrollHeight,visible:el.clientHeight}));assert(before.scroll<=before.visible+2,'Recording before capture overflow '+n+'/'+width+': '+JSON.stringify(before));assert(!(await page.locator('#record-stop').isVisible()));await page.locator('#record-start').click();await page.locator('#record-stop').waitFor();assert(!(await page.locator('#record-start').isVisible()));await page.waitForTimeout(700);await page.locator('#record-stop').click();await page.locator('#record-listen').waitFor();}
 if(['cover','phrase','examples','tone','record','build','listen','finish','ai'].includes(stage)){const fit=await area.evaluate(el=>({scroll:el.scrollHeight,visible:el.clientHeight}));if(fit.scroll>fit.visible+2)await page.screenshot({path:out+'/overflow-'+n+'-'+width+'-'+(k+1)+'.png',animations:'disabled'});assert(fit.scroll<=fit.visible+2,'Screen overflow '+n+'/'+k+'/'+width+': '+JSON.stringify(fit));}
 if(n<=2)await page.screenshot({path:out+'/'+n+'-'+width+'-'+(k+1)+'.png',animations:'disabled'});
 count++;if(k<expected.length-1){await page.waitForTimeout(320);await page.locator(stage==='cover'?'#street-cover-start':'#pg-next').click();await page.waitForFunction(c=>document.querySelector('#pg-counter').textContent===c,String(k+2).padStart(2,'0')+' / '+expected.length);}}
 assert.deepEqual(errors,[]);assert.equal(await page.locator('a.street-pink-link').getAttribute('href'),'./panda-street-ai-preview.html');await page.close();}if(width===393){const fallback=await ctx.newPage();await fallback.route('**/assets/panda-street-sakura-v1.css*',route=>route.abort());await fallback.goto(base+'/panda-street-slang-lesson1-preview.html?stage=phrase');await fallback.locator('#pg-content[data-stage="phrase"]').waitFor();await verifySakuraVisible(fallback,'phrase',2,width);await fallback.screenshot({path:out+'/1-393-css-blocked.png',animations:'disabled'});await fallback.close();}const map=await ctx.newPage();await map.goto(base+'/panda-street-hsk1-map.html');const art=map.locator('.stage>img');await art.waitFor();assert((await art.getAttribute('src')).endsWith('/map.webp'));await art.evaluate(i=>i.decode());await map.locator('[data-act="grammar"]').click();await map.waitForURL('**/panda-street-slang-lesson1-preview.html?stage=grammar');await map.locator('#pg-content[data-stage="grammar"]').waitFor();await map.close();await ctx.close();}assert.equal(count,150);console.log('PASS '+count+' screens');}finally{await browser.close();}
