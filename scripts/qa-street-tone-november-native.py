"""Replay the project owner's November native recordings locally on CI.
No voice cloning, audio export, training, or lesson scoring.
The archived text mappings are provenance, not independent phonetic judgments.
"""
import base64,hashlib,io,json,os,re,runpy,subprocess
from pathlib import Path
import numpy as np
import librosa
import parselmouth
from pypinyin import pinyin,Style
from opencc import OpenCC
import pronunciada
model=runpy.run_path("scripts/qa-street-tone-neural.py",run_name="frozen_inference")
predict=model["predict"]
REF="a4ba20409fb560e0403c58d251d1e9de7491254c"
PATHS=["assets/panda-owner-l4-native-v221.js","assets/panda-owner-lessons5-7-native-v221.js"]
def extract(path):
    s=subprocess.check_output(["git","show",REF+":"+path],text=True)
    bodies=dict(re.findall(r'"(\d{3})"\s*:\s*\[([^\]]+)\]\.join\(""\)',s))
    routes=re.findall(r'"([\u3400-\u9fff]+)"\s*:\s*"(\d{3})"',s)
    result={}
    for text,i in routes:
        data=base64.b64decode("".join(re.findall(r'"([A-Za-z0-9+/=]+)"',bodies[i])),validate=True)
        if i not in result:result[i]=(text,data)
        elif result[i]!=(text,data):raise ValueError("conflicting label for "+i)
    return result
clips={}
for path in PATHS:
    for i,item in extract(path).items():
        assert i not in clips
        clips[i]=item
assert len(clips)>=60 and [clips[i][0] for i in ("051","052","053","054")]==list("妈麻马骂")
assert len({hashlib.sha256(b).hexdigest() for _,b in clips.values()})==len(clips),"Duplicate audio content"
def decode(data,rate):
    raw=subprocess.check_output(["ffmpeg","-v","error","-i","pipe:0","-ac","1","-ar",str(rate),"-f","f32le","pipe:1"],input=data)
    x=np.frombuffer(raw,dtype="<f4").copy()
    assert len(x)>rate*.08 and np.isfinite(x).all()
    return x
def pitch(x,rate):
    snd=parselmouth.Sound(x.astype(float),sampling_frequency=rate)
    ac=snd.to_pitch_ac(time_step=.01,pitch_floor=60,pitch_ceiling=650)
    cc=snd.to_pitch_cc(time_step=.01,pitch_floor=60,pitch_ceiling=650)
    t=ac.xs(); f=ac.selected_array["frequency"]; u=cc.xs(); g=cc.selected_array["frequency"]
    ix=np.clip(np.searchsorted(u,t),0,len(u)-1)
    left=np.maximum(0,ix-1);ix=np.where(np.abs(u[left]-t)<np.abs(u[ix]-t),left,ix)
    keep=(f>0)&(g[ix]>0)&(np.abs(t-u[ix])<=.0051)
    agree=np.zeros(len(f),bool);agree[keep]=np.abs(12*np.log2(f[keep]/g[ix][keep]))<=1
    t=t[agree]; f=f[agree]
    if len(f)<8:return {"frames":int(len(f)),"binsHz":None}
    edges=np.linspace(t[0]-.000001,t[-1]+.000001,6)
    return {"frames":int(len(f)),"binsHz":[round(float(np.median(f[(t>=a)&(t<b)])),1) if np.any((t>=a)&(t<b)) else None for a,b in zip(edges[:-1],edges[1:])]}
cc=OpenCC("t2s")
scorer=pronunciada.Scorer("zh")
rows=[];phrases=[];errors=[]
for i,(text,data) in sorted(clips.items()):
    x=decode(data,22050)
    peak=float(np.max(np.abs(x)))
    if i in ("051","052","053","054"):
        for mode,signal in [("original",x),("quiet",x*.1)]:
            rows.append(dict(id=i,text=text,expected=int(i)-50,variant=mode,duration=len(x)/22050,peak=peak,sha256=hashlib.sha256(data).hexdigest(),pitch=pitch(signal,22050),prediction=predict(signal)))
    if len(text)<2:continue
    try:
        y=librosa.resample(x,orig_sr=22050,target_sr=24000)
        result=scorer.score((y,24000),text).to_dict()
        syllables=[p for w in result["words"] for p in w["syllables"]]
        if len(syllables)!=len(text) or any(p["text"]!=c for p,c in zip(syllables,text)):raise ValueError("token mismatch")
        if any(not np.isfinite(p["start"]) or not np.isfinite(p["end"]) or p["start"]<0 or p["end"]<=p["start"] or p["end"]>len(y)/24000+.001 or (j and p["start"]<syllables[j-1]["end"]-.001) for j,p in enumerate(syllables)):raise ValueError("invalid intervals")
        readings=pinyin(text,style=Style.TONE3,neutral_tone_with_five=True)
        expected=[int(p[0][-1]) if p and p[0][-1:] in "12345" else None for p in readings]
        for j,(c,p,tone) in enumerate(zip(text,syllables,expected)):
            segment=y[round(p["start"]*24000):round(p["end"]*24000)]
            # Exclude contexts requiring human surface-tone labels.
            ambiguous=tone not in (1,2,3,4) or c in "一不" or (tone==3 and j+1<len(expected) and expected[j+1]==3) or len(pinyin(c,style=Style.TONE3,heteronym=True,neutral_tone_with_five=True)[0])>1
            pred=predict(librosa.resample(segment,orig_sr=24000,target_sr=22050)) if not ambiguous and .08<=len(segment)/24000<=1.5 else None
            phrases.append(dict(id=i,text=text,index=j,char=c,expected=tone,excluded=bool(ambiguous),start=p["start"],end=p["end"],pitch=pitch(segment,24000) if len(segment)>=2400 else None,prediction=pred))
    except Exception as e:errors.append(dict(id=i,text=text,error=str(e)[:200]))
eligible=[p for p in phrases if not p["excluded"]]
scored=[p for p in eligible if p["prediction"]]
summary=dict(scope="November owner-supplied native reference, one speaker; mapped intended labels, not independently adjudicated; forced boundaries approximate; no automatic grades or release authorization",sourceCommit=REF,uniqueClips=len(clips),isolated=rows,phraseClips=sum(len(t)>1 for t,b in clips.values()),phraseAlignmentErrors=errors,phraseSyllables=len(phrases),eligible=len(eligible),scored=len(scored),dictionaryToneAgreement=sum(p["prediction"]["tone"]==p["expected"] for p in scored),silenceRejected=predict(np.zeros(22050,dtype=np.float32)) is None)
out=Path("qa/street-tone-november-native");out.mkdir(parents=True,exist_ok=True)
(out/"summary.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2))
(out/"syllables.json").write_text(json.dumps(phrases,ensure_ascii=False,indent=2))
print("NOVEMBER_NATIVE",json.dumps(summary,ensure_ascii=False),flush=True)
