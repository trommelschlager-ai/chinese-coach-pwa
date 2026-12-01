#!/usr/bin/env python3
"""Check approved HSK2 cover files before release to GitHub Pages."""
import json, hashlib, pathlib, struct, sys, re
root=pathlib.Path(__file__).resolve().parents[1]
manifest=json.loads((root/"assets/hsk2-approved-covers/manifest.json").read_text(encoding="utf-8"))
bad=[]
for item in manifest:
 p=root/item["path"]
 t=root/item["tail"]
 if not p.is_file():bad.append("missing image "+str(p));continue
 b=p.read_bytes()
 if not b.startswith(b"\x89PNG\r\n\x1a\n"):bad.append("not PNG "+str(p));continue
 w,h=struct.unpack(">II",b[16:24])
 if (w,h)!=(941,1672):bad.append(f"wrong image size: {p}, {w}x{h}")
 if hashlib.sha256(b).hexdigest()!=item["sha256"]:bad.append("image SHA mismatch "+str(p))
 if not t.is_file() or t.stat().st_size<1000:bad.append("missing/empty continuation "+str(t))
pages=[
"hsk2-about-me.html","hsk2-lesson1.html","hsk2-lesson3-work-study-preview.html",
"hsk2-lesson4-hobby-preview.html","hsk2-lesson5-friends-v2.html",
"hsk2-lesson6-yesterday-preview.html","hsk2-lesson7-future-preview.html",
"hsk2-lesson8-shop-preview.html","hsk2-lesson9-health-preview.html",
"hsk2-lesson10-relationships-preview.html"]
# Preserve historical poster hashes above, but test the actual jade lesson cover
# entry points rather than expecting the retired purple overlay to be mounted.
scenes=["approved-cover","day","work","hobby","friends","yesterday","future","shop","health","relationships"]
hashes=["de6a66d04b0ddef2bcad89a1df69bb60929d593a","caae6337a8945d126275178a93f6154c5ac61fc7","06466870b0001d88c3ee4025d5832efadb187d6d","83c7194aa061ed664d2e7939643d5aef91f715bd","0ee1cbb36db1953703696b6bdee4f0e5f38c2434","0cfa42c79a6b17f315e411e92e3f0e83c4906667","516a277b2058b62b54bef05b75f9ec6754f808c8","e591b0ff38d0deda858d1f53a3a8efbdc9b07165","e7efc4bed52b0a9a728e99763d2b0e59457b47c5","31e288f188aeddb8aae425cb7fdb5e981f8a71b3"]
story=(root/"assets/hsk2-storyboard-v439.js").read_text(encoding="utf-8")
jade=(root/"assets/hsk2-jade-course-v1.js").read_text(encoding="utf-8")
pack=json.loads((root/"assets/offline-pack.json").read_text(encoding="utf-8"))["files"]
if 'assets/hsk2-premium/'+chr(36)+'{scene}.webp' not in jade or 'jade-cover-art' not in jade:
 bad.append("shared jade cover renderer missing active scene artwork")
if len(manifest)!=10 or [x["lesson"] for x in manifest]!=list(range(1,11)):
 bad.append("historical manifest does not have ten ordered originals")
for i,p in enumerate(pages,1):
 txt=(root/p).read_text(encoding="utf-8")
 if not re.search(r"\{n:"+str(i)+r",[^}\n]*href:'\./"+re.escape(p)+r"(?:\?[^']*)?'",story):
  bad.append("catalog route missing or misnumbered: "+p)
 if "hsk2-jade-course-v1.css" not in txt:
  bad.append("current jade stylesheet missing: "+p)
 if i==1:
  if 'class="premium-cover-hero" src="./assets/hsk2-premium/approved-cover.webp"' not in txt:
   bad.append("About Me active cover missing")
 else:
  if not re.search(r"return window\.PandaGoJadeCover\(\{\s*number:\s*"+str(i)+r",[^}]*scene:\s*'"+scenes[i-1]+r"'",txt) or "hsk2-jade-course-v1.js" not in txt:
   bad.append("active jade cover mapping missing: "+p)
 asset="assets/hsk2-premium/"+scenes[i-1]+".webp"
 blob=(root/asset).read_bytes() if (root/asset).is_file() else b""
 if not blob or hashlib.sha1(("blob "+str(len(blob))+"\0").encode()+blob).hexdigest()!=hashes[i-1]:
  bad.append("active cover changed or missing: "+asset)
 if "./"+asset not in pack:bad.append("active cover missing from offline pack: "+asset)
print(f"HSK2: {len(manifest)} archived originals; {len(pages)} active jade cover mappings and exact scene hashes")
for error in bad:print("FAIL:",error,file=sys.stderr)
if bad:sys.exit(1)
print("SUCCESS: historical PNG hashes/dimensions, tails, active catalog routes, current artwork identity and offline coverage")
