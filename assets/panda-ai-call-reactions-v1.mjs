// Classic Panda AI call reaction selector; staged only, not wired to live call player.
// New user-supplied Xiaoxiao/Luvvoice clips remain disabled until uploaded and listening QA.
// Source: luvvoice.com-20261203-1WqzBG.mp3; SHA256 6017bb0d1c83f41f00a6f2f2536ee14949a2e845d324f08739d7c81486bbaab5.
// Do not normalize punctuation: separate IDs distinguish interjection intonations.
export const REACTIONS=Object.freeze([
  {
    "id": "next",
    "zh": "然后呢？",
    "src": "./assets/panda-ai-voice-batch01-v563/PA-V563-01.mp3",
    "approved": true,
    "source": "existing-approved-registry"
  },
  {
    "id": "good",
    "zh": "做得好！",
    "src": "./assets/panda-hsk2-my-day-voice-20261120/day13.mp3",
    "approved": true,
    "source": "existing-approved-registry"
  },
  {
    "id": "retry",
    "zh": "我们再试一次。",
    "src": "./assets/panda-hsk2-my-day-voice-20261120/day14.mp3",
    "approved": true,
    "source": "existing-approved-registry"
  },
  {
    "id": "not-heard",
    "zh": "我没听清楚，请再说一遍。",
    "src": "./assets/panda-hsk2-my-day-voice-20261120/day11.mp3",
    "approved": true,
    "source": "existing-approved-registry"
  },
  {
    "id": "very-good",
    "zh": "非常好。",
    "src": "./assets/panda-ai-voice-20261129/PA-20261129-001.mp3",
    "approved": true,
    "source": "existing-approved-registry"
  },
  {
    "id": "not-bad",
    "zh": "不错。",
    "src": "./assets/panda-ai-voice-20261129/PA-20261129-007.mp3",
    "approved": true,
    "source": "existing-approved-registry"
  },
  {
    "id": "bye",
    "zh": "再见",
    "src": "./assets/panda-voice-clips-v365/p060.mp3",
    "approved": true,
    "source": "existing-approved-registry"
  },
  {
    "id": "ah-surprise",
    "zh": "啊！",
    "src": "./assets/panda-ai-call-reactions-20261203/ah-surprise.mp3",
    "bytes": 4556,
    "sha256": "caaf830a3d0722067bf6d2936cf06c81b9294d2c1ff534d7f0fc8fed2eb2f4f5",
    "status": "awaiting-upload-and-listening",
    "approved": false
  },
  {
    "id": "ah-question",
    "zh": "啊？",
    "src": "./assets/panda-ai-call-reactions-20261203/ah-question.mp3",
    "bytes": 4268,
    "sha256": "52e63677bc22d307c7a469ecdac307bebe653c01316fe046e4252f8563d65d05",
    "status": "awaiting-upload-and-listening",
    "approved": false
  },
  {
    "id": "ya-surprise",
    "zh": "呀！",
    "src": "./assets/panda-ai-call-reactions-20261203/ya-surprise.mp3",
    "bytes": 4268,
    "sha256": "6b51f39b2aa342d2925027205107286ed6b3854a8f2bb2311ec44290541c241e",
    "status": "awaiting-upload-and-listening",
    "approved": false
  },
  {
    "id": "oh-understood",
    "zh": "哦！",
    "src": "./assets/panda-ai-call-reactions-20261203/oh-understood.mp3",
    "bytes": 3836,
    "sha256": "4da8400c7ea4337d8b7b71eed90bb3d2faac5e40afb9ae12ac63ec5e8b949adf",
    "status": "awaiting-upload-and-listening",
    "approved": false
  },
  {
    "id": "oh-question",
    "zh": "哦？",
    "src": "./assets/panda-ai-call-reactions-20261203/oh-question.mp3",
    "bytes": 4124,
    "sha256": "2ed18938214ebc9cf94754142378478c599deb83e32bef16f114f352a98dc25b",
    "status": "awaiting-upload-and-listening",
    "approved": false
  },
  {
    "id": "en-agree",
    "zh": "嗯。",
    "src": "./assets/panda-ai-call-reactions-20261203/en-agree.mp3",
    "bytes": 3980,
    "sha256": "bfc665b1ec2cc5d3620f8ef7f14ac952c0a96d80c7c113f3d88e83d378fd4a8f",
    "status": "awaiting-upload-and-listening",
    "approved": false
  },
  {
    "id": "en-question",
    "zh": "嗯？",
    "src": "./assets/panda-ai-call-reactions-20261203/en-question.mp3",
    "bytes": 3980,
    "sha256": "d528adc02d5346490abf7991c4d7adc570238ca0fb4ae7c1a71608f1b0961c8f",
    "status": "intonation-review",
    "approved": false
  },
  {
    "id": "wow",
    "zh": "哇！",
    "src": "./assets/panda-ai-call-reactions-20261203/wow.mp3",
    "bytes": 4556,
    "sha256": "8346f398f9748741a0e3ceb0c05c9874ac5cb958449ea947ad6b1203d0724a59",
    "status": "awaiting-upload-and-listening",
    "approved": false
  },
  {
    "id": "laugh",
    "zh": "哈哈！",
    "src": "./assets/panda-ai-call-reactions-20261203/laugh.mp3",
    "bytes": 5420,
    "sha256": "b161fbeeb26fc12d28a720debce82e84a5ea5f59b9571e182702cdbc37ac259e",
    "status": "awaiting-upload-and-listening",
    "approved": false
  },
  {
    "id": "aiya",
    "zh": "哎呀！",
    "src": "./assets/panda-ai-call-reactions-20261203/aiya.mp3",
    "bytes": 5276,
    "sha256": "ffb81ac56ed75388cb20d11fa338f1bc4bb4f5856203d4f19707c6705e5bd2be",
    "status": "awaiting-upload-and-listening",
    "approved": false
  },
  {
    "id": "hao-ya",
    "zh": "好呀！",
    "src": "./assets/panda-ai-call-reactions-20261203/hao-ya.mp3",
    "bytes": 4844,
    "sha256": "e451d40967341ac223bb4e692895ba6109bee8f33ca2f5484656ec18b4b4a291",
    "status": "awaiting-upload-and-listening",
    "approved": false
  },
  {
    "id": "really",
    "zh": "真的呀？",
    "src": "./assets/panda-ai-call-reactions-20261203/really.mp3",
    "bytes": 5996,
    "sha256": "3aad26516269a43ae6f4a5fe19666f531a7014d477983116e9bbc2790f160289",
    "status": "awaiting-upload-and-listening",
    "approved": false
  },
  {
    "id": "understood",
    "zh": "我明白了！",
    "src": "./assets/panda-ai-call-reactions-20261203/understood.mp3",
    "bytes": 7436,
    "sha256": "91123801a75a3d9e47bd0ca603b13d018999bd9bd56e747db3807279db44d1e0",
    "status": "awaiting-upload-and-listening",
    "approved": false
  },
  {
    "id": "reassure",
    "zh": "没关系。",
    "src": "./assets/panda-ai-call-reactions-20261203/reassure.mp3",
    "bytes": 7292,
    "sha256": "60540c9b68a24edd475f4131265838957b94662f3ff9a2aedacfb728539177bf",
    "status": "awaiting-upload-and-listening",
    "approved": false
  },
  {
    "id": "praise",
    "zh": "太棒了！",
    "src": "./assets/panda-ai-call-reactions-20261203/praise.mp3",
    "bytes": 6716,
    "sha256": "00b20321b52298ef7d7720350936ba08e4cb69e77784e92d48028b366c4ef2b1",
    "status": "awaiting-upload-and-listening",
    "approved": false
  }
].map(Object.freeze));
export function selectCallReaction(event, lastId=null) {
 if(!event||event.mode!=="classic"||![1,2].includes(event.level)) return null;
 const candidates=event.kind==="finished"?["bye"]:event.kind==="unheard"?["not-heard"]:event.kind==="incorrect"?["reassure","retry"]:event.kind==="correct"&&event.confirmed===true?["praise","good","very-good","not-bad"]:event.kind==="understood"&&event.confirmed===true?["oh-understood","understood","en-agree"]:event.kind==="continue"&&event.confirmed===true?["next"]:[];
 return candidates.map(id=>REACTIONS.find(r=>r.id===id&&r.approved===true)).find(r=>r&&r.id!==lastId)||null;
}
