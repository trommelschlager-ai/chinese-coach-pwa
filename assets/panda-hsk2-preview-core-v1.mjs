import {resolveContextSpeech} from './panda-context-asr-v1.mjs?v=603';
import {matchCourseHint} from './panda-go-call-hints-v1.mjs?v=go-learned-hints-v2';
import {chooseReviewedAlternative,reviewedBeginnerReply,classifyStudyReason} from './panda-call-beginner-replies-v1.mjs?v=study-reasons-dec14';
import {offerPandaMicRecovery} from './panda-call-mic-recovery-v1.mjs';
import {isLocalCallVoiceEnabled} from './panda-call-voice-engine-v1.mjs';
import {resolveLessonCall,lessonCallQuestions,acceptsLessonReply,isLessonCallQuestion} from './panda-ai-lesson-call-v1.mjs?v=go-learned-hints-v2';
import {isBeginnerGreeting,beginnerSpeechCandidate,prepareBeginnerReserve,recordBeginnerReserve,transcribeBeginnerReserve} from './panda-ai-beginner-speech-v1.mjs?v=asr-606';
import {callToneTarget} from './panda-ai-call-tone-targets-v1.mjs?v=context-coverage-v2';
import {basicChatTurn} from './panda-basic-chat-v1.mjs?v=1';
import {beginnerFragmentModel,courseFragmentModel,movieChoiceAnswer,normalizeAnswer} from './panda-hsk2-basic-context-v1.mjs?v=5';
import {saveGrammarReview,readDayReview,getReviewCardLine,dueDayReview,dayReviewStats,practiceDayReview,clearDayReview,fullDayAnswer} from './panda-hsk2-day-understanding-v1.mjs?v=7';
import {friendlyIntroduction,everydayMeaning} from './panda-everyday-meaning-v515.mjs?v=543';
import {respondToNaturalStatement,respondToVisibleContext,dialogueContextFromQuestion,respondToCourseCityQuestion,respondToCourseFamilyQuestion,respondToCourseWorkStudyQuestion,respondToCourseRoutineQuestion,respondToCourseFoodShopQuestion,respondToCourseWellbeing,respondToCourseSocialTravel} from './panda-natural-statements-v552.mjs?v=context-everyday-v1';
import {clarificationLine} from './panda-clarification-map-v504.mjs?v=505';
import {pickCoursePrompt,courseCoverage,coursePromptBank} from './panda-hsk1-questions-v281.mjs?v=409';
// One conversation surface, existing character rig and exact existing audio only.
import {withPracticeGreeting,GREETINGS} from './panda-live-greetings.mjs?v=live7';
import {lookupPilotAudio,lookupPandaVoiceClip} from './panda-hsk2-preview-audio-v1.mjs?v=546';
import {createCallToneCapture} from './panda-ai-call-tone-capture-v1.mjs?v=trace-612';
import {lookupClassicHintAudio} from './panda-ai-call-hint-audio-v1.mjs?v=go-learned-hints-v2';
import {HSK2_TOPICS} from './panda-hsk2-brain-data-v1.mjs';
import {getTopic,replyHSK2,knownHSK2,prompt,line as hsk2Line,norm as hsk2Norm} from './panda-hsk2-brain-v1.mjs?v=523';
import {PILOT_LINES,verifyAnswerFor,normalize} from './panda-voice-pilot-engine.mjs?v=live6';
import {CONVERSATIONS,selectConversation} from './panda-live-lessons.mjs?v=live6';
import {ENVELOPES} from './panda-live-envelope.mjs?v=live6';
import {createPandaRig} from './panda-live-rig.mjs';
import {prepareConversation,interpretUtterance,replyToExtraSpeech,extraExamples} from './panda-live-conversation-v266.mjs?v=270';
import {answerCurriculumQuestion} from './panda-curriculum-tutor.mjs';
import {validatedVariants,readMistakes,noteMistake,hardestMistake,clearReviewedMistake} from './panda-live-practice.mjs?v=265';
import {accessibleLessons,answerNonStop} from './panda-nonstop-v267.mjs?v=270';
import {choosePracticePrompt} from './panda-live-prompts-v270.mjs?v=270';
import {answerLive,analyzeLearner,nextTopicPrompt} from './panda-live-dialogue-v272.mjs?v=536';
import {recordedPandaAnswer} from './panda-recorded-qa-v358.mjs?v=381';
import {availableAskGroups} from './panda-ask-catalog-v326.mjs?v=436';
import {dailyQuestions,checkDayAnswer,dailyFinal} from './panda-hsk2-day-coach-v1.mjs?v=398';
import {interpretWorkReply,addPersonalFollowup} from './panda-context-flow-v376.mjs?v=376';
import {correctCommonPhrase} from './panda-chat-corrections-v377.mjs?v=377';
import {explainPandaAnswer441} from './panda-error-coach-v441.mjs?v=441';
import {correctPandaGrammarV2} from './panda-grammar-hsk12-v2.mjs?v=2';
import {isCalendarRoundFinished} from './panda-calendar-literal-v383.mjs?v=405';
import {coherentPandaFollowup} from './panda-nonstop-continuity-v425.mjs?v=425';
import {continueFamilyAfterAnswer} from './panda-family-turn-v426.mjs?v=427';
import {enrichConversation430} from './panda-conversation-memory-v430.mjs?v=430';
import {enrichTopics431} from './panda-topic-memory-v431.mjs?v=431';
import {mergePandaFacts435,refineFollowup435} from './panda-natural-memory-v435.mjs?v=435';
import {readSharedPandaProfile,saveSharedPandaProfile} from './panda-cross-character-memory-v1.mjs';

const $=id=>document.getElementById(id);
const storage=(()=>{try{return localStorage}catch{return null}})();
const curriculum=window.PANDA_HSK1_FOUNDATIONS||[];
const dayParams=new URLSearchParams(location.search);
const dayLaunch=dayParams.get('practice')==='day';
// Match the standalone garden chat; lesson, call and legacy playback keep their defaults.
const gardenChat=location.pathname.endsWith('/panda-voice-pilot.html')&&dayParams.get('call')!=='1'&&!['scenario','practice','from'].some(k=>dayParams.has(k))&&dayParams.get('garden')!=='0';
const lessonCall=resolveLessonCall(location.search);
const callPilot=!!lessonCall;
// Diagnostic transport is optional and must never block core startup or offline use.
const diagnostic=(()=>{
 const mark=()=>{try{return performance.now()}catch{return NaN}};
 let target=null,queue=[];
 const enabled=globalThis.PANDA_DIAGNOSTICS?.enabled===true&&typeof globalThis.PANDA_DIAGNOSTICS?.projectToken==='string'&&!!globalThis.PANDA_DIAGNOSTICS.projectToken;
 if(enabled)import('./panda-posthog-diagnostics-v1.mjs?v=dialog-recovery-dec14').then(({pageDiagnostics})=>{
  target=pageDiagnostics(callPilot?'call':'chat');for(const event of queue)target.emit(...event);queue=[];
 }).catch(()=>{queue=[];});
 return {mark,elapsed:start=>mark()-start,emit:(...event)=>{if(target)target.emit(...event);else if(enabled&&queue.length<16)queue.push(event)}};
})();
const noviceCall=lessonCall?.level===1;
const openWithoutConfirm=callPilot&&location.pathname.endsWith('/panda-voice-pilot.html');
const continuousFirstCall=openWithoutConfirm&&lessonCall.level===1&&lessonCall.lesson===1&&dayParams.get('continuous')!=='0';
let callIntro='',introTimer=0,lessonOpening=null,voiceTurn=0;
const wellbeingReply=text=>/^(?:(?:你好|您好|嗨|哈喽))?(?:我)?(?:今天|最近)?(?:也)?(?:非常好|很好|挺好(?:的)?|还好|还行(?:吧)?|很不错|还不错|不错|好|一般(?:般)?|不好|不太好|不怎么好|不舒服|有点累|很累|累|有点忙|很忙)(?:谢谢(?:你)?)?(?:你呢|您呢)?$/u.test(normalize(text));
// A reciprocal question is a valid conversational turn even during the greeting.
function answerFirstCallQuestion(input){
 // Polite 您 and 你 share the same dialogue intent, never rewrite the transcript.
 const key=normalize(input).replace(/^您/u,'你');
 let reply=null,spoken=null;
 if(/^(?:你好吗|你今天好吗|你怎么样|你今天怎么样|你最近怎么样|你呢|您好吗)$/.test(key)){
  reply={hanzi:'我很好，谢谢！你呢？',pinyin:'Wǒ hěn hǎo, xièxie! Nǐ ne?',ru:'У меня всё хорошо, спасибо! А у тебя?'};
 }else if(/^(?:你的爱好是什么|你爱好是什么|爱好是什么|你有什么爱好)$/.test(key)){
  reply={hanzi:'我的爱好是听音乐。',pinyin:'Wǒ de àihào shì tīng yīnyuè.',ru:'Моё хобби — слушать музыку.'};
 }else if(/^你(?:每天)?(?:学|学习)中文吗$/.test(key)){
  reply={hanzi:'我每天学习中文。',pinyin:'Wǒ měitiān xuéxí Zhōngwén.',ru:'Я каждый день изучаю китайский.'};
 }else if(/^你是老师(?:吗)?$/.test(key)){
  reply={hanzi:'我是老师。',pinyin:'Wǒ shì lǎoshī.',ru:'Я учитель.'};
 }else{
  const known=recordedPandaAnswer(input,state.allowed?.length?state.allowed:[1]);
  if(known?.kind==='question'){reply=known.reply;spoken=known.spoken;}
 }
 if(!reply||!lookupPandaVoiceClip(reply.hanzi))return false;
 clearTimeout(introTimer);callIntro='';state.mode='nonstop';state.done=false;state.fullAnswer=null;
 state.prompt=null;state.awaitQuestion=true;state.turns=(state.turns||0)+1;
 learner(input,spoken);voiceTurn++;say(reply,true);note('Панда ответила на твой вопрос.');return true;
}
function finishCallIntro(){
 if(!callIntro||!callConnected)return;
 clearTimeout(introTimer);stopRecognition();stopAudio();
 callIntro='';
 if(noviceCall&&!lessonRound&&conversation.lines[2]&&['你好','你好吗'].includes(normalize(lessonOpening?.panda||lessonOpening?.hanzi))){
  state.step=2;lessonOpening=conversation.lines[state.step];
 }
 const next=lessonOpening||conversation.lines[state.step];
 if(next){voiceTurn++;say(next,false);note('');play(next);}else{voiceTurn++;note('Не найден следующий вопрос. Нажми «Подсказка» или начни звонок заново.');}
}
function introSpeech(line,next){
 const phase=callIntro;let advanced=false;
 const advance=()=>{
  if(advanced||callIntro!==phase||!callConnected)return;
  advanced=true;clearTimeout(introTimer);next();
 };
 say(line,false);
 clearTimeout(introTimer);
 // No missing playback callback may trap a live call in its introduction.
 introTimer=setTimeout(advance,6500);
 play(line,0,()=>{if(advanced||callIntro!==phase||!callConnected)return;clearTimeout(introTimer);introTimer=setTimeout(advance,240);});
}
function askWellbeing(){
 if(!callIntro||!callConnected)return;
 callIntro='answer';
 const variant=lessonCall.level===2&&introVariant%2&&lookupPandaVoiceClip('你今天好吗？');
 const line=variant?{hanzi:'你今天好吗？',pinyin:'Nǐ jīntiān hǎo ma?',ru:'Как ты сегодня?'}:{hanzi:'你好吗？',pinyin:'Nǐ hǎo ma?',ru:'Как дела?'};
 say(line,false);note('');play();
}
let introVariant=0;
function startCallIntro(){
 if(!openWithoutConfirm){play();return;}
 lessonOpening=current();callIntro='greeting';
 try{introVariant=Number(localStorage.getItem('panda-go-call-intro-v1'))||0;localStorage.setItem('panda-go-call-intro-v1',String((introVariant+1)%2));}catch{}
 const variant=(lessonCall.level>1||lessonCall.lesson>1)&&introVariant%2&&lookupClassicHintAudio('你好呀！');
 const hello=variant?{hanzi:'你好呀！',pinyin:'Nǐ hǎo ya!',ru:'Привет!',classicHint:true}:{hanzi:'你好！',pinyin:'Nǐ hǎo!',ru:'Привет!'};
 introSpeech(hello,askWellbeing);
}

const lessonRound=lessonCall?.kind==='guided'?lessonCallQuestions(lessonCall):null;
let lessonRoundIndex=0;
const lessonQuestion=()=>lessonRound?.[lessonRoundIndex];
function showLessonQuestion(kind=null){
 const q=lessonQuestion();
 if(!q){state.done=true;say({hanzi:'很好！',pinyin:'Hěn hǎo!',ru:'Хорошо!',audioKey:'很好！'},true,null,kind);
  note('Диалог завершён. Тоны не оценивались.');return;}
 say(q,!!kind,null,kind);
 note('Вопрос '+(lessonRoundIndex+1)+' из '+lessonRound.length+' · '+lessonCall.title);
}
function submitLessonRound(input){
 const q=lessonQuestion();if(!q)return;
 const ok=acceptsLessonReply(q,input);
 const ex=matchCourseHint(q.hanzi,input,q.level)||q.example;
 learner(input,normalize(input)===normalize(ex.zh)?{known:true,pinyin:ex.py,translation:ex.ru}:null);
 if(ok){lessonRoundIndex++;happy();showLessonQuestion('correct');}
 else{note(openWithoutConfirm?(normalize(q.hanzi)==='你有几个朋友'&&/^我要/u.test(normalize(input))?'Панда спрашивает, сколько у тебя друзей. Начни с 我有…':'Попробуй ответить ещё раз или открой подсказку.'):'Не получилось сопоставить ответ с вопросом. Открой «Подсказку» или попробуй другую фразу.');pose('retry');}
}
let reserveState='off',reserveLoaded=false,localCallTask=null;
const androidCall=callPilot&&(/Android/i.test(navigator.userAgent)||navigator.userAgentData?.platform==='Android');
const singleBrowserMic=!!lessonCall&&androidCall;
// Explicit A/B pilot: never open two microphone captures on Android.
const fastBrowserPilot=singleBrowserMic&&dayParams.get('fastAsr')==='1'&&!!(window.SpeechRecognition||window.webkitSpeechRecognition);
let reserveAction=false,courseLocalMicEnabled=false,heldMic=null,voiceHelp='',emptyTurns=0;
function clearVoiceHelp(){voiceHelp='';emptyTurns=0;}
function heldVoiceFailure(reason){
 voiceHelp=reason;
 note(({silent:'Не услышала фразу. Можно повторить или ответить текстом.',empty:'Не разобрала слова. Можно повторить или ответить текстом.',loading:'Распознаватель ещё загружается. Ответь текстом или попробуй голосом чуть позже.',failed:'Распознавание недоступно. Можно ответить текстом.',timeout:'Не удалось разобрать фразу вовремя. Можно повторить или ответить текстом.'})[reason]);
}

// A transient empty transcription must not silently park a hands-free call.
function recoverContinuousVoice(reason){
 if(!continuousFirstCall||!callConnected||!micAlive(heldMic)||document.hidden||!['silent','empty','timeout'].includes(reason))return false;
 if(emptyTurns>=2)return false;
 emptyTurns++;voiceHelp='';voiceTurn++;
 // Keep the current question visible. The voiceTurn change rearms the
 // existing hands-free loop without playing a repetitive failure recording.
 note('Повтори фразу.');
 return true;
}
// A quiet recording window is not a failed spoken answer. Continue waiting
// while the learner's explicit hands-free choice and live track remain valid.
function resumeQuietWindow(){
 if(!continuousFirstCall||!callConnected||document.hidden||!micAlive(heldMic))return false;
 const count=(heldMic.quietWindows||0)+1;
 heldMic.quietWindows=count;
 if(count>6)return false;
 voiceHelp='';voiceTurn++;note('Слушаю. Говори, когда будешь готов.');return true;
}
// Recover a transient recorder failure once, without reopening the microphone.
// A dead track or repeated failure still requires a deliberate user action.
function recoverHeldCapture(){
 if(!continuousFirstCall||!callConnected||document.hidden||!micAlive(heldMic)||heldMic.captureRetries>=1)return false;
 heldMic.captureRetries=1;voiceHelp='';voiceTurn++;note('Восстанавливаю запись…');return true;
}
const canHoldMic=()=>!fastBrowserPilot&&openWithoutConfirm&&window.isSecureContext&&!!navigator.mediaDevices?.getUserMedia&&!!globalThis.MediaRecorder;
const micAlive=session=>session?.stream?.getAudioTracks().some(track=>track.readyState==='live');
function releaseHeldMic(){
 const s=heldMic;heldMic=null;
 s?.stream?.getTracks().forEach(track=>track.stop());
 s?.context?.close().catch(()=>{});
}
async function enableHeldMic(){
 if(!canHoldMic()||!callConnected||document.hidden||state.done||state.dayDone)return false;
 if(micAlive(heldMic))return true;
 if(heldMic)return false;
 const s={stream:null,context:null};heldMic=s;clearVoiceHelp();note('Подключаю микрофон…');
 try{const C=window.AudioContext||window.webkitAudioContext;if(C){s.context=new C();s.context.resume().catch(()=>{});}}catch{}
 let timer=0;
 try{
  // Android Chrome can switch playback to communications when processing
  // effects are requested. This call never records during Panda playback,
  // so prefer untreated mono on Android, without reopening the stream.
  const audioOptions=androidCall?{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}:
   {channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true};
  const request=navigator.mediaDevices.getUserMedia({audio:audioOptions});
  request.then(stream=>{if(heldMic!==s)stream.getTracks().forEach(track=>track.stop())},()=>{});
  const stream=await Promise.race([request,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('mic-timeout')),6500)})]);
  if(heldMic!==s||!callConnected||document.hidden){stream.getTracks().forEach(track=>track.stop());return false;}
  s.stream=stream;
  stream.getAudioTracks().forEach(track=>track.addEventListener('ended',()=>{
   if(heldMic!==s)return;releaseHeldMic();stopRecognition();note('Микрофон отключился. Нажми «Говорить», чтобы подключить его снова.');
  },{once:true}));
  if(!micAlive(s))throw Error('mic-ended');
  note('Микрофон включён.');return true;
 }catch{
  if(heldMic===s){releaseHeldMic();note('Не удалось открыть микрофон. Проверь разрешение в Chrome.');}
  return false;
 }finally{clearTimeout(timer);}
}

const canUseCourseLocalMic=()=>!fastBrowserPilot&&noviceCall&&singleBrowserMic&&!!callTone?.isEnabled()&&!!navigator.mediaDevices?.getUserMedia&&!!globalThis.MediaRecorder;

