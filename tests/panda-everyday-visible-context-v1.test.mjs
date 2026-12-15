import test from 'node:test';
import assert from 'node:assert/strict';
import {respondToNaturalStatement,respondToVisibleContext,dialogueContextFromQuestion} from '../assets/panda-natural-statements-v552.mjs';
const cases=[["name","安东","你叫什么名字？","很高兴认识你！你今年多大？"],["age","四十四岁","你今年多大？","你来自哪里？"],["origin","俄罗斯","你来自哪里？","你现在住在哪里？"],["city","莫斯科","你现在住在哪里？","你做什么工作？"],["family size","三口人","你家有几口人？","你有兄弟姐妹吗？"],["sister age","二十岁","你姐姐几岁？","你姐姐二十岁！她喜欢做什么？"],["hobby frequency","每天","你经常跑步吗？","你周末喜欢做什么？"],["food","米饭","你想吃什么？","还要别的吗？"],["drink","茶","你喜欢喝什么？","还要别的吗？"],["wake","七点","你每天几点起床？","你起床以后做什么？"],["morning","吃早饭","你起床以后做什么？","你几点去上班？"],["work time","九点","你几点去上班？","你晚上几点睡觉？"],["sleep","十一点","你晚上几点睡觉？","谢谢你介绍你的一天。"],["color","红色","你喜欢什么颜色？","你想买几件？"],["quantity","两件","你想买几件？","好的，还需要别的吗？"],["train","坐火车","你打算怎么去？","你到了那里想做什么？"],["travel time","下个月","你打算什么时候去？","你打算怎么去？"],["weather","很冷","你那里的天气怎么样？","注意保暖！你今天想做什么？"],["health","好多了","你好点了吗？","那就好！请照顾好自己。"]];
for(const [name,raw,previousPanda,expected] of cases)test(name,()=>{const r=respondToNaturalStatement(raw,{previousPanda});assert.equal(r?.reply?.hanzi,expected);assert.equal(r.spoken.toneVerified,false);});
const negatives=[["stale age","二十岁","你喜欢什么颜色？","family-age:姐姐"],["stale breakfast","七点","你想吃什么？","routine-wake"],["stale work","不喜欢","你喜欢喝什么？","job-liking"],["stale travel","坐火车","你叫什么名字？","travel-mode"],["no context","茶",null,null],["explicit question","你喜欢喝茶吗？","你喜欢喝什么？",null]];
for(const [name,raw,previousPanda,awaiting] of negatives)test(name,()=>assert.equal(respondToVisibleContext(raw,{previousPanda,awaiting}),null));
test('explicit relative overrides stale relative',()=>assert.equal(dialogueContextFromQuestion('你弟弟几岁？','family-age:姐姐'),'family-age:弟弟'));
test('pronoun context from actual antecedent',()=>assert.equal(dialogueContextFromQuestion('你姐姐二十岁！她喜欢做什么？',null),'family-hobby:姐姐'));
test('unresolved pronoun is not assigned a relative',()=>assert.equal(dialogueContextFromQuestion('她喜欢做什么？','family-hobby:姐姐'),null));
test('preserve no siblings state on family size question',()=>assert.equal(dialogueContextFromQuestion('你家有几口人？','family-size:no-siblings'),'family-size:no-siblings'));

const followupChains=[["今天天气怎么样","很冷","明天天气怎么样"],["我想买衣服","红色","两件","这件衣服多少钱","太贵了","我不要了"],["我今天不舒服","我头疼","好多了"]];
const followupExpected=[["我不知道你那里的天气。你能告诉我吗？","注意保暖！你今天想做什么？","我不知道明天的实际天气。"],["你喜欢什么颜色？","你想买几件？","好的，还需要别的吗？","练习对话：五十块钱。","练习对话：四十块钱，可以吗？","没关系，我们看看别的吧。"],["怎么了？你想说说吗？","如果不舒服，请考虑看医生。","那就好！请照顾好自己。"]];
for(const [i,chain] of followupChains.entries())test('actual visible follow-up chain '+i,()=>{let previousPanda=null,awaiting=null;for(const [j,raw] of chain.entries()){const r=respondToNaturalStatement(raw,{previousPanda,awaiting});assert.equal(r?.reply.hanzi,followupExpected[i][j],raw);previousPanda=r.reply.hanzi;awaiting=r.next;}});
test('generic question without weather lead-in does not inherit weather',()=>assert.equal(dialogueContextFromQuestion('你能告诉我吗？','weather-local'),null));
