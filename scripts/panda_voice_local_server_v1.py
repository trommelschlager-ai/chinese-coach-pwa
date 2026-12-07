"""Local-only experimental Edge TTS adapter. Never deploy publicly.
Requires explicit enable flag and a random local bearer token.
Use only for authorized technical evaluation; no production license assumed.
"""
import asyncio, hmac, json, os, time, threading, sqlite3
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import edge_tts
from pathlib import Path
from panda_voice_archive_v1 import VoiceArchive, read_catalog

PROFILES = {
    "classic": ("zh-CN-XiaoxiaoNeural", "-20%", "+0%"),
    "street": ("zh-CN-YunjianNeural", "-15%", "+10%"),
}
MAX_AUDIO = 2 * 1024 * 1024
TOKEN = os.environ.get("PANDA_TTS_LOCAL_TOKEN", "")
ORIGIN = os.environ.get("PANDA_TTS_LOCAL_ORIGIN", "http://localhost:5173")
WINDOW = deque()
LOCK = threading.Lock()
SLOTS = threading.BoundedSemaphore(2)
ARCHIVE = None
# Explicit opt-in; production/reuse rights must be verified before enabling.
if os.environ.get('PANDA_TTS_ARCHIVE_ENABLED') == '1':
    directory = os.environ.get('PANDA_TTS_ARCHIVE_DIR')
    if not directory:
        raise SystemExit('Persistent archive directory required')
    catalog = Path(__file__).resolve().parents[1] / 'assets/panda-voice-reusable-catalog-v1.mjs'
    ARCHIVE = VoiceArchive(Path(directory) / 'panda-voices-v1.sqlite', read_catalog(catalog))

async def generate(mode, text):
    voice, rate, volume = PROFILES[mode]
    audio = bytearray()
    async for chunk in edge_tts.Communicate(text, voice, rate=rate, volume=volume, pitch="+0Hz").stream():
        if chunk.get("type") == "audio":
            audio.extend(chunk["data"])
            if len(audio) > MAX_AUDIO:
                raise ValueError("audio limit")
    if not audio:
        raise ValueError("empty audio")
    return bytes(audio)

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def headers_for(self, status, content_type, length):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(length))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if self.headers.get("Origin") == ORIGIN:
            self.send_header("Access-Control-Allow-Origin", ORIGIN)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Expose-Headers", "X-Panda-Voice, X-Panda-Archive")
    def reply(self, status, message):
        body = json.dumps({"error": message}).encode()
        self.headers_for(status, "application/json", len(body))
        self.end_headers()
        self.wfile.write(body)
    def do_OPTIONS(self):
        if self.path != "/v1/tts" or self.headers.get("Origin") != ORIGIN:
            return self.reply(403, "ORIGIN_DENIED")
        self.headers_for(204, "text/plain", 0)
        self.send_header("Access-Control-Allow-Methods", "POST")
        self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
        self.end_headers()
    def do_POST(self):
        if self.path != "/v1/tts":
            return self.reply(404, "NOT_FOUND")
        if self.headers.get("Origin") not in (None, ORIGIN):
            return self.reply(403, "ORIGIN_DENIED")
        if not hmac.compare_digest(self.headers.get("Authorization", "").encode(), ("Bearer " + TOKEN).encode()):
            return self.reply(401, "AUTH_REQUIRED")
        try:
            self.connection.settimeout(8)
            n = int(self.headers.get("Content-Length", "0"))
            if not 0 < n <= 8192:
                return self.reply(413, "BODY_LIMIT")
            data = json.loads(self.rfile.read(n))
            if not isinstance(data, dict) or set(data) != {"mode", "text"}:
                raise ValueError()
            mode, text = data["mode"], data["text"]
            if not isinstance(mode, str) or mode not in PROFILES or not isinstance(text, str) or not text.strip() or len(text) > 300:
                raise ValueError()
        except (ValueError, TypeError, OSError):
            return self.reply(400, "INVALID_REQUEST")
        key = ARCHIVE.key("edge-tts", mode, (*PROFILES[mode], "+0Hz", "v1"), text) if ARCHIVE else None
        if key:
            try:
                saved = ARCHIVE.get(key)
                if saved:
                    return self.send_audio(mode, saved, "hit")
            except (OSError, sqlite3.Error):
                pass
        with LOCK:
            now = time.monotonic()
            while WINDOW and now - WINDOW[0] >= 60:
                WINDOW.popleft()
            if len(WINDOW) >= 10:
                return self.reply(429, "RATE_LIMIT")
            if not SLOTS.acquire(blocking=False):
                return self.reply(429, "BUSY")
            WINDOW.append(now)
        try:
            audio = asyncio.run(asyncio.wait_for(generate(mode, text), timeout=10))
        except Exception:
            return self.reply(503, "TTS_UNAVAILABLE")
        finally:
            SLOTS.release()
        archive_status = "off" if not ARCHIVE else "skipped"
        if key:
            try:
                archive_status = ARCHIVE.save(key, audio)
                if archive_status == "exists":
                    audio = ARCHIVE.get(key) or audio
            except (OSError, sqlite3.Error):
                archive_status = "unavailable"
        self.send_audio(mode, audio, archive_status)
    def send_audio(self, mode, audio, archive_status):
        self.headers_for(200, "audio/mpeg", len(audio))
        self.send_header("X-Panda-Voice", PROFILES[mode][0])
        self.send_header("X-Panda-Archive", archive_status)
        self.end_headers()
        self.wfile.write(audio)

if __name__ == "__main__":
    if os.environ.get("PANDA_TTS_LOCAL_ENABLED") != "1" or len(TOKEN) < 32:
        raise SystemExit("Local experiment disabled: explicit enable flag and >=32-character token required")
    ThreadingHTTPServer(("127.0.0.1", 8765), Handler).serve_forever()