let toneMicConflict=false,finalizeSpeech=null,standaloneToneTimer=0,skipCallToneOnce=false,callSpeechDraft=null,callSpeechDraftId=0,callSpeechLast="";
// Record tone job timings only, never phrase, pitch values, or audio.
const singlePassTone=dayParams.get('toneSinglePass')==='1';
let toneDiagnosticJob=null;
function toneDiagnosticChange(result){
 try{
  if(toneDiagnosticJob&&(toneDiagnosticJob.id!==result.id||result.status==='idle')){
   diagnostic.emit('tone_cancelled',toneDiagnosticJob.engine,diagnostic.elapsed(toneDiagnosticJob.start),'aborted');toneDiagnosticJob=null;
  }
  if(result.status==='processing'&&!toneDiagnosticJob){
   const engine=result.phrase?'tone_syllables':'tone_raw';
   toneDiagnosticJob={id:result.id,engine,start:diagnostic.mark()};diagnostic.emit('tone_start',engine);
  }else if(toneDiagnosticJob&&['measured','unavailable'].includes(result.status)){
   const job=toneDiagnosticJob;toneDiagnosticJob=null;
   diagnostic.emit(result.status==='measured'?'tone_ready':'tone_failure',job.engine,diagnostic.elapsed(job.start),result.status==='measured'?undefined:result.reason?.includes('timeout')?'timeout':result.reason==='empty-recording'?'empty':'failed');
  }
 }catch{}
}
const callTone=callPilot&&dayParams.get('tone')!=='0'?createCallToneCapture({gradeEnabled:lessonCall.level===1&&lessonCall.lesson===1,onChange:toneDiagnosticChange}):null;
if(callTone){const consent=document.querySelector('#speech-dialog p');if(consent)consent.textContent='На Android с включёнными тонами одна запись используется и для графика, и для распознавания на устройстве (первая загрузка около 38 МБ). В обычном режиме браузер может отправлять звук своей внешней службе. Если включена диагностика тонов, Panda Go временно записывает звук в памяти устройства для локального анализа. Запись не отправляется Panda Go на сервер и не сохраняется после обработки.';}
let callConnected=false,callSeq=0,callRate=1,callSinkId='';
let callVoice=null,callHints=null,callUtterance=null;
if(callPilot){try{callHints=await import('./panda-ai-classic-hints-v2.mjs?v=go-learned-hints-v2')}catch{}}
if(callPilot){try{const {createClassicCallVoice}=await import('./panda-ai-call-voice-v1.mjs?v=3');callVoice=createClassicCallVoice({pilot:true,stopMic:()=>stopRecognition(),onUtterance:line=>{callUtterance=line},onState:kind=>{document.documentElement.dataset.callVoice=kind}})}catch{document.documentElement.dataset.callVoice='unavailable'}}
function playCallLine(line,kind){
 if(!callPilot||!callConnected||!kind||!callVoice){if(line)play(line);return;}
 stopRecognition();stopAudio();const token=callSeq;
 const spoken=line?.hanzi||line?.panda||'';
 const diagnosticStart=diagnostic.mark();diagnostic.emit('audio_start','classic');
 callVoice.playTurn({event:{mode:'classic',level:lessonCall.level,kind,confirmed:kind==='correct'},line,rate:callRate}).then(result=>{
  if(token===callSeq)diagnostic.emit('audio_turn_end','classic',diagnostic.elapsed(diagnosticStart),result.status==='missing-line'?'missing':result.status==='failed'?'failed':undefined);
   if(token===callSeq&&callConnected&&spoken&&['missing-line','failed'].includes(result.status)&&(lookupPandaVoiceClip(spoken)||lookupPandaVoiceClip(line.audioKey)))play(line);
 }).catch(()=>{if(token===callSeq)diagnostic.emit('audio_failure','classic',diagnostic.elapsed(diagnosticStart),'failed');if(token===callSeq&&callConnected&&spoken&&(lookupPandaVoiceClip(spoken)||lookupPandaVoiceClip(line.audioKey)))play(line)});
}
// Online-only experiment. The default route never loads the new modules.
// No personal profile or microphone data is stored by the semantic pilot.
// Standard home entry uses reviewed free chat; semantic=0 is an explicit rollback route.
const semanticRequested=dayParams.get('semantic')!=='0'&&!['practice','scenario','from','topic','lesson'].some(k=>dayParams.has(k));
let semanticPilot=null,semanticMetadata=null,semanticContinues=false,expressionSequence=0;
const semanticFreeChat=()=>!!semanticPilot&&!state.dayMode&&entry.beginnerGreeting&&hsk2?.id===101&&hsk2.openChat===true&&state.mode==='nonstop';
function resetSemanticPilot(){semanticPilot?.reset();semanticContinues=false;state.fullAnswer=null;}
function observeSemanticPanda(line,owned=line?.analysis?.semanticPilot===true){
 if(semanticFreeChat())semanticPilot.observePanda({hanzi:line.hanzi||line.panda,pinyin:line.pinyin,ru:line.ru},{continuesLearnerTurn:semanticContinues,legacyFamily:!owned});
 semanticContinues=false;
}
const dayMini=Math.min(2,Math.max(0,Number(dayParams.get('mini'))||0));
const rig=createPandaRig($('character'),$('panda-canvas'));
let conversation,base,audio=null,audioFrame=0,audioBufferTimer=0,recognition=null,epoch=0,watchdog,speechEndTimer,recognitionEndTimer,poseTimer,followupTimer;
let memoryAudioURL=null;
let pandaVisualAudioLevel=0; // Read-only signal for the approved face animation.
let micActivatedAt=0; // Guard the first seconds of a new recording against accidental second taps.
const state={mode:'short',step:0,done:false,slow:false,allowed:[],cursor:0,askedInTopic:0,prompt:null,display:null,history:[],discussed:new Set(),questions:[],answers:[],awaitQuestion:false,speechConsent:false,active:false,hint:false,confidence:null,reviewStep:null,topic:1,lockedTopic:null,pendingAudioReply:null,fullAnswer:null,turns:0,profile:readSharedPandaProfile(storage),followup:null,speechSignal:null,dayMode:dayLaunch,dayMini,dayStep:0,dayDone:false,dayResumeStep:null};
// Cache verified question groups while the same HSK lessons are unlocked.
let cachedAskGroupsKey='',cachedAskGroups=[];
function topicCatalogGroups(){
 const key=state.allowed.join(',')+'|'+new Date().toDateString();
 if(key!==cachedAskGroupsKey){
  cachedAskGroups=availableAskGroups(state.allowed,curriculum,new Date()).map(g=>({...g,questions:g.questions.map(q=>({...q,...(normalize(q.hanzi)==='你今天好吗'?{pinyin:'Nǐ jīntiān hǎo ma?'}:{}),hasReplyAudio:!!lookupPandaVoiceClip(q.hanzi)}))}));
  cachedAskGroupsKey=key;
 }
 return cachedAskGroups;
}
const current=()=>state.display;
const lesson=()=>state.mode==='nonstop'?(state.topic||state.prompt?.line.lesson||conversation.id):conversation.id;
function note(text){$('status').textContent=text||''}
function pose(value){clearTimeout(poseTimer);rig.setState(value)}
function happy(){pose('happy');poseTimer=setTimeout(()=>pose('idle'),1300)}
function stopAudio(){if(callVoice){callSeq++;callVoice.cancel()}const a=audio;audio=null;clearTimeout(audioBufferTimer);cancelAnimationFrame(audioFrame);if(a){a.onplaying=a.onended=a.onerror=a.onpause=a.onwaiting=a.onstalled=a.onloadedmetadata=a.ontimeupdate=a.onseeked=a.oncanplay=null;a.pause()}if(memoryAudioURL){URL.revokeObjectURL(memoryAudioURL);memoryAudioURL=null;}$('hear').classList.remove('playing');rig.setLevel(0);pandaVisualAudioLevel=0;if($('character').dataset.state==='talking')pose('idle')}
function stopRecognition(){cancelLocalCallTask();finalizeSpeech=null;cancelStandaloneTone();callTone?.cancelCapture();clearTimeout(watchdog);clearTimeout(speechEndTimer);clearTimeout(recognitionEndTimer);epoch++;const r=recognition;recognition=null;state.active=false;micActivatedAt=0;if(r){r.onstart=r.onaudiostart=r.onspeechstart=r.onspeechend=r.onresult=r.onerror=r.onend=r.onnomatch=null;try{r.abort()}catch{}}if($('character').dataset.state==='listening')pose('idle');updateMic()}
function updateMic(){$('mic').setAttribute('aria-pressed',String(state.active));$('mic').textContent=state.active?'■':'🎙';$('mic').setAttribute('aria-label',state.active?'Остановить распознавание':'Ответить Панде голосом')}
let blockedPlayback=null;
function play(entry=null,retry=0,onComplete=null){
 if(callPilot&&!callConnected)return;
 blockedPlayback=null;
 const currentLine=entry||current();
 const replyKey=normalize(currentLine?.hanzi||currentLine?.panda||'');
 const resumingMissedReply=!!state.pendingAudioReply&&replyKey===state.pendingAudioReply;
 const localMemoryBlob=!callPilot&&(currentLine?.memoryAudio instanceof Blob?currentLine.memoryAudio:(entry?.analysis?.kind==='reviewed-memory'&&normalize(current()?.hanzi)===replyKey?current()?.memoryAudio:null));
 const part=(callPilot&&entry?.classicHint===true?lookupClassicHintAudio(currentLine?.hanzi):null)||lookupPandaVoiceClip(currentLine?.hanzi||currentLine?.panda)||lookupPandaVoiceClip(currentLine?.audioKey);
 if(!part&&!localMemoryBlob){if(callPilot&&callConnected&&callVoice&&isLocalCallVoiceEnabled()&&(currentLine?.hanzi||currentLine?.panda)){playCallLine(currentLine,'neutral');return}stopAudio();note('Для этой точной фразы пока нет загруженной MP3-записи.');onComplete?.();return}
 stopRecognition();stopAudio();
 const src=localMemoryBlob?(memoryAudioURL=URL.createObjectURL(localMemoryBlob)):part.src,begin=localMemoryBlob?0:Number(part.start)||0,end=localMemoryBlob?null:Number.isFinite(part.end)?Number(part.end):null;
 const diagnosticStart=diagnostic.mark();diagnostic.emit('audio_start','mp3');let firstPlaying=true;
 const a=new Audio(new URL(src,document.baseURI).href);audio=a;a.playbackRate=callPilot?callRate:state.slow?.8:1;a.preload='auto';if(callPilot){a.muted=!!callVoice?.isMuted();if(callSinkId&&typeof a.setSinkId==='function')Promise.resolve(a.setSinkId(callSinkId)).catch(()=>{})}
 if('preservesPitch' in a)a.preservesPitch=true;
 const envelope=end===null?ENVELOPES[src]:null,valid=()=>audio===a;
 if(gardenChat)window.dispatchEvent(new CustomEvent('panda-ai-garden-voice',{detail:a}));
 // Every indexed phrase is now its own MP3; playback starts at zero.
 a.muted=callPilot?!!callVoice?.isMuted():false;a.volume=1;
 const animate=()=>{if(!valid()||a.paused||a.ended)return;pandaVisualAudioLevel=Math.max(0,Math.min(1,envelope?envelope.levels[Math.floor(a.currentTime/envelope.binSeconds)]||0:.5+.5*Math.sin(a.currentTime*23)));rig.setLevel(pandaVisualAudioLevel);audioFrame=requestAnimationFrame(animate)};
 a.onplaying=()=>{if(valid()){if(firstPlaying){firstPlaying=false;diagnostic.emit('audio_playing','mp3',diagnostic.elapsed(diagnosticStart));}if(callPilot)window.dispatchEvent(new CustomEvent('panda-ai-classic-voice-playing',{detail:a}));clearTimeout(audioBufferTimer);pose('talking');$('hear').classList.add('playing');if(/^(Нажми динамик|Браузер не включил звук|Запись не загрузилась|Не удалось перейти|Загрузка аудио|Повторная загрузка аудио)/.test($('status').textContent))note('');animate()}};
 const waitForAudio=()=>{if(!valid())return;diagnostic.emit('audio_wait','mp3',diagnostic.elapsed(diagnosticStart));cancelAnimationFrame(audioFrame);pose('idle');note('Загрузка аудио задерживается…');clearTimeout(audioBufferTimer);audioBufferTimer=setTimeout(()=>{if(valid()&&!retryExact())failed('Аудио не загрузилось за 10 секунд. Нажми 🔊 на реплике Панды или проверь интернет.')},10000)};
 a.onwaiting=waitForAudio;
 a.onstalled=waitForAudio;
 a.onpause=()=>{if(valid()){cancelAnimationFrame(audioFrame);pose('idle')}};
 const finished=()=>{if(valid()){diagnostic.emit('audio_end','mp3',diagnostic.elapsed(diagnosticStart));stopAudio();if(onComplete){onComplete();return;}if(resumingMissedReply)state.pendingAudioReply=null;
   if(state.dayMode&&state.dayResumeStep===state.dayStep&&!state.dayDone){
    const prompt=state.prompt?.line;state.dayResumeStep=null;
    if(prompt){state.display=prompt;render();note('Продолжай HSK2 «Мой день»: ответь на учебный вопрос.');}
    return;
   }
   if(entry&&replyKey===opening.audioKey&&hsk2&&state.history.length===2){play();return;}
   if((!entry||resumingMissedReply)&&state.followup)scheduleFollowup(1200);
  }};
 a.onended=finished;
 a.ontimeupdate=()=>{if(valid()&&end!==null&&a.currentTime>=end-.025)finished()};
 const failed=message=>{if(!valid())return;diagnostic.emit('audio_failure','mp3',diagnostic.elapsed(diagnosticStart),'failed');stopAudio();
  if(state.mode==='nonstop'&&state.followup){if(continuousFirstCall)scheduleFollowup(900);else{state.pendingAudioReply=replyKey;clearTimeout(followupTimer);}}
  note(message);onComplete?.();
 };
 const retryExact=()=>{
  if(!valid()||!semanticFreeChat()||retry!==0||document.hidden)return false;
  // One fresh attempt at the identical approved clip. No new voice.
  stopAudio();try{a.removeAttribute('src');a.load()}catch{}
  note('Повторная загрузка аудио…');play(entry,1,onComplete);return true;
 };
 a.onerror=()=>{
  if(!valid()||retryExact())return;
  failed('Запись не загрузилась. Нажми 🔊 на реплике Панды, чтобы продолжить.');
 };
 a.play().catch(error=>{
  if(!valid())return;
  const mediaFailure=['NotSupportedError','NetworkError','EncodingError'].includes(error?.name);
  if(mediaFailure&&retryExact())return;
  if(mediaFailure){failed('Запись не загрузилась. Нажми 🔊 на реплике Панды, чтобы продолжить.');return}
  blockedPlayback=entry||currentLine;failed('Браузер не включил звук автоматически. Нажми 🔊 на реплике Панды, чтобы продолжить.');
 });
}
function cancelFollowup(){clearTimeout(followupTimer);state.followup=null;state.pendingAudioReply=null}
function scheduleFollowup(delay=4500){clearTimeout(followupTimer);if(!state.followup)return;followupTimer=setTimeout(()=>{if(state.pendingAudioReply)return;if(state.mode!=='nonstop'||document.hidden||document.querySelector('dialog[open]')||document.activeElement===$('message')&&$('message').value){scheduleFollowup(1200);return}if(audio||callVoice?.isBusy()||(continuousFirstCall&&(state.active||localCallTask))){scheduleFollowup(900);return}const prompt=state.followup;state.followup=null;if(continuousFirstCall&&!automaticCallQuestion(prompt)){if(!askNext('neutral'))voiceTurn++;return}state.prompt={line:prompt};state.awaitQuestion=false;state.topic=prompt.lesson;state.questions.push(prompt.hanzi);if(state.questions.length>50)state.questions.shift();showLearnerFeedback(null);say(prompt);note('Твой ответ? Можно также задать свой вопрос.');},delay)}
function remember(spoken){
 // v435: facts stay only in this open session. A corrected "没有妹妹"
 // also clears the stale age remembered from an earlier "有妹妹".
 state.profile=mergePandaFacts435(state.profile,spoken);
 if(spoken?.known&&!spoken.correction)saveSharedPandaProfile(storage,state.profile);
}
function makeRow(entry,full=false){
 const row=document.createElement('article'),who=document.createElement('strong');who.textContent=entry.who==='you'?'Ты: ':entry.who==='example'?'💡 Правильный пример: ':'Панда: ';row.append(who,document.createTextNode(entry.hanzi));
 if(entry.pinyin&&(full||entry.who==='you')){const py=document.createElement('span');py.className='py';py.textContent=entry.pinyin;row.append(py)}
 const translated=entry.ru||(entry.analysis?.probable?'Возможный смысл: '+entry.analysis.probable:'');
 if(translated){const ru=document.createElement('span');ru.className='ru';ru.textContent=(full?'Перевод: ':' — ')+translated;row.append(ru)}
 if(full&&entry.analysis?.explanation){const detail=document.createElement('p');detail.textContent=entry.analysis.explanation;row.append(detail)}
 if(entry.analysis?.kind==='calendar-complete'&&entry.analysis.summary){const detail=document.createElement('p');detail.textContent=entry.analysis.summary;row.append(detail)}
 if(full&&entry.analysis?.correction){const c=entry.analysis.correction;const detail=document.createElement('p');detail.textContent='Правильно: '+c.hanzi+' '+(c.pinyin||'')+' — '+c.ru+' '+c.why;row.append(detail)}
 if(full&&entry.analysis?.kind==='correction-response'){const detail=document.createElement('p');detail.textContent='Предполагаемый смысл: '+entry.analysis.probable+' · Ошибка: '+entry.analysis.original+' · '+entry.analysis.why;row.append(detail)}
 if(full&&entry.analysis?.words?.length){const detail=document.createElement('p');detail.textContent='Знакомые слова: '+entry.analysis.words.map(w=>w.join(' — ')).join('; ');row.append(detail)}
 if(full&&entry.confidence!==null&&entry.confidence<.65){const warn=document.createElement('p');warn.textContent='Распознавание неуверенное — проверь текст.';row.append(warn)}
 return row;
}
function refreshHistory(){
 $('recent').replaceChildren(...state.history.slice(-2).map(e=>makeRow(e)));
 $('history').replaceChildren(...state.history.map(e=>makeRow(e,true)));
 $('history-count').textContent=String(state.history.length);
}
function record(who,hanzi,pinyin,ru,analysis=null){state.history.push({who,hanzi,pinyin,ru,analysis,confidence:who==='you'?state.confidence:null});if(state.history.length>100)state.history.shift();refreshHistory()}
function say(line,autoplay=true,analysis=null,callKind=null){
 if(continuousFirstCall&&callConnected&&state.mode==='nonstop'){
  const text=line.hanzi||line.panda;
  // The longer wellbeing answer has no approved recording. Use the existing
  // natural reciprocal response, and display exactly what is spoken.
  if(normalize(text)==='我今天很好谢谢'&&!lookupPandaVoiceClip(text)&&lookupPandaVoiceClip('我很好，谢谢！你呢？')){
   line={hanzi:'我很好，谢谢！你呢？',pinyin:'Wǒ hěn hǎo, xièxie! Nǐ ne?',ru:'У меня всё хорошо, спасибо! А у тебя?'};
  }
  if(lookupPandaVoiceClip(line.hanzi||line.panda)||lookupPandaVoiceClip(line.audioKey))autoplay=true;
 }
 if(continuousFirstCall&&callConnected&&/[？?]$/.test(line.hanzi||line.panda||'')) (state.callAskedQuestions??=new Set()).add(normalize(line.hanzi||line.panda));
 state.display=line;render();record('panda',line.hanzi||line.panda,line.pinyin,line.ru,analysis);observeSemanticPanda(line,analysis?.semanticPilot===true);
 // Text-only is a valid learning response, not an audio failure. Show the
 // existing 🔇 caption, but never attempt playback without an exact MP3.
 if(autoplay&&callPilot&&callConnected&&(callKind||isLocalCallVoiceEnabled()))playCallLine(line,callKind||'neutral');
 else if(autoplay&&(line.memoryAudio instanceof Blob||lookupPandaVoiceClip(line.hanzi||line.panda)||lookupPandaVoiceClip(line.audioKey)))play();
}
function learner(input,spoken){record('you',input,spoken?.known?spoken.pinyin:null,spoken?.known?spoken.translation:null,spoken);showLearnerFeedback(spoken);state.answers.push(input);if(state.answers.length>16)state.answers.shift()}
// Personal correction review: same browser deck as HSK2 My Day, no raw learner speech.
let personalCorrection=null,personalReviewRoot=null,personalReviewActive=null,personalReviewRetry=null;
function rememberPersonalCorrection(c,confidence){
 personalCorrection=null;
 if(c?.category!=='grammar'||c.uncertain||(typeof confidence==='number'&&confidence<.85))return;
 personalCorrection={correction:c,confidence,saved:false};
 if(personalReviewRoot?.querySelector('#pg-review-consent')?.checked)savePersonalCorrection();
}
function savePersonalCorrection(){
 if(!personalCorrection||personalCorrection.saved||!personalReviewRoot?.querySelector('#pg-review-consent')?.checked)return;
 personalCorrection.saved=saveGrammarReview(storage,personalCorrection.correction,true,personalCorrection.confidence);
 refreshPersonalReview();
}
function refreshPersonalReview(){
 if(!personalReviewRoot)return;
 const q=id=>personalReviewRoot.querySelector('#'+id),stats=dayReviewStats(storage);
 q('pg-review-summary').textContent='📚 Мои ошибки · '+stats.due+' к повторению';
 q('pg-review-stats').textContent='Всего: '+stats.total+' · Сегодня: '+stats.due+' · Позже: '+stats.scheduled+' · Цикл завершён: '+stats.completed;
 const consent=q('pg-review-consent').checked;
 q('pg-review-save').disabled=!consent||!personalCorrection||personalCorrection.saved;
 q('pg-review-start').disabled=!consent||!stats.due;
 const list=q('pg-review-list');list.replaceChildren();
 for(const card of readDayReview(storage)){
  const line=getReviewCardLine(card);if(!line)continue;
  const row=document.createElement('p');row.textContent=line.join(' — ')+' · '+(card.stage===4?'Цикл завершён':card.due>Date.now()?'Следующее: '+new Date(card.due).toLocaleDateString('ru-RU'):'К повторению')+' · Ошибок: '+card.count;
  list.append(row);
 }
}
function mountPersonalReview(){
 if(personalReviewRoot){refreshPersonalReview();return}
 const host=$('history-dialog');if(!host)return;
 const root=document.createElement('details');root.id='pg-personal-review';
 root.innerHTML='<summary id="pg-review-summary">📚 Мои ошибки</summary><label><input id="pg-review-consent" type="checkbox"> Сохранять исправления и результаты в этом браузере</label><p>Только учебные исправления. Без исходной речи и аудио. Согласие выключается после перезагрузки.</p><p id="pg-review-stats"></p><button id="pg-review-save" type="button">Сохранить последнее исправление</button><button id="pg-review-start" type="button">Тренировать ошибки</button><p id="pg-review-status" role="status"></p><form id="pg-review-form" hidden><p id="pg-review-prompt"></p><input id="pg-review-input" maxlength="100" aria-label="Переведи на китайский" autocomplete="off"><button type="submit">Проверить</button><p id="pg-review-feedback" role="status"></p><button id="pg-review-next" type="button" hidden>Следующая карточка</button><button id="pg-review-close" type="button">Закончить тренировку</button></form><div id="pg-review-list"></div><button id="pg-review-clear" type="button">Удалить личные карточки ошибок</button>';
 host.insertBefore(root,$('history'));personalReviewRoot=root;
 const q=id=>root.querySelector('#'+id);
 const close=()=>{personalReviewActive=null;personalReviewRetry=null;q('pg-review-form').hidden=true;q('pg-review-list').hidden=false;q('pg-review-input').value='';q('pg-review-feedback').textContent='';refreshPersonalReview()};
 const start=()=>{
  if(!q('pg-review-consent').checked)return;
  const due=dueDayReview(storage),card=due.find(x=>x.zh===personalReviewRetry)||due[0];personalReviewRetry=null;
  if(!card){close();q('pg-review-status').textContent='На сегодня всё повторено.';return}
  const line=getReviewCardLine(card);if(!line)return;
  cancelFollowup();stopRecognition();stopAudio();
  personalReviewActive=card.zh;q('pg-review-form').hidden=false;q('pg-review-list').hidden=true;
  q('pg-review-prompt').textContent='Переведи на китайский: '+line[2];
  q('pg-review-input').value='';q('pg-review-input').disabled=false;q('pg-review-feedback').textContent='';
  q('pg-review-form').querySelector('[type="submit"]').disabled=false;q('pg-review-next').hidden=true;q('pg-review-input').focus();
 };
 q('pg-review-consent').addEventListener('change',()=>{if(!q('pg-review-consent').checked)close();refreshPersonalReview()});
 q('pg-review-save').onclick=savePersonalCorrection;q('pg-review-start').onclick=start;q('pg-review-next').onclick=start;q('pg-review-close').onclick=close;
 q('pg-review-form').addEventListener('submit',event=>{
  event.preventDefault();if(!personalReviewActive)return;
  const result=practiceDayReview(storage,personalReviewActive,q('pg-review-input').value,q('pg-review-consent').checked);
  if(result.kind==='empty'){q('pg-review-feedback').textContent='Введи ответ.';return}
  if(!['matched','different'].includes(result.kind)){close();q('pg-review-status').textContent='Карточка недоступна.';return}
  q('pg-review-feedback').textContent=result.kind==='matched'?(result.stage===4?'✓ Цикл завершён.':'✓ Совпало. Следующее повторение через '+['1 день','3 дня','7 дней'][result.stage-1]):'Ответ не совпал с образцом (другой вариант может быть правильным). '+result.line.join(' — ');
  personalReviewRetry=result.kind==='different'?personalReviewActive:null;personalReviewActive=null;
  q('pg-review-input').disabled=true;q('pg-review-form').querySelector('[type="submit"]').disabled=true;
  q('pg-review-next').hidden=false;q('pg-review-next').textContent=personalReviewRetry?'Попробовать ещё раз':'Следующая карточка';refreshPersonalReview();
 });
 q('pg-review-clear').onclick=()=>{if(!window.confirm('Удалить все личные карточки ошибок Panda AI из этого браузера?'))return;close();personalCorrection=null;q('pg-review-status').textContent=clearDayReview(storage)?'Карточки удалены.':'Не удалось удалить карточки.';refreshPersonalReview()};
 host.addEventListener('close',close);root.addEventListener('toggle',()=>{if(root.open)refreshPersonalReview()});refreshPersonalReview();
}
function recordCorrection(input,spoken){
 const c=spoken?.correction;if(!c)return;
 if(typeof rememberPersonalCorrection==='function')rememberPersonalCorrection(c,state.confidence);
 // Keep the verified model sentence separate from Panda's conversational replies.
 record('example',c.hanzi,c.pinyin,c.ru,{kind:'correction-response',original:input,probable:spoken.probable||c.ru,why:c.why});
 // v452: read the corrected sentence immediately, not only after tapping 🔊.
 // Do not speak an unreliable ASR correction or substitute another voice/phrase.
 const verifiedClip=!c.uncertain&&lookupPandaVoiceClip(c.hanzi);
 if(verifiedClip)play({hanzi:c.hanzi,audioKey:c.hanzi});
}
function showLearnerFeedback(spoken){
 const root=$('learner-feedback');root.replaceChildren();root.hidden=true;
 if(spoken?.correction){const c=spoken.correction;for(const text of ['Предполагаемый смысл: '+(spoken.probable||c.ru),'❌ '+spoken.hanzi,'✅ '+c.hanzi,c.pinyin||'',c.ru||'',c.why].filter(Boolean)){const row=document.createElement('p');row.textContent=text;root.append(row)}root.hidden=false;}
 else if(!spoken?.known&&spoken?.words?.length){const row=document.createElement('p');row.textContent='Знакомые слова: '+spoken.words.map(w=>w.join(' — ')).join('; ')+'. Полный смысл уточни.';root.append(row);root.hidden=false}
 if(!root.hidden&&state.confidence!==null&&state.confidence<.65){const warn=document.createElement('p');warn.textContent='Распознавание неуверенное — проверь исходный текст.';root.append(warn)}
 document.documentElement.dataset.feedback=String(!root.hidden);
}
function showWordCard(card){
 const root=$('learner-feedback');root.replaceChildren();
 const wrap=document.createElement('div');wrap.className='word-card';
 const tones=document.createElement('p');tones.className='word-card-tones';tones.textContent='Тоны: '+card.tones;
 const zh=document.createElement('p');zh.className='word-card-example';zh.textContent='Пример: '+card.example.hanzi;
 const py=document.createElement('p');py.className='word-card-translation';py.textContent=card.example.pinyin+' — '+card.example.ru;
 wrap.append(tones,zh,py);
 if(card.rule){const rule=document.createElement('p');rule.className='word-card-rule';rule.textContent=card.rule;wrap.append(rule)}
 root.append(wrap);root.hidden=false;document.documentElement.dataset.feedback='true';
}
function refreshReview(){const list=readMistakes(storage).filter(x=>x.lesson===conversation.id);$('review-count').textContent=list.length?'Для повторения: '+list.length+' фраз':'Ошибок для повторения нет';$('review').disabled=!list.length}
function render(){
 const line=current(),text=String(line.hanzi||line.panda||'');
 $('phrase').textContent=text;$('pinyin').textContent=line.pinyin||'';$('translation').textContent=line.ru||'';
 const speech=document.querySelector('.speech'),hanziCount=Array.from(text.replace(/[，。！？?!\s]/g,'')).length;
 speech.dataset.length=hanziCount>=10?'verylong':hanziCount>=6?'long':'short';
 const clip=line.memoryAudio instanceof Blob||lookupPandaVoiceClip(line.hanzi||line.panda)||lookupPandaVoiceClip(line.audioKey);$('hear').disabled=!clip;$('audio-note').hidden=!!clip;
 $('hear').parentElement.hidden=!clip;
 $('audio-note').textContent='🔇 Для этой точной фразы пока нет MP3';
 $('step').textContent=state.dayMode?'Мой день · '+(state.dayDone?'готово':(state.dayStep+1)+' из '+dailyQuestions(state.dayMini).length):state.mode==='nonstop'?'∞ Разговор без лимита':state.done?'Диалог завершён':`${state.step+1} из ${conversation.lines.length}`;
 $('mode-short').classList.toggle('active',state.mode==='short');$('mode-nonstop').classList.toggle('active',state.mode==='nonstop');
 for(const name of ['short','nonstop'])$('mode-'+name).setAttribute('aria-pressed',String(state.mode===name));
 $('mode-description').textContent=state.dayMode?'Мой день: вопросы только по изученным словам. Проверяем содержание ответа, а не тоны.':state.mode==='nonstop'?'Отвечай по HSK 1 и вводным словам HSK 2':'Панда спрашивает — ты отвечаешь по уроку';
 const bars=document.querySelector('.bars');bars.replaceChildren();bars.hidden=state.mode==='nonstop';
 for(let i=0;i<conversation.lines.length;i++){const b=document.createElement('i');b.className='bar'+(state.done||i<=state.step?' on':'');bars.append(b)}
 $('finish').hidden=state.mode!=='nonstop';$('next').hidden=state.mode!=='nonstop';
 $('message').placeholder=state.done&&state.mode==='short'?'Спроси Панду или начни заново…':'Напиши по-китайски…';
 const context=line.context||(state.mode==='nonstop'?(state.prompt?.line.context||''):conversation.context||'');
 $('exercise-banner').textContent=conversation.id===5&&state.mode==='short'&&!line.context?'Учебная сценка: '+context:context;$('exercise-banner').hidden=!context;
 const activePrompt=state.followup||state.prompt?.line;const questionExamples=state.dayMode?null:state.followup||pickCoursePrompt(lesson(),curriculum,state.questions,new Date(),{...state.profile,unlocked:state.allowed});
 const examples=state.dayMode?(state.dayDone?[]:[String(state.prompt?.line?.hint||'').replace(/^Попробуй:\s*/,'')]):state.mode==='nonstop'?(state.awaitQuestion?[...(questionExamples?[questionExamples.hanzi]:[]),...extraExamples(lesson())]:[...(activePrompt?.accepted||activePrompt?.verifiedLines?.[1]?.accepted||[]).filter(x=>/[\u3400-\u9fff]/.test(x)).slice(0,2),...(questionExamples?[questionExamples.hanzi]:[])]):state.done?extraExamples(conversation.id):validatedVariants(conversation.id,state.step,conversation.lines);
 $('quick-phrases').replaceChildren();for(const text of examples.filter((text,index,all)=>all.findIndex(x=>normalize(x)===normalize(text))===index).slice(0,3)){const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',()=>{$('message').value=text;$('message').focus()});$('quick-phrases').append(b)}
 document.documentElement.dataset.hint=String(state.hint);$('hint').setAttribute('aria-expanded',String(state.hint));$('hint-text').hidden=!state.hint;
 if(state.hint)$('hint-text').textContent=state.dayMode?(state.prompt?.line?.hint||'Говори по теме Мой день.'):state.mode==='nonstop'?(state.awaitQuestion?'Можно спросить: '+(questionExamples?.hanzi||'你好吗？')+' — '+(questionExamples?.ru||'Как дела?'):(activePrompt?.instruction||'Выбери короткую фразу по текущей теме.')):state.done?'Нажми «Заново» для нового диалога или задай вопрос.':conversation.lines[state.step].instruction;
 refreshReview();updateMic();
}
function rotateGreeting(){let index=0;try{index=Number(storage?.getItem('pg-panda-live-practice-greeting-v1'))||0;storage?.setItem('pg-panda-live-practice-greeting-v1',String((index+1)%4))}catch{}return index%4}
function dayReturnHref(){
 const params=new URLSearchParams(location.search);
 const mini=/^[0-2]$/.test(params.get('mini')||'')?params.get('mini'):'0';
    if(params.get('from')==='hsk2-lesson1')return './hsk2-lesson1.html?step=8';
 return './hsk2-life-course.html?from=hsk2-life-course&return=done&mini='+mini+'&v=420';
}
function initLesson(id){
 resetSemanticPilot();hsk2=null;state.naturalAwaiting=null;
 cancelFollowup();stopAudio();stopRecognition();base=prepareConversation(CONVERSATIONS.find(c=>c.id===id)||CONVERSATIONS[0],new Date());
 // The first lesson teaches 你好, not the rotating time-of-day greetings.
 const firstGoLesson=lessonCall?.level===1&&lessonCall.lesson===1&&base.id===1;
 conversation=firstGoLesson?base:withPracticeGreeting(base,rotateGreeting());if(callPilot&&!dayLaunch&&base.id===1&&callHints)conversation=callHints.withClassicStudentPractice(conversation);state.step=0;state.done=false;state.reviewStep=null;state.prompt=null;state.shortDisplay=null;state.nonstopDisplay=null;state.awaitQuestion=false;state.hint=false;state.topic=base.id;state.turns=0;state.askedInTopic=0;showLearnerFeedback(null);
 state.allowed=accessibleLessons(storage,conversation.id);state.profile.hasNumbers=state.allowed.includes(3);state.cursor=Math.max(0,state.allowed.indexOf(conversation.id));$('lesson-select').value=String(conversation.id);
 const routes={1:'panda-lesson1.html',2:'hsk1-second-v203.html',3:'hsk1-third-v212.html',4:'hsk1-fourth-v214.html',5:'hsk1-fifth-v227.html',6:'hsk1-family-v231.html',7:'hsk1-weather-v231.html'};$('back-link').href='./'+routes[conversation.id];
 if(new URLSearchParams(location.search).get('from')==='hsk2-about-me') $('back-link').href='./hsk2-about-me.html?step=8';
 $('allowed-topics').textContent='Доступны текущий и пройденные уроки: '+state.allowed.map(n=>CONVERSATIONS.find(c=>c.id===n).theme).join(', ')+'. Панда задаёт вопросы из этих уроков, использует их голосовые записи и разбирает слова.';
 $('words').replaceChildren();for(const w of [...(base.vocabulary||base.newWords||[]),...(base.examples||[])]){const p=document.createElement('p');p.textContent=[w.hanzi,w.pinyin,w.ru].join(' — ');$('words').append(p)}
 $('knowledge-answer').textContent='';$('message').value='';note('');
 if(state.dayMode){state.mode='nonstop';state.dayStep=0;state.dayDone=false;$('back-link').href=dayReturnHref();$('allowed-topics').textContent='Практика Мой день: вопросы ограничены словами, которые ученик уже прошёл в курсе 2.';askNext();}else if(state.mode==='nonstop')askNext();else say(conversation.lines[0],false);
}
// Contextual continuation for the first call, using existing recorded questions.
const studyQuestion={hanzi:'你学习中文吗？',pinyin:'Nǐ xuéxí Zhōngwén ma?',ru:'Ты изучаешь китайский?',lesson:1,audioKey:'你学习中文吗',accepted:['是','是的','我学中文','我学习中文','学中文','学习中文','我在学中文','我在学习中文','我不学中文','我不学习中文','不学','不是'],options:[],instruction:'Ответь, изучаешь ли ты китайский.'};
const studyWhyQuestion={hanzi:'你为什么学习中文？',pinyin:'Nǐ wèishénme xuéxí Zhōngwén?',ru:'Почему ты изучаешь китайский?',lesson:1,audioKey:'你为什么学习中文',accepted:['因为我喜欢中文','我喜欢中文','喜欢中文'],options:[],instruction:'Расскажи, почему ты учишь китайский.'};
const studyDailyQuestion={hanzi:'你每天学中文吗？',pinyin:'Nǐ měitiān xué Zhōngwén ma?',ru:'Ты каждый день учишь китайский?',lesson:1,audioKey:'你每天学中文吗',accepted:['是','是的','每天学','我每天学中文','我每天学习中文','不是','不每天学','我不是每天都学','有时候','有时学'],options:[],instruction:'Расскажи, как часто ты учишь китайский.'};
function askFirstCallContext(line){
 if(!lookupPandaVoiceClip(line.hanzi)&&!lookupPandaVoiceClip(line.audioKey))return false;
 state.done=false;state.awaitQuestion=false;state.prompt={line};state.topic=1;
 state.questions.push(line.hanzi);if(state.questions.length>50)state.questions.shift();
 say(line,true,null,'neutral');note('Продолжаем разговор. Ответь на вопрос.');return true;
}
// Keep the heard transcript unchanged; a clarification should not interrupt
// a held microphone with the same failure recording.
function clarifyFirstCall(prompt,message){
 if(!continuousFirstCall||!callConnected||state.mode!=='nonstop')return false;
 if(prompt&&/[？?]$/.test(prompt.hanzi||prompt.panda||'')&&(lookupPandaVoiceClip(prompt.hanzi||prompt.panda)||lookupPandaVoiceClip(prompt.audioKey))){
  const key=normalize(prompt.hanzi||prompt.panda);
  const alreadyClarified=state.prompt?.clarified===true&&normalize(state.prompt.line?.hanzi||state.prompt.line?.panda)===key;
  state.awaitQuestion=false;state.prompt={line:prompt,clarified:true};
  if(alreadyClarified){
   if(askNext('neutral',key)){note('Не удалось уточнить ответ. Перешли к другому вопросу.');return true;}
   voiceTurn++;
  }else say(prompt,true,null,'neutral');
 }else voiceTurn++;
 note(message||'Повтори фразу.');
 return true;
}
function continueFirstCallAfterRound(){
 if(!continuousFirstCall||!callConnected)return false;
 // Finish the short exercise without finishing the active phone call.
 state.done=false;state.mode='nonstop';state.prompt=null;state.awaitQuestion=false;
 state.questions=[...new Set([...state.questions,...state.history.filter(x=>x.who==='panda'&&/[？?]$/.test(x.hanzi||'')).map(x=>x.hanzi)])].slice(-50);
 if(!askFirstCallContext(studyQuestion))askNext('correct');
 return true;
}
function automaticCallQuestion(line,previousQuestion=''){
 const key=normalize(line?.hanzi||line?.panda);
 return !!key&&/[？?]$/.test(line?.hanzi||line?.panda||'')&&!/^(?:你好|您好|早上好|中午好|下午好|晚上好|哈喽|嗨|你(?:今天|最近)?(?:好吗|怎么样)$|你呢$)/u.test(key)&&key!==previousQuestion&&!state.callAskedQuestions?.has(key)&&!state.questions.some(q=>normalize(q)===key)&&!!(lookupPandaVoiceClip(line.hanzi||line.panda)||lookupPandaVoiceClip(line.audioKey));
}
function askNext(callKind=null,avoidQuestion=''){
 const previousQuestion=normalize(avoidQuestion||state.prompt?.line?.hanzi||state.prompt?.line?.panda);
 state.fullAnswer=null;
 cancelFollowup();stopRecognition();stopAudio();state.awaitQuestion=false;state.dayResumeStep=null;
 if(state.dayMode){
  const prompt=dailyQuestions(state.dayMini)[state.dayStep];
  if(!prompt){state.dayDone=true;state.prompt=null;say(dailyFinal,callPilot&&callConnected,null,callKind);note('Все вопросы по теме Мой день пройдены. Это проверка смысла, а не тонов. Нажми «Назад», чтобы вернуться в курс.');return;}
  state.prompt={line:prompt};state.topic=1;state.questions.push(prompt.hanzi);
  say(prompt,document.documentElement.dataset.pandaLiveReady==='true',null,callKind);note('Мой день · вопрос '+(state.dayStep+1)+' из '+dailyQuestions(state.dayMini).length+'. Ответь голосом или текстом.');return;
 }
 const topics=state.lockedTopic&&state.allowed.includes(state.lockedTopic)?[state.lockedTopic]:(state.allowed.length?state.allowed:[conversation.id]);
 if(!state.lockedTopic&&state.askedInTopic>=3&&topics.length>1){state.cursor=(state.cursor+1)%topics.length;state.askedInTopic=0;}
 const selectedTopic=state.lockedTopic||topics[state.cursor%topics.length];
 const profile={...state.profile,unlocked:state.allowed};
 let selected=pickCoursePrompt(selectedTopic,curriculum,state.questions,new Date(),profile);
 if(continuousFirstCall&&state.mode==='nonstop'){
  const bank=coursePromptBank(selectedTopic,curriculum,new Date(),profile);
  if(selectedTopic===1)bank.push(studyQuestion,studyWhyQuestion,studyDailyQuestion);
  const pool=bank.filter(q=>automaticCallQuestion(q,previousQuestion));
  if(!pool.length){
   const invitation={hanzi:'你想问什么？',pinyin:'Nǐ xiǎng wèn shénme?',ru:'Что ты хочешь спросить?'};
   if(automaticCallQuestion(invitation,previousQuestion)){state.prompt=null;state.awaitQuestion=true;state.questions.push(invitation.hanzi);say(invitation,true,null,'neutral');note('Теперь можешь сам задать вопрос.');return true;}
   if(avoidQuestion)return false;
   state.prompt=null;state.awaitQuestion=true;note('Можешь сам задать вопрос.');return false;
  }
  selected=pool[0];
 }
 const p=selected?{line:selected}:choosePracticePrompt(CONVERSATIONS,state.allowed,state.questions,new Date(),selectedTopic);
 if(!p){note('Для доступных уроков пока нет проверенных вопросов.');return}
 state.prompt=p;state.topic=p.line.lesson;state.discussed.add(p.line.lesson);state.questions.push(p.line.hanzi);state.askedInTopic++;if(state.questions.length>50)state.questions.shift();
 say(p.line,true,null,continuousFirstCall?callKind:null);note('Урок '+state.topic+'. Ответь или сам спроси Панду по пройденному материалу.');
 return true;
}
function setMode(mode){
 if(mode===state.mode)return;
 resetSemanticPilot();
 if(hsk2){
  cancelFollowup();stopRecognition();stopAudio();
  // v550: default Panda AI boots HSK2-101 internally. Non-Stop must
  // activate actual open chat, not only change the selected tab.
  // Explicit course lessons and the My Day scenario keep scored practice.
  if(mode==='nonstop'&&entry.beginnerGreeting&&hsk2.id===101){
   hsk2.openChat=true;state.mode='nonstop';state.prompt=null;
   state.naturalAwaiting=null;state.awaitQuestion=true;state.hint=false;
   render();if(semanticFreeChat()){const last=state.history.at(-1);if(last?.who==='panda')observeSemanticPanda(last);}note('Non-Stop: свободный разговор на знакомые темы. Напиши свою фразу по-китайски.');
   return;
  }
  // Leaving free topic chat restores the ordinary scored HSK2 question path.
  if(hsk2.openChat&&mode==='short'){
   hsk2.openChat=false;state.mode='short';askHSK2(false);
   note('Короткие вопросы HSK 2. Теперь отвечай на учебный вопрос.');return;
  }
  state.mode=mode;
  if(hsk2.done){hsk2.done=false;hsk2.index=0;askHSK2(false)}else render();
  return;
 }
 if(mode==='short')state.lockedTopic=null;if(state.dayMode&&mode==='short'){state.dayMode=false;state.dayDone=false;state.prompt=null;}if(state.mode===mode)return;cancelFollowup();stopRecognition();stopAudio();if(state.mode==='short')state.shortDisplay=state.display;else state.nonstopDisplay=state.display;state.mode=mode;state.hint=false;note('');if(mode==='nonstop'){if(state.prompt){state.display=state.nonstopDisplay||state.prompt.line;render()}else askNext()}else{state.display=state.shortDisplay||(state.done?state.shortReply:conversation.lines[state.step]);render()}}
let hsk2=null;
function beginHSK2(id,index=0,autoplay=true,skipInitialQuestion=false){
 resetSemanticPilot();friendlyStage=null;state.naturalAwaiting=null;
 const t=getTopic(id);if(!t)return false;
 cancelFollowup();stopAudio();stopRecognition();hsk2={id:t.id,index,done:false,exact:0,similar:0,unknown:0,context:null};
 state.mode='short';state.dayMode=false;state.done=false;
 if(dayParams.get('from')==='hsk2-about-me')$('back-link').href='./hsk2-about-me.html?step=7';
 $('allowed-topics').textContent='HSK 2 · '+t.name+' — разговорная практика по изученным конструкциям.';
 $('words').replaceChildren();for(const w of t.words){const p=document.createElement('p');p.textContent=[w.zh,w.py,w.ru].join(' — ');$('words').append(p)}
 if(!skipInitialQuestion)askHSK2(autoplay);return true;
}
function askHSK2(autoplay=true){
 state.fullAnswer=null;
 const q=getTopic(hsk2.id).questions[hsk2.index],l=prompt(q);
 state.prompt={line:{...l,accepted:q.options.map(a=>a[0])}};state.awaitQuestion=false;state.hint=false;say(l,autoplay);
}
// v556: a reviewed independent statement is not a failed lesson answer.
// Keep scored exact/variant answers and dedicated My Day training intact.
function respondIndependentNatural(input){
 if(state.dayMode||entry.kind==='scenario')return false;
 const natural=respondToNaturalStatement(input,{awaiting:state.naturalAwaiting});
 if(!natural||(natural.kind!=='statement'&&!['work','identity','family','everyday'].includes(natural.domain))||!natural.spoken?.known||(!natural.spoken.pinyin&&natural.domain!=='identity')||natural.next==='clarify')return false;
 state.naturalAwaiting=natural.next;
 learner(input,natural.spoken);
 state.turns=(state.turns||0)+1;
 say(natural.reply,!!lookupPandaVoiceClip(natural.reply.hanzi));
 note(natural.message);
 return true;
}
function submitHSK2(input){
 // "Своя фраза" is conversation, not a scored HSK2 quiz.
 if(hsk2.openChat){
  const out=replyHSK2(input,hsk2.id,hsk2.index,true,hsk2.context);
  if('context' in out)hsk2.context=out.context;
  let fallback=null;
  if(out.kind==='unknown')fallback=answerLive(input,{allowed:state.allowed,topic:conversation.id,prompt:null,curriculum,date:new Date(),turn:state.turns,profile:state.profile});
  const known=out.spoken||knownHSK2(input);
  const spoken=fallback?.spoken?.known?fallback.spoken:known?{known:true,pinyin:known.pinyin||null,translation:known.ru||known.translation||null}:null;
  learner(input,spoken??(out.kind==='unknown'?{known:false,kind:'unknown',toneVerified:false}:null));
  state.turns=(state.turns||0)+1;
  let reply=fallback?.reply||(['example','variant'].includes(out.kind)?
   {hanzi:'我明白了。你还想说什么？',pinyin:'Wǒ míngbai le. Nǐ hái xiǎng shuō shénme?',ru:'Понятно. Что ещё хочешь рассказать?'}:
   out.kind==='unknown'?
    {hanzi:'你能说得简单一点吗？',pinyin:'Nǐ néng shuō de jiǎndān yìdiǎn ma?',ru:'Можешь сказать немного проще?'}:out.line);
  // In the experimental free-chat route, use an existing exact approved
  // clarification recording instead of an unrecorded equivalent sentence.
  if(semanticFreeChat()&&reply&&!lookupPandaVoiceClip(reply.hanzi)){
   if(normalize(reply.hanzi)==='你能说得简单一点吗')reply=clarificationLine(7);
   else if(normalize(reply.hanzi)==='我明白了你还想说什么')reply=clarificationLine(10);
  }
  if(reply)say(reply,!!lookupPandaVoiceClip(reply.hanzi));
  note(out.kind==='unknown'&&!fallback?.reply?
   'Пока нет проверенного ответа на эту формулировку. Попробуй проще или другое выражение. Тоны не проверялись.':
   'Продолжай разговор своими словами. Тоны произношения не оценивались.');
  return;
 }
 const t=getTopic(hsk2.id),q=t.questions[hsk2.index],prior=state.display,out=replyHSK2(input,hsk2.id,hsk2.index,hsk2.done,hsk2.context);
 // Origin-question wildcard used to accept any 我是… as a nationality.
 // A reviewed profession is an independent statement, not an origin answer.
 const possibleRoleInsteadOfOrigin=hsk2.id===101&&hsk2.index===0&&/^我(?:不)?是/.test(normalize(input));
 if(out.kind!=='accepted'&&(out.kind!=='variant'||possibleRoleInsteadOfOrigin||(['work-place','job-role','job-liking','work-busy','job-change','after-work'].includes(state.naturalAwaiting)||/^(intro-|family-|hobby-frequency:|food-|routine-|weather-|shop-|travel-|health-)/.test(String(state.naturalAwaiting||''))))&&respondIndependentNatural(input))return;
 const known=out.spoken||knownHSK2(input);const legacy=known?null:analyzeLearner(input,[1,2,3,4,5,6,7],null,curriculum,false);
 const spoken=known?{known:true,pinyin:known.pinyin,translation:known.ru}:legacy?.known?legacy:null;
 if('context' in out)hsk2.context=out.context;
 if(out.kind==='accepted'){learner(input,{known:true,pinyin:out.answer.pinyin,translation:out.answer.ru});hsk2.exact++;}
 else if(out.kind==='variant'){learner(input,spoken);hsk2.similar++;}
 else if(out.kind==='unknown'){
 const c=explainPandaAnswer441(input,{prompt:null,confidence:state.confidence})||correctPandaGrammarV2(input,{prompt:null,confidence:state.confidence})||correctCommonPhrase(input);
 if(c){learner(input,c.spoken);recordCorrection(input,c.spoken);note(c.message);render();return;}
 learner(input,spoken);hsk2.unknown++;if(out.line)say(out.line,true);note('Ответ не подтверждён. Текущий вопрос: '+(state.prompt?.line?.panda||q.q));return;
 }else{learner(input,spoken);if(out.action==='slow')state.slow=true;if(out.action==='repeat'&&prior){say(prior,true);return;}if(out.line)say(out.line,!out.followup);if(out.followup)say(out.followup,true);if(out.coachNote)note(out.coachNote);if(out.kind==='end')hsk2.done=true;return;}
 if(hsk2.index+1<t.questions.length){hsk2.index++;askHSK2();return;}
 if(state.mode==='nonstop'){hsk2.id=HSK2_TOPICS[(HSK2_TOPICS.findIndex(x=>x.id===hsk2.id)+1)%HSK2_TOPICS.length].id;hsk2.index=0;askHSK2();return;}
 hsk2.done=true;say(hsk2Line(['很好！','Hěn hǎo!','Раунд завершён. Точных ответов: '+hsk2.exact+'. Вариантов по смыслу: '+hsk2.similar+'. Не распознано: '+hsk2.unknown+'. Тоны не оценивались.']));
}
let friendlyStage=null;
function meaningExplanation(line){
 const key=normalize(line?.hanzi||'');
 const breakdown={'你能说得简单一点吗':'你 — ты; 能 — мочь; 说得 — говорить определённым образом; 简单一点 — немного проще; 吗 — вопросительная частица.','你打算什么时候去':'打算 — планировать; 什么时候 — когда; 去 — идти или ехать.','我想学中文':'我 — я; 想 — хотеть; 学中文 — учить китайский.','我在和你聊天':'我 — я; 在 — действие сейчас; 和你 — с тобой; 聊天 — разговаривать.','然后呢':'然后 — затем; 呢 — вопрос о продолжении.'};
 return 'Значение: '+(line?.ru||'')+(breakdown[key]?' '+breakdown[key]:'');
}
function modelFullAnswer(phrase,next){
 const [hanzi,pinyin,ru]=phrase;
 if(continuousFirstCall&&callConnected&&state.mode==='nonstop'){
  state.fullAnswer=null;
  const line=next?hsk2Line(next):null;
  if(!line||!askFirstCallContext(line))askNext('neutral');
  note('Можно ответить полной фразой: '+hanzi+'. Продолжаем разговор.');
  return;
 }
 state.fullAnswer={hanzi,pinyin,ru,next};
 say({hanzi,pinyin,ru:'Повтори полным предложением: '+ru});
}
function continueMovie(line){
 if(hsk2?.context)hsk2.context={...hsk2.context,awaiting:null};
 state.awaitQuestion=true;
 state.naturalAwaiting=null;
 say(hsk2Line(line));
 note('Продолжаем разговор. Тоны не оценивались.');
}
function acceptsFirstCallStudentReply(prompt,text){
 if(!continuousFirstCall||normalize(prompt)!=='你是学生吗'||/[？?]/u.test(text))return false;
 return /^(?:是(?:的)?|对(?:的)?|(?:我)?(?:是|不是)学生|学生|不是)$/u.test(normalize(text));
}
function isExpectedNoviceReply(text){
 if(!noviceCall||!/[\u3400-\u9fff]/u.test(text))return false;
 const guided=lessonQuestion();
 if(guided)return acceptsLessonReply(guided,text);
 const q=conversation?.lines?.[state.step],visible=current();
 if(state.done||state.fullAnswer||state.mode!=='short'||!q||normalize(q.panda)!==normalize(visible?.hanzi||visible?.panda))return false;
 return verifyAnswerFor(conversation.lines,state.step,text).ok||!!callHints?.matchClassicHint(q.panda,text)
  ||!!reviewedBeginnerReply(q.panda,text)||acceptsFirstCallStudentReply(q.panda,text)||(state.step===0&&isBeginnerGreeting(q.panda)&&isBeginnerGreeting(text));
}
// Route by the actual prompt text. Pooled questions may be copies, so object
// identity is not a reliable indicator of the active conversational turn.
function handleFirstCallStudy(input){
 if(!continuousFirstCall||!callConnected||state.mode!=='nonstop'||state.awaitQuestion||state.fullAnswer)return false;
 const prompt=state.prompt?.line;
 const q=normalize(prompt?.hanzi||prompt?.panda);
 const answer=normalize(input);
 if(!answer||/[？?]/u.test(input)||/(?:吗|呢)$/u.test(answer))return false;
 let next=null,message='';
 if(q===normalize(studyQuestion.hanzi)){
  const yes=/^(?:是的?|对(?:的)?|学(?:习)?|(?:(?:是的?|对)(?:我)?)?我?(?:(?:现在|每天(?:都)?|正在|在))?(?:学|学习)(?:中文|汉语))$/u.test(answer);
  const no=/^(?:不|不是|没有|(?:我)?(?:还没(?:有)?|没有|没|不)(?:学|学习)(?:中文|汉语)?)$/u.test(answer);
  if(yes)next=studyWhyQuestion;
  else if(!no)message='Можно ответить «我学中文» (учусь) или «不学» (не учусь).';
 }else if(q===normalize(studyWhyQuestion.hanzi)){
  if(classifyStudyReason(input))next=studyDailyQuestion;
  else message='Назови причину, например 因为我喜欢中文, или скажи 我不知道.';
 }else if(q===normalize(studyDailyQuestion.hanzi)){
  const frequency=/^(?:是的?|不是|不|对|(?:我)?(?:不是|不)?(?:每天(?:都)?|有时(?:候)?|经常|偶尔)(?:(?:都)?(?:学|学习)(?:中文|汉语)?(?:半个小时|[一二两三四五六七八九十\d]+(?:个)?小时|[一二两三四五六七八九十\d]+分钟)?)?)$/u;
  if(!frequency.test(answer))message='Уточни: каждый день или иногда? Например, 每天学 или 有时候.';
 }else return false;
 learner(input,null);
 if(message){clarifyFirstCall(prompt,message);return true;}
 state.turns++;
 if(!next||!askFirstCallContext(next))askNext('neutral');
 return true;
}
// Treat wellbeing as an intent, not a generic statement or a scored answer.
function handleFirstCallWellbeing(input){
 if(!continuousFirstCall||!callConnected||state.mode!=='nonstop'||state.fullAnswer||!wellbeingReply(input))return false;
 const key=normalize(input);
 const currentKey=normalize(state.prompt?.line?.hanzi||state.prompt?.line?.panda||current()?.hanzi||current()?.panda);
 const aboutMood=/^(?:你(?:今天|最近)?(?:好吗|怎么样)|你呢)$/.test(currentKey)||currentKey.endsWith('谢谢你呢')||currentKey.endsWith('你好吗');
 if(!aboutMood&&!/^我(?:今天|最近)?(?:也)?(?:非常好|很好|挺好|还好|还行|很不错|还不错|不错|一般|不好|不太好|不怎么好|不舒服|有点累|很累|累|有点忙|很忙)/u.test(key))return false;
 const reciprocal=/(?:你|您)呢$/u.test(key);
 const negative=/不好|不太好|不怎么好|不舒服|累|忙/u.test(key);
 const neutral=/还好|还行|一般/u.test(key);
 const back={hanzi:'我也很好，谢谢！',pinyin:'Wǒ yě hěn hǎo, xièxie!',ru:'У меня тоже всё хорошо, спасибо!'};
 const concern={hanzi:'怎么了？',pinyin:'Zěnme le?',ru:'Что случилось?'};
 const concernMore={hanzi:'怎么了？你想说说吗？',pinyin:'Zěnme le? Nǐ xiǎng shuōshuo ma?',ru:'Что случилось? Хочешь рассказать?'};
 const neutralReply={hanzi:'好的。我们聊点别的吧！',pinyin:'Hǎo de. Wǒmen liáo diǎn bié de ba!',ru:'Хорошо. Давай поговорим о чём-нибудь другом!'};
 const good={hanzi:'太好了！',pinyin:'Tài hǎo le!',ru:'Здорово!'};
 const goodQuestion={hanzi:'太好了！你想聊什么？',pinyin:'Tài hǎo le! Nǐ xiǎng liáo shénme?',ru:'Здорово! О чём хочешь поговорить?'};
 const selfWellbeing={hanzi:'我很好，谢谢！',pinyin:'Wǒ hěn hǎo, xièxie!',ru:'У меня всё хорошо, спасибо!'};
 let reply=reciprocal?(negative||neutral?selfWellbeing:back):negative?(automaticCallQuestion(concern)?concern:concernMore):neutral?neutralReply:automaticCallQuestion(goodQuestion)?goodQuestion:good;
 if(!lookupPandaVoiceClip(reply.hanzi)){
  if(reciprocal||negative||neutral)return false;
  reply=good;
  if(!lookupPandaVoiceClip(reply.hanzi))return false;
 }
 learner(input,null);state.turns++;state.prompt=null;state.awaitQuestion=true;
 say(reply,true,null,'neutral');note('Панда поняла ответ по смыслу. Продолжай разговор.');return true;
}
function submit(raw){
 const input=String(raw||'').trim();if(!input){note('Скажи или напиши фразу на китайском.');return}
 cancelFollowup();stopRecognition();stopAudio();state.dayResumeStep=null;$('message').value='';
 if(callIntro){
  if(callIntro!=='answer')return;
  // A greeting is valid social speech, not a wrong answer about wellbeing.
  if(isBeginnerGreeting(input)){
   learner(input,null);voiceTurn++;askWellbeing();note('Приветствие понято. Как у тебя дела?');return;
  }
  if(continuousFirstCall&&!wellbeingReply(input)&&answerFirstCallQuestion(input))return;
  learner(input,null);
  if(!wellbeingReply(input)){
   if(continuousFirstCall){
    voiceTurn++;note('Ответь, как у тебя дела, или задай свой вопрос.');return;
   }
   note('Можно ответить «我很好» или нажать «К заданию».');return;
  }
  callIntro='transition';
  diagnostic.emit('intro_accepted','ui');
  // In the first-call pilot, go straight to the next recorded question.
  // Do not make microphone rearming depend on an optional reaction clip.
  if(continuousFirstCall){finishCallIntro();return;}
  const sad=/不太好|不怎么好|不舒服|有点累|很累|累|有点忙|很忙/u.test(input);
  const neutral=/还好|还行|一般/u.test(input);
  const ack=/(?:你|您)呢$/u.test(normalize(input))?{hanzi:'我也很好，谢谢！',pinyin:'Wǒ yě hěn hǎo, xièxie!',ru:'У меня тоже всё хорошо, спасибо!'}:
   (sad||neutral)?null:{hanzi:'太好了！',pinyin:'Tài hǎo le!',ru:'Вот и хорошо!'};
  note('');if(ack)introSpeech(ack,finishCallIntro);else finishCallIntro();return;
 }
 if(lessonRound){submitLessonRound(input);return;}
 if(handleFirstCallWellbeing(input))return;
 if(continuousFirstCall&&callConnected&&!state.fullAnswer&&answerFirstCallQuestion(input))return;
 if(continuousFirstCall&&callConnected&&state.mode==='nonstop'&&!state.fullAnswer){
  const key=normalize(input);
  // Voluntary questions must not be consumed by a study-answer validator.
  if(/^(?:你好吗|你今天好吗|你今天怎么样|你最近怎么样|你呢)$/.test(key)){
   const reply={hanzi:'我很好，谢谢！你呢？',pinyin:'Wǒ hěn hǎo, xièxie! Nǐ ne?',ru:'У меня всё хорошо, спасибо! А у тебя?'};
   if(lookupPandaVoiceClip(reply.hanzi)){
    learner(input,null);state.turns++;state.awaitQuestion=true;state.prompt=null;
    say(reply,true);note('Панда ответила на твой вопрос.');return;
   }
  }
  const recorded=recordedPandaAnswer(input,state.allowed.length?state.allowed:[1]);
  if(recorded?.kind==='question'&&recorded.reply&&lookupPandaVoiceClip(recorded.reply.hanzi)){
   learner(input,recorded.spoken);state.turns++;state.awaitQuestion=true;state.prompt=null;
   say(recorded.reply,true);note('Панда ответила на твой вопрос.');return;
  }
  const currentKey=normalize(state.prompt?.line?.hanzi||current()?.hanzi||current()?.panda);
  if((/^(?:你好吗|你今天好吗|你今天怎么样|你最近怎么样|你呢)$/.test(currentKey)||currentKey.endsWith('谢谢你呢'))&&wellbeingReply(input)){
   learner(input,null);state.turns++;askNext('neutral');return;
  }
 }
 if(handleFirstCallStudy(input))return;
 // Exact reviewed present-progressive statements must bypass generic short-chat
 // and semantic fallback; never intercept an assessed lesson or pending correction.
 if(gardenChat&&!state.dayMode&&!state.fullAnswer&&/^(?:(?:我现在|现在我)(?:正在|在)?|我(?:正在|在))工作$/u.test(normalize(input))){
  const known=respondToNaturalStatement(input);
  if(known?.spoken?.known){
   friendlyStage=null;state.naturalAwaiting=known.next;state.awaitQuestion=true;state.turns=(state.turns||0)+1;
   learner(input,known.spoken);say(known.reply,!!lookupPandaVoiceClip(known.reply.hanzi));note(known.message);return;
  }
 }
 // Explicitly enabled private memory may answer exact reviewed inputs in free
 // HSK2 chat only. No asynchronous interception of mic/lesson turns, fuzzy
 // matching, or changes to the approved audio registry.
 if(!callPilot&&!state.dayMode&&hsk2?.openChat&&state.mode==='nonstop'&&!state.fullAnswer&&
    (state.confidence===null||state.confidence>=.85)){
  const remembered=globalThis.PandaReviewedMemoryReply?.(input);
  if(remembered?.audioBlob instanceof Blob&&remembered.voiceId==='voice-093'){
   state.naturalAwaiting=null;state.awaitQuestion=true;state.turns++;
   learner(input,{known:true,kind:'reviewed-memory-trigger',toneVerified:false});
   say({hanzi:remembered.hanzi,pinyin:remembered.pinyin,ru:remembered.ru,memoryAudio:remembered.audioBlob},true,{kind:'reviewed-memory',toneVerified:false});
   note('Проверенный ответ из личной памяти. Тоны произношения не оценивались.');
   return;
  }
 }
 const pending=state.fullAnswer;
 // Exact, reviewed extra variants belong only to the classic call pilot.
 // Accept the examples we show without teaching the global engine arbitrary answers.
 if(callPilot&&callConnected&&!state.dayMode&&!hsk2&&state.mode==='short'&&!state.done&&!pending&&callHints){
  const question=conversation.lines[state.step];
  const visible=current();
  const same=normalize(question?.panda)===normalize(visible?.hanzi||visible?.panda);
  const hint=same?(callHints.matchClassicHint(question?.panda,input)||reviewedBeginnerReply(question?.panda,input)):null;
  const openingGreeting=same&&state.step===0&&isBeginnerGreeting(question?.panda)&&isBeginnerGreeting(input);
  if(hint||openingGreeting||(same&&acceptsFirstCallStudentReply(question?.panda,input))){
   learner(input,hint?{known:true,hanzi:hint.zh,pinyin:hint.py,translation:hint.ru}:null);
   if(state.reviewStep===state.step){clearReviewedMistake(storage,conversation.id,state.step);state.reviewStep=null}
   state.step++;happy();
   if(state.step>=conversation.lines.length){
    state.done=true;
    state.shortReply=conversation.replies[normalize(input).endsWith('你呢')?'asked-back':'short']||Object.values(conversation.replies)[0];
    try{storage?.setItem('pg-panda-voice-pilot-v1-last',new Date().toISOString())}catch{}
    if(!continueFirstCallAfterRound()){say(state.shortReply,true,null,'correct');note('Краткий диалог завершён. Тоны не оценивались.');}
   }else{say(conversation.lines[state.step],true,null,'correct');note('Ответ по смыслу подходит. '+conversation.lines[state.step].instruction)}
   return;
  }
 }
 if(pending){
  const key=normalizeAnswer(input);
  const skip=/^(пропустить|跳过)$/iu.test(key);
  const question=hsk2&&!pending.next?getTopic(hsk2.id).questions[hsk2.index]:null;
  const alternate=question?.options.some(([hanzi])=>normalizeAnswer(hanzi)===key);
  const sleepAnswer=/^我(?:晚上)?(.+)睡觉$/u.exec(key);
  const revisedSleep=normalizeAnswer(pending.hanzi).endsWith('睡觉')&&pending.next&&sleepAnswer&&!/[？?]/u.test(input)
   ?fullDayAnswer(sleepAnswer[1],4):null;
  const matched=key===normalizeAnswer(pending.hanzi)||alternate||!!revisedSleep;
  if(skip||matched){
   state.fullAnswer=null;
   if(pending.next){
    if(matched)learner(input,{known:true,pinyin:revisedSleep?.[1]||pending.pinyin,translation:revisedSleep?.[2]||pending.ru});
    continueMovie(pending.next);
   }else if(hsk2){if(matched)submitHSK2(input);else askHSK2(false);}
   else if(matched)submit(input);
   else say(conversation.lines[state.step]);
   return;
  }
  learner(input,null);
  const updated=question?courseFragmentModel(input,hsk2.id,hsk2.index,question):null;
  if(updated&&normalizeAnswer(updated[0])!==normalizeAnswer(pending.hanzi)){
   modelFullAnswer(updated);
   return;
  }
  note('Попробуй полной фразой: '+pending.hanzi+(pending.next?
   ' Можно написать «пропустить» и продолжить разговор.':
   ' Можно написать «пропустить», чтобы вернуться к вопросу.'));
  return;
 }
 const previous=state.history.at(-1);
 // Real last question takes precedence over a stale topic flag, only in conversation.
 if(!state.dayMode&&!state.fullAnswer&&((hsk2&&(hsk2.openChat||(entry.beginnerGreeting&&hsk2.id===101)))||(!hsk2&&state.mode==='nonstop'))&&previous?.who==='panda'){
  state.naturalAwaiting=dialogueContextFromQuestion(previous.hanzi,state.naturalAwaiting);
  const work=(state.confidence===null||state.confidence>=.65)?respondToVisibleContext(input,{previousPanda:previous.hanzi,awaiting:state.naturalAwaiting}):null;
  if(work){
   friendlyStage=null;state.naturalAwaiting=work.next;state.awaitQuestion=true;state.turns=(state.turns||0)+1;
   learner(input,work.spoken);say(work.reply,!!lookupPandaVoiceClip(work.reply.hanzi));note(work.message);return;
  }
 }
 // Both visible chat modes accept reviewed independent everyday statements.
 // Keep graded exercises and the My Day scenario on their own validators.
 if(!state.dayMode&&(state.mode==='short'||state.mode==='nonstop')&&
    ((hsk2&&(hsk2.openChat||(entry.beginnerGreeting&&hsk2.id===101)))||(!hsk2&&state.mode==='nonstop'))&&
    (state.confidence===null||state.confidence>=.65)){
  const basic=basicChatTurn(input,{lookupExact:lookupPandaVoiceClip,previous:previous?.who==='panda'?previous.hanzi:''});
  if(basic){
   friendlyStage=null;state.naturalAwaiting=null;state.awaitQuestion=true;state.turns=(state.turns||0)+1;
   learner(input,basic.spoken);
   say(basic.reply,basic.autoplay);
   note('Панда поняла смысл реплики. Тоны по тексту не оценивались.');
   return;
  }
 }
 if(!state.dayMode&&state.mode==='nonstop'&&(!hsk2||hsk2.openChat||(entry.beginnerGreeting&&hsk2.id===101))&&
    previous?.who==='panda'&&(state.confidence===null||state.confidence>=.65)&&!/[？?]/u.test(input)){
  const question=normalizeAnswer(previous.hanzi),key=normalizeAnswer(input);
  if(question.endsWith('你喜欢看电影吗')&&key==='喜欢'){
   learner(input,{known:true,pinyin:'xǐhuan',translation:'Да, люблю смотреть фильмы.'});
   modelFullAnswer(['我喜欢看电影。','Wǒ xǐhuan kàn diànyǐng.','Я люблю смотреть фильмы.'],
    ['你想看什么电影？','Nǐ xiǎng kàn shénme diànyǐng?','Какой фильм хочешь посмотреть?']);
   return;
  }
  if(question==='你晚上几点睡觉'&&
     !(state.naturalAwaiting==='routine-sleep'&&key==='十一点')){
   const hour=key.replace(/^([0-9]{1,2})(?=点|$)/u,(digits)=>
    ['零','一','两','三','四','五','六','七','八','九','十','十一','十二'][Number(digits)]??digits);
   const model=fullDayAnswer(hour,4);
   if(model){
    learner(input,{known:true,translation:model[2],pinyin:null});
    modelFullAnswer(model,['你早上吃早饭吗？','Nǐ zǎoshang chī zǎofàn ma?','Ты завтракаешь утром?']);
    return;
   }
  }
 }
 if(!state.dayMode&&state.mode==='nonstop'&&(!hsk2||hsk2.openChat)&&previous?.who==='panda'&&normalize(previous.hanzi)==='你想看什么电影'){
  const choice=movieChoiceAnswer(input);
  if(choice){
   const [,pinyin,translation]=choice.phrase;
   const completeComedy=normalizeAnswer(input)==='我想看喜剧';
   learner(input,{known:true,pinyin:choice.repeat?'':completeComedy?'Wǒ xiǎng kàn xǐjù.':normalizeAnswer(input)===normalizeAnswer(choice.phrase[0])?pinyin:'',translation});
   if(choice.repeat)modelFullAnswer(choice.phrase,choice.next);
   else continueMovie(choice.next);
   return;
  }
 }
 if(hsk2&&!hsk2.openChat&&!hsk2.done&&state.prompt?.line?.accepted&&
    previous?.who==='panda'&&normalizeAnswer(previous.hanzi)===normalizeAnswer(state.prompt.line.hanzi)&&
    !/[？?]/u.test(input)&&!normalizeAnswer(input).startsWith('我')){
  const question=getTopic(hsk2.id).questions[hsk2.index];
  const full=courseFragmentModel(input,hsk2.id,hsk2.index,question);
  if(full){
   learner(input,null);
   modelFullAnswer(full);
   return;
  }
 }
 // Android replay: a positive reaction is not an answer to a movie-choice question.
 // Retain the open question with the exact existing approved recording.
 if(!state.dayMode&&state.mode==='nonstop'&&(!hsk2||hsk2.openChat)&&(state.confidence===null||state.confidence>=.65)){
  const previous=state.history.at(-1);
  const reaction={'非常好':['Fēicháng hǎo.','Отлично.'],'很好':['Hěn hǎo.','Хорошо.'],'不错':['Búcuò.','Неплохо.'],'太好了':['Tài hǎo le!','Отлично!']}[normalize(input)];
  if(reaction&&previous?.who==='panda'&&normalize(previous.hanzi)==='你想看什么电影'){
   const reply={hanzi:'你想看什么电影？',pinyin:'Nǐ xiǎng kàn shénme diànyǐng?',ru:'Какой фильм ты хочешь посмотреть?'};
   if(lookupPandaVoiceClip(reply.hanzi)){
    friendlyStage=null;state.awaitQuestion=true;state.turns=(state.turns||0)+1;
    learner(input,{known:true,pinyin:reaction[0],translation:reaction[1],toneVerified:false});
    say(reply,true);note('Панда поняла реакцию и уточняет, какой фильм ты хочешь посмотреть. Тоны не оценивались.');return;
   }
  }
 }
 // Experimental route takes only explicitly reviewed learner metadata and exact existing audio.
 // All other input follows the established engine below, including corrections.
 // ASR already asks confirmation below .65. A known transcript is not a tone score.
 if(semanticFreeChat()&&(state.confidence===null||state.confidence>=.65)){
  const living=semanticPilot.planLiving(input,{mode:'free-chat',confidence:state.confidence});
  if(living){
   friendlyStage=null;state.naturalAwaiting=null;state.awaitQuestion=true;state.turns=(state.turns||0)+1;
   learner(input,living.spoken);semanticContinues=false;
   say(living.line,living.voiceStatus==='registered-exact',{semanticPilot:true,kind:living.kind,toneVerified:false,expression:living.expression,expressionId:++expressionSequence});
   note(living.kind==='living-adaptive'?(living.semantic.help?'Упростили вопрос. Это не оценка произношения.':living.semantic.level==='extended'?'Попробуй ответить полным предложением с 因为.':'Диалог: простой вопрос. Тоны не оценивались.'):living.kind==='living-summary'?'Рассказ только по твоим ответам. Тоны не оценивались.':living.semantic?.slot==='next'?'Хочешь услышать рассказ о своём дне? Скажи: 说说我的一天。':'Панда поняла смысл реплики. Тоны произношения не оценивались.');return;
  }
  const priorCourseLine=state.history.at(-1)?.who==='panda'?state.history.at(-1).hanzi:null;
  const city=respondToCourseCityQuestion(input,priorCourseLine)||respondToCourseFamilyQuestion(input,priorCourseLine)||respondToCourseWorkStudyQuestion(input)||respondToCourseRoutineQuestion(input)||respondToCourseFoodShopQuestion(input)||respondToCourseWellbeing(input)||respondToCourseSocialTravel(input,priorCourseLine);
  if(city){
   friendlyStage=null;state.naturalAwaiting=city.next??null;state.awaitQuestion=true;state.turns=(state.turns||0)+1;
   learner(input,city.spoken);say(city.reply,!!lookupPandaVoiceClip(city.reply.hanzi));note(city.message);return;
  }
  const planned=semanticPilot.plan(input,{mode:'free-chat',confidence:state.confidence});
  // A specific recorded course follow-up must not be replaced with a generic sequence prompt.
  const legacySequence=planned?.semantic?.intent==='express-linked-actions'&&planned.semantic.relation==='sequence'?
   respondToNaturalStatement(input,{awaiting:state.naturalAwaiting,previousPanda:state.history.at(-1)?.who==='panda'?state.history.at(-1).hanzi:null}):null;
  if(legacySequence?.grammar==='sequence'&&legacySequence.spoken?.known&&legacySequence.reply?.hanzi!=='然后呢？'&&lookupPandaVoiceClip(legacySequence.reply?.hanzi)){
   friendlyStage=null;state.naturalAwaiting=legacySequence.next;state.awaitQuestion=true;state.turns=(state.turns||0)+1;
   learner(input,legacySequence.spoken);say(legacySequence.reply,true);note(legacySequence.message);return;
  }
  const spoken=planned&&(planned.spoken||semanticMetadata(input,planned.semantic));
  if(spoken){
   friendlyStage=null;state.naturalAwaiting=null;state.awaitQuestion=true;state.turns=(state.turns||0)+1;
   learner(input,spoken);if(planned.inlineCorrection)rememberPersonalCorrection(spoken.correction,state.confidence);semanticContinues=planned.continuesLearnerTurn===true;
   say(planned.line,true,{semanticPilot:true,kind:planned.kind,toneVerified:false,...(planned.kind==='explain-exact'?{explanation:meaningExplanation(planned.line)}:{})});
   note(planned.inlineCorrection?'Панда поняла смысл и показала исправление. Продолжаем разговор. Тоны не оценивались.':planned.kind==='explain-exact'?'Значение предыдущей реплики показано в переводе. Тоны не оценивались.':'Панда поняла смысл реплики. Тоны по тексту не оценивались.');
   return;
  }
 }else if(semanticPilot)resetSemanticPilot();
 // Accept repeated agreement in conversational context without replacing unrelated lesson answers.
 if(!state.dayMode&&((hsk2&&(hsk2.openChat||(entry.beginnerGreeting&&hsk2.id===101)))||(!hsk2&&state.mode==='nonstop'))&&/^(对对|对对对|是的是的)$/.test(normalize(input))){
  const last=[...state.history].reverse().find(t=>t.who==='panda');
  const s=normalize(input),py=s==='对对'?'Duì, duì.':s==='对对对'?'Duì, duì, duì.':'Shì de, shì de.';
  learner(input,{known:true,pinyin:py,translation:'Да, верно.',toneVerified:false});
  const reply=normalize(last?.hanzi)==='你今天休息吗'?{hanzi:'那你休息一下吧。',pinyin:'Nà nǐ xiūxi yíxià ba.',ru:'Тогда немного отдохни.'}:{hanzi:'然后呢？',pinyin:'Ránhòu ne?',ru:'А дальше?'};
  state.naturalAwaiting=null;state.awaitQuestion=true;say(reply,!!lookupPandaVoiceClip(reply.hanzi));note('Панда поняла согласие; тоны не оценивались.');return;
 }
 // A standalone 什么 / 什么意思 / 请再说一遍 is a contextual clarification in free chat.
 // Preserve graded lesson flows and never reinterpret a longer question as repetition.
 if(!state.dayMode&&((hsk2&&(hsk2.openChat||(entry.beginnerGreeting&&hsk2.id===101))))&&/^(?:什么|什么意思|请再说一遍|再说一遍|你说什么|没听懂|我没听懂)$/.test(normalize(input))){
  const expressions={'什么':['Shénme?','Что?'],'什么意思':['Shénme yìsi?','Что это значит?'],'请再说一遍':['Qǐng zài shuō yí biàn.','Повтори, пожалуйста.'],'再说一遍':['Zài shuō yí biàn.','Повтори ещё раз.'],'你说什么':['Nǐ shuō shénme?','Что ты сказал(а)?'],'没听懂':['Méi tīng dǒng.','Не понял(а).'],'我没听懂':['Wǒ méi tīng dǒng.','Я не понял(а).']};
  const previous=[...state.history].reverse().find(t=>t.who==='panda'&&t.hanzi&&t.pinyin&&t.ru);
  const [pinyin,translation]=expressions[normalize(input)];
  learner(input,{known:true,pinyin,translation,toneVerified:false});
  const reply=previous?{hanzi:previous.hanzi,pinyin:previous.pinyin,ru:previous.ru}:{hanzi:'你想问什么？',pinyin:'Nǐ xiǎng wèn shénme?',ru:'Что ты хочешь спросить?'};
  const meaning=normalize(input)==='什么意思'&&!!previous;
  say(reply,!!lookupPandaVoiceClip(reply.hanzi),meaning?{kind:'explain-exact',explanation:meaningExplanation(reply),toneVerified:false}:null);note(meaning?'Панда объяснила значение предыдущей реплики. Тоны не оценивались.':'Панда повторила предыдущую реплику. Перевод и пиньинь показаны. Тоны не оценивались.');return;
 }
 // Recognize voluntary Chinese name introductions in free HSK1 conversation.
 const standaloneName=state.mode==='nonstop'&&!hsk2&&!state.dayMode&&/^我叫[\p{Script=Han}]{1,12}$/u.test(normalize(input));
 const alreadyIntroduced=state.history.some(turn=>turn.who==='you'&&/^我叫[\p{Script=Han}]{1,12}$/u.test(normalize(turn.hanzi)));
  const establishedLove=normalize(input)==='我爱你'&&alreadyIntroduced&&!state.dayMode&&(!hsk2||hsk2.openChat||(entry.beginnerGreeting&&hsk2.id===101));
  if(establishedLove){
   const affectionate=respondToNaturalStatement(input,{introduced:true});
   friendlyStage=null;state.naturalAwaiting=null;state.awaitQuestion=true;
   learner(input,affectionate.spoken);say(affectionate.reply,!!lookupPandaVoiceClip(affectionate.reply.hanzi));note(affectionate.message);return;
  }
  const introduction=friendlyIntroduction(input,standaloneName?'name':friendlyStage);
 friendlyStage=introduction?.next||null;
 if(introduction){
  const [pinyin,translation]=introduction.spoken;
  learner(input,{known:true,pinyin,translation});
  const [hanzi,replyPinyin,ru]=introduction.reply;
  note('');
  say({hanzi,pinyin:replyPinyin,ru});
  return;
 }
 // v548: an independent, basic HSK1 question about Panda's profession
 // must be understood in BOTH Short and Non-Stop modes. The previously
 // approved Luvvoice files already include 你是老师吗？ (p01) and
 // 我是老师。 (p03); never replace them with synthetic speech or PA-001,
 // which is for the different assertion 我是老师 by the learner.
 // The main /panda-voice-pilot.html route boots with beginnerGreeting
 // inside HSK2 topic 101, even when the visible tab says "Краткие диалоги".
 // Exempt that conversational entry (and explicit free HSK2 chat) from scored
 // HSK2 answer validation; retain the dedicated HSK2 My Day path untouched.
 if(!state.dayMode&&(!hsk2||hsk2.openChat||(entry.beginnerGreeting&&hsk2.id===101))){
  const teacherQuestion=normalize(input);
  if(teacherQuestion==='你是老师吗'||teacherQuestion==='你是老师'){
   const isQuestion=teacherQuestion.endsWith('吗');
   learner(input,{
    known:true,
    pinyin:isQuestion?'Nǐ shì lǎoshī ma?':'Nǐ shì lǎoshī?',
    translation:isQuestion?'Ты учитель?':'Ты учитель.'
   });
   state.naturalAwaiting=null;
   state.awaitQuestion=true;
   const teacherReply={hanzi:'我是老师。',pinyin:'Wǒ shì lǎoshī.',ru:'Я учитель.'};
   say(teacherReply,!!lookupPandaVoiceClip(teacherReply.hanzi));
   note('Панда поняла вопрос. Ответ озвучивается существующей записью 我是老师. Тоны по тексту не оцениваются.');
   return;
  }
 }
 // v539: a simple 什么？ requests repetition, it is not an unknown phrase.
 if(!hsk2&&!state.dayMode&&state.mode==='nonstop'&&normalize(input)==='什么'){
  learner(input,{known:true,pinyin:'Shénme?',translation:'Что?'});
  const previousQuestion=state.prompt?.line;
  const questionText=String(previousQuestion?.hanzi||previousQuestion?.panda||'');
  if(previousQuestion&&/[？?]$/.test(questionText)){
   say(previousQuestion,!!lookupPandaVoiceClip(questionText));
   note('Панда повторила последний вопрос.');
  }else{
   say({hanzi:'你想问什么？',pinyin:'Nǐ xiǎng wèn shénme?',ru:'О чём ты хочешь спросить?'},false);
   note('Можешь задать вопрос по-китайски.');
  }
  return;
 }
 // v542: use reviewed beginner statements as genuine conversation turns,
 // rather than treating a correct assertion as a failed quiz answer.
 // Keep short HSK1 drills and the independent HSK2 My Day scenario intact.
 // Default beginner chat understands natural statements in both visible tabs;
 // other explicit HSK2 lesson entries retain their assessed question path.
 if(((hsk2&&(hsk2.openChat||(entry.beginnerGreeting&&hsk2.id===101)))||(!hsk2&&state.mode==='nonstop'))&&!state.dayMode){
  // Keep HSK1 Non-Stop family answer validation and recorded follow-ups intact.
  // v552 family facts are for the free HSK2 chat route; new 有没有 questions work in both.
  const legacyFamilyAnswer=!hsk2&&state.mode==='nonstop'&&/^(?:我(?:有一个|有|没有)(?:哥哥|姐姐|弟弟|妹妹)|我(?:的)?(?:哥哥|姐姐|弟弟|妹妹)[一二三四五六七八九十]岁)$/u.test(normalize(input));
  const natural=legacyFamilyAnswer?null:respondToNaturalStatement(input,{awaiting:state.naturalAwaiting,previousPanda:state.history.at(-1)?.who==='panda'?state.history.at(-1).hanzi:null});
  if(natural&&!(!hsk2&&state.mode==='nonstop'&&(natural.domain==='identity'||(natural.domain==='everyday'&&/^(你好吗|今天天气怎么样|你几点起床|你几点睡觉)$/.test(normalize(input)))||(natural.domain==='family'&&(/^你有(?:哥哥|姐姐|弟弟|妹妹|妈妈|爸爸)吗$|^你家有几口人$/.test(normalize(input))))))){
   state.naturalAwaiting=natural.next;
   learner(input,natural.spoken);
   state.turns=(state.turns||0)+1;
   state.awaitQuestion=true;
   // Exact approved clips autoplay; unrecorded answers remain text-only.
   say(natural.reply,!!lookupPandaVoiceClip(natural.reply.hanzi));
   note(natural.message);
   return;
  }
  state.naturalAwaiting=null;
 }
 // v536: standalone HSK1 short and Non-Stop replies from real Android reports.
 // HSK2 day practice keeps its dedicated answer validator.
 if(!hsk2&&!state.dayMode){
  const s=normalize(input);
  const genuineLessonAnswer=state.mode==='short'&&!state.done&&conversation?.lines?.[state.step]&&verifyAnswerFor(conversation.lines,state.step,input).ok;
  if(!genuineLessonAnswer&&['不好','我不好','非常好','我非常好','很不错你呢','我很不错你呢','休息','你可以说中文','跑步这么样'].includes(s)){
   const social=everydayMeaning(input,lesson(),null);
   if(social){
    learner(input,{known:true,hanzi:input,pinyin:social.spoken[1],translation:social.spoken[2],topic:1});
    const [hanzi,pinyin,ru]=social.reply;
    say({hanzi,pinyin,ru},false);
    note(social.coachNote||'Панда поняла фразу. Китайские тоны по тексту не оценивались.');
    return;
   }
  }
 }
 if(hsk2){submitHSK2(input);return;}
 if(state.dayMode){
  if(state.dayDone){note('Тренировка завершена. Вернись к уроку или выбери обычные диалоги.');return;}
  // Keep reviewed grammar corrections available inside the HSK2 day dialogue.
  const correction=explainPandaAnswer441(input,{prompt:state.prompt?.line,confidence:state.confidence})||correctPandaGrammarV2(input,{prompt:state.prompt?.line,confidence:state.confidence})||correctCommonPhrase(input);
  if(correction){learner(input,correction.spoken);recordCorrection(input,correction.spoken);pose('retry');note(correction.message);render();return;}
  // A learner may ask one of the recorded HSK2 questions. Answer it in the
  // HSK2 context without advancing the current five-step practice prompt.
  const dayQA=recordedPandaAnswer(input,[1],{course:'hsk2-day'});
  if(dayQA?.kind==='question'){
   learner(input,dayQA.spoken);state.dayResumeStep=state.dayStep;say(dayQA.reply,true);
   note('Это вопрос HSK2 «Мой день». После ответа Панда вернёт текущий вопрос тренировки.');
   return;
  }
  const checked=checkDayAnswer(input,state.dayStep,state.dayMini);
  learner(input,checked.spoken);
  if(checked.ok){state.dayStep++;happy();if(state.dayStep>=dailyQuestions(state.dayMini).length){askNext('correct')}else{askNext('correct');note('Ответ по теме принят. Следующий вопрос. Тоны не оценивались.')}}
  else{pose('retry');note(checked.message);render();if(callPilot&&callConnected)playCallLine(null,'incorrect');}
  return;
 }
 if(state.mode==='nonstop'){
  const activePrompt=state.awaitQuestion?null:state.prompt?.line;
   const rawResult=explainPandaAnswer441(input,{prompt:activePrompt,confidence:state.confidence})||correctPandaGrammarV2(input,{prompt:activePrompt,confidence:state.confidence})||correctCommonPhrase(input)||interpretWorkReply(input,{prompt:activePrompt})||answerLive(input,{allowed:state.allowed,topic:lesson(),prompt:activePrompt,curriculum,date:new Date(),turn:state.turns,profile:{...state.profile,recentQuestions:state.questions.slice(-40)}});
   const familyResult=continueFamilyAfterAnswer({
    input,activePrompt,
    result:addPersonalFollowup(rawResult,{allowed:state.allowed,recentQuestions:state.questions.slice(-40)}),
    allowed:state.allowed,questions:state.questions.slice(-40),
    history:state.history.slice(-60),catalog:topicCatalogGroups(),lookupAudio:lookupPandaVoiceClip
   });
   // v430: use only known facts from THIS open dialogue, and only reviewed
   // questions whose exact approved Panda audio exists.
   const rememberedFamily=state.confidence!==null&&state.confidence<.65?familyResult:
    enrichConversation430({
     input,activePrompt,result:familyResult,profile:state.profile,
     allowed:state.allowed,questions:state.questions.slice(-40),
     history:state.history.slice(-60),catalog:topicCatalogGroups(),lookupAudio:lookupPandaVoiceClip
    });
   const result=state.confidence!==null&&state.confidence<.65?rememberedFamily:
    enrichTopics431({
     input,activePrompt,result:rememberedFamily,profile:state.profile,
     allowed:state.allowed,questions:state.questions.slice(-40),
     history:state.history.slice(-60),catalog:topicCatalogGroups(),lookupAudio:lookupPandaVoiceClip
    });
  learner(input,result.spoken||analyzeLearner(input,state.allowed,state.prompt?.line,curriculum));
  if(result.kind==='empty'){if(!clarifyFirstCall(activePrompt,result.message))note(result.message);return}
  if(result.kind==='correction'){recordCorrection(input,result.spoken);pose('retry');note(result.message);render();if(continuousFirstCall&&callConnected)voiceTurn++;return}
  if(result.reply){
   // Decide completion before drawing Panda's reply. The translated learner
   // date already appears in chat, so the Panda can acknowledge the exercise.
   const completedCalendarRound=isCalendarRoundFinished({
    input,resultKind:result.kind,spoken:result.spoken,prompt:activePrompt,questions:state.questions
   });
   const closingReply=completedCalendarRound?
    {hanzi:'很好！',pinyin:'Hěn hǎo!',ru:'Отлично!'}:result.reply;
   const closingSummary='Мы повторили день недели и дату. Выбери другую тему или задай свой вопрос.';
   state.turns++;state.topic=state.lockedTopic&&state.allowed.includes(state.lockedTopic)?state.lockedTopic:(result.lesson||lesson());state.discussed.add(state.topic);if(state.allowed.includes(state.topic))state.cursor=state.allowed.indexOf(state.topic);if(state.confidence===null||state.confidence>=.65){remember(result.spoken);state.profile.followupOffset=(state.profile.followupOffset||0)+1;}
   state.awaitQuestion=true;if(result.kind==='answer')happy();
   // Do not attempt nonexistent MP3 or switch Panda to a different voice.
   const playReply=completedCalendarRound?false:
    (!result.spoken?.calendarLiteral||!!lookupPandaVoiceClip(closingReply.hanzi));
   say(closingReply,playReply,completedCalendarRound?
    {kind:'calendar-complete',summary:closingSummary}:
    result.explanation?{explanation:result.explanation}:null);
   if(result.wordCard)showWordCard(result.wordCard);
    else if(result.explanation){const row=document.createElement('p');row.textContent=result.explanation;$('learner-feedback').replaceChildren(row);$('learner-feedback').hidden=false;document.documentElement.dataset.feedback='true';}
   let followup=result.followup;
   // Respect the learner's actual calendar topic and previously asked questions.
   // The generic question picker can otherwise jump from today's weekday to a
   // tomorrow-weekday variant, or alternate today's date/weekday indefinitely.
   if(result.spoken?.calendarLiteral&&!state.lockedTopic){
    const otherLesson=result.spoken.topic===4?5:4;
    const nextCalendar=otherLesson===5?'今天几月几号':'今天星期几';
    const askedRecently=state.questions.slice(-8).some(q=>normalize(q)===nextCalendar);
    const candidate=state.allowed.includes(otherLesson)&&!askedRecently?
     nextTopicPrompt(otherLesson,[],new Date(),state.profile):null;
    followup=candidate&&normalize(candidate.hanzi)===nextCalendar
     &&lookupPandaVoiceClip(candidate.hanzi)?
     {...candidate,isContextual:true,audioKey:candidate.hanzi}:null;
   }
   if(completedCalendarRound){followup=null;}
   else if(followup&&state.lockedTopic&&state.allowed.includes(state.lockedTopic)&&followup.lesson!==state.lockedTopic){
     // Preserve contextual questions from the chosen topic. If the generic
     // engine suggests a different topic, use a verified question here instead.
     const pool=topicCatalogGroups().find(g=>g.lesson===state.lockedTopic)?.questions||[];
     const q=pool.find(item=>!state.questions.some(seen=>normalize(seen)===normalize(item.hanzi)))||pool[0];
     followup=q?{hanzi:q.hanzi,pinyin:q.pinyin,ru:q.ru,lesson:state.lockedTopic,audioKey:q.hanzi,accepted:[]}:null;
   }
   else if(followup&&followup.intent!=='relative-age'&&!followup.isContextual){
     if(state.allowed.length>1&&state.turns%3===0){
      const currentIndex=state.allowed.indexOf(state.topic);
      state.cursor=(currentIndex+1)%state.allowed.length;state.askedInTopic=0;
     }
     const selected=state.allowed[state.cursor%state.allowed.length]||state.topic;
     followup=pickCoursePrompt(selected,curriculum,state.questions.concat(input),new Date(),{...state.profile,unlocked:state.allowed})||followup;
    }
   // v425: keep a spontaneous learner question on its own topic and avoid echoing it.
   followup=coherentPandaFollowup({input,result,followup,
    allowed:state.lockedTopic?[state.lockedTopic]:state.allowed,
    questions:state.questions.slice(-20),catalog:topicCatalogGroups(),lookupAudio:lookupPandaVoiceClip});
   // v435: preserve a useful question but never re-ask a known fact.
   // Replacement is from the same unlocked topic with an exact existing MP3.
   if(state.confidence===null||state.confidence>=.65)
    followup=refineFollowup435({
     followup,profile:state.profile,
     allowed:state.lockedTopic?[state.lockedTopic]:state.allowed,
     questions:state.questions.slice(-40),history:state.history.slice(-60),
     catalog:topicCatalogGroups(),lookupAudio:lookupPandaVoiceClip
    });
   if(continuousFirstCall&&callConnected&&normalize(followup?.hanzi)==='你呢')followup=null;
   if(followup){state.followup=followup;scheduleFollowup(continuousFirstCall?900:Math.max(4500,Math.min(7000,(result.reply.pinyin?.length||50)*65)));render();}
   note(completedCalendarRound?closingSummary:
    followup?.intent==='relative-age'?'Панда запомнила твою реплику о семье и задаст уточняющий вопрос.':
    followup?'Панда продолжит вопросом по пройденным темам. Можешь ответить или спросить раньше.':
    result.message||'Продолжай или нажми «Ещё вопрос».');
   if(state.confidence!==null&&state.confidence<.65){cancelFollowup();note('Распознано неуверенно. Проверь текст в истории и повтори при необходимости.');}return;
  }
  if(!clarifyFirstCall(activePrompt,result.message)){note(result.message);render();}return;
 }
 const shortLine=conversation.lines[state.step];
 if(!state.done&&shortLine&&previous?.who==='panda'&&normalizeAnswer(previous.hanzi)===normalizeAnswer(shortLine.panda)){
  const model=beginnerFragmentModel(input,shortLine.panda);
  if(model&&verifyAnswerFor(conversation.lines,state.step,model[0]).ok){
   learner(input,null);
   modelFullAnswer(model);
   return;
  }
 }
 // Keep actual lesson answers and reviewed grammar corrections on the original path.
 if((state.done||!verifyAnswerFor(conversation.lines,state.step,input).ok)&&respondIndependentNatural(input))return;
 const spoken=explainPandaAnswer441(input,{prompt:conversation.lines[state.step],confidence:state.confidence})?.spoken||correctPandaGrammarV2(input,{prompt:conversation.lines[state.step],confidence:state.confidence})?.spoken||correctCommonPhrase(input)?.spoken||analyzeLearner(input,[1,conversation.id],conversation.lines[state.step],curriculum);learner(input,spoken);
 const greeting=(noviceCall&&isBeginnerGreeting(input))||/^(你好[呀啊]?|早上好[呀啊]?|中午好[呀啊]?|下午好[呀啊]?|晚上好[呀啊]?)$/.test(normalize(input));
 const social=replyToExtraSpeech(input,conversation.id,curriculum);
 if(spoken.correction){recordCorrection(input,spoken);pose('retry');note(spoken.correction.why);render();return}
 const question=answerLive(input,{allowed:state.allowed,topic:conversation.id,curriculum,date:new Date(),turn:1,profile:state.profile});
 if(['question','explanation'].includes(question.kind)&&!(greeting&&state.step===0&&!state.done)){say(question.reply);note(state.done?'Можно продолжить в Non-Stop.':'Теперь вернись к учебному вопросу: '+conversation.lines[state.step].instruction);return}
 if(question.kind==='locked'){note(question.message);return}
 // Any supported greeting can answer the opening, with the same greeting echoed.

 const result=verifyAnswerFor(conversation.lines,state.step,input);
 if(!state.done&&(result.ok||(state.step===0&&greeting))){
  if(state.reviewStep===state.step){clearReviewedMistake(storage,conversation.id,state.step);state.reviewStep=null}
  state.step++;happy();
  if(state.step>=conversation.lines.length){state.done=true;state.shortReply=conversation.replies[result.branch||'short']||conversation.replies.short||Object.values(conversation.replies)[0];try{storage?.setItem(conversation.id===1?'pg-panda-voice-pilot-v1-last':`pg-panda-voice-lesson${conversation.id}-last`,new Date().toISOString())}catch{}if(!continueFirstCallAfterRound()){say(state.shortReply,true,null,'correct');note('Краткий диалог завершён. Можешь продолжить в Non-Stop.');}}
  else{say(conversation.lines[state.step],true,null,'correct');note('Ответ по смыслу подходит. '+conversation.lines[state.step].instruction)}return;
 }
 // An independent calendar phrase may be discussed without counting it as
 // the required short-dialog answer or advancing the lesson.
 if(question.spoken?.calendarLiteral&&question.reply){
  say(question.reply,!!lookupPandaVoiceClip(question.reply.hanzi));
  note(state.done?'Календарная фраза понятна. Можешь продолжить в Non-Stop.':
   'Календарная фраза понятна. Теперь ответь на учебный вопрос: '+conversation.lines[state.step]?.hanzi);
  return;
 }
 // Answer greetings and genuine learner questions without marking them wrong.
 if(social.answer&&(['你好吗','你呢','谢谢'].includes(normalize(input))||greeting||state.done)){
  say(social.answer);note(state.done?'Продолжай или выбери Non-Stop.':'Теперь ответь на учебный вопрос. '+conversation.lines[state.step].instruction);return;
 }
 if(!state.done){noteMistake(storage,conversation.id,state.step);pose('retry');state.display=conversation.lines[state.step];render();note('Пока не подходит. '+conversation.lines[state.step].instruction);if(callPilot&&callConnected)playCallLine(null,'incorrect')}else note(social.help||'Попробуй фразу из этого урока.');
}
// Browser speech recognition is not the same as permission to use the microphone.
// Some in-app browsers expose SpeechRecognition but never call onstart/onerror.
function showMicRecovery(message){
 note(message);
 $('speech-recovery-message').textContent=message;
 $('speech-check-result').textContent='';
 $('speech-recovery').hidden=false;
 offerPandaMicRecovery('ai');
}
function hideMicRecovery(){
 $('speech-recovery').hidden=true;
 $('speech-check-result').textContent='';
}
function shareableSpeechUrl(){
 const link=new URL(location.href);
 const params=new URLSearchParams(location.search);
 if(params.has('lesson'))link.searchParams.set('lesson',params.get('lesson'));
 return link.href;
}
async function inspectMicPermission(){
 const target=$('speech-check-result');
 target.textContent='Проверяю доступ (браузер может запросить разрешение)…';
 if(!window.isSecureContext){target.textContent='Микрофон доступен только через HTTPS. Открой ссылку в Chrome.';return}
 if(!navigator.mediaDevices?.getUserMedia){
  target.textContent='Этот браузер не умеет проверять микрофон. Открой страницу непосредственно в Chrome.';return;
 }
 let stream=null;
 try{
  // Diagnostic only; no audio is stored or uploaded by Panda Go.
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  target.textContent='✅ Микрофон разрешён и доступен. Если Панда не распознаёт речь, попробуй Chrome: браузерная служба распознавания может быть недоступна.';
 }catch(e){
  const key=String(e?.name||'');
  target.textContent=key==='NotAllowedError'||key==='PermissionDeniedError'
   ?'⛔ Микрофон запрещён. Android: разреши микрофон для Chrome. Chrome: Настройки сайтов → Микрофон → Разрешить для Panda Go.'
   :key==='NotFoundError'||key==='DevicesNotFoundError'
    ?'Микрофон не найден. Проверь настройки Android и подключённую гарнитуру.'
    :'Не удалось проверить микрофон ('+(key||'неизвестная ошибка')+'). Попробуй напрямую в Chrome.';
 }finally{
  try{stream?.getTracks().forEach(track=>track.stop())}catch{}
 }
}
async function copySpeechUrl(){
 const target=$('speech-check-result'),value=shareableSpeechUrl();
 try{
  if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value);
  else{
   const input=document.createElement('textarea');input.value=value;input.setAttribute('readonly','');input.style.position='fixed';input.style.opacity='0';document.body.append(input);input.select();
   const copied=document.execCommand?.('copy');input.remove();if(!copied)throw Error('clipboard unavailable');
  }
  target.textContent='✅ Ссылка скопирована. Открой Chrome и вставь её в адресную строку.';
 }catch{
  target.textContent='Браузер запретил копирование. Используй кнопку «Открыть страницу» или скопируй адрес сайта вручную.';
 }
}
$('speech-check').addEventListener('click',inspectMicPermission);
$('speech-copy').addEventListener('click',copySpeechUrl);
$('speech-chrome').href=shareableSpeechUrl();

