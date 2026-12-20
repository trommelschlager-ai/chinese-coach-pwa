import {test} from 'node:test';
import assert from 'node:assert/strict';
import {liveDOM} from './panda-live-dom-fixture.mjs';
const delay=(ms)=>new Promise(r=>setTimeout(r,ms));
const url=new URL('../assets/panda-ai-call-pilot-v1.mjs',import.meta.url);
for(const [scene,key,question] of [['family','family','你有哥哥吗？'],['market','market','这件衣服怎么样？'],['travel','travel','你去过上海吗？']]){
 test(scene+' opens an on-demand Russian explanation without replacing the question or using device speech',async()=>{
  const f=await liveDOM(1,{active:true,params:'call=1&from=hsk1-course&scene='+scene});
  try{
   globalThis.MutationObserver=f.w.MutationObserver;
   globalThis.getComputedStyle=f.w.getComputedStyle.bind(f.w);
   if(!('innerText' in f.w.HTMLElement.prototype))Object.defineProperty(f.w.HTMLElement.prototype,'innerText',{get(){return this.textContent;}});
   globalThis.ResizeObserver=class{observe(){}disconnect(){}};
   f.w.speechSynthesis={speak(){assert.fail('do not use device TTS');}};
   url.searchParams.set('case',scene);await import(url.href);
   const root=f.el('pg-classic-call');root.querySelector('.pgc-answer').click();
   const b=f.w.PandaApprovedBridge337;
   for(let i=0;i<180&&!b.snapshot().grammarPractice;i++)await delay(15);
   const details=root.querySelector('.pgc-grammar-explanation');
   assert.ok(details&&!details.hidden);assert.equal(details.open,false);
   assert.equal(b.snapshot().current.hanzi,question);
   assert.equal(f.clips.some(c=>c.src.includes('/panda-grammar-ru/')),false,'no automatic narration');
   details.querySelector('summary').click();
   const button=details.querySelector('button');
   if(scene==='travel'){
    const dialog=root.querySelector('.pgc-travel-explanation');
    assert.equal(details.open,false);
    assert.equal(dialog.open,true);
    assert.match(dialog.textContent,/我没去过上海/);
    assert.equal(button.hidden,true);
    dialog.querySelector('button').click();
    assert.equal(dialog.open,false);
    assert.equal(b.snapshot().current.hanzi,question);
    return;
   }
   assert.equal(details.open,true);
   button.click();
   const clip=f.clips.at(-1);
   assert.ok(clip.src.endsWith('/panda-grammar-ru/'+key+'.mp3'));
   clip.playing();
   assert.equal(button.textContent,'Остановить объяснение');
   details.open=false;details.dispatchEvent(new f.w.Event('toggle'));assert.equal(clip.paused,true);
   assert.equal(b.snapshot().current.hanzi,question);
  }finally{f.close();}
 });
}
