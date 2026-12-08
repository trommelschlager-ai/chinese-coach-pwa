import {wordPitch} from './panda-pitch-v5-fusion.mjs';
import {toneTarget} from './panda-tone-validator-context-v01.mjs';

const HOP_SECONDS = .01;
const MIN_SECONDS = .07;
const MAX_SECONDS = 20;

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2;
}

function energyFrames(samples, rate) {
  const hop = Math.round(rate * HOP_SECONDS);
  const frames = [];
  for (let start = 0; start + hop <= samples.length; start += hop) {
    let sum = 0;
    for (let i = start; i < start + hop; i++) sum += samples[i] ** 2;
    frames.push(Math.sqrt(sum / hop));
  }
  return {frames, step: hop / rate};
}

function speechRegion(frames) {
  const peak = Math.max(...frames);
  const floor = Math.max(.001, peak * .07);
  const active = frames.map(value => value >= floor);
  const first = active.findIndex((value, i) => value && active[i + 1] && active[i + 2]);
  const last = active.findLastIndex((value, i) => value && active[i - 1] && active[i - 2]);
  return first < 0 ? null : {first, end: last + 1, peak};
}

// A constrained partition of the expected prompt. It does not recognize phones.
// Silence can separate two syllables, but silence alone cannot occupy a syllable.
function partition(frames, region, step, count, pitchSupport=null) {
  const {first, end, peak} = region;
  const width = end - first;
  const minimum = Math.ceil(MIN_SECONDS / step);
  if (width < count * minimum) return null;
  const energy = frames.slice(first, end).map(value => Math.sqrt(value / peak));
  const mass = [0];
  for (const value of energy) mass.push(mass.at(-1) + (value > .27 ? value : 0));
  const meanMass = mass.at(-1) / count;
  // V24 research: favor divisions supported by actual voicing transitions.
  // Never look at expected tone shape when choosing a boundary.
  const voiceMass=[0];
  if(pitchSupport)for(let i=0;i<width;i++)voiceMass.push(voiceMass.at(-1)+(pitchSupport[first+i]||0));
  const typicalVoice=pitchSupport?voiceMass.at(-1)/count:0;

  const typicalWidth = width / count;
  const costs = Array.from({length: count + 1}, () => new Float64Array(width + 1).fill(Infinity));
  const parents = Array.from({length: count + 1}, () => new Int32Array(width + 1).fill(-1));
  costs[0][0] = 0;
  for (let k = 1; k <= count; k++) {
    const lo = k === count ? width : k * minimum;
    const hi = width - (count - k) * minimum;
    for (let cut = lo; cut <= hi; cut++) {
      const boundaryEnergy = cut === width ? 0 : (energy[cut - 1] + energy[cut]) / 2;
      for (let previous = (k - 1) * minimum; previous <= cut - minimum; previous++) {
        if (!Number.isFinite(costs[k - 1][previous])) continue;
        const support = mass[cut] - mass[previous];
        if (support < 1.5) continue;
        const durationPenalty = Math.log((cut - previous) / typicalWidth) ** 2;
        const massPenalty = Math.log(support / meanMass) ** 2;
        let acousticPenalty=0;
        if(pitchSupport&&typicalVoice>=8){
          const v=voiceMass[cut]-voiceMass[previous];
          // Soft evidence only: short or weakly voiced syllables remain possible.
          acousticPenalty=.40*Math.log((v+4)/(typicalVoice+4))**2+.65*Math.max(0,8-v)/8;
          if(cut<width&&pitchSupport[first+cut-1]&&pitchSupport[first+cut])acousticPenalty+=.22;
        }
        const cost = costs[k - 1][previous] + boundaryEnergy + .30 * durationPenalty + .32 * massPenalty + acousticPenalty;
        if (cost >= costs[k][cut]) continue;
        costs[k][cut] = cost;
        parents[k][cut] = previous;
      }
    }
  }
  if (parents[count][width] < 0) return null;
  const intervals = [];
  let endFrame = width;
  for (let k = count; k > 0; k--) {
    const startFrame = parents[k][endFrame];
    intervals.unshift({start: (first + startFrame) * step, end: (first + endFrame) * step});
    endFrame = startFrame;
  }
  return intervals;
}

