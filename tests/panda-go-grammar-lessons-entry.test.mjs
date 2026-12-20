import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import {liveDOM} from './panda-live-dom-fixture.mjs';
const root=new URL('../',import.meta.url);
test('the start page links directly to three named grammar lessons',()=>{
 const dom=new JSDOM(fs.readFileSync(new URL('panda-grammar-lessons.html',root),'utf8'),{url:'https://panda.test/panda-grammar-lessons.html'});
 try{
  const cards=[...dom.window.document.querySelectorAll('main a[data-lesson]')];
  assert.deepEqual(cards.map(a=>[a.dataset.lesson,new URL(a.href).searchParams.get('scene')]),[['family','family'],['market','market'],['travel',null]]);
  assert.ok(cards.slice(0,2).every(a=>new URL(a.href).searchParams.get('call')==='1'));
  assert.equal(new URL(cards[2].href).pathname,'/panda-grammar-travel.html');
 }finally{dom.window.close()}
});
for(const [scene,first,clip,good] of [
 ['family','你有哥哥吗？','/panda-live-voice-v3/p10.mp3','我有一个哥哥'],
 ['travel','你去过上海吗？','/hsk2-lesson6-voice/l6_22.mp3','我没去过上海'],
]){
 test(scene+' starts direct with approved audio and preserves grammatical feedback',async()=>{
  const f=await liveDOM(1,{active:true,params:'call=1&from=hsk1-course&scene='+scene});
  try{
   const b=f.w.PandaApprovedBridge337;
   assert.equal(b.snapshot().grammarPractice,null);
   b.callPilot.accept();
   assert.equal(b.snapshot().current.hanzi,first);
   assert.ok(f.clips.some(c=>c.src.endsWith(clip)));
   if(scene==='travel'){
    const count=f.clips.length;b.send('我没去上海');
    assert.equal(b.snapshot().grammarPractice.finished,false);
    assert.match(b.snapshot().status,/没去过上海/);
    assert.equal(f.clips.length,count);
   }
   b.send(good);
   if(scene==='family'){
    assert.equal(b.snapshot().current.hanzi,'你有姐姐吗？');
    b.send('没有');
   }
   assert.equal(b.snapshot().grammarPractice.finished,true);
   assert.equal(b.callPilot.snapshot().connected,true);
  }finally{f.close()}
 });
}
