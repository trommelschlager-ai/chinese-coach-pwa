import {callToneTarget} from './panda-ai-call-tone-targets-v1.mjs?v=context-coverage-v2';
// Only temporary local audio, after existing speech consent. Never upload or
// persist it. Tone hints are display-only and never decide whether an answer passes.
export function createCallToneCapture({onChange=()=>{},gradeEnabled=false}={}){
 gradeEnabled=!!gradeEnabled;
 let enabled=true,active=null,seq=0,worker=null,workerTimer=0,resolveWorker=null;
 let result={id:0,status:'idle',grade:null,canAffectProgress:false};
 const publish=(status,extra={})=>{result={...extra,id:seq,status,grade:null,canAffectProgress:false};onChange(result)};
 function release(session){
  clearTimeout(session.timer);
  try{if(session.recorder?.state!=='inactive')session.recorder?.stop()}catch{}
  session.stream?.getTracks().forEach(t=>t.stop());
 }
 function cancelCapture(){if(active){const s=active;active=null;s.discard=true;s.chunks=[];release(s);if(result.status==='recording')publish('unavailable',{reason:'cancelled'})}}
 function terminateWorker(){clearTimeout(workerTimer);worker?.terminate();worker=null;const finish=resolveWorker;resolveWorker=null;finish?.();}
 function reset(){cancelCapture();terminateWorker();seq++;publish('idle')}
 function setEnabled(value){enabled=!!value;reset();return enabled}
 async function begin(){
  reset();if(!enabled)return false;
  if(!globalThis.MediaRecorder||!globalThis.Worker||!navigator.mediaDevices?.getUserMedia||!(globalThis.AudioContext||globalThis.webkitAudioContext)){publish('unavailable',{reason:'unsupported-device'});return false}
  const s={id:seq,discard:false,chunks:[],recorder:null,stream:null,timer:0};active=s;
  let timeout=0;
  try{
   const request=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
   // If permission resolves after a timeout or cancel, release those tracks.
   request.then(stream=>{if(active!==s||s.discard)stream.getTracks().forEach(t=>t.stop())}).catch(()=>{});
   const stream=await Promise.race([request,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('microphone-timeout')),5000)})]);
   clearTimeout(timeout);
   if(active!==s||s.discard){stream.getTracks().forEach(t=>t.stop());return false}
   s.stream=stream;s.recorder=new MediaRecorder(stream);
   s.recorder.ondataavailable=e=>{if(!s.discard&&e.data?.size)s.chunks.push(e.data)};
   s.recorder.onerror=()=>{if(active===s){cancelCapture();publish('unavailable',{reason:'capture-error'})}};
   s.recorder.start(250);s.timer=setTimeout(()=>{if(active===s){cancelCapture();publish('unavailable',{reason:'capture-too-long'})}},17500);
   publish('recording');return true;
  }catch{clearTimeout(timeout);if(active===s){cancelCapture();publish('unavailable',{reason:'capture-unavailable'})}return false}
 }
 async function analyze(blob,id,target,referenceOnly=false,manual=false,gradeEligible=false,asrTiming=null,recovery='unchanged'){
  let context=null;
  try{
   if(!blob.size)throw Error('empty-recording');
   const C=globalThis.AudioContext||globalThis.webkitAudioContext;
   context=new C({sampleRate:16000});
   const decoded=await context.decodeAudioData(await blob.arrayBuffer());
   if(id!==seq||!enabled)return;
   if(decoded.duration>18||decoded.duration<.12)throw Error('unsupported-duration');
   const samples=Float32Array.from(decoded.getChannelData(0));
   // Record actual signal characteristics for diagnosis only. No grade from volume.
   let peak=0,sum=0;for(const sample of samples){peak=Math.max(peak,Math.abs(sample));sum+=sample*sample;}
   const signal={duration:Math.round(decoded.duration*10)/10,peakDb:Math.round(20*Math.log10(Math.max(peak,1e-8))),rmsDb:Math.round(10*Math.log10(Math.max(sum/samples.length,1e-16)))};
   worker=new Worker(new URL('./panda-ai-call-tone-worker-v1.mjs?v=context-coverage-v2',import.meta.url),{type:'module'});
   const job=worker;
   const complete=(data)=>{
    if(worker!==job)return;
    terminateWorker();
    if(id!==seq||!enabled)return;
    // Retain only the real preview contour of this exact recording if
    // syllable refinement times out or lacks boundary evidence.
    const freshPitch=Array.isArray(data?.pitch)?data.pitch:[];
    const previewPitch=result.provisional&&result.phrase===target.zh&&Array.isArray(result.pitch)?result.pitch:[];
    const pitch=freshPitch.length?freshPitch:previewPitch;
    publish(data?.status==='measured'||pitch.length?'measured':'unavailable',{
     phrase:target.zh,syllables:Array.isArray(data?.syllables)?data.syllables:[],pitch,
     reason:data?.status==='measured'?null:data?.reason||'worker-error',
     voicedFrames:data?.voicedFrames??0,signal:{...signal,gain:data?.gain??1},boundaries:'estimated',boundarySource:data?.boundarySource??null,referenceOnly,manual
    });
   };
   await new Promise(resolve=>{
    resolveWorker=resolve;
    job.onmessage=e=>complete(e.data);job.onerror=()=>complete({reason:'worker-error'});
    workerTimer=setTimeout(()=>complete({reason:'worker-timeout'}),target.rawOnly?5500:20000);
    job.postMessage({text:target.zh,rawOnly:target.rawOnly===true,gradeEligible,asrTiming,recovery,sampleRate:decoded.sampleRate,samples},[samples.buffer]);
   });
  }catch{if(id===seq&&enabled)publish('unavailable',{phrase:target.zh,reason:'decode-or-worker',manual,referenceOnly})}
  finally{if(context)try{await context.close()}catch{}}
 }
 function finish(text,confidence,referenceOnly=false,manual=referenceOnly){
  const s=active;active=null;
  if(!s){if(enabled&&result.status!=='unavailable')publish('unavailable',{reason:'empty-recording'});return;}
  const target=callToneTarget(text,{fallback:!referenceOnly});
  // Preserve the measured audio even when ASR is uncertain; do not claim its text is verified.
  referenceOnly=referenceOnly||!Number.isFinite(confidence)||confidence<.85;
  if(!target){s.discard=true;release(s);publish('unavailable',{reason:'unsupported-phrase'});return}
  clearTimeout(s.timer);publish('processing',{phrase:target.zh,referenceOnly,manual});
  const rec=s.recorder;
  if(!rec||rec.state==='inactive'){s.discard=true;release(s);publish('unavailable',{reason:'empty-recording',manual,referenceOnly,phrase:target.zh});return}
  let stopTimer=setTimeout(()=>{s.discard=true;s.chunks=[];if(seq===s.id&&enabled)publish('unavailable',{reason:'capture-timeout',manual,referenceOnly,phrase:target.zh})},3000);
  const gradeEligible=gradeEnabled&&!referenceOnly&&!manual;
  rec.onstop=()=>{clearTimeout(stopTimer);if(s.discard||seq!==s.id||!enabled){s.chunks=[];return}const blob=new Blob(s.chunks,{type:rec.mimeType});s.chunks=[];analyze(blob,s.id,target,referenceOnly,manual,gradeEligible)};
  release(s);
 }
 function fromRecording(blob,text,{rawOnly=false,retainPitch=false,asrTiming=null,recovery='unchanged'}={}){
  if(!enabled)return;
  const provisional=retainPitch&&result.pitch?.length?result.pitch:null;
  reset();
  const target=rawOnly?{zh:'',rawOnly:true}:callToneTarget(text,{fallback:true});
  if(!target||!blob?.size){publish('unavailable',{reason:'empty-recording'});return;}
  // Use the same clip as local recognition. The transcript still needs confirmation
  // and this visualization is never a pronunciation grade.
  publish('processing',{phrase:target.zh,referenceOnly:true,manual:false,...(provisional?{pitch:provisional,provisional:true}:{})});
  return analyze(blob,seq,target,true,false,false,asrTiming,recovery);
 }
 function previewRecording(blob){
  if(!enabled||!blob?.size)return null;
  const finished=fromRecording(blob,'',{rawOnly:true});
  const ticket=seq;
  return (text,options={})=>{
   const target=callToneTarget(text,{fallback:true});
   if(!target?.zh)return;
   Promise.resolve(finished).then(()=>{
    if(!enabled||seq!==ticket)return;
    if(target.rawOnly){
     // This exact recording already has a measured whole-phrase contour.
     // Associate it with its transcript without running the worker again.
     publish(result.status,{...result,phrase:target.zh,referenceOnly:true});
    }else fromRecording(blob,text,{...options,retainPitch:true});
   });
  };
 }
 function unavailable(reason){if(!enabled)return;cancelCapture();terminateWorker();seq++;publish('unavailable',{reason});}
 return Object.freeze({begin,finish,fromRecording,previewRecording,cancelCapture,reset,setEnabled,unavailable,isEnabled:()=>enabled,hasCapture:()=>!!active,snapshot:()=>result});
}