function measuredContour(points, start, end) {
  const voiced = points.filter(point => point.t >= start && point.t < end);
  if (voiced.length < 8) return null;
  const span = voiced.at(-1).t - voiced[0].t;
  if (span < .05 || span < (end - start) * .35) return null;
  const bins = Array.from({length: 5}, () => []);
  for (const point of voiced) {
    const bin = Math.min(4, Math.floor(5 * (point.t - voiced[0].t) / span));
    bins[bin].push(12 * Math.log2(point.hz));
  }
  const levels = bins.map(bin => bin.length ? median(bin) : null);
  if (levels[0] === null || levels[4] === null || levels.filter(value => value !== null).length < 4) return null;
  const center = median(levels.filter(value => value !== null));
  return {levels, shape: levels.map(value => value === null ? null : value - center)};
}

// Research only: preserve a measured fragment when full contour coverage
// fails. Never promote it to a contour, tone verdict, or verified alignment.
export function partialVoicedEvidence(analysis){
 if(analysis?.status!=='candidate'||!Array.isArray(analysis.syllables)||!Array.isArray(analysis.points))return [];
 return analysis.syllables.map(s=>{
  if(s.contour)return null;
  const voiced=analysis.points.filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.hz)&&p.hz>0&&p.t>=s.start&&p.t<s.end);
  if(voiced.length<8||!Number.isFinite(s.start)||!Number.isFinite(s.end)||s.end<=s.start)return null;
  const span=voiced.at(-1).t-voiced[0].t,coverage=span/(s.end-s.start);
  if(span<.05||coverage>=.35||voiced.some((p,i)=>i>0&&(p.t<=voiced[i-1].t||p.t-voiced[i-1].t>.025||p.break)))return null;
  const bins=new Set(voiced.map(p=>Math.min(4,Math.floor(5*(p.t-voiced[0].t)/span))));
  if(bins.size<4)return null;
  return {token:s.token,status:'partial-voiced-fragment',start:s.start,end:s.end,coverage,points:voiced.map(p=>({t:p.t,hz:p.hz})),grade:null,boundaries:'estimated',canAffectProgress:false};
 });
}

// V29: retain measured contiguous runs even if other parts of the syllable
// are unvoiced or missing. This is diagnostic evidence, not a full contour.
export function partialVoicedEvidenceV29(analysis){
 if(analysis?.status!=='candidate'||!Array.isArray(analysis.syllables)||!Array.isArray(analysis.points))return [];
 return analysis.syllables.map(s=>{
  if(s.contour||!Number.isFinite(s.start)||!Number.isFinite(s.end)||s.end<=s.start)return null;
  const voiced=analysis.points.filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.hz)&&p.hz>0&&p.t>=s.start&&p.t<s.end);
  const runs=[];let run=[];
  const keep=()=>{if(run.length>=5&&run.at(-1).t-run[0].t>=.039999)runs.push(run);run=[]};
  for(const p of voiced){
   const prev=run.at(-1);
   if(prev&&(p.break||p.t<=prev.t||p.t-prev.t>.025||Math.abs(12*Math.log2(p.hz/prev.hz))>6))keep();
   run.push(p);
  }
  keep();
  if(!runs.length)return null;
  const covered=runs.reduce((n,r)=>n+r.at(-1).t-r[0].t,0);
  return {token:s.token,status:'partial-voiced-fragment',start:s.start,end:s.end,coverage:Math.min(1,covered/(s.end-s.start)),points:runs.flatMap(r=>r.map((p,i)=>({t:p.t,hz:p.hz,break:i===0}))),grade:null,boundaries:'estimated',canAffectProgress:false};
 });
}

