import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../panda-street-ai-preview.html',import.meta.url),'utf8');
test('Panda Street V1.2 restores original graphical interface independently from animation',()=>{
 assert.match(html,/id="approved-header"/);
 assert.match(html,/id="approved-nav"/);
 assert.match(html,/background-image:var\(--approved-ui\)/);
 assert.match(html,/panda-street-day-night\/night\.webp/);
 assert.match(html,/panda-street-day-night\/day\.webp/);
 assert.match(html,/panda-street-live-v12\.mjs\?v=1/);
 assert.doesNotMatch(html,/\.hit:not\(#theme\)::before/);
 for(const id of ['back','history','theme','short','nonstop','row1','row2','game','topics','book','send','mic','home','lessons','trainer','chat','profile']){
  assert.match(html,new RegExp('<button id="'+id+'"'));
 }
});
