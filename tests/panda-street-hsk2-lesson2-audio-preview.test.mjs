import test from 'node:test';
import assert from 'node:assert/strict';
import {readStoredEntries,verifyPreviewPack,audioPreviewRequested,normalizePreviewText,sha256} from '../assets/panda-street-hsk2-lesson2-audio-preview.mjs';
import {readFile} from 'node:fs/promises';
const makeEntry=(name,data,method=0)=>{
 const n=Buffer.from(name),d=Buffer.from(data),h=Buffer.alloc(30);
 h.writeUInt32LE(0x04034b50);h.writeUInt16LE(method,8);h.writeUInt32LE(d.length,18);h.writeUInt32LE(d.length,22);h.writeUInt16LE(n.length,26);
 return Buffer.concat([h,n,d]);
};
const zip=(...entries)=>{const dir=Buffer.alloc(4);dir.writeUInt32LE(0x02014b50);const b=Buffer.concat([...entries,dir]);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
test('only explicit query enables unreviewed audio',()=>{assert.equal(audioPreviewRequested(''),false);assert.equal(audioPreviewRequested('?audioPreview=0'),false);assert.equal(audioPreviewRequested('?audioPreview=1'),true)});
test('stored zip reader',()=>{const e=readStoredEntries(zip(makeEntry('manifest.json','{}'),makeEntry('clips/L02-001.mp3','bytes')));assert.equal(e.size,2);assert.equal(Buffer.from(e.get('clips/L02-001.mp3')).toString(),'bytes')});
test('reject invalid paths, duplicates and compression',()=>{for(const v of [zip(makeEntry('../bad','x')),zip(makeEntry('manifest.json','{}'),makeEntry('manifest.json','{}')),zip(makeEntry('manifest.json','{}',8))])assert.throws(()=>readStoredEntries(v))});
test('reject other packs',async()=>{await assert.rejects(verifyPreviewPack(new ArrayBuffer(16)));assert.equal(await sha256(new TextEncoder().encode('abc')),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');assert.equal(normalizePreviewText('哦！那你有对象吗？'),'哦那你有对象吗')});
test('real repository pack is mandatory',async()=>{const b=await readFile(new URL('../assets/panda-street-hsk2-lesson2-audio/Panda_Street_HSK2_L02_audio_pack.zip',import.meta.url));const map=await verifyPreviewPack(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));assert.equal(map.size,92);assert.ok(map.has('哦那你有对象吗'));assert.ok(map.has('我二十四岁'))});

import {LESSON2} from '../assets/panda-street-hsk2-lesson2-content.mjs';
import {CALL_LINES} from '../assets/panda-street-hsk2-lesson2-dialogue.mjs';
test('all vocabulary, dialogue and phrases have exact or explicitly contextual audio',async()=>{
 const b=await readFile(new URL('../assets/panda-street-hsk2-lesson2-audio/Panda_Street_HSK2_L02_audio_pack.zip',import.meta.url));
 const map=await verifyPreviewPack(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 const has=zh=>map.has(normalizePreviewText(zh));
 const contextual=LESSON2.words.filter(w=>!has(w[0]));
 assert.equal(contextual.length,13);
 for(const [zh] of contextual)assert.ok(LESSON2.wordExamples[zh]&&has(LESSON2.wordExamples[zh][0]),zh);
 assert.equal(LESSON2.wordExamples['嗯'][0],'嗯，不太方便说。');
 for(const [zh] of LESSON2.phrases)assert.ok(has(zh)||zh==='你呢？',zh);
 for(const l of CALL_LINES)assert.ok(has(l.zh),l.zh);
});
