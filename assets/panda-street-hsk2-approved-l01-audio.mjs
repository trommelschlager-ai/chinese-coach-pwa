import {normalizeStreetMalePhrase, STREET_APPROVED_MALE_VOICE_ID} from './panda-street-approved-male-mp3-v1.mjs';

// Lesson 1 only. The owner confirmed native-speaker review of all 31 exact clips.
const clipRoot='./docs/street-hsk2-audio-review/lesson1-20261201/clips/';
const clips=new Map([
  ["最近。", "L01-001.mp3"],
  ["怎么样？", "L01-002.mp3"],
  ["还行。", "L01-003.mp3"],
  ["有点。", "L01-004.mp3"],
  ["累。", "L01-005.mp3"],
  ["忙。", "L01-006.mp3"],
  ["不错。", "L01-007.mp3"],
  ["工作。", "L01-008.mp3"],
  ["最近咋样？", "L01-010.mp3"],
  ["马马虎虎。", "L01-011.mp3"],
  ["就那样吧。", "L01-012.mp3"],
  ["挺好的呀！", "L01-013.mp3"],
  ["忙死了！", "L01-014.mp3"],
  ["累死我了！", "L01-015.mp3"],
  ["别提了！", "L01-016.mp3"],
  ["还凑合。", "L01-017.mp3"],
  ["没啥事儿。", "L01-019.mp3"],
  ["我最近有点累。", "L01-021.mp3"],
  ["工作很忙。", "L01-023.mp3"],
  ["没睡好。", "L01-024.mp3"],
  ["我想休息一下。", "L01-025.mp3"],
  ["你先忙吧！", "L01-026.mp3"],
  ["你在忙什么呢？", "L01-028.mp3"],
  ["为什么有点累？", "L01-029.mp3"],
  ["最近有什么好事吗？", "L01-030.mp3"],
  ["最近工作怎么样？", "L01-031.mp3"],
  ["你想休息一下吗？", "L01-032.mp3"],
  ["好，我们下次再聊吧！", "L01-033.mp3"],
  ["我挺好的，谢谢！", "L01-034.mp3"],
  ["笑死我了！", "L01-035.mp3"],
  ["我有点累。", "L01-036.mp3"],
].map(([hanzi,file])=>[normalizeStreetMalePhrase(hanzi),Object.freeze({
  hanzi,src:clipRoot+file,voiceId:STREET_APPROVED_MALE_VOICE_ID
})]));

export function findApprovedLessonOneClip(text){
  return clips.get(normalizeStreetMalePhrase(text))??null;
}
