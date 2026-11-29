"""Compare Panda pitch estimates with dual Praat on existing listening-only MP3s.
No grades, no claims of native-speaker correctness; no learner data.
"""
import json
import math
import statistics
import subprocess
from pathlib import Path
import numpy as np
import parselmouth
from praat_export import export

ROOT = Path(__file__).resolve().parents[2]
AUDIO = ROOT / "assets/lesson1-xiaoxiao-v260"
RATE = 16000
NODE = """
import {readFileSync} from 'node:fs';
import {analyseRecordedBuffer} from './assets/panda-tone-recording-analysis-v465.mjs';
import {estimatePitch,analyseContour} from './assets/panda-tone-analytics-v457.mjs';
import {mirrorCurve} from './assets/panda-mirror-premium-v1.mjs';
const b=readFileSync(0),v=new Float32Array(b.length/4);
for(let i=0;i<v.length;i++)v[i]=b.readFloatLE(i*4);
const a=analyseRecordedBuffer({length:v.length,sampleRate:16000,numberOfChannels:1,getChannelData:()=>v},{estimatePitch,analyseContour});
console.log(JSON.stringify({frames:a.frames,signal:a.signal,curve:mirrorCurve(a)}));
"""
def st(a,b):
    return abs(12*math.log2(a/b))

def audit(path, hanzi):
    pcm = subprocess.check_output(["ffmpeg","-v","error","-i",str(path),"-ac","1","-ar",str(RATE),"-f","f32le","-"])
    x = np.frombuffer(pcm,dtype="<f4")
    if len(x)==0 or not np.isfinite(x).all():
        raise ValueError(f"Invalid decoded audio: {path}")
    d=export(parselmouth.Sound(x.astype(float), RATE),hanzi,[])
    result=json.loads(subprocess.check_output(["node","--input-type=module","-e",NODE],input=pcm,cwd=ROOT))
    frames=result["frames"]
    consensus=[(t,math.sqrt(a*b)) for t,a,b in d["points"] if a and b and st(a,b)<=1]
    matches=[]
    matched=set()
    for i,(t,hz) in enumerate(consensus):
        if not frames:
            break
        f=min(frames,key=lambda f:abs(f["t"]-t))
        if abs(f["t"]-t)<=.012:
            matches.append(st(f["hz"],hz))
            matched.add(f["t"])
    return dict(text=hanzi,file=path.name,duration=round(len(x)/RATE,3),
        praatConsensusFrames=len(consensus),pandaFrames=len(frames),
        matchedPraatFrames=len(matches),matchedPandaFrames=len(matched),
        coverage=round(len(matches)/len(consensus),3) if consensus else None,
        pandaMatchedFraction=round(len(matched)/len(frames),3) if frames else None,
        withinOneSemitone=round(sum(e<=1 for e in matches)/len(matches),3) if matches else None,
        medianAbsSemitoneError=round(statistics.median(matches),3) if matches else None,
        maxAbsSemitoneError=round(max(matches),3) if matches else None,
        graphAvailable=result["curve"]["available"],graphReason=result["curve"]["reason"],
        trimmedFrames=result["curve"].get("trimmedFrames",0),
        source="synthetic-xiaoxiao-listening-only",grade=None)

if __name__=="__main__":
    rows=[audit(AUDIO/f"ma{i}.mp3",zh) for i,zh in enumerate("妈麻马骂",1)]
    report=dict(praatVersion=parselmouth.PRAAT_VERSION,parselmouthVersion=parselmouth.__version__,
        decoder="ffmpeg mono 16kHz float32",alignment="nearest Panda frame within 12ms of Praat AC/CC consensus; repeated matches allowed",
        thresholds="AC and CC within 1 semitone; agreement is measurement only",rows=rows,releaseAuthorized=False)
    print(json.dumps(report,ensure_ascii=False,indent=2,allow_nan=False))
    out=ROOT/"panda-praat-ma-audit.json"
    out.write_text(json.dumps(report,ensure_ascii=False,indent=2,allow_nan=False),encoding="utf-8")
