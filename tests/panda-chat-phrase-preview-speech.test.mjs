import test from 'node:test';
import {strict as assert} from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1-phrase-preview-dec13.mjs',import.meta.url),'utf8');
const unit=source.slice(source.indexOf('async function startRecognition('),source.indexOf('// One-tap practice guide.'));
function harness(){
 const message={value:'',focus(){}}, composer={value:''}, failures=[],submitted=[], notes=[];
 let timerId=0;
 const timers=new Map();
 class Speech {
  start(){this.onstart();this.onaudiostart();this.onspeechstart();}
  stop(){}
 }
 const ctx=vm.createContext({
  setTimeout:(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId},clearTimeout:id=>timers.delete(id),
  window:{SpeechRecognition:Speech,isSecureContext:true},location:{},isPandaPersonalPhraseChat:()=>true,
  state:{active:false,speechConsent:true,confidence:null}, isExpectedNoviceReply:()=>false, cancelStandaloneTone(){},callPilot:false,callConnected:false, localCallTask:null,singleBrowserMic:false,callTone:null,recognition:null,epoch:0,micActivatedAt:0,androidCall:false,noviceCall:false,reserveAction:false, skipCallToneOnce:false,toneMicConflict:false,
  finalizeSpeech:null,watchdog:null,speechEndTimer:null,recognitionEndTimer:null,$:id=>id==='pg346-input'?composer:message,
  stopRecognition(){const c=ctx;c.recognition=null;c.state.active=false;c.finalizeSpeech=null;timers.clear()},
  cancelFollowup(){},stopAudio(){},hideMicRecovery(){},updateMic(){},pose(){},note:s=>notes.push(s),showMicRecovery:s=>failures.push(s),
  clarificationLine(){},play(){},hsk2:{openChat:true},entry:{},lessonQuestion(){},beginnerSpeechCandidate(){},
  selectPandaSpeech563:r=>({text:r[0].transcript,confidence:r[0].confidence}),
  submit:t=>submitted.push(t)
 });
 vm.runInContext(unit,ctx);
 const deliver=(recognizer,text,isFinal)=>{const r=[{transcript:text,confidence:0.94}];r.isFinal=isFinal;recognizer.onresult({results:[r]});};
 return {ctx, message, composer, failures,submitted, notes, timers, deliver, advance(ms){for(const [id,t] of [...timers])if(t.ms<=ms&&timers.delete(id))t.fn();}};
}
test('preview asks for interim and shows a final as an editable draft, never auto-sends',async()=>{
 const h=harness();await h.ctx.startRecognition();
 const r=h.ctx.recognition;assert.equal(r.interimResults,true);
 h.deliver(r,'我对中国历史感兴趣。',true);
 assert.equal(h.ctx.state.speechSignal.text,'我对中国历史感兴趣。');
 assert.equal(h.message.value,'我对中国历史感兴趣。');
 assert.deepEqual(h.submitted,[]);
});
test('missing final does not lose a real interim result arriving before onend',async()=>{
 const h=harness();await h.ctx.startRecognition();
 const r=h.ctx.recognition;h.deliver(r,'我打算去西安。',false);r.onend();h.advance(5000);
 assert.equal(h.ctx.state.speechSignal?.text,'我打算去西安。');
 assert.deepEqual(h.submitted,[]);assert.equal(h.failures.length,0);
});
test('empty recognition reports failure without fabricating a transcript',async()=>{
 const h=harness();await h.ctx.startRecognition();h.ctx.recognition.onend();h.advance(5000);
 assert.equal(h.ctx.state.speechSignal,undefined);assert.equal(h.ctx.state.active,false);assert.equal(h.failures.length,1);
});
test('voice recognition does not overwrite a draft edited while recording',async()=>{
 const h=harness();await h.ctx.startRecognition();h.composer.value='我正在打字';
 h.deliver(h.ctx.recognition,'我对中国历史感兴趣。',true);
 assert.equal(h.composer.value,'我正在打字');assert.equal(h.ctx.state.speechSignal,undefined);assert.equal(h.notes.at(-1),'Текст уже изменился, не заменяю его расшифровкой.');
});

test('no-speech after an actual interim still offers that draft',async()=>{
 const h=harness();await h.ctx.startRecognition();
 const r=h.ctx.recognition;h.deliver(r,'我打算去西安。',false);r.onerror({error:'no-speech'});
 assert.equal(h.ctx.state.speechSignal?.text,'我打算去西安。');assert.equal(h.failures.length,0);
});
