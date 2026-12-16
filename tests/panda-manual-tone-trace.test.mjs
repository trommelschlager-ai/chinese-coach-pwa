import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../assets/panda-ai-call-pilot-v1.mjs',import.meta.url),'utf8');
const start=source.indexOf(' function toneCurvePath('),end=source.indexOf(' function renderPitch(',start);
assert(start>=0&&end>start);
class Element{
 constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.namespaceURI='http://www.w3.org/2000/svg';}
 setAttribute(n,v){this.attrs[n]=v;}
 append(...x){this.children.push(...x);}
}
const document={createElementNS:(ns,tag)=>new Element(tag)};
const el=(tag,cls,txt)=>Object.assign(new Element(tag),{cls,txt});
const makeCurve=new Function('document','el',source.slice(start,end)+';return makeCurve;')(document,el);
const base={han:'生',py:'shēng',expected:1,lexical:1,guide:[1,1,1,1,1],shape:null,grade:'uncertain'};
const voice=tree=>tree.children.find(el=>el.tag==='svg').children.find(p=>p.attrs.stroke==='#63e3e1');
test('manual tone view displays measured fragments without connecting missing audio',()=>{
 const card=makeCurve({...base,trace:[[.2,2],[.3,1],[.4,null],[.6,0],[.7,-1]]},true);
 const d=voice(card)?.attrs.d;
 assert.ok(d,'must render the measured voice trace');
 assert.equal((d.match(/M/g)||[]).length,2);
 assert.equal((d.match(/L/g)||[]).length,2);
 assert.match(card.children.at(-1).txt,/Фрагмент/);
});
test('manual tone view never creates a measured line from disconnected points or a guide only',()=>{
 assert(!voice(makeCurve({...base,trace:[[.2,2],[.3,null],[.4,0],[.5,null],[.6,-2]]},true)));
 assert(!voice(makeCurve(base,true)));
});
