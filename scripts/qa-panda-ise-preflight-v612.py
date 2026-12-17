"""Fail-closed preflight for a private paired pilot. No network; never log audio or IDs.
Permission documents must have been genuinely reviewed by the operator; hashes
bind those documents to the run but cannot establish their legal sufficiency.
"""
import copy, hashlib, importlib.util, json, os, sys, tempfile, unittest, wave
from pathlib import Path
def load_module(name,filename):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(filename))
    mod=importlib.util.module_from_spec(spec);sys.modules[name]=mod;spec.loader.exec_module(mod)
    return mod
paired=load_module("paired_ise","qa-panda-ise-paired-v612.py")
def require(ok):
    if not ok: raise ValueError("Invalid private pilot input")
def digest(raw):return hashlib.sha256(raw).hexdigest()
def local_file(root,rel):
    require(isinstance(rel,str) and rel and not Path(rel).is_absolute())
    p=(root/rel).resolve(strict=True)
    require(p.is_relative_to(root) and p.is_file())
    return p
def preflight(manifest,root):
    root=Path(root).resolve(strict=True)
    rows=manifest.get("recordings")
    require(manifest.get("profile")=="streaming-ise-cn-v1" and isinstance(rows,list) and 1<=len(rows)<=24)
    safe=copy.deepcopy(manifest)
    # This pilot uses locally produced Panda evidence only; no provider XML is accepted at preflight.
    for row in safe["recordings"]:
        require(row.get("ise") is None and row.get("panda") is not None)
    # Existing comparator validates independent review, duplicate IDs/hashes, consent and paired prompt.
    paired.compare(safe)
    approved=[]
    for row in safe["recordings"]:
        permission=row.get("permission",{})
        require(permission.get("reviewed") is True and permission.get("externalProcessor")=="iFLYTEK ISE"
                and permission.get("commercialEvaluation") is True and permission.get("voiceTransfer") is True
                and permission.get("retentionAndCrossBorderReviewed") is True)
        evidence=local_file(root,permission.get("document"))
        require(0<evidence.stat().st_size<=2_000_000 and digest(evidence.read_bytes())==permission.get("documentSha256"))
        wav=local_file(root,row.get("wav"))
        require(wav.stat().st_size<=300_000)
        with wave.open(str(wav),"rb") as w:
            require((w.getnchannels(),w.getsampwidth(),w.getframerate(),w.getcomptype())==(1,2,16000,"NONE"))
            n=w.getnframes()
            require(3200<=n<=128000)
            pcm=w.readframes(n)
        require(len(pcm)==2*n and digest(pcm)==row["pcmSha256"])
        approved.append((row,pcm))
    return approved
def report(manifest,root):
    rows=preflight(manifest,root)
    # Aggregate only. No claims that the provider has been called or that the operator's permission review is valid.
    return {"recordings":len(rows),"labels":sum(len(r["targets"]) for r,_ in rows),"pcmVerified":True,
            "permissionEvidenceHashVerified":True,"providerCalls":0,"releaseApproved":False}
class Tests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name)
        pcm=bytes(6400);h=digest(pcm)
        with wave.open(str(self.root/"example.wav"),"wb") as w:
            w.setnchannels(1);w.setsampwidth(2);w.setframerate(16000);w.writeframes(pcm)
        p=self.root/"permission.txt";p.write_text("synthetic test fixture only")
        self.m=paired.sample();r=self.m["recordings"][0];del r["ise"]
        r["pcmSha256"]=h;r["panda"]["pcmSha256"]=h;r["wav"]="example.wav"
        r["permission"]=dict(reviewed=True,externalProcessor="iFLYTEK ISE",commercialEvaluation=True,
            voiceTransfer=True,retentionAndCrossBorderReviewed=True,document="permission.txt",documentSha256=digest(p.read_bytes()))
    def tearDown(self):self.tmp.cleanup()
    def test_valid(self):
        self.assertEqual(report(self.m,self.root)["providerCalls"],0)
    def test_permission_missing(self):
        del self.m["recordings"][0]["permission"]
        with self.assertRaises(ValueError):preflight(self.m,self.root)
    def test_no_processor(self):
        self.m["recordings"][0]["permission"]["externalProcessor"]="other"
        with self.assertRaises(ValueError):preflight(self.m,self.root)
    def test_permission_changed(self):
        (self.root/"permission.txt").write_text("changed")
        with self.assertRaises(ValueError):preflight(self.m,self.root)
    def test_pcm_changed(self):
        self.m["recordings"][0]["pcmSha256"]="0"*64
        self.m["recordings"][0]["panda"]["pcmSha256"]="0"*64
        with self.assertRaises(ValueError):preflight(self.m,self.root)
    def test_no_consent(self):
        self.m["recordings"][0]["consentForISE"]=False
        with self.assertRaises(ValueError):preflight(self.m,self.root)
    def test_cap(self):
        self.m["recordings"]*=25
        with self.assertRaises(ValueError):preflight(self.m,self.root)
    def test_absolute_path(self):
        self.m["recordings"][0]["wav"]=str(self.root/"example.wav")
        with self.assertRaises(ValueError):preflight(self.m,self.root)
    def test_review_missing(self):
        self.m["recordings"][0]["targets"][0]["reviews"]=[]
        with self.assertRaises(ValueError):preflight(self.m,self.root)
    def test_no_panda(self):
        del self.m["recordings"][0]["panda"]
        with self.assertRaises(ValueError):preflight(self.m,self.root)
if __name__=="__main__":
    if len(sys.argv)==3 and sys.argv[1]=="--preflight":
        try:
            p=Path(sys.argv[2]).resolve(strict=True)
            print(json.dumps(report(json.loads(p.read_text()),p.parent)))
        except Exception:
            print("Private pilot blocked: invalid or unavailable evidence.");sys.exit(1)
    else: unittest.main()
