import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const s=fs.readFileSync(new URL('../assets/panda-hsk2-preview-core-v1-phrase-preview-dec13.mjs',import.meta.url),'utf8');
const unit=s.slice(s.indexOf('function submitHSK2(input)'),s.indexOf('let friendlyStage=null;'));
function run({pilot=true,kind='unknown',fallback=null,known=null}={}){
 const heard=[], notes=[], attempts=[], cancels=[];
 const ctx=vm.createContext({
  hsk2:{openChat:true,id:101,index:0}, state:{confidence:null,allowed:[1],turns:0},
  conversation:{id:1},curriculum:[],location:{},isPandaPersonalPhraseChat:()=>pilot,
  replyHSK2:()=>({kind,line:{hanzi:'已知回复'}}),answerLive:()=>fallback,knownHSK2:()=>known,replyToExtendedPandaPhrase:()=>null,
  learner:(...a)=>heard.push(a),say:(...a)=>attempts.push(a),note:t=>notes.push(t),lookupPandaVoiceClip:()=>true,semanticFreeChat:()=>false,
  shortPersonalChatRetry:()=>{cancels.push('cleared');attempts.push([{hanzi:'我没听清楚，请再说一遍。'},true]);}
 });
 vm.runInContext(unit,ctx);ctx.submitHSK2('你喜欢俄罗斯的城市吗？');
 return {heard,notes,cancels,attempts};
}
test('unsupported preview turn asks once, with no long secondary status',()=>{
 const a=run();assert.equal(a.attempts.length,1);assert.equal(a.attempts[0][0].hanzi,'我没听清楚，请再说一遍。');assert.equal(a.notes.length,0);
 assert.equal(a.heard[0][1].known,false);
});
test('a valid contextual answer is not replaced',()=>{
 assert.equal(run({fallback:{reply:{hanzi:'已知回复'},kind:'question'}}).attempts[0][0].hanzi,'已知回复');
});
test('other surfaces retain their prior reply',()=>{
 assert.equal(run({pilot:false}).attempts[0][0].hanzi,'你能说得简单一点吗？');
});
