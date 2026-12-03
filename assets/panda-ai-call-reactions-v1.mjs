// Classic Panda AI call reactions. New imported clips are pilot-only until listening QA.
// Separate IDs distinguish question / exclamation intonation. Never normalize punctuation.
export const REACTIONS=Object.freeze([
  {
    "id": "next",
    "zh": "然后呢？",
    "pinyin": "Ránhòu ne?",
    "ru": "Что дальше?",
    "src": "./assets/panda-ai-voice-batch01-v563/PA-V563-01.mp3",
    "approved": true,
    "source": "existing-approved-registry"
  },
  {
    "id": "good",
    "zh": "做得好！",
    "pinyin": "Zuò de hǎo!",
    "ru": "Хорошо получается!",
    "src": "./assets/panda-hsk2-my-day-voice-20261120/day13.mp3",
    "approved": true,
    "source": "existing-approved-registry"
  },
  {
    "id": "retry",
    "zh": "我们再试一次。",
    "pinyin": "Wǒmen zài shì yí cì.",
    "ru": "Давай попробуем ещё раз.",
    "src": "./assets/panda-hsk2-my-day-voice-20261120/day14.mp3",
    "approved": true,
    "source": "existing-approved-registry"
  },
  {
    "id": "not-heard",
    "zh": "我没听清楚，请再说一遍。",
    "pinyin": "Wǒ méi tīng qīngchu, qǐng zài shuō yí biàn.",
    "ru": "Я не расслышала. Пожалуйста, скажи ещё раз.",
    "src": "./assets/panda-hsk2-my-day-voice-20261120/day11.mp3",
    "approved": true,
    "source": "existing-approved-registry"
  },
  {
    "id": "very-good",
    "zh": "非常好。",
    "pinyin": "Fēicháng hǎo.",
    "ru": "Очень хорошо.",
    "src": "./assets/panda-ai-voice-20261129/PA-20261129-001.mp3",
    "approved": true,
    "source": "existing-approved-registry"
  },
  {
    "id": "not-bad",
    "zh": "不错。",
    "pinyin": "Búcuò.",
    "ru": "Неплохо.",
    "src": "./assets/panda-ai-voice-20261129/PA-20261129-007.mp3",
    "approved": true,
    "source": "existing-approved-registry"
  },
  {
    "id": "bye",
    "zh": "再见",
    "pinyin": "Zàijiàn.",
    "ru": "До свидания.",
    "src": "./assets/panda-voice-clips-v365/p060.mp3",
    "approved": true,
    "source": "existing-approved-registry"
  },
  {
    "id": "ah-surprise",
    "zh": "啊！",
    "pinyin": "Ā!",
    "ru": "А! (удивление)",
    "src": "./assets/panda-ai-call-reactions-20261203/ah-surprise.mp3",
    "bytes": 4556,
    "sha256": "caaf830a3d0722067bf6d2936cf06c81b9294d2c1ff534d7f0fc8fed2eb2f4f5",
    "status": "imported-pending-listening",
    "approved": false,
    "pilotEligible": true
  },
  {
    "id": "ah-question",
    "zh": "啊？",
    "pinyin": "Á?",
    "ru": "А? (переспрос)",
    "src": "./assets/panda-ai-call-reactions-20261203/ah-question.mp3",
    "bytes": 4268,
    "sha256": "52e63677bc22d307c7a469ecdac307bebe653c01316fe046e4252f8563d65d05",
    "status": "imported-pending-listening",
    "approved": false,
    "pilotEligible": true
  },
  {
    "id": "ya-surprise",
    "zh": "呀！",
    "pinyin": "Yā!",
    "ru": "Ой! (удивление)",
    "src": "./assets/panda-ai-call-reactions-20261203/ya-surprise.mp3",
    "bytes": 4268,
    "sha256": "6b51f39b2aa342d2925027205107286ed6b3854a8f2bb2311ec44290541c241e",
    "status": "imported-pending-listening",
    "approved": false,
    "pilotEligible": true
  },
  {
    "id": "oh-understood",
    "zh": "哦！",
    "pinyin": "Ò!",
    "ru": "А, понятно!",
    "src": "./assets/panda-ai-call-reactions-20261203/oh-understood.mp3",
    "bytes": 3836,
    "sha256": "4da8400c7ea4337d8b7b71eed90bb3d2faac5e40afb9ae12ac63ec5e8b949adf",
    "status": "imported-pending-listening",
    "approved": false,
    "pilotEligible": true
  },
  {
    "id": "oh-question",
    "zh": "哦？",
    "pinyin": "Ó?",
    "ru": "О? (удивление)",
    "src": "./assets/panda-ai-call-reactions-20261203/oh-question.mp3",
    "bytes": 4124,
    "sha256": "2ed18938214ebc9cf94754142378478c599deb83e32bef16f114f352a98dc25b",
    "status": "imported-pending-listening",
    "approved": false,
    "pilotEligible": true
  },
  {
    "id": "en-agree",
    "zh": "嗯。",
    "pinyin": "Ńg.",
    "ru": "Угу.",
    "src": "./assets/panda-ai-call-reactions-20261203/en-agree.mp3",
    "bytes": 3980,
    "sha256": "bfc665b1ec2cc5d3620f8ef7f14ac952c0a96d80c7c113f3d88e83d378fd4a8f",
    "status": "imported-pending-listening",
    "approved": false,
    "pilotEligible": true
  },
  {
    "id": "en-question",
    "zh": "嗯？",
    "pinyin": "Ńg?",
    "ru": "М? (переспрос)",
    "src": "./assets/panda-ai-call-reactions-20261203/en-question.mp3",
    "bytes": 3980,
    "sha256": "d528adc02d5346490abf7991c4d7adc570238ca0fb4ae7c1a71608f1b0961c8f",
    "status": "intonation-review",
    "approved": false,
    "pilotEligible": false
  },
  {
    "id": "wow",
    "zh": "哇！",
    "pinyin": "Wā!",
    "ru": "Ух ты!",
    "src": "./assets/panda-ai-call-reactions-20261203/wow.mp3",
    "bytes": 4556,
    "sha256": "8346f398f9748741a0e3ceb0c05c9874ac5cb958449ea947ad6b1203d0724a59",
    "status": "imported-pending-listening",
    "approved": false,
    "pilotEligible": true
  },
  {
    "id": "laugh",
    "zh": "哈哈！",
    "pinyin": "Hāhā!",
    "ru": "Ха-ха!",
    "src": "./assets/panda-ai-call-reactions-20261203/laugh.mp3",
    "bytes": 5420,
    "sha256": "b161fbeeb26fc12d28a720debce82e84a5ea5f59b9571e182702cdbc37ac259e",
    "status": "imported-pending-listening",
    "approved": false,
    "pilotEligible": true
  },
  {
    "id": "aiya",
    "zh": "哎呀！",
    "pinyin": "Āiyā!",
    "ru": "Ой!",
    "src": "./assets/panda-ai-call-reactions-20261203/aiya.mp3",
    "bytes": 5276,
    "sha256": "ffb81ac56ed75388cb20d11fa338f1bc4bb4f5856203d4f19707c6705e5bd2be",
    "status": "imported-pending-listening",
    "approved": false,
    "pilotEligible": true
  },
  {
    "id": "hao-ya",
    "zh": "好呀！",
    "pinyin": "Hǎo ya!",
    "ru": "Хорошо!",
    "src": "./assets/panda-ai-call-reactions-20261203/hao-ya.mp3",
    "bytes": 4844,
    "sha256": "e451d40967341ac223bb4e692895ba6109bee8f33ca2f5484656ec18b4b4a291",
    "status": "imported-pending-listening",
    "approved": false,
    "pilotEligible": true
  },
  {
    "id": "really",
    "zh": "真的呀？",
    "pinyin": "Zhēn de ya?",
    "ru": "Правда?",
    "src": "./assets/panda-ai-call-reactions-20261203/really.mp3",
    "bytes": 5996,
    "sha256": "3aad26516269a43ae6f4a5fe19666f531a7014d477983116e9bbc2790f160289",
    "status": "imported-pending-listening",
    "approved": false,
    "pilotEligible": true
  },
  {
    "id": "understood",
    "zh": "我明白了！",
    "pinyin": "Wǒ míngbai le!",
    "ru": "Я поняла!",
    "src": "./assets/panda-ai-call-reactions-20261203/understood.mp3",
    "bytes": 7436,
    "sha256": "91123801a75a3d9e47bd0ca603b13d018999bd9bd56e747db3807279db44d1e0",
    "status": "imported-pending-listening",
    "approved": false,
    "pilotEligible": true
  },
  {
    "id": "reassure",
    "zh": "没关系。",
    "pinyin": "Méi guānxi.",
    "ru": "Ничего страшного.",
    "src": "./assets/panda-ai-call-reactions-20261203/reassure.mp3",
    "bytes": 7292,
    "sha256": "60540c9b68a24edd475f4131265838957b94662f3ff9a2aedacfb728539177bf",
    "status": "imported-pending-listening",
    "approved": false,
    "pilotEligible": true
  },
  {
    "id": "praise",
    "zh": "太棒了！",
    "pinyin": "Tài bàng le!",
    "ru": "Отлично!",
    "src": "./assets/panda-ai-call-reactions-20261203/praise.mp3",
    "bytes": 6716,
    "sha256": "00b20321b52298ef7d7720350936ba08e4cb69e77784e92d48028b366c4ef2b1",
    "status": "imported-pending-listening",
    "approved": false,
    "pilotEligible": true
  }
].map(Object.freeze));
export function selectCallReaction(event,lastId=null,{pilot=false}={}){
 if(!event||event.mode!=="classic"||![1,2].includes(event.level))return null;
 const candidates=event.kind==="finished"?["bye"]:event.kind==="unheard"?["not-heard"]:event.kind==="incorrect"?["reassure","retry"]:event.kind==="correct"&&event.confirmed===true?["praise","good","very-good","not-bad"]:event.kind==="understood"&&event.confirmed===true?["oh-understood","understood","en-agree"]:event.kind==="continue"&&event.confirmed===true?["next"]:event.kind==="clarify"?["ah-question","not-heard"]:event.kind==="curiosity"&&event.confirmed===true?["oh-question","really"]:event.kind==="surprise"&&event.confirmed===true?["ah-surprise","ya-surprise","aiya"]:event.kind==="delight"&&event.confirmed===true?["wow"]:event.kind==="amusement"&&event.confirmed===true?["laugh"]:event.kind==="agree"&&event.confirmed===true?["hao-ya","en-agree"]:[];
 const available=candidates.map(id=>REACTIONS.find(r=>r.id===id&&(r.approved===true||(pilot===true&&r.pilotEligible===true)))).filter(Boolean);
 if(!available.length)return null;
 const previous=available.findIndex(r=>r.id===lastId);
 if(available.length===1&&previous===0)return null;
 return available[previous<0?0:(previous+1)%available.length];
}
