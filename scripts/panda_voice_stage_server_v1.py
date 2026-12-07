"""Private Azure TTS staging adapter. Disabled by default; bind only to loopback.
Serve /v1/* via a dedicated HTTPS reverse proxy. Never expose the Azure key.
No Edge TTS is used by this server. No calls until an authorized pilot is started.
"""
import hmac
import json
import os
import re
import threading
import time
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError, URLError
from xml.sax.saxutils import escape
from panda_voice_archive_v1 import VoiceArchive, read_catalog

PROFILES = {
    "classic": ("zh-CN-XiaoxiaoNeural", "-20%", "+0%"),
    "street": ("zh-CN-YunjianNeural", "-15%", "+10%"),
}
PROVIDER_ID = "azure-speech-stage-v1"
MAX_AUDIO = 2*1024*1024
MAX_ATTEMPTS = 50
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def make_ssml(mode, text):
    voice, rate, volume = PROFILES[mode]
    return (f'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="zh-CN">'
            f'<voice name="{voice}"><prosody rate="{rate}" volume="{volume}">'
            f'{escape(text)}</prosody></voice></speak>').encode("utf-8")

def azure_synthesize(mode, text, region, key, opener=None):
    if not re.fullmatch(r"[a-z0-9]{2,40}", region) or not key:
        raise ValueError("Invalid server configuration")
    req = Request(f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1",
                  data=make_ssml(mode,text), method="POST", headers={
                      "Ocp-Apim-Subscription-Key": key,
                      "Content-Type":"application/ssml+xml",
                      "X-Microsoft-OutputFormat":"audio-24khz-48kbitrate-mono-mp3",
                      "User-Agent":"PandaGoVoicePilot/1"})
    with (opener or build_opener(NoRedirect())).open(req, timeout=10) as response:
        if response.headers.get("Content-Type","").split(";")[0].lower() not in ("audio/mpeg","audio/mp3"):
            raise ValueError("Invalid audio")
        audio=response.read(MAX_AUDIO+1)
        if not audio or len(audio)>MAX_AUDIO:
            raise ValueError("Invalid audio size")
        return audio

