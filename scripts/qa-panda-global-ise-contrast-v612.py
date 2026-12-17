"""Two controlled synthetic variants via independent one-call invocations. Never logs keys or raw XML."""
import asyncio, base64, hashlib, hmac, json, os, re, sys, time, wave
import xml.etree.ElementTree as ET
from email.utils import formatdate
from urllib.parse import urlencode

HOST = "ise-api-sg.xf-yun.com"
PATH = "/v2/ise"
PROMPT = "今天喝咖啡。"

def b64(data):
    return base64.b64encode(data).decode("ascii")

def signed_url(key, secret, date):
    origin = f"host: {HOST}\ndate: {date}\nGET {PATH} HTTP/1.1"
    signature = b64(hmac.new(secret.encode(), origin.encode(), hashlib.sha256).digest())
    auth = b64(f'api_key="{key}", algorithm="hmac-sha256", headers="host date request-line", signature="{signature}"'.encode())
    return "wss://" + HOST + PATH + "?" + urlencode(dict(authorization=auth, date=date, host=HOST))

def frames(app, pcm):
    if len(pcm) < 6400 or len(pcm) > 256000 or len(pcm)%2:
        raise ValueError("Expected 0.2–8 seconds PCM16")
    yield dict(common=dict(app_id=app), business=dict(sub="ise", ent="cn_vip",
        category="read_sentence", cmd="ssb", text="\ufeff"+PROMPT,
        tte="utf-8", ttp_skip=True, aue="raw", auf="audio/L16;rate=16000",
        rstcd="utf8", rst="entirety", ise_unite="1",
        extra_ability="syll_phone_err_msg;pitch;multi_dimension", group="adult", check_type="common"),
        data=dict(status=0))
    for i in range(0,len(pcm),1280):
        yield dict(business=dict(cmd="auw",aus=1 if i==0 else 2),
                   data=dict(status=1,data=b64(pcm[i:i+1280])))
    yield dict(business=dict(cmd="auw",aus=4),data=dict(status=2,data=""))

def parse(msg):
    v=json.loads(msg)
    if type(v.get("code")) is not int:
        raise ValueError("unexpected response")
    if v["code"] != 0:
        raise RuntimeError("provider-code-"+str(v["code"]))
    data=v.get("data") or {}
    if data.get("status")!=2:
        return None
    raw=base64.b64decode(data["data"],validate=True)
    if len(raw)>2_000_000 or b"\x00" in raw or re.search(rb"<!\s*(?:DOCTYPE|ENTITY)",raw,re.I):
        raise ValueError("unsafe XML")
    root=ET.fromstring(raw)
    syll=[s for s in root.iter("syll") if s.get("rec_node_type")=="paper"]
    phones=[p for p in root.iter("phone") if p.get("is_yun")=="1"]
        # Only generated speech for a fixed public prompt is accepted by this probe.
    # Whitelist values rather than returning arbitrary provider text or XML.
    expected="今天喝咖啡"
    details=[]
    for i,s in enumerate(syll):
        vowels=[p for p in s.findall("./phone") if p.get("is_yun")=="1"]
        value=lambda obj,n,allowed: obj.get(n) if obj.get(n) in allowed else None
        details.append(dict(
            index=i, expected=expected[i] if i<len(expected) else None,
            aligned=i<len(expected) and s.get("content")==expected[i],
            syll_dp=value(s,"dp_message",{"0","16","32","64","128"}),
            vowels=[dict(error=value(p,"perr_msg",{"0","1","2","3"}),
                         confidence=value(p,"perr_level_msg",{"0","1","2","3"}),
                         target=value(p,"mono_tone",{"TONE1","TONE2","TONE3","TONE4","TONE5"}),
                         dp=value(p,"dp_message",{"0","16","32","64","128"})) for p in vowels]))
    import importlib.util
    from pathlib import Path
    spec=importlib.util.spec_from_file_location("ise_adapter",Path(__file__).with_name("qa-panda-ise-xml-v612.py"))
    adapter=importlib.util.module_from_spec(spec)
    sys.modules[spec.name]=adapter
    spec.loader.exec_module(adapter)
    predictions=adapter.decode(raw,[adapter.Target(h,1,True) for h in expected])
    return dict(xml_received=True,details=details,strict_predictions=predictions,paper_syllables=len(syll),vowels=len(phones),
                tone_error_fields=sum("perr_msg" in p.attrib for p in phones),
                confidence_fields=sum("perr_level_msg" in p.attrib for p in phones),
                target_fields=sum("mono_tone" in p.attrib for p in phones),
                rejected=[n.get("is_rejected") for n in root.iter("read_sentence") if n.get("is_rejected") in ("true","false")])

