// Read active course data, not audio files, backups or learner progress.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const out=process.env.PANDA_VOCAB_OUT||'qa/vocabulary-registry';
const normalize=s=>String(s).normalize('NFKC').trim().replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu,'').replace(/\s+/gu,'');
const entries=[],coverage=[],errors=[],cache=new Map();
function read(p){if(!cache.has(p))cache.set(p,fs.readFileSync(p,'utf8'));return cache.get(p)}
function literal(src,marker){
 const m=marker.exec(src);if(!m)throw Error('Missing '+marker);
 let i=m.index+m[0].length;while(i<src.length&&/\s/.test(src[i]))i++;
 const start=i,stack=[];let q='',escaped=false;
 for(;i<src.length;i++){
  const c=src[i],n=src[i+1];
  if(q){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c===q)q='';continue}
  if(c==="'"||c==='"'||c.charCodeAt(0)===96){q=c;continue}
  if(c==='/'&&n==='/'){while(i<src.length&&src[i]!=='\n')i++;continue}
  if(c==='/'&&n==='*'){i=src.indexOf('*/',i+2)+1;if(i===0)throw Error('Unclosed comment');continue}
  if(c==='['||c==='{')stack.push(c);
  else if(c===']'||c==='}'){if(stack.pop()!==(c===']'?'[':'{'))throw Error('Unbalanced literal');if(!stack.length){
    const v=vm.runInNewContext('('+src.slice(start,i+1)+')',Object.create(null),{timeout:500,contextCodeGeneration:{strings:false,wasm:false}});
    return JSON.parse(JSON.stringify(v));
  }}
 }
 throw Error('Unclosed literal '+marker);
}
function arr(p,name){return literal(read(p),new RegExp('\\b(?:const|let|var)\\s+'+name+'\\s*=\\s*(?=\\[|\\{)'))}
function add(rows,course,lesson,source,kind='word',category='unclassified'){
 if(!Array.isArray(rows)||!rows.length)throw Error('Empty '+kind+' list '+source);
 for(const row of rows){
  const [zh,py,ru]=Array.isArray(row)?row:[row.zh??row.hz,row.py??row.pinyin,row.ru];
  if(typeof zh!=='string'||!/\p{Script=Han}/u.test(zh)||typeof py!=='string'||typeof ru!=='string')throw Error('Bad row '+source+': '+JSON.stringify(row).slice(0,200));
  entries.push({key:normalize(zh),zh,py,ru,course,lesson,source,kind,category});
 }
}
function capture(course,lesson,source,fn,notes=''){
 const before=entries.length;
 try{fn();if(entries.length===before)throw Error('No entries');coverage.push({course,lesson,source,status:'extracted',rows:entries.length-before,notes})}
 catch(e){entries.length=before;errors.push({course,lesson,source,error:e.message});coverage.push({course,lesson,source,status:'error',notes:e.message})}
}
const G1='Go HSK1',G2='Go HSK2',S1='Street HSK1',S2='Street HSK2';
const foundation='assets/hsk1-foundations-data-v152.js',go1='assets/hsk1-first-v189.js';
capture(G1,1,go1,()=>{
 const seen=new Set(), rows=[];
 for(const m of read(go1).matchAll(/\bword\('([\p{Script=Han}]+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'/gu))if(!seen.has(m[1])){seen.add(m[1]);rows.push(m.slice(1,4))}
 add(rows,G1,1,go1);add([['我是学生。','Wǒ shì xuésheng.','Я студент.']],G1,1,go1,'phrase');
},'Active word cards; explicit sentence separately.');
const go2='assets/hsk1-second-v203.js';
capture(G1,2,go2,()=>{for(const [zh,[py,ru,cat]] of Object.entries(arr(go2,'vocab')))add([[zh,py,ru]],G1,2,go2,'word',cat==='новое'?'new':cat==='повторение'?'review':'extra');add(arr(go2,'reviewEntries').filter(x=>/[。！？]/u.test(x[0])),G1,2,go2,'phrase')});
const go3='assets/hsk1-third-v213.js';
capture(G1,3,go3,()=>{const a=arr(go3,'DIGITS'),b=arr(go3,'PINYIN'),c=arr(go3,'RU');add(a.map((z,i)=>[z,b[i],c[i]]).concat([['十','shí','десять'],['百','bǎi','сто']]),G1,3,go3)},'Generated number combinations not counted as independent words.');
const go4='assets/hsk1-fourth-v220.js';
capture(G1,4,go4,()=>{add(arr(go4,'DAYS'),G1,4,go4);add(arr(go4,'TIMES'),G1,4,go4);add(Object.entries(arr(go4,'GLOSS')).map(([z,t])=>[z,...t.split(' — ')]),G1,4,go4,'target')});
for(const [n,id] of [[5,'dates'],[6,'family'],[7,'weather']])capture(G1,n,foundation,()=>{
 const t=literal(read(foundation),/window\.PANDA_HSK1_FOUNDATIONS\s*=\s*/).find(x=>x.id===id);add(t.words,G1,n,foundation);
 if(n===6){const p='assets/panda-go-companion-v231.js';add(literal(read(p),/const grandparents=Object\.freeze\(\s*/),G1,n,p)}
},'Active shared lesson data; generated date combinations not counted.');
const go2paths=['hsk2-about-me.html','hsk2-lesson1.html','hsk2-lesson3-work-study-preview.html','hsk2-lesson4-hobby-preview.html','hsk2-lesson5-friends-v2.html','hsk2-lesson6-yesterday-preview.html','hsk2-lesson7-future-preview.html','hsk2-lesson8-shop-preview.html','hsk2-lesson9-health-preview.html','hsk2-lesson10-relationships-preview.html'];
for(const [i,p] of go2paths.entries())capture(G2,i+1,p,()=>{add(arr(p,'words'),G2,i+1,p);for(const name of ['phrases','OPTIONS'])if(new RegExp('\\bconst\\s+'+name+'\\s*=\\s*\\[').test(read(p)))add(arr(p,name),G2,i+1,p,'phrase')});
const life='assets/hsk2-life-course-data-v1.js';
for(let n=1;n<=10;n++)capture('Go HSK2 Life',n,life,()=>{const t=literal(read(life),/window\.PandaLifeCourseV1=Object\.freeze\(\s*/).topics[n-1];add(t.words,'Go HSK2 Life',n,life)},'Additional conversation course.');
const s1a='assets/panda-street-hsk1-approved-v588.js';
for(let n=1;n<=2;n++)capture(S1,n,s1a,()=>add(arr(s1a,'DATA')[n].words,S1,n,s1a,'target'));
const s1b='assets/panda-street-lesson3.js';
capture(S1,3,s1b,()=>{const t=literal(read(s1b),/globalThis\.PandaStreetLesson3\s*=\s*/);add(t.words,S1,3,s1b,'target');for(const g of t.grammar||[]){const [zh,py]=g[0].split(' · ');if(py)add([[zh,py,g[1]]],S1,3,s1b,'grammar')}});
const s1c='assets/panda-street-extra-lessons-v1.js';
for(let n=4;n<=7;n++)capture(S1,n,s1c,()=>add(literal(read(s1c),/globalThis\.PandaStreetExtraLessons\s*=\s*/)[n].words,S1,n,s1c,'target'));
const street=n=>'street-hsk2-lesson'+n+'-preview/index.html';
capture(S2,1,street(1),()=>{const p=street(1),t=literal(read(p),/\btopic\s*=\s*(?=\{)/);add(t.words,S2,1,p);add(literal(read(p),/\bphrases\s*=\s*(?=\[\[)/),S2,1,p,'phrase')});
const s2b='assets/street-hsk2-content/lesson-2.js';
capture(S2,2,s2b,()=>{const t=literal(read(s2b),/root\.PandaStreetLessons\[2\]\s*=\s*/);add(t.words,S2,2,s2b);add(t.phrases,S2,2,s2b,'phrase')});
capture(S2,3,street(3),()=>{const p=street(3),t=literal(read(p),/globalThis\.PandaStreetGrammarAudio3\s*=\s*/);add(t.items.filter(x=>x.usedIn?.some(y=>y.kind==='word')),S2,3,p);add(t.items.filter(x=>x.usedIn?.some(y=>y.kind==='example')),S2,3,p,'phrase')},'Explicit word/example tags, not arbitrary audio filenames.');
function streetGrouped(n){
 const p=street(n),src=read(p);
 // Lessons 8–10 use the embedded D8 object, even when the lesson number is not 8.
 // Read the actual lesson data, not the archived editorial draft or audio strings.
 if(/\bconst\s+D8\s*=\s*\{/.test(src)){
  const d=arr(p,'D8');
  assert(d.lesson===undefined||d.lesson===n,'D8 lesson number mismatch: '+p);
  for(const k of ['new','review','extra']){
   assert(Array.isArray(d[k]),'Missing D8 category '+k+' in '+p);
   if(d[k].length)add(d[k],S2,n,p,'word',k);
  }
  add(d.phrases,S2,n,p,'phrase');
  return;
 }
 const w=arr(p,'W');
 if(/\bconst\s+VOCAB_GROUPS\s*=/.test(read(p))){
  const groups=arr(p,'VOCAB_GROUPS');assert.equal(groups.length,3);
  const ids=groups.flat();assert.equal(ids.length,w.length);assert.equal(new Set(ids).size,w.length);assert(ids.every(i=>Number.isInteger(i)&&i>=0&&i<w.length));
  groups.forEach((indices,k)=>{if(indices.length)add(indices.map(i=>w[i]),S2,n,p,'word',['new','review','extra'][k])});
 }else{if(n>=8)throw Error('New lesson requires VOCAB_GROUPS');add(w,S2,n,p)}
 add(arr(p,'P'),S2,n,p,'phrase');
}
for(let n=4;n<=7;n++)capture(S2,n,street(n),()=>streetGrouped(n));
const future=fs.readdirSync('.').map(x=>/^street-hsk2-lesson(\d+)-preview$/.exec(x)).filter(Boolean).map(m=>Number(m[1])).filter(n=>n>=8).sort((a,b)=>a-b);
for(const n of future)capture(S2,n,street(n),()=>streetGrouped(n));
const candidateArg=process.argv.indexOf('--candidate');
if(candidateArg>=0){
 const p=process.argv[candidateArg+1];
 if(!p)throw Error('Provide a JSON candidate file');
 const data=JSON.parse(read(p)),n=data.lesson;
 if(!Number.isInteger(n)||n<8||future.includes(n))throw Error('Candidate must be a new Street HSK2 lesson number >=8');
 capture(S2,n,p,()=>{
  for(const k of ['new','review','extra']){
   if(!Array.isArray(data[k]))throw Error('Missing category '+k);
   if(data[k].length)add(data[k],S2,n,p,'word',k);
  }
  if(data.phrases?.length)add(data.phrases,S2,n,p,'phrase');
 });
}

// Verified lexical targets embedded in earlier explicitly taught phrases.
 // Exact anchors must still exist in the curriculum; if removed, fail coverage.
 const embedded=[
  [S1,7,s1c,'改天聊！',['改天','gǎitiān','в другой день']],
  [S1,7,s1c,'你晚上有什么计划？',['计划','jìhuà','план']],
  [S2,4,street(4),'周末有安排吗？',['安排','ānpái','планы; организовывать']],
  [S2,4,street(4),'今天不太方便，改天吧。',['改天','gǎitiān','в другой день']]
 ];
 for(const [course,lesson,source,anchor,row] of embedded)capture(course,lesson,source,()=>{
  if(!entries.some(e=>e.course===course&&e.lesson===lesson&&e.source===source&&normalize(e.zh)===normalize(anchor)))throw Error('Missing reviewed phrase anchor: '+anchor);
  add([row],course,lesson,source,'embedded-target');
  entries.at(-1).anchor=anchor;
 },'Manually verified lexical target in an explicit taught phrase: '+anchor);
// Policy order for cross-course comparison, not proof of an individual pupil's mastery.
const order=[G1,S1,G2,'Go HSK2 Life',S2];
entries.sort((a,b)=>order.indexOf(a.course)-order.indexOf(b.course)||a.lesson-b.lesson);
const byKey=new Map(),duplicateNew=[],withinLesson=[],unresolvedReview=[],phraseCandidates=[];
const isWord=e=>e.kind==='word'||e.kind==='target'&&!/[。！？!?，,；;]/u.test(e.zh);
const earlier=(a,b)=>order.indexOf(a.course)<order.indexOf(b.course)||a.course===b.course&&a.lesson<b.lesson;
for(const e of entries){
 const prior=byKey.get(e.key)||[],first=prior.find(p=>earlier(p,e));
 if((e.category==='new'||e.category==='extra')&&first)duplicateNew.push({entry:e,first});
 if(e.category==='review'&&!first)unresolvedReview.push(e);
 if(isWord(e)&&prior.some(p=>isWord(p)&&p.course===e.course&&p.lesson===e.lesson))withinLesson.push(e);
 if(isWord(e)&&['new','extra','review'].includes(e.category)&&e.course===S2){
  const matches=entries.filter(p=>earlier(p,e)&&!isWord(p)&&p.key!==e.key&&p.key.includes(e.key));
  if(matches.length)phraseCandidates.push({entry:e,examples:matches.slice(0,5)});
 }
 byKey.set(e.key,[...prior,e]);
}
const registry=[...byKey].map(([key,occurrences])=>({key,first:occurrences[0],occurrences}));
// Different glosses or pinyin on the same written target are review candidates, not automatic synonyms.
const glossKey=s=>String(s).normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,' ');
const semanticCandidates=registry.flatMap(({key,occurrences})=>{
 const words=occurrences.filter(e=>isWord(e)||e.kind==='embedded-target'||e.kind==='grammar');
 if(words.length<2)return [];
 const variants=new Map();
 for(const e of words){
  const k=JSON.stringify([glossKey(e.py),glossKey(e.ru)]);
  if(!variants.has(k))variants.set(k,{py:e.py,ru:e.ru,sources:[]});
  variants.get(k).sources.push({course:e.course,lesson:e.lesson,source:e.source,kind:e.kind,category:e.category});
 }
 return variants.size>1?[{key,variants:[...variants.values()],status:'needs-editorial-review'}]:[];
});
// A decision is valid only for the exact observed gloss/pinyin/source signature.
const semanticSignature=d=>d.variants.map(v=>v.py+' — '+v.ru+' ['+v.sources.map(e=>e.course+' L'+e.lesson).join(', ')+']').join(' / ');
const decisionFile=JSON.parse(read('docs/panda-vocabulary-semantic-decisions.json'));
assert.equal(decisionFile.schema,1);
assert(Array.isArray(decisionFile.decisions));
const decisions=new Map();
for(const d of decisionFile.decisions){
 assert(typeof d.key==='string'&&typeof d.signature==='string'&&typeof d.note==='string'&&d.note.trim()&&['same','contextual','sense-extension','orthography'].includes(d.status));
 assert(!decisions.has(d.key),'Duplicate editorial decision '+d.key);
 decisions.set(d.key,d);
}
for(const d of semanticCandidates){
 const decision=decisions.get(d.key);
 if(decision&&decision.signature===semanticSignature(d)){
  d.status='reviewed';d.decision=decision.status;d.note=decision.note;
 }
}
const semanticPending=semanticCandidates.filter(d=>d.status!=='reviewed');
const report={schema:3,semanticCandidates,semanticPending,scope:'Explicit course targets, not learner mastery. Phrase substring matches require human review. Legacy sources are not fully classified.',coverage,errors,counts:{entries:entries.length,uniqueTargets:registry.length,uniqueWordCardKeys:new Set(entries.filter(isWord).map(e=>e.key)).size,duplicateNew:duplicateNew.length,unresolvedReview:unresolvedReview.length,phraseCandidates:phraseCandidates.length,semanticCandidates:semanticCandidates.length,semanticReviewed:semanticCandidates.length-semanticPending.length,semanticPending:semanticPending.length},duplicateNew,withinLesson,unresolvedReview,phraseCandidates,registry};
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'registry.json'),JSON.stringify(report,null,2)+'\n');
const lines=['# Panda vocabulary audit','',...Object.entries(report.counts).map(([k,v])=>'- '+k+': '+v),'','## Source coverage',...coverage.map(c=>'- '+c.course+' L'+c.lesson+': '+c.status+' ('+(c.rows||0)+') '+c.source),'','## Duplicate declarations',...duplicateNew.map(d=>'- '+d.entry.zh+' — '+d.entry.course+' L'+d.entry.lesson+'; first: '+d.first.course+' L'+d.first.lesson),'','## Unresolved reviews',...unresolvedReview.map(e=>'- '+e.zh+' — '+e.course+' L'+e.lesson),'','## Manual phrase review',...phraseCandidates.map(d=>'- '+d.entry.zh+': '+d.examples.map(e=>e.course+' L'+e.lesson+' '+e.zh).join(' / ')),'','## Semantic review candidates (not confirmed errors)',...semanticCandidates.map(d=>'- '+d.key+': '+semanticSignature(d)+' — '+(d.status==='reviewed'?'reviewed ('+d.decision+'): '+d.note:'NEEDS REVIEW'))];
fs.writeFileSync(path.join(out,'report.md'),lines.join('\n')+'\n');
console.log(JSON.stringify(report.counts));console.log(lines.join('\n'));for(const e of errors)console.error(e);
const blocking=duplicateNew.filter(d=>d.entry.course===S2&&d.entry.lesson>=7).length+withinLesson.filter(e=>e.course===S2&&e.lesson>=7).length+unresolvedReview.filter(e=>e.course===S2&&e.lesson>=7).length;
if(errors.length||blocking||semanticPending.length)process.exitCode=1;
