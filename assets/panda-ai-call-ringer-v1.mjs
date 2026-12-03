// Original short call melody (not speech, no third-party media).
// Browsers may require a gesture for sound and vibration. Always stop on exit.
export function createCallRinger({soundEnabled=()=>true,vibrationEnabled=()=>true,onBlocked=()=>{},onVibration=()=>{},onStop=()=>{},AudioContextClass=globalThis.AudioContext||globalThis.webkitAudioContext,vibrate=pattern=>globalThis.navigator?.vibrate?.(pattern)}={}){
 let context=null,interval=0,expiry=0,active=false,nodes=new Set();
 const notes=[523.25,659.25,783.99,659.25,587.33,698.46,880,698.46];
 function clearNotes(){
  for(const node of nodes){try{node.stop();node.disconnect()}catch{}}
  nodes.clear();
 }
 function tick(){
  if(!active)return;
  if(vibrationEnabled()){try{onVibration(vibrate([180,120,180,120,300])===true)}catch{onVibration(false)}}else onVibration(null);
  if(!soundEnabled()||context?.state!=='running')return;
  const start=context.currentTime+.035;
  notes.forEach((f,i)=>{
   const oscillator=context.createOscillator(),gain=context.createGain(),t=start+i*.19;
   oscillator.type='sine';oscillator.frequency.value=f;
   gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.22,t+.024);gain.gain.exponentialRampToValueAtTime(.001,t+.16);
   oscillator.connect(gain);gain.connect(context.destination);nodes.add(oscillator);
   oscillator.onended=()=>{nodes.delete(oscillator);try{oscillator.disconnect();gain.disconnect()}catch{}};
   oscillator.start(t);oscillator.stop(t+.18);
  });
 }
 function stop(){
  const wasActive=active;active=false;clearInterval(interval);clearTimeout(expiry);clearNotes();if(wasActive)onStop();
  try{vibrate(0)}catch{}
  const old=context;context=null;if(old)try{Promise.resolve(old.close()).catch(()=>{})}catch{}
 }
 function start(){
  stop();active=true;
  if(soundEnabled()&&AudioContextClass){
   try{
    const c=new AudioContextClass();context=c;
    if(c.state==='running')onBlocked(false);
    else{
     onBlocked(true);
     Promise.resolve(c.resume()).then(()=>{if(active&&context===c){onBlocked(c.state!=='running');if(c.state==='running'){clearInterval(interval);clearNotes();tick();interval=setInterval(tick,2800)}}}).catch(()=>{if(active&&context===c)onBlocked(true)});
    }
   }catch{onBlocked(true)}
  }else if(soundEnabled())onBlocked(true);else onBlocked(false);
  tick();interval=setInterval(tick,2800);expiry=setTimeout(stop,30000);
 }
 return Object.freeze({start,stop,isActive:()=>active});
}
