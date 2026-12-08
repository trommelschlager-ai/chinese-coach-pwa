import json
import threading
import unittest
from http.server import ThreadingHTTPServer
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from panda_voice_stage_server_v1 import make_handler,make_ssml,azure_synthesize

class TestStage(unittest.TestCase):
    def test_ssml_voice_and_escaping(self):
        for mode,voice,rate in [("classic","XiaoxiaoNeural","-20%"),("street","YunjianNeural","-15%")]:
            s=make_ssml(mode,"你好<&").decode()
            self.assertIn(voice,s)
            self.assertIn(rate,s)
            self.assertIn("你好&lt;&amp;",s)
    def test_private_stage_expiry_catalog_and_auth(self):
        now=[1000]
        calls=[]
        def synth(mode,text):
            calls.append((mode,text))
            return b"mock-audio"
        token="a"*32
        h=make_handler(origin="https://stage.example.test",token=token,expires_at=2000,catalog={"学习"},synthesize=synth,clock=lambda:now[0])
        http=ThreadingHTTPServer(("127.0.0.1",0),h)
        thread=threading.Thread(target=http.serve_forever,daemon=True)
        thread.start()
        def call(path,body=None,auth=True,origin="https://stage.example.test"):
            headers={"Origin":origin}
            if auth:headers["Authorization"]="Bearer "+token
            if body is not None:headers["Content-Type"]="application/json"
            r=Request(f"http://127.0.0.1:{http.server_port}"+path,data=json.dumps(body).encode() if body is not None else None,headers=headers)
            return urlopen(r,timeout=5)
        def reject(status,fn):
            with self.assertRaises(HTTPError) as e:fn()
            self.assertEqual(e.exception.code,status)
        try:
            q={"mode":"street","text":"学习"}
            with call("/v1/voice-pilot-config",auth=False) as r:self.assertTrue(json.load(r)["enabled"])
            reject(401,lambda:call("/v1/tts",q,False))
            reject(403,lambda:call("/v1/tts",q,origin="https://elsewhere.test"))
            reject(403,lambda:call("/v1/tts",{"mode":"classic","text":"我叫安东。"}))
            with call("/v1/tts",q) as r:
                self.assertEqual(r.headers["X-Panda-Voice"],"zh-CN-YunjianNeural")
                self.assertEqual(r.read(),b"mock-audio")
            now[0]=2001
            reject(401,lambda:call("/v1/tts",q))
            self.assertEqual(calls,[("street","学习")])
        finally:
            http.shutdown()
            http.server_close()
            thread.join()
    def test_official_transport_mock_no_network(self):
        class Response:
            headers={"Content-Type":"audio/mpeg"}
            def __enter__(self):return self
            def __exit__(self,*args):pass
            def read(self,n):return b"fake"
        class Opener:
            def open(self,req,timeout):
                assert req.full_url=="https://westeurope.tts.speech.microsoft.com/cognitiveservices/v1"
                assert req.get_header("Ocp-apim-subscription-key")=="test-key"
                assert b"zh-CN-XiaoxiaoNeural" in req.data
                return Response()
        self.assertEqual(azure_synthesize("classic","学习","westeurope","test-key",Opener()),b"fake")
if __name__=="__main__":
    unittest.main()