function selectPandaSpeech563(result, allowProfessionRecovery) {
 const alternatives=Array.from(result||[]).map(a=>({text:String(a?.transcript||'').trim(),confidence:typeof a?.confidence==='number'&&a.confidence>0?a.confidence:null})).filter(a=>a.text);
 const first=alternatives[0]||{text:'',confidence:null};
 const key=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
 if(!allowProfessionRecovery||!/^你是(?:一双|一首)(?:吗)?$/u.test(key(first.text)))return {...first,original:first.text,recovered:false};
 const exact=alternatives.find(a=>/^你是医生(?:吗)?$/u.test(key(a.text)));
 if(exact)return {...exact,original:first.text,recovered:true};
 return {...first,text:key(first.text).endsWith('吗')?'你是医生吗？':'你是医生？',original:first.text,recovered:true};
}
function cancelLocalCallTask(){
 const session=localCallTask;localCallTask=null;session?.capture.cancel();
}
async function toggleBeginnerReserve(){
 if(!callPilot||!callConnected||state.active||localCallTask||reserveState==='loading')return reserveState;
 if(reserveState==='on'){reserveState='off';return reserveState;}
 if(reserveLoaded){reserveState='on';return reserveState;}
 reserveState='loading';
 try{await prepareBeginnerReserve();reserveLoaded=true;reserveState='on';}
 catch{reserveState='error';}
 return reserveState;
}
async function startLocalCallVoice(auto=false,handsFree=false){
 const sharedStream=handsFree&&micAlive(heldMic)?heldMic.stream:null;
 if(!callPilot||(!sharedStream&&((!auto&&reserveState!=='on')||!(state.speechConsent||(auto&&courseLocalMicEnabled&&canUseCourseLocalMic()))))||!callConnected)return;
 if(!navigator.mediaDevices?.getUserMedia||!globalThis.MediaRecorder){showMicRecovery('В этом браузере резерв не может открыть микрофон.');return;}
 if(!continuousFirstCall)cancelFollowup();stopAudio();stopRecognition();callSpeechDraft=null;if(!continuousFirstCall)callSpeechLast='';reserveAction=false;
 if(!sharedStream&&!auto)callTone?.unavailable('recognition-only');
 hideMicRecovery();state.active=true;micActivatedAt=Date.now();updateMic();note('Подключаю микрофон…');
 const diagnosticStart=diagnostic.mark();diagnostic.emit('mic_start','local');
 const session={ready:false,startedAt:0,capture:recordBeginnerReserve({sharedStream,sharedContext:sharedStream?heldMic.context:null,voiceFloor:sharedStream&&androidCall ? .003 : .007,autoStop:auto||handsFree,endSilenceMs:auto||handsFree?850:1400})};localCallTask=session;
 const wasWarm=reserveLoaded;
 const trimShortReply=continuousFirstCall;
 let modelPhase=reserveLoaded?'ready':'loading';
 const model=auto?prepareBeginnerReserve().then(()=>{reserveLoaded=true;modelPhase='ready';return true;},()=>{modelPhase='failed';return false;}):Promise.resolve(true);
 try{
  const ready=await session.capture.ready;if(localCallTask!==session)return;
  if(!ready){diagnostic.emit('asr_failure','local',diagnostic.elapsed(diagnosticStart),'audio-capture');localCallTask=null;state.active=false;session.capture.cancel();updateMic();if(sharedStream&&recoverHeldCapture())return;if(sharedStream)releaseHeldMic();showMicRecovery('Резерв не получил доступ к микрофону. Проверь разрешение в Chrome.');return;}
  session.ready=true;session.startedAt=Date.now();diagnostic.emit('mic_ready','local',diagnostic.elapsed(diagnosticStart));
  pose('listening');note(sharedStream?(reserveLoaded?'Слушаю. Просто закончи фразу.':'Слушаю. При первом звонке распознавание ещё подготавливается.'):auto?'Скажи фразу. Можно нажать «Стоп» или просто закончить говорить.':'Резерв слушает. Скажи фразу и нажми «Стоп».');
  const blob=await session.capture.result;if(localCallTask!==session)return;
   const diagnosticSpeechEnd=diagnostic.mark();diagnostic.emit('speech_end','local');
  state.active=false;pose('idle');updateMic();
  if(sharedStream&&!blob?.size){
    diagnostic.emit('asr_failure','local',undefined,'empty');
   localCallTask=null;if(micAlive(heldMic)){
    if(resumeQuietWindow())return;
    if(!recoverContinuousVoice('silent')){if(++emptyTurns>=2)heldVoiceFailure('silent');else{voiceTurn++;note('Пока не услышала фразу. Скажи ответ ещё раз.');}}
   }
   return;
  }
  note(sharedStream&&!reserveLoaded?'Фраза записана. Загружаю распознавание…':'Распознаю фразу…');
  const refineVoice=sharedStream&&!(singlePassTone&&wasWarm)?callTone?.previewRecording?.(blob):null;
  if(!refineVoice&&auto&&!wasWarm&&blob?.size)callTone?.fromRecording(blob,'',{rawOnly:true});
   let text='',timer,limitHit=false,asrFailed=false,asrTiming=null,quietAudio=false;
   try{
    text=await Promise.race([model.then(ok=>ok?transcribeBeginnerReserve(blob,{trimShortReply,requireSpeechEvidence:!!sharedStream,onQuiet:()=>{quietAudio=true;},onEvidence:e=>{asrTiming=e;}}):''),new Promise(resolve=>{timer=setTimeout(()=>{limitHit=true;resolve('')},sharedStream?(wasWarm?5200:9000):18000)})]);
   }catch{asrFailed=true;}finally{clearTimeout(timer)}
   if(localCallTask!==session)return;
   localCallTask=null;
   if(quietAudio&&sharedStream&&resumeQuietWindow())return;
   if(!quietAudio&&sharedStream&&micAlive(heldMic)){heldMic.quietWindows=0;heldMic.captureRetries=0;}
    diagnostic.emit(text?'asr_result':'asr_failure','local',diagnostic.elapsed(diagnosticSpeechEnd),text?undefined:limitHit?'timeout':asrFailed?'failed':'empty');
   if(!text){
    callSpeechLast='';
    if(blob?.size&&!refineVoice)callTone?.fromRecording(blob,'',{rawOnly:true});
    if(sharedStream&&micAlive(heldMic)){
     if(modelPhase==='ready'&&!asrFailed&&recoverContinuousVoice(limitHit?'timeout':'empty'))return;
     if(modelPhase==='failed'||asrFailed)heldVoiceFailure('failed');
     else if(limitHit)heldVoiceFailure(modelPhase==='loading'?'loading':'timeout');
     else heldVoiceFailure('empty');
     return;
    }
    if(auto){if(wasWarm||!blob?.size)callTone?.fromRecording(blob,'',{rawOnly:true});note('Слова не разобрались. Можно повторить или написать ответ.');}
    else showMicRecovery('Резерв не распознал слова. Попробуй ещё раз или выбери «Написать».');
    return;
   }
   const previous=state.history.at(-1);
   const contextual=resolveContextSpeech(text,{previous:previous?.who==='panda'?previous.hanzi:(!previous?state.prompt?.line?.hanzi:'')});
   text=contextual.text;
   if(contextual.status==='uncertain'){
    callSpeechLast='';
    callTone?.fromRecording(blob,'',{rawOnly:true});
    if(!recoverContinuousVoice('empty')){if(sharedStream&&micAlive(heldMic))heldVoiceFailure('empty');else note('Не удалось надёжно понять фразу. Повтори или напиши ответ.');}
    return;
   }
   const toneOptions={asrTiming,recovery:contextual.status};
   if(refineVoice)refineVoice(text,toneOptions);else callTone?.fromRecording(blob,text,toneOptions);
  state.confidence=null;
  state.speechSignal={id:(state.speechSignal?.id||0)+1,kind:'uncertain',text,rawText:contextual.raw,recovery:contextual.status,confidence:null,contentVerified:false,toneVerified:false};
  callSpeechLast=text;clearVoiceHelp();
  if(openWithoutConfirm){
   callSpeechDraft=null;if(sharedStream||/\p{Script=Han}/u.test(text))voiceTurn++;
   diagnostic.emit('dialog_submit','ui');
   try{submit(text);if(contextual.status==='recovered')note('Распознано: '+contextual.raw+' → по контексту: '+text+'. Тоны пока не оценены.');}catch{
    diagnostic.emit('dialog_failure','ui',undefined,'failed');
    // The ASR task has already ended. Do not silently swallow a dialogue error.
    if(callConnected){if(callIntro==='transition')callIntro='answer';clearTimeout(introTimer);voiceTurn++;note('Ответ распознан, но диалог не смог продолжиться. Повтори ответ или начни звонок заново.');}
   }
   return;
  }
  $('message').value=text;
  callSpeechDraft={id:++callSpeechDraftId,text};
  note('Проверь услышанную фразу.');
 }catch{
  if(localCallTask!==session)return;
  diagnostic.emit('asr_failure','local',diagnostic.elapsed(diagnosticStart),'failed');session.capture.cancel();localCallTask=null;state.active=false;pose('idle');updateMic();
  if(sharedStream&&recoverHeldCapture())return;
  if(sharedStream)releaseHeldMic();
  showMicRecovery('Резерв не смог обработать запись. Можно повторить или переключиться на обычный режим в настройках.');
 }
}
function cancelStandaloneTone(){clearTimeout(standaloneToneTimer);standaloneToneTimer=0;}
async function startRecognition(skipTone=false,handsFree=false){
 cancelStandaloneTone();
 if(callPilot&&!callConnected)return;
 if(localCallTask){if(state.active){if(localCallTask.ready)localCallTask.capture.stop();}else note('Разбираю запись на устройстве…');return;}
 const autoTones=singleBrowserMic&&!fastBrowserPilot&&!!callTone?.isEnabled();
 const localAuto=autoTones||(fastBrowserPilot&&reserveState==='on');
 if(callPilot&&(reserveState==='on'||autoTones)){
  if(!(state.speechConsent||(autoTones&&courseLocalMicEnabled&&canUseCourseLocalMic()))){$('speech-dialog').showModal();return;}
  if(window.isSecureContext===false){showMicRecovery('Для микрофона нужен HTTPS.');return;}
  return startLocalCallVoice(localAuto,handsFree);
 }
 if(state.active){
   if(callPilot&&finalizeSpeech){finalizeSpeech();return;}
   // A second tap immediately after Android permission or microphone activation is usually accidental.
   if(Date.now()-micActivatedAt<2800){note('🎙 Микрофон уже включён. Говори по-китайски…');return}
   if(callTone&&finalizeSpeech){finalizeSpeech();return;}
   stopRecognition();note('Микрофон остановлен по нажатию. Нажми 🎙, чтобы говорить снова.');return
  }
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech){reserveAction=callPilot;showMicRecovery('Распознавание китайской речи в этом браузере недоступно. Открой ссылку в Chrome или отвечай текстом.');return}
 if(!state.speechConsent){$('speech-dialog').showModal();return}
 if(window.isSecureContext===false){showMicRecovery('Для микрофона нужен HTTPS. Открой опубликованный Panda Go в Chrome.');return}
 if(callPilot){callSpeechDraft=null;if(!continuousFirstCall)callSpeechLast="";reserveAction=false;}
 if(!continuousFirstCall)cancelFollowup();stopAudio();stopRecognition();let r;
 try{
  r=new Speech();r.lang='zh-CN';r.continuous=false;r.interimResults=callPilot;r.maxAlternatives=5;
 }catch{showMicRecovery('Браузер не смог создать сеанс распознавания. Открой ссылку в Chrome.');return}
 const diagnosticStart=diagnostic.mark();let diagnosticSpeechEnd=NaN,diagnosticError;
 diagnostic.emit('mic_start','browser');
 recognition=r;const token=++epoch;state.active=true;micActivatedAt=Date.now();
 let heard=false,failed=false,started=false,startIssued=false,audioStarted=false,toneCaptureStarted=false,heardSpeech=false,finalizing=false,interim='';
 const valid=()=>recognition===r&&epoch===token;
 const offerDraft=(text,confidence,original=text)=>{
  const value=String(text||'').trim().slice(0,160);
  if(!value)return false;
  heard=true;
  if(toneCaptureStarted)callTone?.finish(value,null);
  stopRecognition();
  state.confidence=null;$('message').value=value;
  state.speechSignal={id:(state.speechSignal?.id||0)+1,kind:'uncertain',text:value,confidence,contentVerified:false,toneVerified:false};
  if(callPilot){
   callSpeechLast=value;
   if(openWithoutConfirm){$('message').value='';callSpeechDraft=null;note('Не расслышала до конца. Повтори или напиши ответ.');return true;}
   callSpeechDraft={id:++callSpeechDraftId,text:value};
   if(callPilot&&!isExpectedNoviceReply(value)&&!acceptsLessonReply(lessonQuestion(),value))reserveAction=true;
   note('Проверь услышанную фразу.');
  }else{
   note('Распознано неуверенно: '+original+'. Проверь текст и нажми ➤ или повтори через 🎙.');
   $('message').focus();
  }
  return true;
 };
 const fail=(message,unheard=false)=>{
  if(!valid())return;
  if(callPilot&&interim&&!(fastBrowserPilot&&openWithoutConfirm)&&offerDraft(interim,null))return;
  failed=true;diagnostic.emit('asr_failure','browser',diagnostic.elapsed(Number.isFinite(diagnosticSpeechEnd)?diagnosticSpeechEnd:diagnosticStart),diagnosticError||'unknown');
  if(toneCaptureStarted)callTone?.finish('',null);
  stopRecognition();
   if(fastBrowserPilot&&callConnected&&state.speechConsent&&!document.hidden&&reserveState!=='on'&&!!navigator.mediaDevices?.getUserMedia&&!!globalThis.MediaRecorder&&!['not-allowed','aborted'].includes(diagnosticError)&&(heardSpeech||['no-speech','network','audio-capture','service-not-allowed','language-not-supported'].includes(diagnosticError))){
    reserveState='on';const retryEpoch=epoch;note('Браузер не разобрал фразу. Переключаюсь на локальное распознавание. Повтори ответ.');
    setTimeout(()=>{if(callConnected&&!document.hidden&&epoch===retryEpoch&&!state.active&&reserveState==='on')void startLocalCallVoice(true,false);},350);return;
   }
   if(callPilot){
    reserveAction=true;
    if(androidCall&&heardSpeech)message='Голос слышно, но браузер не разобрал слова. Можно попробовать распознавание на устройстве.';
   }
   if(callPilot&&toneCaptureStarted&&(heardSpeech||audioStarted)){
   skipCallToneOnce=true;
   message+=' Следующую попытку проверим без параллельной записи графика.';
  }
  showMicRecovery(message);
  if(unheard&&!callPilot)play(clarificationLine(2));
 };
 const emptyCall=()=>heardSpeech
  ?'Микрофон услышал голос, но браузер не вернул китайский текст. Нажми «Говорить» и попробуй ещё раз или выбери «Написать».'
  :'Браузер не распознал речь. Нажми «Говорить» и произнеси короткую фразу или выбери «Написать».';
 finalizeSpeech=()=>{
  if(!valid()||heard||finalizing)return;
  if(!startIssued){stopRecognition();note('Микрофон остановлен.');return}
  finalizing=true;note('Завершаю распознавание…');
  try{r.stop()}catch{fail(callPilot?emptyCall():'Не удалось завершить распознавание.');return}
  if(!valid()||heard)return;
  clearTimeout(recognitionEndTimer);
  recognitionEndTimer=setTimeout(()=>{if(valid()&&!heard)fail(callPilot?emptyCall():'Не получен окончательный текст. Попробуй ещё раз.')},androidCall||noviceCall?3300:callPilot?1700:3000);
 };
 hideMicRecovery();updateMic();note('Подключаю микрофон…');
 r.onstart=()=>{
  if(!valid())return;
  diagnostic.emit('mic_ready','browser',diagnostic.elapsed(diagnosticStart));started=true;pose('listening');note('Распознавание запущено. Говори по-китайски…');
  clearTimeout(watchdog);
  watchdog=setTimeout(()=>{if(!valid()||heard||failed)return;
   if(callPilot&&heardSpeech){finalizeSpeech();return;}
   fail(callPilot?emptyCall():audioStarted
   ?'Микрофон подключён, но речь не распознана. Попробуй говорить ближе или открой в Chrome.'
   :'Служба распознавания запустилась, но не получила звук с микрофона. Проверь разрешение или открой в Chrome.');},callPilot?10500:16000);
 };
 r.onaudiostart=()=>{if(valid()){audioStarted=true;note('🎙 Микрофон активен. Говори по-китайски…')}};
 r.onspeechstart=()=>{if(valid()){heardSpeech=true;clearTimeout(speechEndTimer);note('🎙 Слышу речь, распознаю китайский…')}};
 // Request final transcription when Android Chrome detects the end of actual speech.
 // r.stop() finalizes audio; unlike abort() it can still deliver the final result.
 r.onspeechend=()=>{
  if(!valid()||heard)return;
  diagnosticSpeechEnd=diagnostic.mark();diagnostic.emit('speech_end','browser');
   heardSpeech=true;note('⏳ Речь закончилась. Распознаю китайскую фразу…');clearTimeout(speechEndTimer);
  speechEndTimer=setTimeout(()=>{if(valid()&&!heard){if(callPilot)finalizeSpeech();else try{r.stop()}catch{fail('Не удалось завершить распознавание. Попробуй написать фразу или повтори ещё раз.')}}},androidCall?1200:noviceCall?1050:callPilot?650:1100);
 };
 r.onresult=e=>{
  if(!valid())return;
  const result=e.results?.[e.resultIndex??0]||e.results?.[0];
  if(callPilot&&result?.isFinal===false){
   const text=String(result[0]?.transcript||'').trim().slice(0,160);
   if(text){heardSpeech=true;interim=text;if(!finalizing)note('Слышу: '+text);}
   return;
  }
  clearTimeout(speechEndTimer);clearTimeout(recognitionEndTimer);
   const freeConversation=!state.dayMode&&(!hsk2||hsk2.openChat||(entry.beginnerGreeting&&hsk2.id===101));
   const greetingContext=noviceCall&&!lessonRound&&(state.step===0||isBeginnerGreeting(current()?.hanzi||current()?.panda));
   const activeLesson=lessonQuestion(), top=result?.[0]?.transcript||'';
   // Use a real browser alternative only. Prefer the primary if it is a
   // valid reply, and ask for confirmation on any recovered alternative.
   const compatible=text=>activeLesson?acceptsLessonReply(activeLesson,text):
    state.dayMode&&checkDayAnswer(text,state.dayStep,state.dayMini).ok;
   const guidedAlternative=callPilot&&!noviceCall&&(activeLesson||state.dayMode)&&top&&!compatible(top)
    ?chooseReviewedAlternative(result,t=>compatible(t)&&!!matchCourseHint(activeLesson?.hanzi||state.prompt?.line?.hanzi,t,lessonCall.level))
    :null;
    let selected=beginnerSpeechCandidate(result,greetingContext)
      ||(noviceCall?chooseReviewedAlternative(result,isExpectedNoviceReply):guidedAlternative)
      ||selectPandaSpeech563(result,freeConversation);
    const prior=state.history.at(-1);
    const contextual=resolveContextSpeech(top,{previous:prior?.who==='panda'?prior.hanzi:(!prior?state.prompt?.line?.hanzi:''),confidence:result[0]?.confidence>0?result[0].confidence:null});
    if(contextual.status==='uncertain'){offerDraft(contextual.raw,null,contextual.raw);return;}
    if(contextual.status==='recovered')selected={...selected,text:contextual.text,original:contextual.raw,confidence:null,recovered:true,exactGreeting:false};
    const text=contextual.status==='recovered'?contextual.text:openWithoutConfirm?String(top).trim().slice(0,160):selected.text;
    const expected=isExpectedNoviceReply(text);
  if(!text){fail('Браузер вернул пустой ответ. Попробуй ещё раз в Chrome или напиши фразу.');return}
  diagnostic.emit('asr_result','browser',diagnostic.elapsed(diagnosticSpeechEnd));
   const confidence=selected.confidence;
  if(callPilot&&!expected&&!selected.exactGreeting&&!compatible(text))reserveAction=true;
  if(callPilot&&!openWithoutConfirm&&(selected.recovered||(confidence===null&&!selected.exactGreeting&&!expected&&!acceptsLessonReply(lessonQuestion(),text))||(confidence!==null&&confidence<.65))){offerDraft(text,confidence,selected.original);return;}
  heard=true;
  // A final ASR transcript must cancel all watchdogs and finish mic capture.
  // Otherwise Android can later say 'speech not recognized' after Panda replied.
  clearTimeout(watchdog);
  if(toneCaptureStarted)callTone?.finish(text,selected.recovered?null:confidence);
  stopRecognition();
  if(!callPilot&&(selected.recovered||confidence===null||confidence<.65)){
   // The ASR transcript is uncertain: the learner must approve it before any dialogue update.
   state.confidence=null;$('message').value=text;
   state.speechSignal={id:(state.speechSignal?.id||0)+1,kind:'uncertain',text,confidence,contentVerified:false,toneVerified:false};
   note('Распознано неуверенно: '+selected.original+(selected.recovered?' → возможно, '+text:'')+'. Проверь текст и нажми ➤ или повтори через 🎙.');
   $('message').focus();return;
  }
  if(callPilot){callSpeechLast=String(text).slice(0,160);if(openWithoutConfirm&&/\p{Script=Han}/u.test(text))voiceTurn++;}
  state.confidence=confidence;
  submit(text);
  // ASR returns text and optional confidence, never a validated acoustic tone score.
  const latestLearner=[...state.history].reverse().find(turn=>turn.who==='you'&&turn.hanzi===text);
  const correctionHanzi=latestLearner?.analysis?.correction?.inlineConversation?null:latestLearner?.analysis?.correction?.hanzi||null;
  const reliable=!selected.recovered&&state.confidence!==null&&state.confidence>=.85;
  const kind=state.confidence!==null&&state.confidence<.65?'uncertain'
    :correctionHanzi&&reliable?'content-error':'text-only';
  state.speechSignal={
    id:(state.speechSignal?.id||0)+1,kind,text,confidence:state.confidence,
    correctionHanzi:kind==='content-error'?correctionHanzi:null,
    contentVerified:false,toneVerified:false
  };
  if(selected.recovered)note('Браузер распознал: '+selected.original+'. Панда предположила: '+text+'. Тоны не оценивались.');
   else if(!openWithoutConfirm&&kind==='uncertain')note('Распознано неуверенно. Проверь текст и повтори при необходимости.');
  state.confidence=null;
 };
 r.onerror=e=>{
  if(!valid()||heard)return;
  diagnosticError=e?.error;
   // Some Android implementations cannot share mic capture with browser ASR.
  // Retry recognition once without the optional diagnostic in that case.
  if(e?.error==='audio-capture'&&toneCaptureStarted){diagnostic.emit('asr_failure','browser',diagnostic.elapsed(diagnosticStart),'audio-capture');toneMicConflict=true;stopRecognition();callTone?.unavailable('microphone-conflict');startRecognition(true,handsFree);return;}
  const reasons={
   'not-allowed':'Доступ к микрофону запрещён. Разреши микрофон для сайта в Chrome и в настройках Android.',
   'service-not-allowed':'Браузер запретил службу распознавания. Открой страницу напрямую в Chrome.',
   'network':'Служба распознавания речи не отвечает через эту сеть. Проверь интернет или используй текст.',
   'no-speech':'Не расслышала китайскую речь. Повтори поближе к микрофону.',
   'audio-capture':'Микрофон занят или недоступен. Проверь разрешение в Android и Chrome.',
   'language-not-supported':'Этот браузер не поддерживает распознавание китайского zh-CN.',
   'aborted':'Распознавание неожиданно прервалось. Попробуй ещё раз.'
  };
  if(androidCall&&e?.error==='no-speech'&&(heardSpeech||interim)){deferEnd();return;}
  fail(reasons[e?.error]||'Ошибка распознавания. Открой Panda Go напрямую в Chrome или используй текст.',e?.error==='no-speech');
 };
 const deferEnd=()=>{
  if(!valid()||heard||failed)return;clearTimeout(watchdog);clearTimeout(speechEndTimer);
  note('⏳ Завершаю распознавание…');
  // A late Android final result can arrive after nomatch/end. Do not
  // overwrite the still-useful interim or abort a genuinely pending final.
  clearTimeout(recognitionEndTimer);
  recognitionEndTimer=setTimeout(()=>{if(valid()&&!heard&&!failed)fail(callPilot?emptyCall():started?'Распознавание завершилось без результата. Попробуй Chrome или текст.':'Браузер не подключил службу распознавания. Открой ссылку напрямую в Chrome.')},androidCall?2600:noviceCall?2600:callPilot?900:1200);
 };
 r.onnomatch=()=>{if(valid()&&!heard){if(androidCall&&(heardSpeech||audioStarted))deferEnd();else fail('Речь не распознана. Попробуй ещё раз или напиши ответ по-китайски.',true);}};
 r.onend=deferEnd;
 const skipThisCapture=skipCallToneOnce;skipCallToneOnce=false;
 // A recognition-only retry is a new utterance. Do not retain the prior voice graph.
 if(callTone?.isEnabled()&&(singleBrowserMic||skipThisCapture||skipTone===true||toneMicConflict))callTone.unavailable('recognition-only');
 if(callTone?.isEnabled()&&!singleBrowserMic&&skipTone!==true&&!toneMicConflict&&!skipThisCapture){toneCaptureStarted=await callTone.begin();if(!valid())return;}
 // Start watchdog BEFORE r.start(): some implementations fire onstart synchronously.
 watchdog=setTimeout(()=>fail('Браузер не подключил распознавание за 7 секунд. Если ссылка открыта внутри мессенджера, выбери ⋮ → Открыть в браузере → Chrome.'),7000);
 try{startIssued=true;r.start()}catch{
  fail('Не удалось запустить распознавание. Проверь разрешения или открой Panda Go напрямую в Chrome.');
 }
}
// One-tap practice guide. Lessons are selected from actual progress, and every
// advertised question has been checked against the same answer engine used here.
function openAskPandaGuide(){
 cancelFollowup();stopRecognition();stopAudio();
 const root=$('ask-panda-topics');root.replaceChildren();
 const groups=topicCatalogGroups();
 for(const group of groups){
  const box=document.createElement('details');box.className='ask-panda-topic';
  box.open=group.lesson===conversation.id||groups.length===1;
  const summary=document.createElement('summary');summary.textContent=group.lesson+'. '+group.title+' · '+group.questions.length+' вопросов';
  const options=document.createElement('div');options.className='ask-panda-question-list';
  for(const question of group.questions){
   const b=document.createElement('button');b.type='button';b.className='ask-panda-question';
   b.setAttribute('aria-label',question.hanzi+' — '+question.ru+'. Вставить вопрос');
   const zh=document.createElement('strong');zh.className='zh';zh.textContent=question.hanzi;
   const py=document.createElement('span');py.className='py';py.textContent=question.pinyin;
   const ru=document.createElement('span');ru.className='ru';ru.textContent=question.ru;
   b.append(zh,py,ru);
   b.addEventListener('click',()=>{
    $('ask-panda-dialog').close();
    if(state.mode!=='nonstop')setMode('nonstop');
    cancelFollowup();$('message').value=question.hanzi;
    $('message').focus();
    note('Вопрос выбран. Нажми ➤, чтобы отправить, или скажи его сам через 🎙. Это не оценка тонов.');
   });
   options.append(b);
  }
  box.append(summary,options);root.append(box);
 }
 if(!groups.length){const p=document.createElement('p');p.textContent='Пока нет проверенных вопросов для текущего урока.';root.append(p)}
 $('ask-panda-dialog').showModal();
}
$('ask-panda-open').addEventListener('click',openAskPandaGuide);

