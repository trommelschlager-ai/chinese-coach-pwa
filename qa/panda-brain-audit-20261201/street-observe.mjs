import fs from 'node:fs';
import {createStreetCall} from '../../assets/panda-street-call-pilot-v1.mjs';
import {createStreetBrain} from '../../assets/panda-street-shared-brain-v1.mjs';

const fixture = JSON.parse(fs.readFileSync(0,'utf8'));
const tests = fs.readdirSync(new URL('../../tests/', import.meta.url))
  .filter(name => /^panda-street-.*\.test\.mjs$/.test(name))
  .map(name => fs.readFileSync(new URL('../../tests/' + name, import.meta.url), 'utf8')).join('\n');
const brain = createStreetBrain({storage: null});
function makeCall(topic) {
  const call = createStreetCall({topic, rng: () => 0.25, assessReply: brain.assessPracticeReply});
  call.accept();
  return call;
}
const map = {uncertain:'verify',verify:'verify',retry:'reject',clarify:'clarify',reciprocal:'question',next:'accept',complete:'accept'};
const cases = fixture.cases.map(test => {
  const call = makeCall(test.topic);
  const before = call.snapshot();
  const after = call.answer(test.text,test.expected==='verify'?{fromSpeech:true,confidence:0.3}:{});
  const observed = after.stats.grammarErrors?'repair':map[after.kind]??after.kind;
  return {...test,observed,matched:observed===test.expected,
    previousTestLiteral:["'",'"','`'].some(q=>tests.includes(q+test.text+q)),
    prompt:before.turn?.prompt?.zh,nextPrompt:after.aside?.zh??after.turn?.prompt?.zh,
    grammarErrors:after.stats.grammarErrors,kind:after.kind};
});
const dialogues = fixture.dialogues.map(turns => {
  const call = makeCall('free');
  return turns.map(text => {
    const before = call.snapshot();
    const after = call.answer(text);
    return {text,prompt:before.aside?.zh??before.turn?.prompt?.zh,kind:after.kind,
      reply:after.aside?.zh??after.turn?.prompt?.zh,facts:after.sessionFacts};
  });
});
console.log(JSON.stringify({cases,dialogues}));