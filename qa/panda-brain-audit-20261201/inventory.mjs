import fs from 'node:fs';
import {createStreetCall,STREET_CALL_TOPICS,STREET_CALL_PERSONALITIES} from '../../assets/panda-street-call-pilot-v1.mjs';
import '../../assets/panda-street-voice-v20261125.js';
globalThis.window={};
await import('../../assets/hsk2-life-course-data-v1.js');
await import('../../assets/hsk1-foundations-data-v152.js');
const root=new URL('../../',import.meta.url);
const assets=new URL('../../assets/',import.meta.url);
const here=new URL('./',import.meta.url);
const norm=t=>t.normalize('NFC').replace(/[\s\p{P}]/gu,'');
const prompts=new Map();
const add=(text,scope)=>{
  if(!text)return;
  const key=norm(text), prior=prompts.get(key);
  if(prior)prior.scope.add(scope);
  else prompts.set(key,{text,scope:new Set([scope])});
};
const steps=[
 ['family',['十十人','我有姐姐']],
 ['daily',['吃了','99点','起床']],
 ['meetings',['有空','好','99点见']],
 ['yesterday',['看了电影','没有，我昨天上班了']],
 ['workstudy',['不会，我会用电脑']],
 ['free',['我今天很累','工作太忙了','我们聊聊爱好吧','我喜欢看电影','不是，我喜欢看书','我们聊聊爱好吧']]
];
const counterexamples=steps.map(([topic,inputs])=>{
 const call=createStreetCall({topic,rng:()=>.25});call.accept();
 return {topic,turns:inputs.map(text=>{
   const r=call.answer(text);
   return {text,kind:r.kind,reply:r.aside?.zh??r.turn?.prompt.zh,facts:r.sessionFacts,recap:r.recap};
 })};
});
const topicIndex=new Map();
for(const [topic,turns] of Object.entries(STREET_CALL_TOPICS)){
 for(const turn of turns){
  const text=turn.prompt.zh;
  add(text,topic);
  const known=topicIndex.get(norm(text))??[];
  topicIndex.set(norm(text),[...new Set([...known,topic])]);
 }
 for(const personality of Object.keys(STREET_CALL_PERSONALITIES)){
  const call=createStreetCall({topic,personality,rng:()=>.25});
  const first=call.accept();
  add(first.turn?.prompt.zh,topic+'/'+personality);
 }
}
for(const match of fs.readFileSync(new URL('panda-street-call-pilot-v1.mjs',assets),'utf8')
  .matchAll(/(?:\bturn\(|\bregisterLine\(|\bzh:\s*)['"]([^'"]*[\p{Script=Han}][^'"]*)['"]/gu)){
 add(match[1],'static candidate');
}
const audio=[...prompts.values()].map(({text,scope})=>{
 const clip=globalThis.PandaStreetVoiceV20261125.lookup(text,'male');
 return {text,scope:[...scope],clip:clip?.src??null,exists:clip?fs.existsSync(new URL(clip.src,root)):null};
});
const hsk2=window.PandaLifeCourseV1.topics.map(topic=>({name:topic.name,words:topic.words,scenes:topic.scenes.map(s=>({
 rule:s[0],question:s[5],answer:s[8],exactStaticStreetTopics:topicIndex.get(norm(s[5]))??[],
 maleQuestion:globalThis.PandaStreetVoiceV20261125.lookup(s[5],'male')?.src??null
}))}));
const hsk1=window.PANDA_HSK1_FOUNDATIONS.map(t=>({name:t.name,id:t.id,words:t.words,sourceFields:Object.keys(t)}));
const save=(name,data)=>fs.writeFileSync(new URL(name,here),JSON.stringify(data,null,2)+'\n');
save('counterexamples.json',counterexamples);
save('audio-inventory.json',audio);
save('curriculum-crosswalk.json',{hsk1,hsk2});
console.log(JSON.stringify({staticAudioCandidates:audio.length,noMaleMapping:audio.filter(x=>!x.clip).length,
 mappingToMissingFile:audio.filter(x=>x.exists===false).length,
 hsk1:hsk1.length,hsk2Scenes:hsk2.flatMap(t=>t.scenes).length,
 exactStaticStreetMatches:hsk2.flatMap(t=>t.scenes).filter(x=>x.exactStaticStreetTopics.length).length}));
