import {findApprovedLessonOneClip} from './panda-street-hsk2-approved-l01-audio.mjs';
import {lookupApprovedStreetMaleMp3, APPROVED_STREET_MALE_MP3, STREET_APPROVED_MALE_VOICE_ID} from './panda-street-approved-male-mp3-v1.mjs';

// These two tracks were approved for this lesson after listening to the exact MP3s.
const lessonAudio = [
  ...APPROVED_STREET_MALE_MP3,
  ...[['最近怎么样？', '05'], ['还行吧。', '06']].map(([hanzi, number]) => ({
    hanzi, src: 'assets/panda-street-male-voice-v1/' + number + '.mp3',
    voiceId: STREET_APPROVED_MALE_VOICE_ID, status: 'approved', userChecked: true,
    reviewRef: 'reviewed:street-luvvoice-20261201-' + number
  }))
];
// Only exact male entries from the owner-approved legacy clip table, never provisional batches.
const reusedLessonAudio = Object.freeze([
  {
    "hanzi": "老样子。",
    "src": "./assets/panda-street-voice-v20261125/57.mp3",
    "voiceId": "panda-street-luvvoice-male-approved-v1"
  },
  {
    "hanzi": "你呢？",
    "src": "./assets/panda-street-voice-v20261125/08.mp3",
    "voiceId": "panda-street-luvvoice-male-approved-v1"
  }
]);
// One approved exception: the exact native-reviewed greeting at -30%.
// The clip is enabled only after verifying the actual bytes in this pilot.
const greetingPath='./assets/panda-street-hsk2-audio/L01-037.mp3';
const greetingHash='dcfc36f8c64808eb8b688d997258d6a3a5f657069d9074fa28c9722598b5f32e';
let verifiedGreeting=null;
export async function loadVerifiedGreeting(signal){
  if(verifiedGreeting)return verifiedGreeting;
  if(!globalThis.crypto?.subtle)return null;
  try{
    const response=await fetch(greetingPath,{signal,cache:'no-cache'});
    if(!response.ok)return null;
    const bytes=await response.arrayBuffer();
    if(bytes.byteLength!==12096)return null;
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
    if(hash!==greetingHash||signal.aborted)return null;
    verifiedGreeting=Object.freeze({hanzi:'喂？',src:URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'})),voiceId:STREET_APPROVED_MALE_VOICE_ID});
    return verifiedGreeting;
  }catch{return null;}
}
// Exact male recording from the native-reviewed, owner-approved pack in PR #342.
export const openingHint = ['你可以说：还行。','Nǐ kěyǐ shuō: hái xíng.','Можно сказать: «Нормально».'];
const openingHintAudio = Object.freeze({
  hanzi: openingHint[0],
  src: './assets/panda-street-audio/hsk2-pack01-20261202/12_you_can_say_okay.mp3',
  voiceId: STREET_APPROVED_MALE_VOICE_ID
});
export const tiredHint = ['你可以说：我有点累。','Nǐ kěyǐ shuō: wǒ yǒudiǎn lèi.','Можно сказать: «Я немного устал».'];
const tiredHintAudio = Object.freeze({
  hanzi: tiredHint[0],
  src: './assets/panda-street-audio/hsk2-pack01-20261202/13_you_can_say_tired.mp3',
  voiceId: STREET_APPROVED_MALE_VOICE_ID
});
export const lookupLessonAudio = text => text===tiredHint[0] ? tiredHintAudio : text===openingHint[0] ? openingHintAudio : (String(text??'').replace(/[\s\p{P}]/gu,'')==='喂'?verifiedGreeting:null) || lookupApprovedStreetMaleMp3(text, lessonAudio, {allowUserReviewed: true}) || reusedLessonAudio.find(clip=>clip.hanzi.replace(/[\s\p{P}]/gu,'')===String(text??'').replace(/[\s\p{P}]/gu,'')) || findApprovedLessonOneClip(text);