$('message-form').addEventListener('submit',e=>{e.preventDefault();callTone?.unavailable('text-only');state.confidence=null;submit($('message').value)});
$('mic').addEventListener('click',startRecognition);$('speech-allow').addEventListener('click',()=>{state.speechConsent=true;$('speech-dialog').close();startRecognition()});
function reflectSpeechSpeed(){ const button=$('speed-toggle');button.textContent=state.slow?'🐢 0,8×':'▶ 1×';button.setAttribute('aria-pressed',String(state.slow)); }
$('hear').addEventListener('click',()=>play());$('speed-toggle').addEventListener('click',()=>{state.slow=!state.slow;reflectSpeechSpeed();if(audio)audio.playbackRate=state.slow?.8:1});
$('mode-short').addEventListener('click',()=>setMode('short'));$('mode-nonstop').addEventListener('click',()=>setMode('nonstop'));
$('next').addEventListener('click',askNext);$('finish').addEventListener('click',()=>{if(state.dayMode){location.assign(dayReturnHref());return;}cancelFollowup();stopAudio();stopRecognition();state.prompt=null;setMode('short');note('Non-Stop завершён. История осталась в этой вкладке.');});
$('reset').addEventListener('click',()=>initLesson(conversation.id));$('hint').addEventListener('click',()=>{state.hint=!state.hint;render()});
for(const [button,dialog] of [['history-open','history-dialog'],['study-open','study-dialog']])$(button).addEventListener('click',()=>{stopRecognition();stopAudio();if(dialog==='history-dialog'){cancelFollowup();mountPersonalReview()}if(dialog==='study-dialog'){
 const studyTopic=lesson(),studyBase=CONVERSATIONS.find(c=>c.id===studyTopic);$('words').replaceChildren();const seenWords=new Set();for(const [zh,py,ru] of [...(curriculum[studyTopic-1]?.words||[]),...(studyBase?.examples||[]).map(w=>[w.hanzi,w.pinyin,w.ru])]){if(seenWords.has(zh))continue;seenWords.add(zh);const row=document.createElement('p');row.textContent=[zh,py,ru].join(' — ');$('words').append(row)}
 const variants=state.mode==='nonstop'?(state.followup||state.prompt?.line)?.accepted||[]:validatedVariants(conversation.id,Math.min(state.step,conversation.lines.length-1),conversation.lines);
 $('variant-choices').replaceChildren();for(const text of variants.slice(0,8)){const b=document.createElement('button');b.textContent=text;b.addEventListener('click',()=>{$('message').value=text;$(dialog).close();$('message').focus()});$('variant-choices').append(b)}
 }$(dialog).showModal()});
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));
$('knowledge-form').addEventListener('submit',e=>{e.preventDefault();$('knowledge-answer').textContent=answerCurriculumQuestion($('knowledge-question').value,lesson(),curriculum)});
$('review').addEventListener('click',()=>{const item=hardestMistake(storage,conversation.id);if(!item)return;setMode('short');state.step=Math.min(item.step,conversation.lines.length-1);state.reviewStep=state.step;state.done=false;$('study-dialog').close();say(conversation.lines[state.step]);note('Повтори эту фразу. После верного ответа она исчезнет из списка повторения.')});
for(const c of CONVERSATIONS.filter(c=>c.lines.length&&!c.status.startsWith('draft'))){const o=document.createElement('option');o.value=c.id;o.textContent=c.id+'. '+c.theme;$('lesson-select').append(o)}
$('lesson-select').addEventListener('change',()=>{const id=Number($('lesson-select').value);const url=new URL(location.href);url.searchParams.set('lesson',id);history.replaceState(null,'',url);initLesson(id)});
function resize(){const v=window.visualViewport;const h=v?.height||window.innerHeight;document.documentElement.style.setProperty('--screen-height',h+'px');document.documentElement.style.setProperty('--screen-top',(v?.offsetTop||0)+'px');document.documentElement.dataset.keyboard=String((window.innerHeight-h>120)||(document.activeElement?.matches('#pg346-input, #message')&&h<560))}
window.visualViewport?.addEventListener('resize',resize);window.visualViewport?.addEventListener('scroll',resize);window.addEventListener('resize',resize);document.addEventListener('focusin',resize);document.addEventListener('focusout',resize);
window.addEventListener('pagehide',e=>{cancelFollowup();stopRecognition();stopAudio();clearTimeout(poseTimer);if(!e.persisted)rig.dispose()});document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelFollowup();stopRecognition();stopAudio()}});
if('serviceWorker' in navigator && !['localhost','127.0.0.1','terminal.local'].includes(location.hostname))navigator.serviceWorker.register('./sw.js?v=517',{scope:'./',updateViaCache:'none'}).then(async r=>{await r.update();r.active?.postMessage?.({type:'PRUNE_PANDA_LEGACY'})}).catch(()=>{});
if(window.ResizeObserver){const observer=new window.ResizeObserver(entries=>{document.documentElement.style.setProperty('--scene-height',entries[0].contentRect.height+'px')});observer.observe(document.querySelector('.scene'))}