function readAudio(buffer, tokens) {
  const rate = buffer?.sampleRate;
  if (!Number.isFinite(rate) || rate < 8000 || rate > 192000 ||
      typeof buffer?.getChannelData !== 'function' || !Array.isArray(tokens) ||
      !tokens.length || tokens.length > 64 || tokens.some(token => typeof token !== 'string' || !token.trim())) {
    return null;
  }
  const samples = buffer.getChannelData(0);
  if (!samples?.length || samples.length > rate * MAX_SECONDS || !samples.every(Number.isFinite)) {
    return null;
  }
  return {rate, samples};
}

export function analyzePrompt(buffer, tokens, {precomputedPitch=null}={}) {
  const unavailable = status => ({status, syllables: [], points: [], grade: null});
  const audio = readAudio(buffer, tokens);
  if (!audio) return unavailable('unsupported-input');
  const {samples, rate} = audio;
  const {frames, step} = energyFrames(samples, rate);
  const region = speechRegion(frames);
  if (!region) return unavailable('insufficient-signal');
  const intervals = partition(frames, region, step, tokens.length);
  const points = precomputedPitch ?? wordPitch(buffer);
  if (!intervals) return {...unavailable('insufficient-boundary-evidence'), points};
  return measureSyllables(points, tokens, intervals, 'energy');
}

// Research only: independent ASR word intervals constrain the existing
// energy partition. Multi-character words still require acoustic subdivision.
// Neither word timestamps nor this output prove correct syllable boundaries.
export function analyzeWordConstrainedPrompt(buffer,tokens,wordTimings,{precomputedPitch=null}={}){
 const unavailable=status=>({status,syllables:[],points:[],grade:null});
 const audio=readAudio(buffer,tokens);
 if(!audio||!Array.isArray(wordTimings)||!wordTimings.length)return unavailable('unverified-word-alignment');
 const {samples,rate}=audio,duration=samples.length/rate;
 if(wordTimings.some(w=>typeof w?.word!=='string'||!Number.isFinite(w.confidence)||w.confidence<.85)||wordTimings.map(w=>w.word).join('')!==tokens.join(''))return unavailable('unverified-word-alignment');
 const {frames,step}=energyFrames(samples,rate);
 let previousEnd=0,index=0;const intervals=[];
 for(const word of wordTimings){
  const count=Array.from(word.word).length;
  if(!Number.isFinite(word.start)||!Number.isFinite(word.end)||word.start<previousEnd-.001||word.end>duration+.001||word.end<=word.start||count<1)return unavailable('unverified-word-alignment');
  const first=Math.max(0,Math.ceil(word.start/step-1e-6)),end=Math.min(frames.length,Math.floor(word.end/step+1e-6));
  if(end-first<Math.ceil(MIN_SECONDS/step)*count)return unavailable('insufficient-boundary-evidence');
  const peak=Math.max(...frames.slice(first,end));
  if(peak<.001)return unavailable('insufficient-signal');
  const cuts=partition(frames,{first,end,peak},step,count);
  if(!cuts)return unavailable('insufficient-boundary-evidence');
  intervals.push(...cuts);index+=count;previousEnd=word.end;
 }
 if(index!==tokens.length)return unavailable('unverified-word-alignment');
 return measureSyllables(precomputedPitch??wordPitch(buffer),tokens,intervals,'asr-word-constrained-research');
}

// V24 experiment, not connected to grading or the published call.
// Run on identical recordings and identical pitch points as the energy baseline.
export function analyzePitchSupportedPrompt(buffer,tokens,{precomputedPitch=null}={}){
 const unavailable=status=>({status,syllables:[],points:[],grade:null,canAffectProgress:false});
 const audio=readAudio(buffer,tokens);
 if(!audio)return unavailable('unsupported-input');
 const {frames,step}=energyFrames(audio.samples,audio.rate);
 const region=speechRegion(frames);
 if(!region)return unavailable('insufficient-signal');
 const points=precomputedPitch??wordPitch(buffer);
 const support=new Uint8Array(frames.length);
 for(const p of points){
  if(!Number.isFinite(p.t)||!Number.isFinite(p.hz)||p.hz<=0)continue;
  const i=Math.floor(p.t/step);
  if(i>=0&&i<support.length)support[i]=1;
 }
 const intervals=partition(frames,region,step,tokens.length,support);
 if(!intervals)return {...unavailable('insufficient-boundary-evidence'),points};
 return {...measureSyllables(points,tokens,intervals,'pitch-supported-research'),canAffectProgress:false};
}

