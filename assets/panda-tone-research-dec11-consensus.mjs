import {hannPitch} from './panda-pitch-v5-hann.mjs';
function yinPitch(buffer){
 const rate=buffer.sampleRate,source=buffer.getChannelData(0);
 if(!Number.isFinite(rate)||rate<8000||rate>192000||!source?.length||source.length/rate>18)return [];
 const factor=Math.max(1,Math.round(rate/12000)),r=rate/factor,n=Math.floor(source.length/factor),x=new Float32Array(n);
 for(let i=0;i<n;i++){let sum=0;for(let k=0;k<factor;k++)sum+=source[i*factor+k];x[i]=sum/factor;}
 const min=Math.floor(r/550),max=Math.ceil(r/65),w=Math.round(.027*r),size=w+max+1,hop=Math.max(1,Math.round(.005*r));
 if(n<size)return [];
 const d=new Float64Array(max+2),points=[];let peak=0;
 for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(x[i]));
 if(peak<.001)return [];
 for(let offset=0;offset+size<=n;offset+=hop){
  let sum=0,ss=0;for(let i=0;i<size;i++){const v=x[offset+i];sum+=v;ss+=v*v}
  const rms=Math.sqrt(Math.max(0,ss/size-(sum/size)**2));
  if(rms<Math.max(.0008,peak*.025))continue;
  let cumulative=0;d[0]=1;
  for(let lag=1;lag<=max+1;lag++){let value=0;for(let j=0;j<w;j++){const delta=x[offset+j]-x[offset+j+lag];value+=delta*delta}cumulative+=value;d[lag]=cumulative>1e-12?value*lag/cumulative:1;}
  let lag=0;
  for(let k=min;k<=max;k++){if(d[k]<.17&&d[k]<=d[k-1]&&d[k]<=d[k+1]){lag=k;break}}
  if(!lag)continue;
  const denom=d[lag-1]-2*d[lag]+d[lag+1],delta=Math.abs(denom)>1e-9?Math.max(-.5,Math.min(.5,.5*(d[lag-1]-d[lag+1])/denom)):0;
  const hz=r/(lag+delta),t=(offset+size/2)/r;
  if(hz<65||hz>550)continue;
  const previous=points.at(-1);
  points.push({t,hz,confidence:1-d[lag],break:!previous||t-previous.t>.025||Math.abs(12*Math.log2(hz/previous.hz))>6});
 }
 return points;
}

// Research-only recovery of missing pitch frames: both low-pass YIN and
// independent Hann autocorrelation must agree. No interpolation or tone labels.
function wordPitch(buffer){
 const primary=yinPitch(buffer),rate=buffer.sampleRate,samples=buffer.getChannelData(0);
 const filtered=new Float32Array(samples.length);
 const alpha=1-Math.exp(-2*Math.PI*1100/rate);
 let a=0,b=0;
 for(let i=0;i<samples.length;i++){a+=alpha*(samples[i]-a);b+=alpha*(a-b);filtered[i]=b;}
 const low=yinPitch({sampleRate:rate,getChannelData:()=>filtered});
 const hann=hannPitch(buffer);
 const distance=(a,b)=>Math.abs(12*Math.log2(a/b));
 function nearest(list,t,max=.008){
  let match=null;
  for(const p of list){if(Math.abs(p.t-t)<=max&&(!match||Math.abs(p.t-t)<Math.abs(match.t-t)))match=p;}
  return match;
 }
 const added=[];
 for(const p of low){
  if(nearest(primary,p.t,.003))continue;
  const h=nearest(hann,p.t);
  if(!h||distance(p.hz,h.hz)>1.5)continue;
  const nearby=nearest(primary,p.t,.035);
  if(nearby&&distance(p.hz,nearby.hz)>5)continue;
  added.push({...p,source:'independent-agreement'});
 }
 return [...primary,...added].sort((a,b)=>a.t-b.t);
}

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
function partition(frames, region, step, count, points) {
  const {first, end, peak} = region;
  const width = end - first;
  const minimum = Math.ceil(MIN_SECONDS / step);
  if (width < count * minimum) return null;
  const energy = frames.slice(first, end).map(value => Math.sqrt(value / peak));
  const mass = [0];
  for (const value of energy) mass.push(mass.at(-1) + (value > .27 ? value : 0));
  const meanMass = mass.at(-1) / count;
  const voiced = new Float64Array(width+1);
  for(const p of points){const f=Math.floor(p.t/step)-first;if(f>=0&&f<width&&p.confidence>=.83)voiced[f+1]++;}
  for(let i=1;i<voiced.length;i++)voiced[i]+=voiced[i-1];
  const meanVoiced=voiced[width]/count;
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
        const voiceCount=voiced[cut]-voiced[previous];
        const voicePenalty=meanVoiced>0?Math.log((voiceCount+2)/(meanVoiced+2))**2:0;
        const cost = costs[k - 1][previous] + boundaryEnergy + .30 * durationPenalty + .32 * massPenalty + .55*voicePenalty + (voiceCount<8?1.5:0);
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
  if (span < .045 || span < (end - start) * .25) return null;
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

export function analyzePrompt(buffer, tokens) {
  const unavailable = status => ({status, syllables: [], points: [], grade: null});
  const audio = readAudio(buffer, tokens);
  if (!audio) return unavailable('unsupported-input');
  const {samples, rate} = audio;
  const {frames, step} = energyFrames(samples, rate);
  const region = speechRegion(frames);
  if (!region) return unavailable('insufficient-signal');
  const points = wordPitch(buffer);
  const intervals = partition(frames, region, step, tokens.length, points);
  if (!intervals) return {...unavailable('insufficient-boundary-evidence'), points};
  return measureSyllables(points, tokens, intervals, 'energy-and-voicing');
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
      contour: measuredContour(points, start, end),
      pitchEvidence: points.filter(p=>p.t>=start&&p.t<end).map(p=>({t:p.t,hz:p.hz,source:p.source||'primary'}))
    }))
  };
}

// Import external acoustic alignment in research only. A forced transcript is
// not evidence that every expected syllable was actually pronounced.
export function analyzeAlignedPrompt(buffer, tokens, intervals) {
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

  return measureSyllables(wordPitch(buffer), tokens, intervals, 'external-acoustic');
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
