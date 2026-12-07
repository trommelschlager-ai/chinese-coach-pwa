"""HTTP integration using an entirely synthetic test payload, no external TTS."""
import json
import sys
import tempfile
import threading
import types
import unittest
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from http.server import ThreadingHTTPServer

# The upstream library is never used in this test.
sys.modules.setdefault("edge_tts",types.ModuleType("edge_tts"))
import panda_voice_local_server_v1 as server
from panda_voice_archive_v1 import VoiceArchive,read_catalog

class HTTPArchiveTest(unittest.TestCase):
    def test_archive_survives_restart_and_bypasses_provider(self):
        with tempfile.TemporaryDirectory() as root:
            path=Path(root)/"voices.sqlite"
            catalog=read_catalog(Path(__file__).resolve().parents[1]/"assets/panda-voice-reusable-catalog-v1.mjs")
            self.assertIn("学习",catalog)
            server.TOKEN="test-token-not-a-real-secret"*2
            calls=[]
            async def generate(mode,text):
                calls.append((mode,text))
                return (mode+":test-audio").encode()
            server.generate=generate
            def start():
                server.ARCHIVE=VoiceArchive(path,catalog)
                http=ThreadingHTTPServer(("127.0.0.1",0),server.Handler)
                thread=threading.Thread(target=http.serve_forever,daemon=True)
                thread.start()
                return http,thread
            def stop(http,thread):
                http.shutdown()
                http.server_close()
                thread.join()
            def request(http,mode,text,auth=True):
                url=f"http://127.0.0.1:{http.server_port}/v1/tts"
                headers={"Content-Type":"application/json"}
                if auth:
                    headers["Authorization"]="Bearer "+server.TOKEN
                r=Request(url,data=json.dumps({"mode":mode,"text":text}).encode(),headers=headers)
                with urlopen(r,timeout=5) as response:
                    return response.read(),response.headers["X-Panda-Archive"]
            http,thread=start()
            try:
                self.assertEqual(request(http,"classic","学习"),(b"classic:test-audio","saved"))
                self.assertEqual(request(http,"street","学习"),(b"street:test-audio","saved"))
                self.assertEqual(request(http,"classic","我叫安东。")[1],"skipped")
            finally:
                stop(http,thread)
            http,thread=start()
            try:
                # A full generation quota must not block retrieval of saved audio.
                import time
                server.WINDOW.clear()
                server.WINDOW.extend([time.monotonic()]*10)
                self.assertEqual(request(http,"classic","学习"),(b"classic:test-audio","hit"))
                self.assertEqual(request(http,"street","学习"),(b"street:test-audio","hit"))
                with self.assertRaises(HTTPError) as error:
                    request(http,"classic","学习",False)
                self.assertEqual(error.exception.code,401)
                self.assertEqual(len(calls),3)
            finally:
                stop(http,thread)
if __name__=="__main__":
    unittest.main()
