import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1-phrase-preview-dec13.mjs',import.meta.url),'utf8');
const retry=source.slice(source.indexOf('function shortPersonalChatRetry('),source.indexOf('function submitHSK2('));
test('recognized text gets a short clarification, not a claim of failed hearing',()=>{
 const turns=[],notes=[];
 const ctx=vm.createContext({location:{},state:{},isPandaPersonalPhraseChat:()=>true,cancelFollowup(){},
   clarificationLine:n=>({n,hanzi:n===6?'你能解释一下吗？':'我没听清楚，请再说一遍。'}),
   say:(...x)=>turns.push(x),note:x=>notes.push(x)});
 vm.runInContext(retry,ctx);
 assert.equal(ctx.shortPersonalChatRetry(),true);
 assert.equal(turns.length,1);
 assert.equal(turns[0][0].n,6);assert.equal(turns[0][0].ru,'Можешь уточнить?');
 assert.equal(turns[0][2].kind,'short-retry');
 turns.length=0;
 assert.equal(ctx.shortPersonalChatRetry(true),true);
 assert.equal(turns[0][0].n,2);assert.equal(turns[0][0].ru,'Не расслышала.');
 assert.deepEqual(notes,['','']);
});