// V30 research: an isolated, unvoiced late energy island can distort every
// syllable boundary. Propose a narrower analysis region only; never modify
// microphone PCM, recognition, or the deployed V29 result.
export function analyzeDetachedTailPrompt(buffer,tokens,{precomputedPitch=null,baselineAnalysis=null}={}){
 const audio=readAudio(buffer,tokens);
 if(!audio)return {status:'unsupported-input',syllables:[],points:[],grade:null,canAffectProgress:false};
 const {frames,step}=energyFrames(audio.samples,audio.rate);
 const region=speechRegion(frames);
 const points=precomputedPitch??wordPitch(buffer);
 const baseline=baselineAnalysis??analyzePrompt(buffer,tokens,{precomputedPitch:points});
 if(!region||baseline.status!=='candidate')return {...baseline,tailExcluded:false,canAffectProgress:false};
 const gate=Math.max(.001,region.peak*.07),active=[];
 for(let i=region.first;i<region.end;i++)if(frames[i]>=gate)active.push(i);
 const voiced=points.filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.hz)&&p.hz>0);
 let proposed=null;
 for(let i=1;i<active.length;i++){
  const a=active[i-1],b=active[i];
  if((b-a-1)*step<.179999||(region.end-b)*step<.059999)continue;
  if((a-region.first)*step<MIN_SECONDS*tokens.length)continue;
  if(voiced.some(p=>p.t>=b*step)||voiced.filter(p=>p.t>=region.first*step&&p.t<a*step).length<8*tokens.length)continue;
  proposed={first:region.first,end:a+1,peak:Math.max(...frames.slice(region.first,a+1))};break;
 }
 if(!proposed)return {...baseline,tailExcluded:false,canAffectProgress:false};
 const intervals=partition(frames,proposed,step,tokens.length);
 if(!intervals)return {...baseline,tailExcluded:false,canAffectProgress:false};
 return {...measureSyllables(points,tokens,intervals,'detached-tail-research'),tailExcluded:true,originalEnd:region.end*step,proposedEnd:proposed.end*step,grade:null,canAffectProgress:false};
}

// V30 runtime gate: keep the original analysis unless the detached-tail
// proposal adds a complete contour without losing any already measured one.
// This is still estimated alignment, never a tone grade.
export function analyzeCallPromptV30(buffer,tokens,{precomputedPitch=null}={}){
 const baseline=analyzePrompt(buffer,tokens,{precomputedPitch});
 if(baseline.status!=='candidate'||baseline.syllables.every(s=>s.contour))return baseline;
 const proposal=analyzeDetachedTailPrompt(buffer,tokens,{precomputedPitch:baseline.points,baselineAnalysis:baseline});
 if(!proposal.tailExcluded||proposal.status!=='candidate'||proposal.syllables.length!==baseline.syllables.length)return baseline;
 if(baseline.syllables.some((s,i)=>s.contour&&!proposal.syllables[i].contour))return baseline;
 if(proposal.syllables.filter(s=>s.contour).length<=baseline.syllables.filter(s=>s.contour).length)return baseline;
 return {...proposal,boundarySource:'detached-tail-estimated',grade:null,canAffectProgress:false};
}

