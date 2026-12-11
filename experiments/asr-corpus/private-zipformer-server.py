"""Private ASR service candidate. Run behind an authenticated course gateway.
Localhost by default. PCM16 mono, 16kHz, bounded request and one inference at a time.
No recording files, transcripts or request bodies are logged or stored.
"""
import hmac
import json
import os
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import numpy as np
import sherpa_onnx

MODEL = Path(os.environ["PANDA_ASR_MODEL"])
TOKEN = os.environ["PANDA_ASR_INTERNAL_TOKEN"]
if len(TOKEN) < 32:
    raise RuntimeError("Internal token must be at least 32 characters")
MAX_BYTES = 12 * 16000 * 2
LOCK = threading.Lock()
RECOGNIZER = sherpa_onnx.OnlineRecognizer.from_zipformer2_ctc(
    tokens=str(MODEL / "tokens.txt"), model=str(MODEL / "model.int8.onnx"),
    num_threads=2, provider="cpu", enable_endpoint_detection=False)

class Handler(BaseHTTPRequestHandler):
    def setup(self):
        super().setup()
        self.connection.settimeout(15)
    def log_message(self, *args):
        pass
    def reply(self, status, payload):
        data = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if self.path == "/health": self.reply(200, {"ready": True})
        else: self.reply(404, {"error": "not_found"})
    def do_POST(self):
        if self.path != "/recognize": return self.reply(404, {"error": "not_found"})
        if not hmac.compare_digest(self.headers.get("Authorization",""), "Bearer " + TOKEN):
            return self.reply(401, {"error": "unauthorized"})
        if self.headers.get("Content-Type") != "application/octet-stream":
            return self.reply(415, {"error": "pcm16_required"})
        try: n = int(self.headers.get("Content-Length", "0"))
        except ValueError: return self.reply(400, {"error": "invalid_length"})
        if n < 6400 or n > MAX_BYTES or n % 2 or self.headers.get("Transfer-Encoding"):
            return self.reply(400, {"error": "invalid_length"})
        if not LOCK.acquire(blocking=False): return self.reply(503, {"error": "busy"})
        try:
            pcm = self.rfile.read(n)
            if len(pcm) != n: return self.reply(400, {"error": "incomplete_audio"})
            audio = np.frombuffer(pcm, dtype="<i2").astype(np.float32) / 32768
            if np.max(np.abs(audio)) < .0005: return self.reply(200, {"text": "", "decodeMs": 0, "toneVerified": False, "contentVerified": False})
            start = time.perf_counter()
            stream = RECOGNIZER.create_stream()
            stream.accept_waveform(16000, np.concatenate([audio, np.zeros(8000, dtype=np.float32)]))
            stream.input_finished()
            while RECOGNIZER.is_ready(stream): RECOGNIZER.decode_stream(stream)
            text = str(RECOGNIZER.get_result(stream)).strip()
            return self.reply(200, {"text": text, "decodeMs": round((time.perf_counter()-start)*1000, 1),
                                    "toneVerified": False, "contentVerified": False})
        except (TimeoutError, OSError):
            return
        except Exception:
            return self.reply(500, {"error": "recognition_failed"})
        finally:
            LOCK.release()

if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", int(os.environ.get("PANDA_ASR_PORT", "8766"))), Handler).serve_forever()
