"""Private paired ISE pilot. Requires reviewed permission manifest and local PCM.
No raw recordings, provider XML, credentials, or per-person details are output.
Only execute after actual rights/consent review; no automatic external downloads.
"""
import asyncio, base64, copy, json, os, re, sys, time, unittest
from pathlib import Path
from email.utils import formatdate
import importlib.util
def load(name,file):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file))
    m=importlib.util.module_from_spec(spec);sys.modules[name]=m;spec.loader.exec_module(m);return m
gate=load("private_preflight","qa-panda-ise-preflight-v612.py")
transport=load("ise_transport","qa-panda-global-ise-smoke-v612.py")
class ProviderError(Exception):
    def __init__(self,code):self.code=code
def messages(app,pcm,prompt):
    if not re.fullmatch(r"[\u3400-\u9fff]{1,80}",prompt):raise ValueError("Invalid prompt")
    frames=iter(transport.frames(app,pcm))
    first=next(frames)
    first["business"]["text"]="\ufeff"+prompt
    yield first
    yield from frames
def decode_result(msg):
    data=json.loads(msg)
    if type(data.get("code")) is not int:raise ValueError("Invalid response")
    if data["code"]:raise ProviderError(data["code"])
    output=data.get("data") or {}
    if output.get("status")!=2:return None
    raw=base64.b64decode(output["data"],validate=True)
    if len(raw)>2_000_000 or b"\x00" in raw or re.search(rb"<!\s*(?:DOCTYPE|ENTITY)",raw,re.I):
        raise ValueError("Unsafe response")
    return raw.decode("utf-8",errors="strict")
async def request(credentials,pcm,prompt):
    from websockets.asyncio.client import connect
    app,key,secret=credentials
    start=time.monotonic()
    async with asyncio.timeout(25):
        async with connect(transport.signed_url(key,secret,formatdate(usegmt=True)),
                           open_timeout=8,close_timeout=2,max_size=3_000_000,proxy=None) as ws:
            sent_final=asyncio.Event()
            async def send():
                for frame in messages(app,pcm,prompt):
                    await ws.send(json.dumps(frame,ensure_ascii=False))
                    if frame["data"]["status"]==2:sent_final.set()
                    else:await asyncio.sleep(.04)
            async def receive():
                while True:
                    xml=decode_result(await ws.recv())
                    if xml is not None:
                        if not sent_final.is_set():raise ValueError("Premature final response")
                        return xml
            sender=asyncio.create_task(send());receiver=asyncio.create_task(receive())
            try:
                # Propagate sender failure immediately rather than waiting until timeout.
                await asyncio.gather(sender,receiver)
                return receiver.result(),round((time.monotonic()-start)*1000)
            finally:
                for task in (sender,receiver):
                    if not task.done():task.cancel()
                await asyncio.gather(sender,receiver,return_exceptions=True)
async def run(manifest,root,credentials,call=request):
    approved=gate.preflight(manifest,root)
    if len(credentials)!=3 or not all(credentials):raise ValueError("Missing credentials")
    captured=copy.deepcopy(manifest)
    attempts=0;failures={};stop=False
    for saved,(row,pcm) in zip(captured["recordings"],approved):
        if stop:continue
        attempts+=1
        try:
            xml,latency=await call(credentials,pcm,row["prompt"])
            saved["ise"]=dict(pcmSha256=gate.digest(pcm),prompt=row["prompt"],xml=xml,latencyMs=latency)
        except ProviderError as exc:
            key="provider-"+str(exc.code);failures[key]=failures.get(key,0)+1
            # Stop rather than burning calls on an authorization or service error.
            stop=True
        except Exception:
            failures["transport-or-response"]=failures.get("transport-or-response",0)+1;stop=True
    report=gate.paired.compare(captured)
    report.update(requestAttempts=attempts,requestFailures=failures,releaseApproved=False)
    return report
class Tests(unittest.TestCase):
    def test_dynamic_prompt(self):
        frames=list(messages("fake",bytes(6400),"你好"))
        self.assertEqual(frames[0]["business"]["text"],"\ufeff你好")
        self.assertEqual(frames[-1]["data"]["status"],2)
        self.assertEqual(b"".join(base64.b64decode(f["data"]["data"]) for f in frames[1:]),bytes(6400))
    def test_final(self):
        xml="<x/>"
        self.assertEqual(decode_result(json.dumps(dict(code=0,data=dict(status=2,data=transport.b64(xml.encode()))))),xml)
    def test_provider_error(self):
        with self.assertRaises(ProviderError):decode_result('{"code":11200}')
    def test_unsafe(self):
        with self.assertRaises(ValueError):decode_result(json.dumps(dict(code=0,data=dict(status=2,data=transport.b64(b"<!DOCTYPE x><x/>")))))
    def test_batch(self):
        case=gate.Tests();case.setUp()
        try:
            async def fake(creds,pcm,prompt):
                self.assertEqual(gate.digest(pcm),case.m["recordings"][0]["pcmSha256"])
                self.assertEqual(prompt,"你")
                return gate.paired.ise.fixture(gate.paired.ise.syl(err="2")),123
            r=asyncio.run(run(case.m,case.root,["a","b","c"],fake))
            self.assertEqual(r["requestAttempts"],1)
            self.assertEqual(r["methods"]["ise"]["recall"],1)
            self.assertEqual(r["latencyMs"]["ise"]["p95"],123)
            self.assertFalse(r["releaseApproved"])
        finally:case.tearDown()
    def test_block_before_network(self):
        case=gate.Tests();case.setUp()
        try:
            case.m["recordings"][0]["consentForISE"]=False
            async def fake(*args):self.fail("unauthorized call")
            with self.assertRaises(ValueError):asyncio.run(run(case.m,case.root,["a","b","c"],fake))
        finally:case.tearDown()
if __name__=="__main__":
    if len(sys.argv)==3 and sys.argv[1]=="--authorized-manifest":
        try:
            p=Path(sys.argv[2]).resolve(strict=True)
            keys=[os.environ.get(n,"") for n in ("PANDA_ISE_APP_ID","PANDA_ISE_API_KEY","PANDA_ISE_API_SECRET")]
            report=asyncio.run(run(json.loads(p.read_text()),p.parent,keys))
            print(json.dumps(report,ensure_ascii=False))
        except Exception:
            print("Pilot blocked: invalid inputs or processing failure.");sys.exit(1)
    else:unittest.main()