// V31 diagnostic only: report evidence for every estimated syllable without
// storing microphone PCM or inferring correctness from frame counts.
export function describeToneEvidence(analysis){
 const points=Array.isArray(analysis?.points)?analysis.points.filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.hz)&&p.hz>0):[];
 const fragments=partialVoicedEvidenceV29(analysis);
 const syllables=(analysis?.syllables??[]).map((s,i)=>{
  const local=points.filter(p=>p.t>=s.start&&p.t<s.end);
  const ms=t=>Math.round(t*1000);
  const span=local.length>1?local.at(-1).t-local[0].t:0;
  let maxGap=0;
  for(let j=1;j<local.length;j++)maxGap=Math.max(maxGap,local[j].t-local[j-1].t);
  return {token:s.token,startMs:ms(s.start),endMs:ms(s.end),frames:local.length,spanMs:ms(span),maxGapMs:ms(maxGap),state:s.contour?'full':fragments[i]?'partial':'missing'};
 });
 return {boundarySource:analysis?.boundarySource??null,tailExcluded:analysis?.tailExcluded===true,originalEndMs:Number.isFinite(analysis?.originalEnd)?Math.round(analysis.originalEnd*1000):null,proposedEndMs:Number.isFinite(analysis?.proposedEnd)?Math.round(analysis.proposedEnd*1000):null,frames:points.length,syllables};
}

function measureSyllables(points, tokens, intervals, boundarySource) {
  return {
    status: 'candidate',
    boundarySource,
    points,
    grade: null,
    syllables: intervals.map(({start, end}, index) => ({
      token: tokens[index],
      start,
      end,
      contour: measuredContour(points, start, end)
    }))
  };
}

// Import external acoustic alignment in research only. A forced transcript is
// not evidence that every expected syllable was actually pronounced.
export function analyzeAlignedPrompt(buffer, tokens, intervals, {precomputedPitch=null}={}) {
  const unavailable = status => ({status, syllables: [], points: [], grade: null});
  const audio = readAudio(buffer, tokens);
  if (!audio) return unavailable('unsupported-input');
  const duration = audio.samples.length / audio.rate;
  if (!Array.isArray(intervals) || intervals.length !== tokens.length ||
      intervals.some((interval, i) => interval?.token !== tokens[i] ||
        !Number.isFinite(interval.start) || !Number.isFinite(interval.end) ||
        interval.start < (i ? intervals[i - 1].end : 0) ||
        interval.end <= interval.start || interval.end > duration)) {
    return unavailable('unverified-alignment');
  }

  return measureSyllables(precomputedPitch??wordPitch(buffer), tokens, intervals, 'external-acoustic');
}

export function comparePrompts(attempt, reference) {
  const syllables = attempt?.syllables;
  const baseline = reference?.syllables;
  if (attempt?.status !== 'candidate' || reference?.status !== 'candidate' ||
      syllables.length !== baseline.length || syllables.some((s, i) => s.token !== baseline[i].token)) {
    return {status: 'incomparable', syllables: [], grade: null};
  }
  const target = toneTarget(syllables.map(s => s.token).join(''));
  return {
    status: 'candidate',
    grade: null,
    syllables: syllables.map((syllable, index) => {
      const exemplar = baseline[index];
      const context = target?.syllables[index] ?? null;
      const pairs = (syllable.contour?.shape ?? []).flatMap((value, bin) => {
        const matched = exemplar.contour?.shape[bin];
        return value === null || matched == null ? [] : [(value - matched) ** 2];
      });
      return {
        ...syllable,
        context,
        referenceStart: exemplar.start,
        referenceEnd: exemplar.end,
        distanceSemitones: context?.expected === null || context?.expected === 0 || pairs.length < 4
          ? null
          : Math.sqrt(pairs.reduce((sum, error) => sum + error, 0) / pairs.length)
      };
    })
  };
}


// Only an independent recognizer may supply this evidence. Text agreement
// alone cannot establish tone correctness or replace reviewed boundaries.
export function compareVerifiedPrompts(attempt, reference, verification) {
  const tokens = verification?.tokens;
  const syllables = attempt?.syllables;
  if (verification?.status !== 'match' || !Array.isArray(tokens) || !tokens.length ||
      !Array.isArray(syllables) || syllables.length !== tokens.length ||
      syllables.some((syllable, index) => syllable.token !== tokens[index])) {
    return {status: 'prompt-unverified', syllables: [], grade: null};
  }
  return comparePrompts(attempt, reference);
}