async def probe(app,key,secret,pcm):
    from websockets.asyncio.client import connect
    started=time.monotonic()
    async with asyncio.timeout(25):
        # No cleartext fallback, no automatic retries; signed URL remains private.
        async with connect(signed_url(key,secret,formatdate(usegmt=True)),open_timeout=8,
                           close_timeout=2,max_size=3_000_000,proxy=None) as ws:
            async def send():
                for frame in frames(app,pcm):
                    await ws.send(json.dumps(frame,ensure_ascii=False))
                    await asyncio.sleep(.04)
            task=asyncio.create_task(send())
            try:
                while True:
                    result=parse(await ws.recv())
                    if result is not None:
                        result["elapsed_ms"]=round((time.monotonic()-started)*1000)
                        return result
            finally:
                task.cancel()
                await asyncio.gather(task,return_exceptions=True)

def self_test():
    from urllib.parse import urlparse,parse_qs
    u=urlparse(signed_url("test-key","test-secret","Thu, 01 Jan 1970 00:00:00 GMT"))
    assert (u.scheme,u.netloc,u.path)==("wss",HOST,PATH)
    q=parse_qs(u.query)
    assert b'api_key="test-key"' in base64.b64decode(q["authorization"][0])
    pcm=bytes(range(256))*27
    f=list(frames("fake",pcm))
    assert f[0]["business"]["text"]=="\ufeff"+PROMPT
    assert f[1]["business"]["aus"]==1 and f[-1]["business"]["aus"]==4
    assert b"".join(base64.b64decode(x["data"]["data"]) for x in f[1:])==pcm
    assert parse('{"code":0,"data":{"status":1}}') is None
    xml=b'<root><syll rec_node_type="paper"><phone is_yun="1" perr_msg="2" perr_level_msg="1" mono_tone="TONE1"/></syll></root>'
    report=parse(json.dumps(dict(code=0,data=dict(status=2,data=b64(xml)))))
    assert report["tone_error_fields"]==1 and report["paper_syllables"]==1
    try: parse('{"code":11200}')
    except RuntimeError as e: assert str(e)=="provider-code-11200"
    else: raise AssertionError("provider failure accepted")
    print("Offline smoke tests passed; no API requests.")

def main():
    if sys.argv[1:]==["--self-test"]:
        self_test(); return 0
    if len(sys.argv)!=3 or sys.argv[1]!="--synthetic-wav":
        print("Use --self-test or --synthetic-wav FILE (generated speech only).");return 2
    values=[os.environ.get(n,"") for n in ("PANDA_ISE_APP_ID","PANDA_ISE_API_KEY","PANDA_ISE_API_SECRET")]
    if not all(values):
        print("ISE credentials not configured; zero requests.");return 3
    try:
        with wave.open(sys.argv[2],"rb") as w:
            if (w.getnchannels(),w.getsampwidth(),w.getframerate())!=(1,2,16000) or not 3200<=w.getnframes()<=128000:
                raise ValueError("audio format")
            pcm=w.readframes(w.getnframes())
        print(json.dumps(asyncio.run(probe(*values,pcm)),ensure_ascii=False))
        return 0
    except Exception as exc:
        # Exception text may contain signed URL: expose only known numeric provider code.
        safe=str(exc) if type(exc) is RuntimeError and re.fullmatch(r"provider-code-\d+",str(exc)) else type(exc).__name__
        print("ISE smoke failed: "+safe);return 1

if __name__=="__main__":
    sys.exit(main())
