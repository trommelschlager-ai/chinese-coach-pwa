"""Pinned OMPAL pilot, ephemeral research runner only. CC BY 4.0.
Hsieh et al., Interspeech 2025, DOI 10.21437/Interspeech.2025-983.
No recording or per-person result is uploaded as an artifact."""
import concurrent.futures as cf
import json, re, subprocess, unicodedata, urllib.request
from pathlib import Path
from opencc import OpenCC
from pypinyin import pinyin, Style

report=json.loads(Path("reports/panda-ompal-metadata-v612.json").read_text())
raw=json.loads(Path("/tmp/panda-ompal-detail.json").read_text())
root=Path("reports/panda-ompal-corpus-v612")
root.mkdir(exist_ok=True)
cc=OpenCC("t2s")
base="https://raw.githubusercontent.com/phantomhsieh/OMPAL-corpus/98df343ab6e0b1523c45720f8bcec512e689e35b/wav/"
def is_han(c):
    return len(c)==1 and ("CJK UNIFIED IDEOGRAPH" in unicodedata.name(c,"") or "CJK COMPATIBILITY IDEOGRAPH" in unicodedata.name(c,""))
def tone(s):
    return int(s[-1]) if s and s[-1] in "12345" else None
# Fixed before audio inference. These are provisional lexical targets,
# not independently reviewed surface tones. No use of expert verdicts to
# choose a target. Exclude common variable/neutral particles and sandhi.
variable=set("一不了嗎吗們们的地得呢吧啊著着麼么子過过頭头兒儿個个嘛啦喔呀")
def prepare(item):
    uid=item["id"]; speaker=item["speaker"]
    result={**item,"status":"unavailable"}
    if not re.fullmatch(r"\d{8}",uid) or not re.fullmatch(r"\d{5}",speaker):
        raise ValueError("invalid upstream id")
    original=[ "".join(w["text"]) for w in raw[uid]["words"] ]
    if any(not is_han(c) for c in original) or "".join(original)!="".join(c for c in item["transcript"] if is_han(c)):
        return {**result,"reason":"transcript-word-mismatch"}
    tokens=list(cc.convert("".join(original)))
    if len(tokens)!=len(original) or any(not is_han(c) for c in tokens):
        return {**result,"reason":"conversion-changed-token-count"}
    readings=pinyin("".join(tokens),style=Style.TONE3,neutral_tone_with_five=True,heteronym=False)
    lexical=[tone(x[0]) for x in readings]
    if len(lexical)!=len(tokens): return {**result,"reason":"pinyin-count"}
    targets=[]
    for i,c in enumerate(tokens):
        all_tones={tone(x) for x in pinyin(c,style=Style.TONE3,neutral_tone_with_five=True,heteronym=True)[0]}
        t=lexical[i]
        if c in variable or original[i] in variable or t not in (1,2,3,4) or all_tones!={t}:
            targets.append(None)
        elif t==3 and ((i>0 and lexical[i-1]==3) or (i+1<len(lexical) and lexical[i+1]==3)):
            targets.append(None)
        else: targets.append(t)
    # Avoid treating transport or format failures as learner errors.
    dest=root/("SPEAKER"+speaker)
    dest.mkdir(exist_ok=True)
    temp=dest/(uid+".download")
    wav=dest/(uid+".wav")
    try:
        with urllib.request.urlopen(base+"SPEAKER"+speaker+"/"+uid+".wav",timeout=45) as response:
            data=response.read(20*1024*1024+1)
        if len(data)>20*1024*1024 or data[:4] not in (b"RIFF",b"RF64"):
            raise ValueError("not a bounded WAV file")
        temp.write_bytes(data)
        subprocess.run(["ffmpeg","-y","-v","error","-i",str(temp),"-ac","1","-ar","16000","-c:a","pcm_s16le",str(wav)],check=True,timeout=45)
        duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(wav)],text=True).strip())
        if not .15<=duration<=30: raise ValueError("unsupported duration")
        (dest/(uid+".lab")).write_text(" ".join(tokens)+"\n",encoding="utf8")
        return {**result,"status":"prepared","tokens":tokens,"targets":targets,"duration":duration,"wav":str(wav)}
    except Exception as exc:
        wav.unlink(missing_ok=True)
        return {**result,"reason":"audio-download-or-decode","detail":type(exc).__name__}
    finally: temp.unlink(missing_ok=True)
with cf.ThreadPoolExecutor(max_workers=4) as pool:
    rows=list(pool.map(prepare,report["pilot"]))
summary={"selected":len(rows),"prepared":sum(r["status"]=="prepared" for r in rows),"unavailable":sum(r["status"]!="prepared" for r in rows)}
print("OMPAL_PREPARED "+json.dumps(summary))
Path("reports/panda-ompal-prepared-v612.json").write_text(json.dumps({"summary":summary,"rows":rows},ensure_ascii=False),encoding="utf8")
assert summary["prepared"]>0,"No published audio prepared"
