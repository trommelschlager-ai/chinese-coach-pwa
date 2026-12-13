import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const s=fs.readFileSync(new URL('../panda-ai-chat-approved-preview.html',import.meta.url),'utf8');
function prepare(){
 const nodes={}, writes=[];
 const code=s.slice(s.indexOf('const clean=t'),s.indexOf("const consent=$("))
   +s.slice(s.indexOf('function consume(text)'),s.indexOf('async function toggleChat()'));
 const ctx=vm.createContext({
  $:id=>nodes[id]??=( {hidden:false,textContent:''} ),
  showTurn(){},reviewedPersonalSmalltalk:()=>null,
  showLine:l=>writes.push(l), showShortText:t=>writes.push(t)
 });
 vm.runInContext(code,ctx);
 return {ctx,nodes,writes};
}
test('unknown question is not mistaken for a name',()=>{
 const {ctx}=prepare();
 assert.equal(ctx.consume('你今天过得怎么样？'),false);
 assert.equal(ctx.consume('我叫小明。'),true);
});
test('unrecognized speech and unhandled meaning have different brief replies',()=>{
 const {ctx}=prepare();
 assert.equal(ctx.mismatchLine('').ru,'Не расслышала.');
 assert.equal(ctx.mismatchLine('你喜欢俄罗斯的城市吗？').ru,'Можешь уточнить?');
});
test('keeps approved portrait and all three controls',()=>{
 assert.match(s,/panda-ai-call-portrait-20261207\.webp/);
 assert.match(s,/id="mic"/);assert.match(s,/id="hint"/);assert.match(s,/id="end"/);
});