// v337: Bridge for the approved artwork layer; retain the existing dialogue,
// user-audio, speech-recognition, vocabulary and progress logic unchanged.
window.PandaApprovedBridge337={
 snapshot:()=>{
  const line=current()||{};
  return {history:state.history.slice(-3).map(e=>({...e})),current:{...line},
   allowed:[...state.allowed,...HSK2_TOPICS.map(t=>t.id)],topic:hsk2?.id||lesson(),mode:state.mode,
   slow:state.slow,active:state.active,pose:$('character').dataset.state,
   feedback:$('learner-feedback').hidden?'':$('learner-feedback').textContent,
   status:$('status').textContent,awaitingFullAnswer:!!state.fullAnswer,audioAvailable:!$('hear').disabled,speechSignal:state.speechSignal};
 },
 chooseTopic:id=>{
  resetSemanticPilot();id=Number(id);
 if(getTopic(id))return beginHSK2(id,0,false);
  if(!state.allowed.includes(id))return false;
  hsk2=null;
  cancelFollowup();stopAudio();stopRecognition();
  state.cursor=state.allowed.indexOf(id);state.askedInTopic=0;state.topic=id;
  // Selecting a topic opens its question catalogue. Do NOT choose or speak
  // an arbitrary first prompt until the learner selects one.
  state.mode='nonstop';state.lockedTopic=id;state.prompt=null;state.awaitQuestion=true;state.hint=false;
  render();note('Тема выбрана. Выбери вопрос из списка.');
  return true;
 },
 openTopicForChat:id=>{
  id=Number(id);state.naturalAwaiting=null;
  if(getTopic(id)){
   if(!beginHSK2(id,0,false,true))return false;
   hsk2.openChat=true;state.mode='nonstop';state.prompt=null;state.awaitQuestion=true;
  }else{
   if(!window.PandaApprovedBridge337.chooseTopic(id))return false;
  }
  say({hanzi:'你想聊什么？',pinyin:'Nǐ xiǎng liáo shénme?',ru:'О чём ты хочешь поговорить?'},false);
  note('Напиши своё предложение на китайском. Панда понимает изученные выражения; незнакомую фразу может попросить уточнить.');
  return true;
 },
 topicQuestions:id=>{
  id=Number(id);
 if(getTopic(id))return getTopic(id).questions.map(q=>({...prompt(q),hasReplyAudio:!!lookupPandaVoiceClip(q.q)}));
  if(!state.allowed.includes(id))return [];
  return topicCatalogGroups().find(g=>g.lesson===id)?.questions||[];
 },
 startTopicQuestion:(id,text)=>{
  resetSemanticPilot();id=Number(id);
 if(getTopic(id)){const i=getTopic(id).questions.findIndex(q=>hsk2Norm(q.q)===hsk2Norm(text));return i>=0&&beginHSK2(id,i);}
  if(!state.allowed.includes(id))return false;
  hsk2=null;
  const question=topicCatalogGroups()
    .find(g=>g.lesson===id)?.questions.find(q=>normalize(q.hanzi)===normalize(text));
  if(!question)return false;
  cancelFollowup();stopAudio();stopRecognition();
  state.cursor=state.allowed.indexOf(id);state.askedInTopic=0;state.topic=id;
  state.mode='nonstop';state.lockedTopic=id;state.awaitQuestion=false;state.hint=false;
  const line={hanzi:question.hanzi,pinyin:question.pinyin,ru:question.ru,lesson:id,audioKey:question.hanzi};
  state.prompt={line};state.questions.push(question.hanzi);
  if(state.questions.length>50)state.questions.shift();
  say(line,true);
  note('Тема '+id+'. Панда задаёт выбранный вопрос. Ответь или продолжай разговор на эту тему.');
  return true;
 },

 callPilot:callPilot?Object.freeze({voiceTurn:()=>voiceTurn,canHoldMic,holdingMic:()=>!!heldMic,micReady:()=>!!micAlive(heldMic),
 voiceHelp:()=>voiceHelp,waitingFollowup:()=>continuousFirstCall&&!!state.followup,
 canFinishVoice:()=>!!(heldMic&&localCallTask?.ready&&state.active&&Date.now()-localCallTask.startedAt>=3200),
 finishVoice:()=>{if(heldMic&&localCallTask?.ready&&state.active)localCallTask.capture.stop();},
 retryVoice:()=>{if(!micAlive(heldMic)||!voiceHelp||localCallTask||!callConnected)return false;clearVoiceHelp();heldMic.quietWindows=0;heldMic.captureRetries=0;voiceTurn++;note('Готовлю микрофон…');return true;},
 cancelMic:()=>{releaseHeldMic();clearVoiceHelp();stopRecognition();note('Микрофон выключен.');},
 suspendMic:()=>stopRecognition(),
 autoMic:()=>{
  if(!micAlive(heldMic)||voiceHelp||!callConnected||state.active||localCallTask||document.hidden||
    state.done||state.dayDone||(callIntro&&callIntro!=='answer')||callVoice?.isBusy()||
    (audio&&!audio.paused&&!audio.ended)||callTone?.snapshot().status==='recording')return false;
  startLocalCallVoice(true,true);return true;
 },intro:()=>callIntro,skipIntro:finishCallIntro,localVoiceFromTap:()=>canUseCourseLocalMic()&&!courseLocalMicEnabled&&!state.speechConsent,reserve:()=>reserveState,offerReserve:()=>reserveAction&&reserveState!=='on',localStarting:()=>!!localCallTask&&!localCallTask.ready,localProcessing:()=>!!localCallTask&&!state.active,toggleReserve:toggleBeginnerReserve,speechDraft:()=>callSpeechDraft,speechLast:()=>callSpeechLast,accept:()=>{
 if(callConnected)return;
 callConnected=true;callSpeechLast='';state.callAskedQuestions=new Set();
 if(fastBrowserPilot)note('Быстрый тест: браузерное распознавание; тоны — отдельная запись.');
 if(singleBrowserMic&&!fastBrowserPilot&&callTone?.isEnabled()){
  void prepareBeginnerReserve().then(()=>{reserveLoaded=true;},()=>{});
 }
 startCallIntro();
},hangup:()=>{releaseHeldMic();clearTimeout(introTimer);callIntro='';callTone?.reset();reserveAction=false;callConnected=false;callUtterance=null;cancelFollowup();stopRecognition();stopAudio()},rate:value=>{if([.6,.8,1,1.2].includes(value)){callRate=value;if(audio)audio.playbackRate=value}return callRate},mute:value=>{const muted=callVoice?.setMuted(value)??!!value;if(audio)audio.muted=muted;return muted},isMuted:()=>!!callVoice?.isMuted(),canSelectAudioOutput:()=>!!callVoice?.canSelectAudioOutput(),selectAudioOutput:async()=>{const output=await callVoice?.selectAudioOutput?.();if(typeof output==='string'){callSinkId=output;if(audio&&typeof audio.setSinkId==='function')await audio.setSinkId(output);return true}return false},pause:()=>{cancelFollowup();stopRecognition();stopAudio()},hintAudio:zh=>!!(lookupClassicHintAudio(zh)||lookupPandaVoiceClip(zh)),playHint:zh=>{if(!callConnected||!(lookupClassicHintAudio(zh)||lookupPandaVoiceClip(zh)))return false;cancelFollowup();play({hanzi:zh,classicHint:true});return true},tone:()=>callTone?.snapshot()??null,recordTone:async (text,inline=false)=>{
 if(!callTone?.isEnabled()||!callConnected||state.active||callVoice?.isBusy()||!!(audio&&!audio.paused&&!audio.ended)||!callToneTarget(text))return false;
 if(!state.speechConsent){note('Сначала нажми «Говорить» и разреши запись.');return false;}
 cancelFollowup();stopAudio();stopRecognition();const ok=await callTone.begin();if(!ok||!callConnected)return false;
 const seconds=inline?4:3.5;
 note('Повтори '+text+' · запись '+String(seconds).replace('.',',')+' с');
 standaloneToneTimer=setTimeout(()=>{standaloneToneTimer=0;callTone.finish(text,null,true,!inline);note('');},seconds*1000);
 return true;
},setToneEnabled:value=>callTone?.setEnabled(value)??false,lessonHint:text=>isLessonCallQuestion(lessonQuestion(),text)?lessonQuestion()?.example:null,snapshot:()=>({connected:callConnected,rate:callRate,voiceBusy:!!callVoice?.isBusy()||!!(audio&&!audio.paused&&!audio.ended),voiceLine:callUtterance,muted:!!callVoice?.isMuted(),done:state.dayMode?state.dayDone:state.done,level:lessonCall.level,dynamicVoice:isLocalCallVoiceEnabled()})}):null,
 retryPlayback:()=>play(blockedPlayback),play:()=>play(),playEntry:entry=>{const sameBlocked=!!state.pendingAudioReply&&normalize(entry?.hanzi||entry?.panda||'')===state.pendingAudioReply;if(!sameBlocked)cancelFollowup();play(entry)},stopPlayback:()=>stopAudio(),
 getAudioLevel:()=>audio&&!audio.paused&&!audio.ended?pandaVisualAudioLevel:null,
 toggleSpeed:()=>$('speed-toggle').click(),
 setMode:mode=>{if(mode==='short'||mode==='nonstop')setMode(mode)},
 send:value=>{const fromVoice=!!callSpeechDraft;if(!fromVoice||normalize(callSpeechDraft.text)!==normalize(value))callTone?.unavailable('text-only');callSpeechLast=fromVoice?String(value).slice(0,160):'';callSpeechDraft=null;return submit(value)},mic:async handsFree=>{
  if(callIntro&&callIntro!=='answer')return false;
  if(handsFree&&canHoldMic()){
   if(!await enableHeldMic()||!micAlive(heldMic))return false;
   if(callVoice?.isBusy()||(audio&&!audio.paused&&!audio.ended))return true;
   void startLocalCallVoice(true,true);return true;
  }
  if(canUseCourseLocalMic())courseLocalMicEnabled=true;
  void startRecognition();return true;
 },note:text=>note(text)
};

