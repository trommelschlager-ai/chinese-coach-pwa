"""Text-only development audit: phrase segmentation for provisional tone targets.
No audio, predictions or expert verdicts used to choose targets. Aggregate only."""
import json, unicodedata
from pathlib import Path
from pypinyin import pinyin, Style
from pypinyin.constants import PHRASES_DICT
from pypinyin.contrib.tone_convert import to_tone3
from opencc import OpenCC
cc=OpenCC("t2s")
variable=set("一不了嗎吗們们的地得呢吧啊著着麼么子過过頭头兒儿個个嘛啦喔呀")
def han(c):
    return len(c)==1 and ("CJK UNIFIED IDEOGRAPH" in unicodedata.name(c,"") or "CJK COMPATIBILITY IDEOGRAPH" in unicodedata.name(c,""))
def tone(s): return int(s[-1]) if s and s[-1] in "12345" else None
def readings(dictionary,word):
    r=dictionary.get(word)
    if not isinstance(r,list) or len(r)!=len(word): return None
    return [set(tone(to_tone3(v,neutral_tone_with_five=True)) for v in x) if isinstance(x,list) and x else {None} for x in r]
def evidence(tokens,dictionary):
    n=len(tokens); edges=[[] for _ in tokens]
    all_matches=[set() for _ in tokens]
    for i in range(n):
        edges[i].append((i+1,0,[{None}]))
        for j in range(i+2,n+1):
            r=readings(dictionary,"".join(tokens[i:j]))
            if r is None: continue
            edges[i].append((j,j-i,r))
            for k,v in enumerate(r): all_matches[i+k].update(v)
    # Maximum number of characters covered by exact multi-character phrases.
    # Retain every tied optimal path, including singleton/no-evidence positions.
    best=[0]*(n+1)
    for i in range(n-1,-1,-1):
        best[i]=max(w+best[j] for j,w,_ in edges[i])
    reachable={0}; optimal=[set() for _ in tokens]
    for i in range(n):
        if i not in reachable: continue
        for j,w,r in edges[i]:
            if w+best[j]!=best[i]: continue
            reachable.add(j)
            for k,v in enumerate(r): optimal[i+k].update(v)
    return all_matches,optimal
d={"银行":[["yín"],["háng"]],"行长":[["xíng"],["cháng"]],"长大":[["zhǎng"],["dà"]]}
a,b=evidence(list("银行长大"),d)
assert a[1]=={2} and b[1]=={2} and a[2]=={2,3} and b[2]=={3}
a,b=evidence(list("银行长"),{"银行":[["yín"],["háng"]],"行长":[["xìng"],["cháng"]]})
assert b[1]=={2,4} and None in b[0] and None in b[2]
assert evidence(list("甲"),{})==([set()],[{None}])
assert evidence(list("银行"),{"银行":[["yín"],["háng","hàng"]]})[1][1]=={2,4}
def chunk_evidence(text,tokens):
    chunks=[]; cur=[]
    for c in text:
        if han(c): cur.append(c)
        elif cur: chunks.append("".join(cur));cur=[]
    if cur: chunks.append("".join(cur))
    chunks=[list(cc.convert(s)) for s in chunks]
    if [c for ch in chunks for c in ch]!=tokens: return [set() for _ in tokens],[{None} for _ in tokens]
    a=[];b=[]
    for ch in chunks:
        x,y=evidence(ch,PHRASES_DICT);a+=x;b+=y
    return a,b
meta=json.loads(Path("reports/panda-ompal-metadata-v612.json").read_text())
raw=json.loads(Path("/tmp/panda-ompal-detail.json").read_text())
counts={truth:{} for truth in ("correct","incorrect")}
def add(truth,key):
    b=counts[truth];b[key]=b.get(key,0)+1
for row in meta["pilot"]:
    assert row["split"]=="train"
    original=["".join(w["text"]) for w in raw[row["id"]]["words"]]
    if any(not han(c) for c in original) or "".join(original)!="".join(c for c in row["transcript"] if han(c)):
        for l in row["labels"]:add(l["verdict"],"input-unavailable")
        continue
    tokens=list(cc.convert("".join(original)))
    if len(tokens)!=len(original) or any(not han(c) for c in tokens):
        for l in row["labels"]:add(l["verdict"],"conversion-unavailable")
        continue
    lexical=[tone(x[0]) for x in pinyin("".join(tokens),style=Style.TONE3,neutral_tone_with_five=True,heteronym=False)]
    if len(lexical)!=len(tokens):
        for l in row["labels"]:add(l["verdict"],"pinyin-unavailable")
        continue
    a,b=chunk_evidence(row["transcript"],tokens)
    stages=[]
    for i,c in enumerate(tokens):
        t=lexical[i]
        all_tones={tone(x) for x in pinyin(c,style=Style.TONE3,neutral_tone_with_five=True,heteronym=True)[0]}
        if c in variable or original[i] in variable or t not in (1,2,3,4): key="variable-neutral-or-missing"
        elif all_tones=={t}:
            key="third-tone-sandhi" if t==3 and ((i>0 and lexical[i-1]==3) or (i+1<len(lexical) and lexical[i+1]==3)) else "baseline-eligible"
        elif t not in (1,2,4): key="polyphonic-third-excluded"
        elif a[i]=={t}: key="existing-context"
        elif b[i]=={t}: key="new-segment-context"
        else:key="polyphonic-unresolved"
        stages.append(key)
    # Verdicts are only used here to count labels, never to derive stages.
    for l in row["labels"]:add(l["verdict"],stages[l["wordIndex"]])
assert sum(counts["correct"].values())==2319
assert sum(counts["incorrect"].values())==113
report={"counts":counts,"canGrade":False,"note":"Development text-only. All optimal maximum-coverage paths must agree with sentence pinyin. Dictionary evidence is not independent human verification; no acoustic improvement established. Third-tone sandhi and variable/neutral exclusions retained."}
print("SEGMENT_CONTEXT_SUMMARY "+json.dumps(report))
Path("reports/panda-ompal-segment-context-v612.json").write_text(json.dumps(report,indent=2))
