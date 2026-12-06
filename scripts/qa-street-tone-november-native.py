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
rows=[];phrases=[];errors=[];preprocessing=[];wordControls=[]
# Explicit lexical readings for archived single-character prompts. These
# are intended labels, not adjudicated acoustic truth. In particular 号
# is the date word in lesson 5, and 几 the question word in lesson 4.
SINGLE_TONES={"几":3,"日":4,"年":2,"月":4,"号":4,"家":1,"有":3,"是":4,
              "妈":1,"麻":2,"马":3,"骂":4,"冷":3,"热":4,"晴":2,"阴":1,"风":1,"很":3}
assert {t for t,b in clips.values() if len(t)==1}==set(SINGLE_TONES), "Check the actual archived single-character inventory"
def noise_at_snr(x,snr,seed):
    rng=np.random.default_rng(seed)
    n=rng.standard_normal(len(x)).astype(np.float32)
    rms=float(np.sqrt(np.mean(x.astype(np.float64)**2)))
    return x+n*(rms/(float(np.sqrt(np.mean(n.astype(np.float64)**2)))+1e-12)*10**(-snr/20))
# Fixed diagnostic transforms, not trained thresholds. No time stretching,
# synthesis, pitch shifts or alteration of archived recordings.
def variants(x):
    core,_=librosa.effects.trim(x,top_db=30,frame_length=512,hop_length=128)
    def pad_to(signal,duration):
        extra=max(0,round(duration*22050)-len(signal))
        return np.pad(signal,(extra//2,extra-extra//2))
    return {"unchanged":x,"trimmed":core,
            "trimmed_center_1s":pad_to(core,1.0),
            "trimmed_center_1_5s":pad_to(core,1.5),
            "untrimmed_center_1s":pad_to(x,1.0),
            "untrimmed_center_1_5s":pad_to(x,1.5)}
def audit_preprocessing(x,expected,kind,id,index=None):
    if not len(x):return
    for name,y in variants(x).items():
        p=predict(y) if len(y)>=round(.08*22050) else None
        preprocessing.append(dict(kind=kind,id=id,index=index,expected=expected,variant=name,
                                  duration=len(y)/22050,predicted=p["tone"] if p else None,
                                  confidence=p["confidence"] if p else None))
for i,(text,data) in sorted(clips.items()):
    x=decode(data,22050)
    peak=float(np.max(np.abs(x)))
    if i in ("051","052","053","054"):
        audit_preprocessing(x,int(i)-50,"isolated",i)
        for mode,signal in [("original",x),("quiet",x*.1)]:
            rows.append(dict(id=i,text=text,expected=int(i)-50,variant=mode,duration=len(x)/22050,peak=peak,sha256=hashlib.sha256(data).hexdigest(),pitch=pitch(signal,22050),prediction=predict(signal)))
    if len(text)==1:
        expected=SINGLE_TONES[text]
        original_pitch=pitch(x,22050)
        # Reproducible additive-noise controls use original PCM; they are
        # not independent utterances or newly recorded speakers.
        for mode,signal in [("original",x),("quiet",x*.1),
                            ("noise20dB",noise_at_snr(x,20,int(i))),
                            ("noise10dB",noise_at_snr(x,10,int(i))),
                            ("quietNoise20dB",noise_at_snr(x*.1,20,int(i)))]:
            p=predict(signal)
            wordControls.append(dict(id=i,text=text,expected=expected,variant=mode,
                    duration=len(signal)/22050,originalPitch=original_pitch,
                    sha256=hashlib.sha256(data).hexdigest(),
                    prediction=p))
        continue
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
            pred=None
            if not ambiguous and .08<=len(segment)/24000<=1.5:
                input_audio=librosa.resample(segment,orig_sr=24000,target_sr=22050)
                pred=predict(input_audio)
                audit_preprocessing(input_audio,tone,"phrase",i,j)
            phrases.append(dict(id=i,text=text,index=j,char=c,expected=tone,excluded=bool(ambiguous),start=p["start"],end=p["end"],pitch=pitch(segment,24000) if len(segment)>=2400 else None,prediction=pred))
    except Exception as e:errors.append(dict(id=i,text=text,error=str(e)[:200]))
# Artificial concatenations of original recordings used ONLY as known
# boundary fixtures. They are not natural sentences or additional speakers.
# The boundaries are known at clip joins, not manually labeled phone edges.
# Compare model input extracted from proposed intervals with exact source audio.
fixtures=[("妈麻马骂",.08),("骂马麻妈",.08),("妈麻马骂",.20),
          ("家年有是",.08),("风晴冷热",.08),("月阴很几",.08)]
bytext={text:(i,data) for i,(text,data) in clips.items() if len(text)==1}
boundary_controls=[];fixture_errors=[];recovery_controls=[]
# Candidate recovery: detect independent active islands from PCM only.
# Does not see true joins, expected tones, or labels. No estimate when
# quiet-separated regions do not match the known token count.
def energy_islands(x,rate,expected_count):
    frame=round(rate*.010)
    n=len(x)//frame
    if n<2:return None
    rms=np.sqrt(np.mean(x[:n*frame].reshape(n,frame).astype(np.float64)**2,axis=1))
    peak=float(np.max(rms))
    if peak<.0005:return None
    threshold=max(peak*.035,.00015)
    active=np.flatnonzero(rms>=threshold)
    if not len(active):return None
    # Merge short internal gaps (closures and creaky phonation), not
    # longer silent gaps between deliberate isolated repetitions.
    groups=np.split(active,np.flatnonzero(np.diff(active)>5)+1)
    groups=[g for g in groups if len(g)>=4]
    if len(groups)!=expected_count:return None
    spans=[]
    for j,g in enumerate(groups):
        lo=max(0,(int(g[0])-2)*frame/rate)
        hi=min(len(x)/rate,(int(g[-1])+3)*frame/rate)
        if j:lo=max(lo,spans[-1][1])
        if hi-lo<.08:return None
        spans.append((lo,hi))
    return spans
for sequence,gap in fixtures:
    parts=[]; truth=[]; cursor=0
    for char in sequence:
        i,data=bytext[char]
        x=decode(data,24000)
        # Trim only low-energy outer padding; leave phonation unchanged.
        x,_=librosa.effects.trim(x,top_db=35,frame_length=480,hop_length=120)
        if not len(x):raise ValueError("empty fixture")
        truth.append(dict(char=char,id=i,start=cursor/24000,end=(cursor+len(x))/24000))
        parts.append(x);cursor+=len(x)
        silence=np.zeros(round(gap*24000),dtype=np.float32)
        parts.append(silence);cursor+=len(silence)
    audio=np.concatenate(parts)
    # Independent silence-separated mode. Known clip intervals are used
    # only to evaluate the result; they never reach the segmenter.
    recovered=energy_islands(audio,24000,len(sequence))
    for j,t in enumerate(truth):
        row=dict(sequence=sequence,gap=gap,**t,expected=SINGLE_TONES[t["char"]],
                 recoveredStart=None,recoveredEnd=None,clipCoverage=None,
                 extraneousFraction=None,predicted=None)
        if recovered:
            a,b=recovered[j]
            lo,hi=t["start"],t["end"]
            overlap=max(0,min(hi,b)-max(lo,a))
            seg=audio[round(a*24000):round(b*24000)]
            p=predict(librosa.resample(seg,orig_sr=24000,target_sr=22050))
            row.update(recoveredStart=a,recoveredEnd=b,clipCoverage=overlap/(hi-lo),
                       extraneousFraction=1-overlap/(b-a),predicted=p["tone"] if p else None)
        recovery_controls.append(row)
    try:
        d=scorer.score((audio,24000),sequence).to_dict()
        syllables=[p for w in d["words"] for p in w["syllables"]]
        if len(syllables)!=len(truth) or any(p["text"]!=t["char"] for p,t in zip(syllables,truth)):
            raise ValueError("token mismatch")
        if any(not np.isfinite(p["start"]) or not np.isfinite(p["end"]) or p["start"]<0 or p["end"]<=p["start"] or p["end"]>len(audio)/24000+.001 for p in syllables):
            raise ValueError("invalid intervals")
        for t,p in zip(truth,syllables):
            lo,hi=t["start"],t["end"];a,b=p["start"],p["end"]
            overlap=max(0,min(hi,b)-max(lo,a))
            reference=audio[round(lo*24000):round(hi*24000)]
            proposed=audio[round(a*24000):round(b*24000)]
            def infer(x):
                return predict(librosa.resample(x,orig_sr=24000,target_sr=22050)) if len(x)>=1920 else None
            gold=infer(reference);candidate=infer(proposed)
            boundary_controls.append(dict(sequence=sequence,gap=gap,**t,expected=SINGLE_TONES[t["char"]],
                proposedStart=a,proposedEnd=b,clipCoverage=overlap/(hi-lo),
                extraneousFraction=1-overlap/(b-a),
                startErrorMs=1000*(a-lo),endErrorMs=1000*(b-hi),
                exactClipPrediction=gold["tone"] if gold else None,
                proposedClipPrediction=candidate["tone"] if candidate else None))
    except Exception as e:
        fixture_errors.append(dict(sequence=sequence,gap=gap,error=str(e)[:200]))
boundary_report=dict(scope="Artificial concatenations of original native words; known clip joins only, not manual syllable boundaries or natural speech",
    fixtures=len(fixtures),expectedSegments=sum(len(s) for s,g in fixtures),measured=len(boundary_controls),errors=fixture_errors,
    medianClipCoverage=float(np.median([r["clipCoverage"] for r in boundary_controls])) if boundary_controls else None,
    medianExtraneousFraction=float(np.median([r["extraneousFraction"] for r in boundary_controls])) if boundary_controls else None,
    exactClipMatches=sum(r["exactClipPrediction"]==r["expected"] for r in boundary_controls),
    proposedClipMatches=sum(r["proposedClipPrediction"]==r["expected"] for r in boundary_controls),
    changedPredictions=sum(r["exactClipPrediction"]!=r["proposedClipPrediction"] for r in boundary_controls))
recovered=[r for r in recovery_controls if r["recoveredStart"] is not None]
recovery_report=dict(scope="Diagnostic for intentionally pause-separated individual words only; not a natural speech segmenter",
    expectedSegments=len(recovery_controls),recovered=len(recovered),
    medianClipCoverage=float(np.median([r["clipCoverage"] for r in recovered])) if recovered else None,
    medianExtraneousFraction=float(np.median([r["extraneousFraction"] for r in recovered])) if recovered else None,
    matches=sum(r["predicted"]==r["expected"] for r in recovered),
    abstained=len(recovery_controls)-len(recovered))
assert energy_islands(np.zeros(24000,dtype=np.float32),24000,1) is None
print("NATIVE_BOUNDARY_RECOVERY",json.dumps(recovery_report),flush=True)
print("NATIVE_BOUNDARY_CONTROL",json.dumps(boundary_report),flush=True)
eligible=[p for p in phrases if not p["excluded"]]
scored=[p for p in eligible if p["prediction"]]
summary=dict(scope="November owner-supplied native reference, one speaker; mapped intended labels, not independently adjudicated; forced boundaries approximate; no automatic grades or release authorization",sourceCommit=REF,uniqueClips=len(clips),isolated=rows,phraseClips=sum(len(t)>1 for t,b in clips.values()),phraseAlignmentErrors=errors,phraseSyllables=len(phrases),eligible=len(eligible),scored=len(scored),dictionaryToneAgreement=sum(p["prediction"]["tone"]==p["expected"] for p in scored),silenceRejected=predict(np.zeros(22050,dtype=np.float32)) is None)
diagnostics={}
for kind in ("isolated","phrase"):
    diagnostics[kind]={}
    for variant in ("unchanged","trimmed","trimmed_center_1s","trimmed_center_1_5s","untrimmed_center_1s","untrimmed_center_1_5s"):
        group=[r for r in preprocessing if r["kind"]==kind and r["variant"]==variant]
        scored_count=sum(r["predicted"] is not None for r in group)
        correct_count=sum(r["predicted"]==r["expected"] for r in group)
        diagnostics[kind][variant]=dict(n=len(group),scored=scored_count,agreement=correct_count,
                                        predictionHistogram={str(t):sum(r["predicted"]==t for r in group) for t in (1,2,3,4)})
summary["preprocessingDiagnostic"]=diagnostics
summary["boundaryControl"]=boundary_report
summary["pauseSeparatedRecovery"]=recovery_report
def word_metrics(group,threshold):
    decided=[r for r in group if r["prediction"] and r["prediction"]["confidence"]>=threshold]
    correct=sum(r["prediction"]["tone"]==r["expected"] for r in decided)
    return dict(n=len(group),decided=len(decided),correct=correct,wrong=len(decided)-correct,
                abstained=len(group)-len(decided),coverage=len(decided)/len(group),
                accuracyAmongDecided=correct/len(decided) if decided else None)
summary["singleCharacterControls"]={
    variant:{str(t):word_metrics([r for r in wordControls if r["variant"]==variant],t)
             for t in (0,.9,.95)}
    for variant in ("original","quiet","noise20dB","noise10dB","quietNoise20dB")}
summary["singleCharacterControls"]["originalByTone"]={
    str(t):word_metrics([r for r in wordControls if r["variant"]=="original" and r["expected"]==t],0)
    for t in (1,2,3,4)}
summary["singleCharacterControlLimitation"]="18 distinct archived prompts of one speaker; perturbations share source audio; intended labels, no independent adjudication or word recognition; no release authorization."
print("NATIVE_WORD_CONTROLS",json.dumps(summary["singleCharacterControls"]),flush=True)
summary["preprocessingLimitation"]="Retrospective fixed-input transform comparison only. Phrase dictionary tones and forced boundaries are not independent phonetic labels. Do not select or deploy an input transform on these results alone."
out=Path("qa/street-tone-november-native");out.mkdir(parents=True,exist_ok=True)
(out/"preprocessing.json").write_text(json.dumps(preprocessing,ensure_ascii=False,indent=2))
(out/"word-controls.json").write_text(json.dumps(wordControls,ensure_ascii=False,indent=2))
(out/"boundary-controls.json").write_text(json.dumps(boundary_controls,ensure_ascii=False,indent=2))
(out/"recovery-controls.json").write_text(json.dumps(recovery_controls,ensure_ascii=False,indent=2))
print("NATIVE_PREPROCESSING",json.dumps(diagnostics),flush=True)
(out/"summary.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2))
(out/"syllables.json").write_text(json.dumps(phrases,ensure_ascii=False,indent=2))
print("NOVEMBER_NATIVE",json.dumps(summary,ensure_ascii=False),flush=True)
