"""Run owner-only live pilot benchmark on public course audio.
Set PANDA_ASR_ENDPOINT and PANDA_ASR_PILOT_TOKEN in the environment, never the URL.
Requires ffmpeg. Max 24 requests per execution; no student audio.
"""
import json, os, subprocess, time, urllib.request, urllib.error, unicodedata, statistics
from pathlib import Path
from urllib.parse import urlsplit
root=Path(__file__).resolve().parents[3]
url=os.environ["PANDA_ASR_ENDPOINT"]
token=os.environ["PANDA_ASR_PILOT_TOKEN"]
u=urlsplit(url)
assert u.scheme=="https" and u.hostname and not u.username and not u.password and not u.query and not u.fragment and u.path=="/recognize"
assert len(token)>=32
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
opener=urllib.request.build_opener(NoRedirect())
def norm(s): return "".join(c for c in s if not c.isspace() and not unicodedata.category(c).startswith("P"))
def distance(a,b):
    row=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        new=[i]
        for j,y in enumerate(b,1):new.append(min(new[-1]+1,row[j]+1,row[j-1]+(x!=y)))
        row=new
    return row[-1]
def call(data,secret):
    req=urllib.request.Request(url,data=data,headers={"Content-Type":"application/octet-stream","Authorization":"Bearer "+secret})
    start=time.perf_counter()
    with opener.open(req,timeout=15) as response:
        result=json.load(response)
    assert result["toneVerified"] is False and result["contentVerified"] is False
    return result["text"],round((time.perf_counter()-start)*1000)
try:
    call(bytes(6400),"unauthorized")
    raise AssertionError("Unauthorized request accepted")
except urllib.error.HTTPError as exc:
    assert exc.code==401,exc.code
fixtures=json.loads((root/"experiments/asr-corpus/course-audio-fixtures.json").read_text())
priority=["我早上刷牙","我洗脸","三口人","我家有三口人","我是老师","我早上吃早饭","你好","不是"]
selected=[]
for phrase in priority:
    selected.extend(f for f in fixtures if f["zh"]==phrase and f not in selected)
for i in range(16):
    f=fixtures[round(i*(len(fixtures)-1)/15)]
    if f not in selected:selected.append(f)
rows=[]
for f in selected[:22]:
    pcm=subprocess.check_output(["ffmpeg","-v","error","-i",str(root/f["path"]),"-ac","1","-ar","16000","-f","s16le","-t","12","-"])
    if len(pcm)<6400:continue
    actual,ms=call(pcm,token)
    expected=norm(f["zh"]);raw=norm(actual)
    rows.append({"expected":expected,"actual":raw,"exact":expected==raw,"edits":distance(expected,raw),"chars":len(expected),"ms":ms})
assert rows
report={"samples":len(rows),"exact":sum(r["exact"] for r in rows),"cer":sum(r["edits"] for r in rows)/sum(r["chars"] for r in rows),"medianMs":statistics.median(r["ms"] for r in rows),"results":rows}
print(json.dumps(report,ensure_ascii=False,indent=2))
