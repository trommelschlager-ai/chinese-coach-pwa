"""Compare ISE and Panda against independent reviewed labels on identical recordings.
Offline only. Local inputs contain private evaluation material; export aggregates only.
No model or grade can be released by this tool.
"""
import hashlib, importlib.util, json, math, re, sys, unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("ise_xml",Path(__file__).with_name("qa-panda-ise-xml-v612.py"))
ise=importlib.util.module_from_spec(spec);sys.modules[spec.name]=ise;spec.loader.exec_module(ise)
PRED={"correct","incorrect","uncertain"}
def require(ok):
    if not ok: raise ValueError("Invalid comparison manifest or mismatched evidence")
def truth_for(item):
    reviews=item.get("reviews",[])
    require(len(reviews)==2 and all(isinstance(r.get("reviewer"),str) and r["reviewer"] and r.get("boundariesReviewed") is True and r.get("targetReviewed") is True and r.get("verdict") in ("correct","incorrect") for r in reviews))
    require(reviews[0]["reviewer"]!=reviews[1]["reviewer"])
    require(all(r.get("surface")==item.get("surface") for r in reviews))
    if reviews[0]["verdict"]==reviews[1]["verdict"]:return reviews[0]["verdict"]
    a=item.get("adjudication",{})
    require(isinstance(a.get("reviewer"),str) and a["reviewer"] and a["reviewer"] not in {r["reviewer"] for r in reviews} and a.get("verdict") in ("correct","incorrect") and a.get("surface")==item.get("surface") and a.get("targetReviewed") is True and a.get("boundariesReviewed") is True)
    return a["verdict"]
def evidence(row,key):
    ev=row.get(key)
    if ev is None:return None
    require(ev.get("pcmSha256")==row["pcmSha256"] and ev.get("prompt")==row["prompt"])
    return ev
def matrix():
    return {t:{p:0 for p in sorted(PRED)} for t in ("correct","incorrect")}
def metrics(m):
    right=sum(m["correct"].values());wrong=sum(m["incorrect"].values())
    tp=m["incorrect"]["incorrect"];fp=m["correct"]["incorrect"];tn=m["correct"]["correct"];fn=m["incorrect"]["correct"]
    ratio=lambda a,b:a/b if b else None
    return dict(matrix=m,total=right+wrong,precision=ratio(tp,tp+fp),recall=ratio(tp,wrong),falseRejection=ratio(fp,right),falseAcceptance=ratio(fn,wrong),coverage=ratio(tp+fp+tn+fn,right+wrong),accuracyAmongDecisions=ratio(tp+tn,tp+fp+tn+fn))
