import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {grammarPilotRequest,pandaGrammarReference,searchPandaGrammar} from '../assets/panda-ai-grammar-coach-v1.mjs';
import {liveDOM} from './panda-live-dom-fixture.mjs';
const w=vm.createContext({window:{}});
for(const name of ['hsk1-foundations-data-v152','hsk2-grammar-review'])vm.runInContext(fs.readFileSync(new URL('../assets/'+name+'.js',import.meta.url),'utf8'),w);
const rows=pandaGrammarReference(w.window.PANDA_HSK1_FOUNDATIONS,w.window.PandaHSK2GrammarReview);
test('all 48 exact rule names are indexed, including punctuation and Cyrillic names',()=>{
 assert.equal(rows.length,48);
 for(const row of rows)assert.ok(searchPandaGrammar(row.title,rows).some(x=>x.title===row.title&&x.lesson===row.lesson&&x.level===row.level),row.title);
 assert.ok(searchPandaGrammar('счётные слова',rows).some(r=>r.title.includes('счётное слово')));
 assert.ok(searchPandaGrammar('yi3hou4',rows).some(r=>r.title.includes('以后')));
 assert.deepEqual(searchPandaGrammar('метеорит',rows),[]);
});
test('grammar questions are distinguished from uses of the same particle',()=>{
 assert.equal(grammarPilotRequest('Объясни 过','',rows).id,'experience');
 assert.equal(grammarPilotRequest('Как употреблять 了?','',rows).id,'reference');
 assert.ok(grammarPilotRequest('Дай пример с 以后','',rows).rows[0].title.includes('以后'));
 assert.ok(grammarPilotRequest('В чём разница между 了 и 过?','',rows).rows.length>=2);
 assert.equal(grammarPilotRequest('Что значит 星期一?','',rows),null);
 for(const text of ['我去过上海。','我昨天看了电影。','你是学生吗？','不','过'])assert.equal(grammarPilotRequest(text,'',rows),null,text);
});
test('chat returns a real course rule and handles an empty search without inventing an answer',async()=>{
 const f=await liveDOM(null,{params:'garden=0',active:true});
 try{
  f.w.PandaHSK2GrammarReview=w.window.PandaHSK2GrammarReview;
  f.w.PandaApprovedBridge337.send('Объясни 以后');
  const d=f.w.document.querySelector('#panda-go-grammar-coach');
  assert.ok(d.open);assert.match(d.textContent,/我起床以后刷牙/);
  const input=d.querySelector('input[type="search"]');
  input.value='метеорит';input.form.dispatchEvent(new f.w.Event('submit',{bubbles:true,cancelable:true}));
  assert.match(d.textContent,/Не нашла/);
 }finally{f.close()}
});
