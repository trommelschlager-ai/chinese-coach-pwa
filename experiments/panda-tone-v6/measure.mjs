import {createInterface} from 'node:readline';
import {analyzePrompt, comparePrompts} from '../../assets/panda-tone-validator-v6.mjs';

const retained = new Map();
for await (const line of createInterface({input: process.stdin, crlfDelay: Infinity})) {
  const {id, tokens, rate, pcm, reference, retain} = JSON.parse(line);
  let analysis = retained.get(id);
  if (!analysis) {
    const bytes = Buffer.from(pcm, 'base64');
    const samples = Float32Array.from({length: bytes.length / 4}, (_, i) => bytes.readFloatLE(i * 4));
    analysis = analyzePrompt({sampleRate: rate, getChannelData: () => samples}, tokens);
    if (retain) retained.set(id, analysis);
  }
  const comparison = reference ? comparePrompts(analysis, retained.get(reference)) : null;
  console.log(JSON.stringify({...analysis, comparison}));
}
