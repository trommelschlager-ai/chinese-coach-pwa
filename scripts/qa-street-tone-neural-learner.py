"""External learner replay, no app grades.
OMPAL CC BY 4.0, Hsieh et al., Interspeech 2025, doi:10.21437/Interspeech.2025-983.
Binary teacher judgments, forced alignment approximations, not manual timestamps.
No model/threshold fitting on this corpus. No learner audio exported.
"""
import os,json,hashlib,subprocess,runpy
from pathlib import Path
import numpy as np
import librosa
from opencc import OpenCC
from pypinyin import pinyin,Style
import pronunciada
model=runpy.run_path("scripts/qa-street-tone-neural.py",run_name="frozen_inference")
predict=model["predict"]
root=Path(os.environ["OMPAL_ROOT"])
assert subprocess.check_output(["git","-C",str(root),"rev-parse","HEAD"],text=True).strip()=="98df343ab6e0b1523c45720f8bcec512e689e35b"
source=json.loads((root/"test/test_1_scores.json").read_text())
cc=OpenCC("t2s")
scorer=pronunciada.Scorer("zh")
# Frozen deterministic speaker-balanced selection, no selection on predictions.
groups={}
for clip,r in source.items():
    text=r.get("text","")
    words=r.get("words",[])
    if not text or len(words)!=len(text):continue
    if not all(w.get("text")==[c] and w.get("tone") in [0,1] for c,w in zip(text,words)):continue
    if not all("\u3400"<=c<="\u9fff" for c in text):continue
    groups.setdefault(clip[:6],[]).append(clip)
for g in groups.values():
    g.sort(key=lambda c:hashlib.sha256(("neural-external-20261206:"+c).encode()).hexdigest())
chosen=[]
while len(chosen)<120 and any(groups.values()):
    for sp in sorted(groups):
        if groups[sp] and len(chosen)<120:chosen.append(groups[sp].pop(0))
assert len(chosen)>=80
rows=[];failures=[]
for clip in chosen:
    r=source[clip];text=cc.convert(r["text"])
    if len(text)!=len(r["words"]):raise ValueError("normalization changed tokens")
    readings=pinyin(text,style=Style.TONE3,neutral_tone_with_five=True)
    tones=[int(p[0][-1]) if p and p[0][-1:] in "12345" else None for p in readings]
    aligned=None
    try:
        x,sr=librosa.load(root/"wav"/("SPEAKER"+clip[1:6])/(clip+".wav"),sr=24000,mono=True)
        a=scorer.score((x,sr),text).to_dict()
        syllables=[p for w in a["words"] for p in w["syllables"]]
        if len(syllables)!=len(text) or any(p["text"]!=c for p,c in zip(syllables,text)):raise ValueError("token mismatch")
        if any(not np.isfinite(p["start"]) or not np.isfinite(p["end"]) or p["start"]<0 or p["end"]<=p["start"] or p["end"]>len(x)/sr+.001 or (i and p["start"]<syllables[i-1]["end"]-.001) for i,p in enumerate(syllables)):raise ValueError("invalid intervals")
        aligned=syllables
    except Exception as e:
        failures.append({"clip":clip,"error":str(e)[:200]})
    for i,(c,w,tone) in enumerate(zip(text,r["words"],tones)):
        # No claim of contextual correctness on sandhi/neutral/polyphonic cases.
        ambiguous=(tone not in (1,2,3,4) or c in "一不" or (tone==3 and i+1<len(tones) and tones[i+1]==3)
                   or (i and text[i-1] in "一不") or len(pinyin(c,style=Style.TONE3,heteronym=True,neutral_tone_with_five=True)[0])>1)
        pred=None
        if not ambiguous and aligned:
            p=aligned[i]
            seg=x[round(sr*p["start"]):round(sr*p["end"])]
            if .08<=len(seg)/sr<=1.5:
                pred=predict(librosa.resample(seg,orig_sr=sr,target_sr=22050))
        rows.append(dict(clip=clip,speaker=clip[:6],index=i,expected=tone,label=w["tone"],contextExcluded=bool(ambiguous),prediction=pred))
    if len({r["clip"] for r in rows})%20==0:print("LEARNER_PROGRESS",len({r["clip"] for r in rows}),flush=True)
def metrics(items,threshold):
    tp=tn=fp=fn=abstain=0
    for r in items:
        p=r["prediction"]
        if not p or p["confidence"]<threshold:
            abstain+=1;continue
        accepted=p["tone"]==r["expected"]
        y=r["label"]==1
        tp+=int(y and accepted);tn+=int(not y and not accepted)
        fp+=int(not y and accepted);fn+=int(y and not accepted)
    n=len(items);pos=sum(r["label"]==1 for r in items);neg=n-pos;graded=tp+tn+fp+fn
    return dict(n=n,correctLabels=pos,incorrectLabels=neg,graded=graded,coverage=graded/n if n else None,
        accuracy=(tp+tn)/graded if graded else None,falseAccept=fp,falseReject=fn,correctAccepted=tp,incorrectRejected=tn,
        wrongAcceptRate=fp/neg if neg else None,wrongDetectionRate=tn/neg if neg else None,
        correctAcceptRate=tp/pos if pos else None,abstained=abstain)
summary=dict(scope="External OMPAL French-speaking learner corpus; previously inspected by Panda research; no neural tuning; approximate forced boundaries; no lexical verification; conservative context exclusions; not release authorization",
    clips=len(chosen),speakers=len({c[:6] for c in chosen}),failedAlignments=len(failures),contextExcluded=sum(r["contextExcluded"] for r in rows),
    results={str(t):metrics(rows,t) for t in (0,.8,.9,.95)},
    eligibleOnly={str(t):metrics([r for r in rows if not r["contextExcluded"]],t) for t in (0,.8,.9,.95)},
    byTone={str(t):metrics([r for r in rows if r["expected"]==t],.9) for t in range(1,5)})
out=Path("qa/street-tone-neural-learner");out.mkdir(parents=True,exist_ok=True)
(out/"summary.json").write_text(json.dumps(summary,indent=2))
(out/"predictions.json").write_text(json.dumps(rows,indent=2))
(out/"alignment-errors.json").write_text(json.dumps(failures,indent=2))
print("NEURAL_LEARNER",json.dumps(summary),flush=True)
