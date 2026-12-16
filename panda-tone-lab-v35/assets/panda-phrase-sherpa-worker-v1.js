// V34 experimental Sherpa-ONNX worker, no network audio upload.
// Official sherpa-onnx v1.12.36 WASM API. Model is in same-origin .data.
'use strict';
let recognizer=null;
const folder=new URL('https://raw.githubusercontent.com/trommelschlager-ai/chinese-coach-pwa/e4dcdd9af7b690b85a991961773daa5f56628e1d/',self.location.href);
var Module={
 locateFile:(path)=>new URL(path,folder).href,
 print:()=>{},printErr:()=>{},
 onAbort:()=>self.postMessage({type:'fatal',code:'asr-sherpa-abort'}),
 onRuntimeInitialized:()=>{
  try{
   const callHotwords=['你好','您好','你好啊','你好呀','早上好','早安','中午好','下午好','晚上好','老师好','你好吗','我很好','我叫安东','谢谢','再见'].join('\n');
   const callConfig={featConfig:{sampleRate:16000,featureDim:80},modelConfig:{transducer:{encoder:'./encoder.onnx',decoder:'./decoder.onnx',joiner:'./joiner.onnx'},paraformer:{encoder:'',decoder:''},zipformer2Ctc:{model:''},nemoCtc:{model:''},toneCtc:{model:''},tokens:'./tokens.txt',numThreads:1,provider:'cpu',debug:0,modelType:'',modelingUnit:'cjkchar',bpeVocab:''},decodingMethod:'modified_beam_search',maxActivePaths:4,enableEndpoint:1,rule1MinTrailingSilence:2.4,rule2MinTrailingSilence:1.2,rule3MinUtteranceLength:20,hotwordsFile:'',hotwordsScore:1.5,hotwordsBuf:callHotwords,hotwordsBufSize:new TextEncoder().encode(callHotwords).length,ctcFstDecoderConfig:{graph:'',maxActive:3000},ruleFsts:'',ruleFars:''};
   recognizer=createOnlineRecognizer(Module,callConfig);
   if(!recognizer?.handle)throw Error('recognizer');
   self.postMessage({type:'ready',engine:'sherpa-zipformer-zh-14m'});
  }catch{self.postMessage({type:'fatal',code:'asr-sherpa-init'});}
 }
};
self.onmessage=({data})=>{
 if(data?.type!=='decode')return;
 const {id,samples,sampleRate}=data;
 let stream=null;
 try{
  if(!recognizer||!(samples instanceof Float32Array)||!Number.isFinite(sampleRate)||sampleRate<8000||sampleRate>48000||samples.length<sampleRate*.12||samples.length>sampleRate*18)throw Error('input');
  const start=performance.now();
  stream=recognizer.createStream();
  if(!stream?.handle)throw Error('stream');
  const block=Math.round(sampleRate*.32);
  const drain=()=>{while(recognizer.isReady(stream))recognizer.decode(stream);};
  for(let i=0;i<samples.length;i+=block){
   stream.acceptWaveform(sampleRate,samples.subarray(i,i+block));drain();
  }
  // The final context lets a streaming model decode the last short chunk.
  stream.acceptWaveform(sampleRate,new Float32Array(Math.round(sampleRate*.6)));
  stream.inputFinished();drain();
  const r=recognizer.getResult(stream);
  self.postMessage({type:'result',id,text:String(r?.text||'').replace(/\s+/gu,''),tokens:Array.isArray(r?.tokens)?r.tokens:null,timestamps:Array.isArray(r?.timestamps)?r.timestamps:null,decodeMs:Math.round(performance.now()-start)});
 }catch{self.postMessage({type:'error',id,code:'asr-sherpa-decode'});}
 finally{try{stream?.free();}catch{}}
};
async function checkedScript(name,hash){
 const response=await fetch(new URL(name,folder),{mode:'cors',credentials:'omit'});
 if(!response.ok)throw Error('asr-script-download');
 const bytes=await response.arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(digest!==hash)throw Error('asr-script-checksum');
 return URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));
}
(async()=>{
 let scripts=[];
 try{
  scripts=await Promise.all([
   checkedScript('sherpa-onnx-asr.js','d51ae8e8b756ee5e53423ffada0c9702973f154f561aca7984fe0b12f4060178'),
   checkedScript('sherpa-onnx-wasm-main-asr.js','78368cb91bc91919d12b5facd50db5af0289538761d3eeaa657cabe23b8d436b')
  ]);
  importScripts(...scripts);
 }catch{self.postMessage({type:'fatal',code:'asr-sherpa-load'});}
 finally{scripts.forEach(s=>URL.revokeObjectURL(s));}
})();
