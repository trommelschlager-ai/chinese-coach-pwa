import test from 'node:test';
import assert from 'node:assert/strict';
import {LESSON2} from '../assets/panda-street-hsk2-lesson2-content.mjs';
import {createLessonConversation,assessChallenge,recapChallenge} from '../assets/panda-street-hsk2-lesson2-dialogue.mjs';
test('lesson curriculum and isolated progress',()=>{assert.equal(LESSON2.number,2);assert.equal(LESSON2.words.length,48);assert.equal(LESSON2.phrases.length,40);assert.equal(LESSON2.cover.stageDescriptions.length,8);assert.equal(LESSON2.storageKey,'panda-street-hsk2-lesson2-flow');for(const task of LESSON2.builder.tasks){assert.equal(task.target.join(''),task.line[0].replace(/[。？]/g,''));assert.deepEqual([...task.tokens].sort(),[...task.target].sort())}});
test('personal conversation and privacy',()=>{const c=createLessonConversation();assert.equal(c.reply('我2002年出生').accepted,true);assert.equal(c.getState().prompt.zh,'你有女朋友吗？');assert.equal(c.reply('没有').accepted,true);assert.equal(c.reply('不太方便说').accepted,true);assert.equal(c.getState().ended,true);assert.equal(c.summary().length,3)});
test('unrelated phrases do not advance',()=>{const c=createLessonConversation();assert.equal(c.reply('我有点忙').accepted,false);assert.equal(c.getState().turns,0);assert.equal(c.reply('你呢').kind,'question');assert.equal(c.getState().turns,0)});
test('challenge and reciprocal question',()=>{assert.equal(assessChallenge('我二〇〇二年出生，你呢？').complete,true);assert.equal(assessChallenge('我二十四岁').complete,false);assert.equal(assessChallenge('不知道，你呢').complete,false);assert.equal(recapChallenge('不太方便说，你呢？').length,1)});
test('lexical guides and listening answers',()=>{for(const l of [LESSON2.question,LESSON2.messagePrompt])assert.equal(LESSON2.lexicalGuides[l[0]].length,l[0].replace(/[。？]/g,'').length);for(const l of LESSON2.listeningExercises)assert.ok(l.choices.includes(l.answer[2]))});

test('48 distinct words in six pages',()=>{assert.equal(LESSON2.wordGroups.length,6);assert.equal(new Set(LESSON2.words.map(w=>w[0])).size,48);for(let i=0;i<6;i++)assert.equal(LESSON2.words.slice(i*8,(i+1)*8).length,8)});

test('Street particles in context',()=>{for(const w of ['那','啊','呀','呢','吧','嘛','呗'])assert.ok(LESSON2.words.some(x=>x[0]===w));const c=createLessonConversation();assert.equal(c.reply('我2002年出生呀').accepted,true);assert.equal(c.reply('其实我还是单身').accepted,true);assert.equal(c.reply('嗯，不太方便说').accepted,true);const d=createLessonConversation();assert.equal(d.reply('嗯').accepted,false);assert.equal(d.reply('我2002年出生吗').accepted,false)});
