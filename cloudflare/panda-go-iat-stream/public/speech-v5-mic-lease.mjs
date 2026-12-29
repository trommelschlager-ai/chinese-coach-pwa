// Session-owned microphone. Recorder windows are still separate; no recording
// while Panda speaks. Keep the input route open between turns to avoid repeated
// headset route switching. Release explicitly on pause, hangup or page hiding.
export function createCallMicLease(open){
 let stream=null,pending=null,generation=0;
 const stop=s=>s?.getTracks().forEach(t=>t.stop());
 const live=s=>s?.getAudioTracks().some(t=>t.readyState==='live');
 function release(){generation++;stop(stream);stream=null;pending=null;}
 function acquire(){
  if(live(stream))return Promise.resolve(stream);
  if(pending)return pending;
  stop(stream);stream=null;
  const token=generation;
  let task;
  task=Promise.resolve().then(open).then(s=>{
   if(token!==generation){stop(s);throw Error('microphone-lease-cancelled');}
   if(!live(s)){stop(s);throw Error('microphone-not-live');}
   stream=s;return s;
  }).finally(()=>{if(pending===task)pending=null;});
  pending=task;return task;
 }
 return Object.freeze({acquire,release});
}
