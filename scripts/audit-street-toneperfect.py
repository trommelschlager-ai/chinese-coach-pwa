"""Independent Mandarin pronunciation audit, manual opt-in, no application writes."""
import csv, hashlib, json, os, re, sys, time
from pathlib import Path
import requests

key=os.environ.get("TONEPERFECT_API_KEY","").strip()
if not key.startswith("tp_live_"):
    raise SystemExit("A live TonePerfect key is required; test keys do not score actual audio.")
limit=int(os.environ.get("STREET_AUDIT_LIMIT","4"))
if not 1<=limit<=99: raise SystemExit("Limit must be 1..99")
registry=Path("assets/panda-street-voice-v20261125.js").read_text()
clips=json.loads(re.search(r"const clips=(\[\[.*?\]\]);",registry,re.S).group(1))
meta={f"assets/panda-street-voice-v20261125/{file}":(zh,role) for zh,role,file in clips}
batches=json.loads(re.search(r"/\* street-audio-batches \*/(\{.*?\})/\* end street-audio-batches \*/",registry,re.S).group(1))
for batch in batches.values():
    for clip in batch["clips"]: meta[clip["src"].removeprefix("./")]=(clip["hanzi"],clip["role"])
for i,zh in enumerate(["我有点忙。","你晚上有什么计划？","我们聊聊吧！"],1):
    meta[f"assets/panda-street-male-voice-v1/{i:02d}.mp3"]=(zh,"male")
priority=[f"assets/panda-street-voice-v20261125/{n:02d}.mp3" for n in [15,16,17,18,13,24,25,54,55,21,22,23]]
order=list(dict.fromkeys(priority+sorted(meta)))
out=Path("qa/street-toneperfect");out.mkdir(parents=True,exist_ok=True)
reports=[]; details=[]
for path in order[:limit]:
    expected,role=meta[path]
    raw=Path(path).read_bytes()
    idem="street-audit-v1-"+hashlib.sha256(raw+b"\0"+expected.encode()).hexdigest()
    with open(path,"rb") as audio:
        try:
            resp=requests.post("https://api.toneperfect.app/v1/assess",headers={"Authorization":"Bearer "+key,"Idempotency-Key":idem},files={"audio":(Path(path).name,audio,"audio/mpeg")},data={"text":expected,"language":"zh-CN"},timeout=90)
        except requests.RequestException as e:
            reports.append(dict(path=path,expected=expected,status="transport-error",error=type(e).__name__));break
    try: result=resp.json()
    except ValueError: result={}
    if not resp.ok:
        error=result.get("error",{})
        reports.append(dict(path=path,expected=expected,status="api-error",http=resp.status_code,error=error.get("code","unknown") if isinstance(error,dict) else "unknown"))
        if resp.status_code in (401,402,403,429) or resp.status_code>=500: break
        continue
    if result.get("test") is True or resp.headers.get("X-TonePerfect-Test","").lower()=="true":
        raise SystemExit("Refusing simulated test-key results")
    row=dict(path=path,expected=expected,role=role,status="unassessable" if result.get("assessable") is False else "review-required",scores=result.get("scores"),model=result.get("model_version"),engine=result.get("engine_route"),heard=result.get("heard"),billing=result.get("billing"),raw_result=result)
    reports.append(row)
    for word in result.get("words") or []:
        for unit in word.get("phones") or []:
            details.append(dict(path=path,reference=expected,word=word.get("word"),pinyin=word.get("pinyin"),dimension=unit.get("dimension"),expected=unit.get("expected"),heard=unit.get("heard"),score=unit.get("score"),decision=unit.get("decision"),start_ms=unit.get("start_ms",word.get("start_ms")),end_ms=unit.get("end_ms",word.get("end_ms"))))
    time.sleep(.5)
    (out/"report.json").write_text(json.dumps(reports,ensure_ascii=False,indent=2))
(out/"report.json").write_text(json.dumps(reports,ensure_ascii=False,indent=2))
fields=["path","reference","word","pinyin","dimension","expected","heard","score","decision","start_ms","end_ms"]
with (out/"components.csv").open("w",encoding="utf-8-sig",newline="") as f:
    w=csv.DictWriter(f,fieldnames=fields);w.writeheader();w.writerows(details)
print("STREET_INDEPENDENT_SUMMARY "+json.dumps({"requested":limit,"returned":len(reports),"review_required":sum(r["status"]=="review-required" for r in reports),"unassessable":sum(r["status"]=="unassessable" for r in reports),"tone_components":sum(d["dimension"]=="tone" for d in details),"errors":[{k:r.get(k) for k in ["path","status","http","error"]} for r in reports if r["status"].endswith("error")]},ensure_ascii=False))
if not any(r["status"]=="review-required" for r in reports): raise SystemExit("No independently scored recordings")
