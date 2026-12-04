import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocalChineseStream,transcribeLocalChinese,disposeLocalChinese} from '../assets/panda-tone-local-asr-v1.mjs';

let created=0;
class SlowRecognizer{
 constructor(){created++;this.handlers={};this.removed=false}
 on(name,callback){this.handlers[name]=callback}
 setWords(){}
 acceptWaveformFloat(){setTimeout(()=>{if(!this.removed)this.handlers.partialresult?.({result:{partial:'早上'}})},2500)}
 retrieveFinalResult(){queueMicrotask(()=>{if(!this.removed)this.handlers.result?.({result:{text:'早上 好',result:[{conf:.96}]}})})}
 remove(){this.removed=true}
}
class Model{
 constructor(){this.KaldiRecognizer=SlowRecognizer}
 on(name,callback){if(name==='load')queueMicrotask(()=>callback({result:true}))}
 terminate(){}
}
const samples=new Float32Array(16000).fill(.05);
test('V19 slow recognizer: streaming and independent batch fallback',async()=>{
 globalThis.Vosk={Model};
 try{
  const stream=createLocalChineseStream();
  stream.push(samples,16000);
  const primary=await transcribeLocalChinese(samples,16000,{allowed:['早上好'],streamedPrimary:stream.finish()});
  assert.equal(primary.text,'早上好');
  assert.equal(primary.timing.streaming,true);
  assert.equal(created,1,'Slow but valid stream must not be discarded');
  const batch=await transcribeLocalChinese(samples,16000,{allowed:['早上好'],streamedPrimary:new Promise(r=>setTimeout(()=>r(null),1500))});
  assert.equal(batch.text,'早上好');
  assert.equal(batch.timing.streaming,false);
  assert.equal(created,2,'Batch must receive its own time budget after the delayed stream');
 }finally{disposeLocalChinese();delete globalThis.Vosk}
});
