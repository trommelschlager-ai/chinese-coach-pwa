import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const dir='assets/street-hsk2-l04/';
const m=JSON.parse(readFileSync(dir+'audio-manifest.json','utf8'));
const sandbox=vm.createContext({});
for(const tag of ['W','P','D','C','E'])vm.runInContext(readFileSync(dir+'audio-'+tag+'.js','utf8'),sandbox);
const clips=sandbox.PandaStreetL04Audio;
assert.equal(m.clips.length,34);assert.equal(Object.keys(clips).length,34);
for(const c of m.clips){const a=clips[c.hanzi];assert.equal(a.id,c.id);assert.equal(createHash('sha256').update(Buffer.from(a.src.split(',')[1],'base64')).digest('hex'),c.sha256,c.id);}
const html=readFileSync('street-hsk2-lesson4-preview/index.html','utf8');
assert.ok(html.includes('Как использовать 咱们'));assert.ok(html.includes('hint:state.options.map'));assert.ok(!html.includes('new SpeechSynthesisUtterance'));
const src=html.slice(html.lastIndexOf('const W='),html.indexOf('const root=',html.lastIndexOf('const W=')));
const content=vm.runInNewContext(src+';({W,P,D,B,C,S})');
const old={'行啊，没问题！':'lesson7-examples-20261129/l7_example_09.mp3','有空啊。':'lesson7-phrases-20261129/l7-03.mp3','好呀！':'lesson3-20261127/21.mp3'};
const required=[...content.W,...content.P,...content.D.map(x=>x[1]),...content.B.map(x=>x.phrase),...Object.values(content.C).filter(x=>x.prompt).flatMap(x=>{assert.equal(x.options.length,3);return [x.prompt,...x.options.map(y=>y[0])]})];
for(const [zh] of required){assert.ok(clips[zh]||old[zh],zh);if(old[zh])assert.ok(readFileSync('assets/panda-street-audio/'+old[zh]).length>0);}
console.log('PASS: 34 exact MP3 hashes; all required lines covered; 4 call states x 3 hints; grammar retained.');