def make_handler(*, origin, token, expires_at, catalog, synthesize, archive=None, clock=time.time):
    lock=threading.Lock()
    slots=threading.BoundedSemaphore(2)
    recent=deque()
    attempts=0
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args):
            pass
        def send(self,status,data=b"",kind="application/json",extra=None):
            self.send_response(status)
            self.send_header("Content-Type",kind)
            self.send_header("Content-Length",str(len(data)))
            self.send_header("Cache-Control","no-store")
            self.send_header("X-Content-Type-Options","nosniff")
            for k,v in (extra or {}).items():
                self.send_header(k,v)
            self.end_headers()
            if data:
                self.wfile.write(data)
        def error(self,status,reason,extra=None):
            self.send(status,json.dumps({"error":reason}).encode(),extra=extra)
        def do_GET(self):
            if self.path!="/v1/voice-pilot-config":
                return self.error(404,"NOT_FOUND")
            self.send(200,json.dumps({"enabled":clock()<expires_at,"providerId":PROVIDER_ID}).encode())
        def authorized(self):
            if self.headers.get("Origin") not in (None,origin):
                self.error(403,"ORIGIN_DENIED")
                return False
            if clock()>=expires_at or not hmac.compare_digest(self.headers.get("Authorization","").encode(),("Bearer "+token).encode()):
                self.error(401,"AUTH_REQUIRED")
                return False
            return True
        def do_POST(self):
            nonlocal attempts
            if self.path not in ("/v1/tts","/v1/voice-pilot-auth"):
                return self.error(404,"NOT_FOUND")
            if not self.authorized():
                return
            if self.path=="/v1/voice-pilot-auth":
                return self.send(204)
            try:
                self.connection.settimeout(8)
                n=int(self.headers.get("Content-Length","0"))
                if not 0<n<=8192:
                    raise ValueError()
                data=json.loads(self.rfile.read(n))
                if not isinstance(data,dict) or set(data)!={"mode","text"}:
                    raise ValueError()
                mode,text=data["mode"],data["text"]
                if not isinstance(mode,str) or mode not in PROFILES or not isinstance(text,str) or not text.strip() or len(text)>300:
                    raise ValueError()
            except (ValueError,TypeError,OSError):
                return self.error(400,"INVALID_REQUEST")
            if text not in catalog:
                return self.error(403,"PUBLIC_TEACHING_ONLY")
            key=archive.key(PROVIDER_ID,mode,(*PROFILES[mode],"default-pitch","v1"),text) if archive else None
            if key:
                try:
                    saved=archive.get(key)
                    if saved:
                        return self.audio(mode,saved,"hit")
                except Exception:
                    pass
            with lock:
                now=clock()
                while recent and now-recent[0]>=60:
                    recent.popleft()
                if attempts>=MAX_ATTEMPTS:
                    return self.error(429,"PILOT_BUDGET_EXHAUSTED",{"Retry-After":"900"})
                if len(recent)>=10 or not slots.acquire(blocking=False):
                    return self.error(429,"RATE_LIMIT",{"Retry-After":"60"})
                recent.append(now)
                attempts+=1
            try:
                audio=synthesize(mode,text)
                if not isinstance(audio,bytes) or not 0<len(audio)<=MAX_AUDIO:
                    raise ValueError("Invalid audio")
            except HTTPError as exc:
                status=exc.code if exc.code in (401,403,429,503) else 503
                retry=exc.headers.get("Retry-After","60") if exc.headers else "60"
                return self.error(status,"UPSTREAM_UNAVAILABLE",{"Retry-After":retry if retry.isdigit() else "60"})
            except (ValueError,OSError,URLError):
                return self.error(503,"UPSTREAM_UNAVAILABLE")
            finally:
                slots.release()
            saved_status="off"
            if key:
                try:
                    saved_status=archive.save(key,audio)
                    if saved_status=="exists":
                        audio=archive.get(key) or audio
                except Exception:
                    saved_status="unavailable"
            self.audio(mode,audio,saved_status)
        def audio(self,mode,audio,status):
            self.send(200,audio,"audio/mpeg",{"X-Panda-Voice":PROFILES[mode][0],"X-Panda-Archive":status})
    return Handler

def main():
    if os.environ.get("PANDA_STAGE_ENABLED")!="1" or os.environ.get("PANDA_STAGE_PROVIDER_RIGHTS_CONFIRMED")!="1":
        raise SystemExit("Private pilot is disabled; confirm provider usage rights first")
    origin=os.environ.get("PANDA_STAGE_ORIGIN","")
    u=urlsplit(origin)
    if u.scheme!="https" or not u.hostname or u.username or u.password or u.path or u.query or u.fragment or u.hostname.endswith(".github.io"):
        raise SystemExit("Dedicated HTTPS staging origin required")
    token=os.environ.get("PANDA_STAGE_TOKEN","")
    expiry=int(os.environ.get("PANDA_STAGE_EXPIRES_AT","0"))
    if len(token)<32 or not time.time()<expiry<=time.time()+8*3600:
        raise SystemExit("Temporary token with expiration within eight hours required")
    region=os.environ.get("AZURE_SPEECH_REGION","")
    key=os.environ.get("AZURE_SPEECH_KEY","")
    if not re.fullmatch(r"[a-z0-9]{2,40}",region) or not key:
        raise SystemExit("Azure Speech credentials required")
    catalog=read_catalog(Path(__file__).resolve().parents[1]/"assets/panda-voice-reusable-catalog-v1.mjs")
    archive=None
    if os.environ.get("PANDA_STAGE_ARCHIVE_RIGHTS_CONFIRMED")=="1":
        root=os.environ.get("PANDA_STAGE_ARCHIVE_DIR")
        if not root:
            raise SystemExit("Persistent archive directory required")
        archive=VoiceArchive(Path(root)/"panda-azure-stage-v1.sqlite",catalog)
    handler=make_handler(origin=origin,token=token,expires_at=expiry,catalog=catalog,
                         synthesize=lambda mode,text:azure_synthesize(mode,text,region,key),archive=archive)
    ThreadingHTTPServer(("127.0.0.1",8766),handler).serve_forever()
if __name__=="__main__":
    main()