const opening={hanzi:'你好！',pinyin:'Nǐ hǎo!',ru:'Привет!',audioKey:'你好'};
function resolvePandaEntry(search){
 const params=new URLSearchParams(search);
 if(params.get('scenario')==='hsk2-my-day')return {kind:'scenario'};
 if(params.get('practice')==='day')return {kind:'day'};
 if(params.get('from')==='hsk2-about-me')return {kind:'hsk2',id:101};
 const topic=Number(params.get('topic'));
 if(params.has('topic')&&Number.isInteger(topic)&&topic>=1&&topic<=10)return {kind:'hsk2',id:100+topic};
 if(params.has('lesson')&&/^[1-7]$/.test(params.get('lesson')))return {kind:'hsk1'};
 return {kind:'hsk2',id:101,beginnerGreeting:true};
}
const entry=resolvePandaEntry(location.search);
initLesson(selectConversation(location.search).id);resize();document.documentElement.dataset.pandaLiveReady='true';diagnostic.emit('ready','ui',diagnostic.mark());
if(lessonRound){state.history=[];refreshHistory();showLessonQuestion();}
else if(entry.kind==='hsk2'){
 // A lesson/topic deep link starts on its first curriculum question, not a greeting.
 // The general home entry retains its original introductory conversation.
 const firstQuestion=entry.beginnerGreeting?0:Math.max(0,getTopic(entry.id).questions.findIndex(q=>/[？?]\s*$/.test(q.q)));
 beginHSK2(entry.id,firstQuestion,false,true);
 state.history=[];refreshHistory();
 let firstAudio;
 if(entry.beginnerGreeting){
  say(opening,false);
  const question=PILOT_LINES[1];
  state.prompt={line:question};
  say(question,false);
  firstAudio=opening;
 }else{
  askHSK2(false);
  firstAudio=state.display;
 }
 const startAudio=()=>{if(!document.hidden&&(lookupPandaVoiceClip(firstAudio?.hanzi||firstAudio?.panda)||lookupPandaVoiceClip(firstAudio?.audioKey)))play(firstAudio)};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startAudio,{once:true});else startAudio();
}else if(entry.kind!=='scenario'){play();}

// Load only on the explicit experimental URL, fail open to the established brain.
if(semanticRequested){
 Promise.all([import('./panda-unified-pilot-adapter-v1.mjs'),import('./panda-unified-pilot-metadata-v1.mjs')]).then(([adapter,meta])=>{
  semanticMetadata=meta.pilotLearnerMetadata;semanticPilot=adapter.createSemanticPilot({enabled:true,lookupExact:lookupPandaVoiceClip,correctGrammar:correctPandaGrammarV2,metadata:meta.pilotLearnerMetadata,livingConversation:true,storage});
  if(semanticFreeChat()){const last=state.history.at(-1);if(last?.who==='panda')observeSemanticPanda(last);}
  document.documentElement.dataset.pandaSemanticPilot='ready';
 }).catch(()=>{semanticPilot=null;document.documentElement.dataset.pandaSemanticPilot='unavailable';});
}


