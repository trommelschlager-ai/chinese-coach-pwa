import {mountStreetLesson} from './panda-street-hsk2-course-flow.mjs';
import {LESSON2} from './panda-street-hsk2-lesson2-content.mjs';
import * as audio from './panda-street-hsk2-lesson2-audio.mjs';
import * as dialogue from './panda-street-hsk2-lesson2-dialogue.mjs';
import {audioPreviewRequested,choosePreviewAudio} from './panda-street-hsk2-lesson2-audio-preview.mjs';
let preview=null;
if(audioPreviewRequested(window.location.search)){
 preview=await choosePreviewAudio(document.getElementById('view'));
 if(preview){
  // Visible only in test mode; never change the normal lesson's visual design.
  document.title='Panda Street HSK2 · Урок 2 · тест аудио';
  const banner=document.createElement('div');banner.textContent='ТЕСТ АУДИО · 92 записи, не утверждены';
  banner.setAttribute('role','status');banner.style.cssText='position:fixed;top:0;right:0;z-index:10000;font:10px system-ui;background:#2c193d;color:white;padding:2px 6px;pointer-events:none;border-radius:0 0 0 5px';
  document.body.append(banner);
  window.addEventListener('pagehide',e=>{if(!e.persisted)preview.dispose()});
 }
}
const lessonAudio=preview?{...audio,lookupLessonAudio:text=>preview.lookup(text)??audio.lookupLessonAudio(text)}:audio;
export const {go,openLessonCall}=mountStreetLesson({lesson:LESSON2,audio:lessonAudio,dialogue});
