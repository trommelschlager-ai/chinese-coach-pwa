"""Independent Praat F0 and target exclusions, OMPAL v612. Ephemeral only."""
import json, math
from pathlib import Path
import parselmouth
from pypinyin import pinyin, Style
from pypinyin.constants import PHRASES_DICT
from pypinyin.contrib.tone_convert import to_tone3
from opencc import OpenCC
import unicodedata
manifest=json.loads(Path("reports/panda-ompal-prepared-v612.json").read_text())
def tone(s):
    return int(s[-1]) if s and s[-1] in "12345" else None
variable=set("一不了嗎吗們们的地得呢吧啊著着麼么子過过頭头兒儿個个嘛啦喔呀")
raw=json.loads(Path("/tmp/panda-ompal-detail.json").read_text())
counts={k:{} for k in ("correct","incorrect")}
context_counts={k:{} for k in ("correct","incorrect")}
cc=OpenCC("t2s")
def phrase_evidence(tokens, dictionary):
    evidence=[set() for _ in tokens]
    for start in range(len(tokens)):
        for end in range(start+2,len(tokens)+1):
            readings=dictionary.get("".join(tokens[start:end]))
            if not isinstance(readings,list) or len(readings)!=end-start:
                continue
            for offset, alternatives in enumerate(readings):
                if not isinstance(alternatives,list) or not alternatives:
                    evidence[start+offset].add(None)
                    continue
                for value in alternatives:
                    evidence[start+offset].add(tone(to_tone3(value,neutral_tone_with_five=True)))
    return evidence
assert phrase_evidence(list("银行"),{"银行":[["yín"],["háng"]]})==[{2},{2}]
assert phrase_evidence(list("银行走"),{"银行":[["yín"],["háng"]],"行走":[["xìng"],["zǒu"]]})[1]=={2,4}
def contextual_evidence(transcript,tokens):
    chunks=[]; current=[]
    for c in transcript:
        if "CJK UNIFIED IDEOGRAPH" in unicodedata.name(c,"") or "CJK COMPATIBILITY IDEOGRAPH" in unicodedata.name(c,""):
            current.append(c)
        elif current:
            chunks.append("".join(current));current=[]
    if current: chunks.append("".join(current))
    converted=[list(cc.convert(c)) for c in chunks]
    if [c for chunk in converted for c in chunk]!=tokens: return [set() for _ in tokens]
    return [v for chunk in converted for v in phrase_evidence(chunk,PHRASES_DICT)]
tracks=[]
context_targets=[]
for row in manifest["rows"]:
    if row["status"]!="prepared":
        for label in row["labels"]:
            b=counts[label["verdict"]]; key="input:"+row.get("reason","unknown"); b[key]=b.get(key,0)+1
            q=context_counts[label['verdict']];q['input-unavailable']=q.get('input-unavailable',0)+1
        continue
    tokens=row["tokens"]
    original=["".join(w["text"]) for w in raw[row["id"]]["words"]]
    lexical=[tone(x[0]) for x in pinyin("".join(tokens),style=Style.TONE3,neutral_tone_with_five=True,heteronym=False)]
    reasons=[]
    evidence=contextual_evidence(row['transcript'],tokens)
    expanded=list(row['targets'])
    for i,c in enumerate(tokens):
        t=lexical[i]
        all_tones={tone(x) for x in pinyin(c,style=Style.TONE3,neutral_tone_with_five=True,heteronym=True)[0]}
        reason=("variable-or-neutral" if c in variable or original[i] in variable else
                "lexical-neutral-or-missing" if t not in (1,2,3,4) else
                "polyphonic-tone" if all_tones!={t} else
                "third-tone-sandhi" if t==3 and ((i>0 and lexical[i-1]==3) or (i+1<len(lexical) and lexical[i+1]==3)) else "eligible")
        assert row["targets"][i]==(t if reason=="eligible" else None)
        reasons.append(reason)
        # Restore polyphonic tones 1, 2 or 4 only with unanimous exact phrase
        # dictionary evidence agreeing with sentence pinyin. No neutral/sandhi recovery.
        if reason=='polyphonic-tone' and t in (1,2,4) and evidence[i]=={t}:
            expanded[i]=t
    for label in row["labels"]:
        b=counts[label["verdict"]]; key=reasons[label["wordIndex"]]; b[key]=b.get(key,0)+1
        i=label['wordIndex']; q=context_counts[label['verdict']]; name='baseline-eligible' if row['targets'][i] is not None else 'context-recovered' if expanded[i] is not None else 'still-excluded:'+reasons[i]; q[name]=q.get(name,0)+1
    context_targets.append({'id':row['id'],'targets':expanded})
    sound=parselmouth.Sound(row["wav"])
    # Normalize with the same gain as Panda, preserving all time coordinates.
    peak=float(abs(sound.values).max())
    if .001<=peak<.12: sound.scale_peak(peak*min(16,.12/peak))
    ac=sound.to_pitch_ac(time_step=.005,pitch_floor=65,pitch_ceiling=600)
    points=[{"t":float(x),"hz":float(y)} for x,y in zip(ac.xs(),ac.selected_array["frequency"]) if math.isfinite(y) and y>0]
    tracks.append({"id":row["id"],"points":points})
assert sum(counts["correct"].values())==sum(l["verdict"]=="correct" for r in manifest["rows"] for l in r["labels"])
assert sum(counts["incorrect"].values())==sum(l["verdict"]=="incorrect" for r in manifest["rows"] for l in r["labels"])
Path("reports/panda-ompal-praat-tracks-v612.json").write_text(json.dumps({"tracks":tracks,"targetReasons":counts,"contextTargets":context_targets,"contextCounts":context_counts}))
print("OMPAL_TARGET_REASONS "+json.dumps(counts))
print("OMPAL_CONTEXT_TARGETS "+json.dumps(context_counts))