def compare(manifest):
    rows=manifest.get("recordings")
    require(isinstance(rows,list) and len(rows)>0 and manifest.get("profile")=="streaming-ise-cn-v1")
    ids=set();hashes=set();speakers=set();allm={k:matrix() for k in ("panda","ise","agreement")}
    tone={str(t):{k:matrix() for k in allm} for t in (1,2,3,4)}
    reasons={};latencies={k:[] for k in ("panda","ise")};missing={k:0 for k in latencies}
    for row in rows:
        require(isinstance(row.get("id"),str) and row["id"] and row["id"] not in ids)
        ids.add(row["id"])
        h=row.get("pcmSha256","");require(re.fullmatch("[a-f0-9]{64}",h) and h not in hashes);hashes.add(h)
        require(row.get("consentForISE") is True and row.get("consentForResearch") is True and row.get("sourceType")=="learner")
        require(isinstance(row.get("speaker"),str) and row["speaker"]);speakers.add(row["speaker"])
        targets=row.get("targets");require(isinstance(targets,list) and targets and all(t.get("surface") in (1,2,3,4) for t in targets))
        require(row.get("prompt")=="".join(t["han"] for t in targets))
        truths=[truth_for(t) for t in targets]
        p=evidence(row,"panda");i=evidence(row,"ise")
        for k,e in (("panda",p),("ise",i)):
            if e is None:missing[k]+=1
            elif e.get("latencyMs") is not None:
                ms=e["latencyMs"];require(isinstance(ms,(int,float)) and math.isfinite(ms) and ms>=0);latencies[k].append(ms)
        pp=p.get("predictions") if p else ["uncertain"]*len(targets)
        require(isinstance(pp,list) and len(pp)==len(targets) and all(v in PRED for v in pp))
        ii=ise.decode(i.get("xml"),[ise.Target(t["han"],t["surface"],True) for t in targets]) if i else [{"prediction":"uncertain","reason":"missing-provider-result"} for _ in targets]
        require(len(ii)==len(targets))
        for t,truth,a,b in zip(targets,truths,pp,ii):
            v=b["prediction"];agree=a if a==v else "uncertain"
            reasons[b["reason"]]=reasons.get(b["reason"],0)+1
            for k,pred in (("panda",a),("ise",v),("agreement",agree)):
                allm[k][truth][pred]+=1;tone[str(t["surface"])][k][truth][pred]+=1
    n=sum(len(r["targets"]) for r in rows)
    require(all(sum(sum(x.values()) for x in m.values())==n for m in allm.values()))
    def p95(v):
        return sorted(v)[math.ceil(.95*len(v))-1] if v else None
    return {"recordings":len(rows),"speakers":len(speakers),"labels":n,"methods":{k:metrics(m) for k,m in allm.items()},"byTone":{t:{k:metrics(m) for k,m in ms.items()} for t,ms in tone.items()},"iseReasons":reasons,"missingResults":missing,"latencyMs":{k:{"n":len(v),"p95":p95(v)} for k,v in latencies.items()},"canGrade":False,"note":"Hashes bind supplied evidence to the same PCM by declared provenance; verify actual files during collection. Independent review required. Agreement is a research comparator, not ground truth. No raw evidence exported."}
def sample():
    h=hashlib.sha256(b"synthetic").hexdigest()
    reviews=[dict(reviewer=r,verdict="incorrect",surface=2,targetReviewed=True,boundariesReviewed=True) for r in ("a","b")]
    return dict(profile="streaming-ise-cn-v1",recordings=[dict(id="synthetic",speaker="s",pcmSha256=h,prompt="你",sourceType="learner",consentForISE=True,consentForResearch=True,targets=[dict(han="你",surface=2,reviews=reviews)],panda=dict(pcmSha256=h,prompt="你",predictions=["incorrect"]),ise=dict(pcmSha256=h,prompt="你",xml=ise.fixture(ise.syl(err="2"))))])
class Tests(unittest.TestCase):
    def test_paired(self):self.assertEqual(compare(sample())["methods"]["agreement"]["recall"],1)
    def test_missing(self):
        s=sample();del s["recordings"][0]["ise"];r=compare(s);self.assertEqual(r["methods"]["ise"]["recall"],0);self.assertEqual(r["methods"]["agreement"]["coverage"],0)
    def test_mismatch(self):
        s=sample();s["recordings"][0]["ise"]["pcmSha256"]="0"*64
        with self.assertRaises(ValueError):compare(s)
    def test_consent(self):
        s=sample();s["recordings"][0]["consentForISE"]=False
        with self.assertRaises(ValueError):compare(s)
    def test_review(self):
        s=sample();s["recordings"][0]["targets"][0]["reviews"][1]["reviewer"]="a"
        with self.assertRaises(ValueError):compare(s)
    def test_unresolved(self):
        s=sample();s["recordings"][0]["targets"][0]["reviews"][1]["verdict"]="correct"
        with self.assertRaises(ValueError):compare(s)
    def test_no_duplicate(self):
        s=sample();s["recordings"].append(dict(s["recordings"][0],id="second"))
        with self.assertRaises(ValueError):compare(s)
    def test_disagreement(self):
        s=sample();s["recordings"][0]["panda"]["predictions"]=["correct"];r=compare(s)
        self.assertEqual(r["methods"]["agreement"]["coverage"],0);self.assertEqual(r["methods"]["panda"]["falseAcceptance"],1)
if __name__=="__main__":
    if len(sys.argv)>1 and sys.argv[1]=="--compare":
        report=compare(json.loads(Path(sys.argv[2]).read_text()))
        Path(sys.argv[3]).write_text(json.dumps(report,ensure_ascii=False,indent=2))
    else:unittest.main()
