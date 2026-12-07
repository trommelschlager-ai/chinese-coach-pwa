/* Panda Street HSK2 Engine 1.0 — pure shared learning rules; no artwork, audio or DOM. */
(function(root){
 'use strict';
 function missing(requirements){return requirements.filter(row=>!row[0]);}
 function matchTokens(pieces,indices,target){
  if(!Array.isArray(pieces)||!Array.isArray(indices)||!Array.isArray(target)||indices.length!==target.length||new Set(indices).size!==indices.length)return false;
  return indices.every((index,i)=>Number.isInteger(index)&&index>=0&&index<pieces.length&&pieces[index]===target[i]);
 }
 function report(checks,results){
  const groups={};for(let i=0;i<checks.length;i++){const kind=checks[i].kind,r=results[i],g=groups[kind]||(groups[kind]={total:0,assessed:0,first:0,practice:0,deferred:0});g.total++;if(r==='first'||r==='retry'){g.assessed++;if(r==='first')g.first++;}if(r==='practice')g.practice++;if(r==='deferred')g.deferred++;}
  const totals=Object.values(groups).reduce((a,g)=>({assessed:a.assessed+g.assessed,first:a.first+g.first}),{assessed:0,first:0});return {...totals,groups};
 }
 function completed(items,records,key){return items.every((_,i)=>records?.[key(i)]===true);}
 function normalize(text){return String(text??'').normalize('NFC').replace(/[\s\p{P}]/gu,'');}
 function shuffleIndices(length,random=Math.random){const out=Array.from({length},(_,i)=>i);for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
 function firstResult(errors,index){return errors?.[index]?'retry':'first';}
 function newExam(version){return {version,index:0,results:{},errors:{},pieces:[],answers:[],passed:false};}
 function restoreExam(raw,version,tasks){const e=newExam(version);if(!raw||raw.version!==version)return e;const valid=new Set(['first','retry','practice','deferred']);while(e.index<tasks.length&&valid.has(raw.results?.[e.index])){const k=tasks[e.index].kind,v=raw.results[e.index];if(k==='pronounce'?!['practice','deferred'].includes(v):!['first','retry'].includes(v)&&!(k==='listen'&&v==='deferred'))break;e.results[e.index++]=v;}e.errors=raw.errors&&typeof raw.errors==='object'?{...raw.errors}:{};e.passed=e.index===tasks.length;return e;}
 function finishExam(e,tasks,result){const q=tasks[e.index];if(!q)return false;const allowed=q.kind==='pronounce'?['practice','deferred']:q.kind==='listen'?['first','retry','deferred']:['first','retry'];if(!allowed.includes(result))return false;e.results[e.index++]=result;e.pieces=[];e.answers=[];e.passed=e.index===tasks.length;return true;}
 function validateLesson(pack){
  const errors=[];const need=(ok,message)=>{if(!ok)errors.push(message)};const text=v=>typeof v==='string'&&v.trim().length>0;const triple=v=>Array.isArray(v)&&v.length>=3&&v.slice(0,3).every(text);
  if(!pack||typeof pack!=='object')return ['lesson object required'];
  need(pack.schema===1,'unsupported schema');need(Number.isInteger(pack.number)&&pack.number>=1&&pack.number<=10,'lesson number');need(pack.id==='street-hsk2-l'+pack.number,'lesson id');need(triple(pack.title),'title: Chinese, pinyin, Russian');need(text(pack.storageKey),'storage key');
  for(const key of ['words','phrases','grammar','listening','tones','dialogue','builder','exam'])need(Array.isArray(pack[key])&&pack[key].length>0,'missing '+key);
  for(const key of ['words','phrases'])for(const x of pack[key]||[])need(triple(x),key+': incomplete translation');
  for(const q of pack.listening||[])need(Array.isArray(q.lines)&&q.lines.length>0&&q.lines.every(text)&&text(q.answer),'listening: missing transcript or answer');
  for(const t of pack.tones||[])need(text(t.zh)&&text(t.py)&&text(t.ru),'tones: incomplete phrase');
  const expected={word:2,grammar:2,listen:2,build:2,pronounce:1,talk:1},actual={};const exam=Array.isArray(pack.exam)?pack.exam:[];
  need(exam.length===10,'exam must contain ten tasks');
  for(const q of exam){if(!q||typeof q!=='object'){errors.push('invalid exam task');continue;}actual[q.kind]=(actual[q.kind]||0)+1;need(Object.hasOwn(expected,q.kind)&&text(q.q),'unknown exam task or empty prompt');if(['word','grammar','listen'].includes(q.kind))need(Array.isArray(q.choices)&&q.choices.length>=2&&q.choices.every(text)&&new Set(q.choices).size===q.choices.length&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<q.choices.length,'exam: invalid choices');if(q.kind==='listen')need(text(q.audio),'exam: missing audio text');if(q.kind==='build'){const pool=Array.isArray(q.pieces)?q.pieces.slice():[];const target=Array.isArray(q.target)?q.target:[];need(target.length>0&&pool.length>target.length&&target.every(x=>{const i=pool.indexOf(x);if(i<0)return false;pool.splice(i,1);return true;}),'exam: invalid builder tokens');}if(q.kind==='pronounce')need(text(q.zh)&&text(q.py),'exam: missing pronunciation phrase');}
  for(const [k,n] of Object.entries(expected))need(actual[k]===n,'exam: wrong count for '+k);
  return errors;
 }
 // Reserved integration contract only. Existing lesson calls do not use this.
 const callContract=Object.freeze({version:1,methods:Object.freeze(['start','reply','end','getState']),events:Object.freeze(['prompt','feedback','ended','error']),required:false});
 root.PandaStreetEngine=Object.freeze({version:'1.0.0',missing,matchTokens,report,completed,normalize,shuffleIndices,firstResult,newExam,restoreExam,finishExam,validateLesson,callContract});
})(globalThis);
