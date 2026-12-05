import {describeRecordedSignal,quietRetryInput} from './panda-tone-quiet-retry-v1.mjs';
import {createToneEndpoint,trimToneMargins} from './panda-tone-endpoint-v1.mjs?v=13';
import {callToneTarget} from './panda-ai-call-tone-targets-v1.mjs?v=17';
// Only temporary local audio, after existing speech consent. Never upload,
// persist, or use these measurements to decide if an answer is correct.
export function createCallToneCapture({onChange=()=>{}}={}){
 let enabled=true,active=null,seq=0,worker=null,workerTimer=0;
 let result={id:0,status:'idle',grade:null,canAffectProgress:false};
 const publish=(status,extra={})=>{result={...extra,id:seq,status,grade:null,canAffectProgress:false};onChange(result)};
 function release(session){
  clearTimeout(session.timer);clearInterval(session.endpointTimer);try{if(session.pcmNode)session.pcmNode.onaudioprocess=null;session.pcmNode?.disconnect();session.pcmMute?.disconnect();session.endpointSource?.disconnect();session.endpointAnalyser?.disconnect();session.endpointContext?.close().catch(()=>{})}catch{}
  try{if(session.recorder?.state!=='inactive')session.recorder?.stop()}catch{}
  session.stream?.getTracks().forEach(t=>t.stop());
 }
 function cancelCapture(){if(active){const s=active;active=null;s.discard=true;s.chunks=[];s.onCancel?.();release(s);if(result.status==='recording')publish('unavailable',{reason:'cancelled'})}}
 function terminateWorker(){clearTimeout(workerTimer);worker?.terminate();worker=null}
 function reset(){cancelCapture();terminateWorker();seq++;publish('idle')}
 function setEnabled(value){enabled=!!value;reset();return enabled}
 async function begin({onVoiceEnd=null,onPCM=null,onCancel=null}={}){
  reset();if(!enabled)return false;
  if(!globalThis.MediaRecorder||!globalThis.Worker||!navigator.mediaDevices?.getUserMedia||!(globalThis.AudioContext||globalThis.webkitAudioContext)){publish('unavailable',{reason:'unsupported-device'});return false}
  const s={id:seq,discard:false,chunks:[],recorder:null,stream:null,timer:0,startedAt:null,onCancel};active=s;
  let timeout=0;
  try{
   const request=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
   // If permission resolves after a timeout or cancel, release those tracks.
   request.then(stream=>{if(active!==s||s.discard)stream.getTracks().forEach(t=>t.stop())}).catch(()=>{});
   const stream=await Promise.race([request,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('microphone-timeout')),5000)})]);
   clearTimeout(timeout);
   if(active!==s||s.discard){stream.getTracks().forEach(t=>t.stop());return false}
   s.stream=stream;s.recorder=new MediaRecorder(stream);
   // Load pitch code while the learner speaks, rather than after ASR finishes.
   try{worker=new Worker(new URL('./panda-ai-call-tone-worker-v1.mjs?v=22',import.meta.url),{type:'module'})}catch{}
   s.recorder.ondataavailable=e=>{if(!s.discard&&e.data?.size)s.chunks.push(e.data)};
   s.recorder.onerror=()=>{if(active===s){cancelCapture();publish('unavailable',{reason:'capture-error'})}};
   s.recorder.start(250);s.startedAt=performance.now();s.timer=setTimeout(()=>{if(active===s){cancelCapture();publish('unavailable',{reason:'capture-too-long'})}},17500);
   publish('recording');
   if(onVoiceEnd){try{const C=globalThis.AudioContext||globalThis.webkitAudioContext;const ctx=onPCM?new C({sampleRate:16000}):new C();s.endpointContext=ctx;s.endpointSource=ctx.createMediaStreamSource(stream);s.endpointAnalyser=ctx.createAnalyser();s.endpointAnalyser.fftSize=1024;s.endpointSource.connect(s.endpointAnalyser);
   // Feed the existing microphone to a silent PCM tap, not a second capture.
   if(onPCM&&ctx.createScriptProcessor){try{s.pcmNode=ctx.createScriptProcessor(4096,1,1);s.pcmMute=ctx.createGain();s.pcmMute.gain.value=0;s.pcmNode.onaudioprocess=e=>{if(active===s&&!s.discard)onPCM(e.inputBuffer.getChannelData(0),ctx.sampleRate)};s.endpointSource.connect(s.pcmNode);s.pcmNode.connect(s.pcmMute);s.pcmMute.connect(ctx.destination)}catch{}}
   const buf=new Float32Array(1024),endpoint=createToneEndpoint();ctx.resume().catch(()=>{});s.endpointTimer=setInterval(()=>{if(active!==s||ctx.state!=='running')return;s.endpointAnalyser.getFloatTimeDomainData(buf);let sum=0;for(const x of buf)sum+=x*x;if(endpoint(Math.sqrt(sum/buf.length),performance.now())){clearInterval(s.endpointTimer);onVoiceEnd()}},50)}catch{}}
   return true;
  }catch{clearTimeout(timeout);if(active===s){cancelCapture();publish('unavailable',{reason:'capture-unavailable'})}return false}
 }
 async function analyze(blob,id,target,referenceOnly=false,manual=false,local=null,endedAt=performance.now(),timing={}){
  const elapsed=()=>Math.round(performance.now()-endedAt);
  let context=null,rawContour=[],previewDone=Promise.resolve(),previewTimer=0,signal=null;
  try{
   if(!blob.size)throw Error('empty-recording');
   const C=globalThis.AudioContext||globalThis.webkitAudioContext;
   context=new C({sampleRate:16000});
   const decoded=await context.decodeAudioData(await blob.arrayBuffer());
   if(id!==seq||!enabled)return;
   if(decoded.duration>18||decoded.duration<.12)throw Error('unsupported-duration');
   const rawSamples=Float32Array.from(decoded.getChannelData(0));
   const samples=local?trimToneMargins(rawSamples,decoded.sampleRate):rawSamples;
   signal=describeRecordedSignal(samples,decoded.sampleRate,decoded.duration);
   const decodeMs=elapsed();
   worker??=new Worker(new URL('./panda-ai-call-tone-worker-v1.mjs?v=22',import.meta.url),{type:'module'});
   const job=worker;const copy=Float32Array.from(samples);
   let finishPreview;previewDone=new Promise(resolve=>{finishPreview=resolve;previewTimer=setTimeout(resolve,2000)});
   const handlePreview=data=>{if(data?.phase!=='preview')return false;clearTimeout(previewTimer);rawContour=Array.isArray(data.contour)?data.contour:[];if(worker===job&&id===seq&&enabled&&rawContour.length>1)publish('processing',{phrase:'',rawContour,referenceOnly:true,...timing,decodeMs,pitchMs:data.pitchMs,previewMs:elapsed()});finishPreview();return true;};
   job.onmessage=e=>handlePreview(e.data);job.onerror=()=>{clearTimeout(previewTimer);finishPreview()};
   job.postMessage({phase:'prepare',preview:!!local,sampleRate:decoded.sampleRate,samples:copy},[copy.buffer]);if(!local){clearTimeout(previewTimer);finishPreview()}
   let contentAccepted=false,asrMs=null,transcriptMs=null,candidate=null,recognizedText=null,asrTiming=null;
   if(local){const t=performance.now();let transcript=await local.recognize(samples,decoded.sampleRate);
    if(local.retryQuiet===true&&transcript.timing?.engine==='sherpa-zipformer-zh-14m'&&!transcript.text&&!transcript.candidate&&id===seq&&enabled&&local.valid()){
     const retry=quietRetryInput(rawSamples,samples,decoded.sampleRate);
     if(retry){const retryStart=performance.now();try{const second=await local.recognize(retry.samples,decoded.sampleRate);transcript={...second,confidence:null,timing:{...transcript.timing,retryMs:Math.round(performance.now()-retryStart),passes:2,retryGain:retry.gain,retryRestoredMargins:retry.restored}};}catch{transcript={...transcript,timing:{...transcript.timing,retryMs:Math.round(performance.now()-retryStart),passes:2,retryFailed:true}};}}
    }asrMs=Math.round(performance.now()-t);asrTiming=transcript.timing??null;if(id!==seq||!enabled||!local.valid())return;candidate=transcript.candidate?.text||null;recognizedText=transcript.text;target=callToneTarget(candidate||recognizedText);referenceOnly=!!candidate||!Number.isFinite(transcript.confidence)||transcript.confidence<.85;transcriptMs=elapsed();contentAccepted=local.onTranscript(transcript)===true;if(!target){await previewDone;if(id!==seq||!enabled)return;terminateWorker();publish('unavailable',{phrase:recognizedText,reason:recognizedText?'unsupported-phrase':'asr-no-text',signal,rawContour,candidate,recognizedText,referenceOnly:true,...timing,decodeMs,asrMs,asrTiming,transcriptMs,analysisMs:elapsed()});return;}}
   // Record actual signal characteristics for diagnosis only. No grade from volume.
   signal??=describeRecordedSignal(samples,decoded.sampleRate,decoded.duration);
   const complete=(data)=>{if(worker!==job)return;terminateWorker();if(id===seq&&enabled)publish(data?.status==='measured'?'measured':'unavailable',{phrase:target.zh,syllables:Array.isArray(data?.syllables)?data.syllables:[],reason:data?.status==='measured'?null:data?.reason||'worker-error',voicedFrames:data?.voicedFrames??0,evidence:data?.evidence??null,signal:{...signal,gain:data?.gain??1},boundaries:'estimated',referenceOnly,manual,contentAccepted,...timing,decodeMs,asrMs,asrTiming,transcriptMs,pitchMs:data?.pitchMs??null,analysisMs:elapsed(),candidate,recognizedText,rawContour})};
   job.onmessage=e=>{if(!handlePreview(e.data))complete(e.data)};job.onerror=()=>complete({reason:'worker-error'});
   workerTimer=setTimeout(()=>complete({reason:'worker-timeout'}),20000);
   job.postMessage({phase:'align',text:local?(candidate||recognizedText||target.zh):target.zh});
  }catch(error){await previewDone;if(id===seq&&enabled){terminateWorker();const code=String(error?.message||'');const asrError=/^asr-[a-z-]+$/.test(code)?code:'unknown';publish('unavailable',{phrase:target?.zh||'',reason:local?'local-asr-failed':'decode-or-worker',asrError:local?asrError:null,signal,rawContour,manual,referenceOnly:true,...timing,analysisMs:elapsed()})}}
  finally{if(local&&local.valid())local.onDone();if(context)try{await context.close()}catch{}}
 }
 function finish(text,confidence,referenceOnly=false,local=null,endReason='manual'){
  const endedAt=performance.now();
  const s=active;active=null;
  if(!s){if(enabled&&result.status!=='unavailable')publish('unavailable',{reason:'empty-recording'});if(local&&local.valid())local.onDone();return;}
  const target=callToneTarget(text);
  // Preserve the measured audio even when ASR is uncertain; do not claim its text is verified.
  const manual=referenceOnly;
  referenceOnly=referenceOnly||!Number.isFinite(confidence)||confidence<.85;
  if(!target&&!local){s.discard=true;release(s);publish('unavailable',{reason:'unsupported-phrase'});return}
  const timing={recordingMs:s.startedAt===null?null:Math.round(endedAt-s.startedAt),endReason};
  clearTimeout(s.timer);publish('processing',{phrase:target?.zh||'',referenceOnly,manual,...timing});
  const rec=s.recorder;
  if(!rec||rec.state==='inactive'){s.discard=true;release(s);publish('unavailable',{reason:'empty-recording',manual,referenceOnly,phrase:target?.zh||''});if(local&&local.valid())local.onDone();return}
  let stopTimer=setTimeout(()=>{s.discard=true;s.chunks=[];if(seq===s.id&&enabled)publish('unavailable',{reason:'capture-timeout',manual,referenceOnly,phrase:target?.zh||''});if(local&&local.valid())local.onDone()},3000);
  rec.onstop=()=>{clearTimeout(stopTimer);if(s.discard||seq!==s.id||!enabled){s.chunks=[];return}const blob=new Blob(s.chunks,{type:rec.mimeType});s.chunks=[];analyze(blob,s.id,target,referenceOnly,manual,local,endedAt,timing)};
  release(s);
 }
 function unavailable(reason){if(!enabled)return;cancelCapture();terminateWorker();seq++;publish('unavailable',{reason});}
 return Object.freeze({begin,finish,finishLocal:(local,endReason)=>finish('',null,false,local,endReason),loading:()=>{reset();publish('loading')},cancelCapture,reset,setEnabled,unavailable,isEnabled:()=>enabled,hasCapture:()=>!!active,snapshot:()=>result});
}
