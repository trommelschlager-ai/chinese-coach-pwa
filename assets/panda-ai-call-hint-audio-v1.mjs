import {dedicatedCourseHintAudio} from './panda-go-call-hints-v1.mjs?v=go-learned-hints-v2';
// User-supplied Xiaoxiao recordings, 2026-12-04; classic-call examples only.
export const CLASSIC_HINT_AUDIO=Object.freeze([
  {
    "zh": "您好！",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-001.mp3"
  },
  {
    "zh": "你好呀！",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-002.mp3"
  },
  {
    "zh": "你好，朋友！",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-003.mp3"
  },
  {
    "zh": "你好，我叫小明。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-004.mp3"
  },
  {
    "zh": "我今天很好。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-005.mp3"
  },
  {
    "zh": "我今天很好，谢谢你。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-006.mp3"
  },
  {
    "zh": "我每天早上六点半起床。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-007.mp3"
  },
  {
    "zh": "我每天早上都学习中文。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-008.mp3"
  },
  {
    "zh": "我洗脸。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-009.mp3"
  },
  {
    "zh": "我刷牙。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-010.mp3"
  },
  {
    "zh": "我每天起床以后都刷牙。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-011.mp3"
  },
  {
    "zh": "我今天起床以后不吃早饭。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-012.mp3"
  },
  {
    "zh": "我看书。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-013.mp3"
  },
  {
    "zh": "我上午上班。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-014.mp3"
  },
  {
    "zh": "我每天上午看书。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-015.mp3"
  },
  {
    "zh": "我每天上午都学习中文。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-016.mp3"
  },
  {
    "zh": "我今天上午不上班。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-017.mp3"
  },
  {
    "zh": "我上班。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-018.mp3"
  },
  {
    "zh": "我休息。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-019.mp3"
  },
  {
    "zh": "我今天学习中文。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-020.mp3"
  },
  {
    "zh": "我今天做饭。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-021.mp3"
  },
  {
    "zh": "我今天早上先吃早饭，再去上班。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-022.mp3"
  },
  {
    "zh": "我晚上休息。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-023.mp3"
  },
  {
    "zh": "我晚上经常学习中文。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-024.mp3"
  },
  {
    "zh": "我晚上通常看电影。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-025.mp3"
  },
  {
    "zh": "早上好呀！",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-026.mp3"
  },
  {
    "zh": "早上好，朋友！",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-027.mp3"
  },
  {
    "zh": "早上好，很高兴见到你。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-028.mp3"
  },
  {
    "zh": "中午好呀！",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-029.mp3"
  },
  {
    "zh": "中午好，朋友！",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-030.mp3"
  },
  {
    "zh": "中午好，很高兴见到你。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-031.mp3"
  },
  {
    "zh": "下午好呀！",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-032.mp3"
  },
  {
    "zh": "下午好，朋友！",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-033.mp3"
  },
  {
    "zh": "下午好，很高兴见到你。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-034.mp3"
  },
  {
    "zh": "晚上好呀！",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-035.mp3"
  },
  {
    "zh": "晚上好，朋友！",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-036.mp3"
  },
  {
    "zh": "晚上好，很高兴见到你。",
    "src": "./assets/panda-ai-call-hint-voice-20261204/CH-037.mp3"
  }
]);
const key=s=>String(s??'').normalize('NFC').replace(/[。！？?!，,、\s]/g,'');
const clips=new Map(CLASSIC_HINT_AUDIO.map(x=>[key(x.zh),x.src]));
// Reuse the exact Xiaoxiao model from lesson 1, for hints only.
clips.set(key('我是学生'),'./assets/lesson1-xiaoxiao-v260/woshixuesheng.mp3');
export function lookupClassicHintAudio(zh){const src=dedicatedCourseHintAudio(zh)||clips.get(key(zh));return src?{src,start:0,end:null,source:'xiaoxiao-classic-hint-20261204'}:null;}
