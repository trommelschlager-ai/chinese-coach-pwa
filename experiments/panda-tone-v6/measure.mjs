import {createInterface} from 'node:readline';
import {analyzeAlignedPrompt, analyzePrompt, comparePrompts, compareVerifiedPrompts} from '../../assets/panda-tone-validator-v6.mjs';

const retained = new Map();
for await (const line of createInterface({input: process.stdin, crlfDelay: Infinity})) {
  const {id, tokens, rate, pcm, reference, retain, intervals, verification} = JSON.parse(line);
  let analysis = retained.get(id);
  if (!analysis) {
    const bytes = Buffer.from(pcm, 'base64');
    const samples = Float32Array.from({length: bytes.length / 4}, (_, i) => bytes.readFloatLE(i * 4));
    const buffer = {sampleRate: rate, getChannelData: () => samples};
    analysis = intervals === undefined
      ? analyzePrompt(buffer, tokens)
      : analyzeAlignedPrompt(buffer, tokens, intervals);
    if (retain) retained.set(id, analysis);
  }
  let comparison = null;
  if (reference) {
    const baseline = retained.get(reference);
    comparison = verification === undefined
      ? comparePrompts(analysis, baseline)
      : compareVerifiedPrompts(analysis, baseline, verification);
  }
  console.log(JSON.stringify({...analysis, comparison}));
}
