"""MFA word-boundary comparison on the frozen November archive.
No release grading. Known clip joins are artificial controls, not phonetic truth.
Temporary WAVs stay on runner; only numerical diagnostics are exported.
"""
import base64, json, os, re, runpy, subprocess, sys
from pathlib import Path
import numpy as np
import librosa
from scipy.io.wavfile import write
from praatio import textgrid
from pypinyin import pinyin,Style
REF="a4ba20409fb560e0403c58d251d1e9de7491254c"
WORK=Path(os.environ["NATIVE_MFA_WORK"])
RATE=24000
def load_archive():
    clips={}
    for path in ("assets/panda-owner-l4-native-v221.js","assets/panda-owner-lessons5-7-native-v221.js"):
        s=subprocess.check_output(["git","show",REF+":"+path],text=True)
        bodies=dict(re.findall(r'"(\d{3})"\s*:\s*\[([^\]]+)\]\.join\(""\)',s))
        for text,i in re.findall(r'"([\u3400-\u9fff]+)"\s*:\s*"(\d{3})"',s):
            data=base64.b64decode("".join(re.findall(r'"([A-Za-z0-9+/=]+)"',bodies[i])),validate=True)
            assert i not in clips
            raw=subprocess.check_output(["ffmpeg","-v","error","-i","pipe:0","-ac","1","-ar",str(RATE),"-f","f32le","pipe:1"],input=data)
            x=np.frombuffer(raw,dtype="<f4").copy()
            assert np.isfinite(x).all() and len(x)>RATE*.08
            clips[i]=(text,x)
    assert len(clips)==64
    return clips
def prepare():
    clips=load_archive()
    corpus=WORK/"corpus"/"native"
    corpus.mkdir(parents=True,exist_ok=False)
    vocab={l.split(maxsplit=1)[0] for l in (WORK/"mandarin_china_mfa.dict").read_text(encoding="utf-8-sig").splitlines() if l.strip()}
    manifest={}
    def stage(id,text,x,truth=None):
        tokens=list(text)
        missing=sorted(set(tokens)-vocab)
        manifest[id]=dict(text=text,tokens=tokens,truth=truth,missing=missing)
        if missing:return
        write(corpus/(id+".wav"),RATE,np.clip(x*32767,-32768,32767).astype(np.int16))
        (corpus/(id+".lab")).write_text(" ".join(tokens)+"\n",encoding="utf-8")
    for i,(text,x) in sorted(clips.items()):
        if len(text)>1:stage("native-"+i,text,x)
    lookup={text:x for text,x in clips.values() if len(text)==1}
    fixtures=[("妈麻马骂",.08),("骂马麻妈",.08),("妈麻马骂",.20),("家年有是",.08),("风晴冷热",.08),("月阴很几",.08)]
    for j,(text,gap) in enumerate(fixtures):
        truth=[];parts=[];cursor=0
        for c in text:
            x,_=librosa.effects.trim(lookup[c],top_db=35,frame_length=480,hop_length=120)
            truth.append([cursor/RATE,(cursor+len(x))/RATE])
            parts.append(x);cursor+=len(x)
            pause=np.zeros(round(gap*RATE),np.float32)
            parts.append(pause);cursor+=len(pause)
        stage("fixture-"+str(j),text,np.concatenate(parts),truth)
    (WORK/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False))
    print("MFA_PREPARED",len(manifest),sum(not r["missing"] for r in manifest.values()),flush=True)
def score():
    predict=runpy.run_path("scripts/qa-street-tone-neural.py",run_name="frozen_inference")["predict"]
    manifest=json.loads((WORK/"manifest.json").read_text())
    rows=[];fail=[]
    for id,r in manifest.items():
        path=WORK/"grids"/"native"/(id+".TextGrid")
        if r["missing"] or not path.is_file():
            fail.append(dict(id=id,missing=r["missing"],reason="no alignment"));continue
        grid=textgrid.openTextgrid(str(path),includeEmptyIntervals=False)
        segments=[p for p in grid.getTier("words").entries if p.label not in ("","sil","sp")]
        if [p.label for p in segments]!=r["tokens"]:
            fail.append(dict(id=id,reason="token mismatch"));continue
        x,_=librosa.load(WORK/"corpus"/"native"/(id+".wav"),sr=RATE)
        expected=[int(p[0][-1]) if p and p[0][-1:] in "12345" else None for p in pinyin(r["text"],style=Style.TONE3,neutral_tone_with_five=True)]
        for j,(c,p,tone) in enumerate(zip(r["tokens"],segments,expected)):
            if not (0<=p.start<p.end<=len(x)/RATE+.001):
                fail.append(dict(id=id,index=j,reason="invalid interval"));continue
            segment=x[round(p.start*RATE):round(p.end*RATE)]
            ambiguous=tone not in (1,2,3,4) or c in "一不" or (tone==3 and j+1<len(expected) and expected[j+1]==3) or len(pinyin(c,style=Style.TONE3,heteronym=True,neutral_tone_with_five=True)[0])>1
            if r["truth"]:ambiguous=False
            candidate=predict(librosa.resample(segment,orig_sr=RATE,target_sr=22050)) if not ambiguous and .08<=len(segment)/RATE<=1.5 else None
            row=dict(id=id,index=j,char=c,start=p.start,end=p.end,expected=tone,excluded=ambiguous,predicted=candidate["tone"] if candidate else None)
            if r["truth"]:
                lo,hi=r["truth"][j];overlap=max(0,min(hi,p.end)-max(lo,p.start))
                row.update(coverage=overlap/(hi-lo),extraneous=1-overlap/(p.end-p.start),
                           startErrorMs=1000*(p.start-lo),endErrorMs=1000*(p.end-hi))
            rows.append(row)
    fixtures=[r for r in rows if r["id"].startswith("fixture-")]
    phrases=[r for r in rows if r["id"].startswith("native-")]
    measured=[r for r in phrases if r["predicted"] is not None]
    summary=dict(scope="MFA forced alignment on same November archive; clip joins synthetic, dictionary labels not manual tone judgments; no grading",
        expectedFixtureSegments=24,fixtureSegments=len(fixtures),
        medianFixtureCoverage=float(np.median([r["coverage"] for r in fixtures])) if fixtures else None,
        medianFixtureExtraneous=float(np.median([r["extraneous"] for r in fixtures])) if fixtures else None,
        fixtureToneMatches=sum(r["predicted"]==r["expected"] for r in fixtures),
        expectedNaturalPhrases=46,naturalPhrases=len({r["id"] for r in phrases}),naturalSegments=len(phrases),
        naturalEligible=sum(not r["excluded"] for r in phrases),naturalScored=len(measured),
        naturalDictionaryAgreement=sum(r["predicted"]==r["expected"] for r in measured),failures=fail)
    out=Path("qa/street-tone-native-mfa");out.mkdir(parents=True,exist_ok=True)
    (out/"summary.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2))
    (out/"segments.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2))
    print("NATIVE_MFA",json.dumps(summary,ensure_ascii=False),flush=True)
if sys.argv[1]=="prepare":prepare()
elif sys.argv[1]=="score":score()
else:raise ValueError("prepare or score")
