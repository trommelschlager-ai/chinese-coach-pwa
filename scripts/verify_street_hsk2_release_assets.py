#!/usr/bin/env python3
"""Read-only release evidence: staged review assets and complete offline pilot."""
from pathlib import Path
import hashlib, json, subprocess, zipfile

ROOT = Path(__file__).resolve().parents[1]
def sha(data):
    return hashlib.sha256(data).hexdigest()
review = ROOT / "docs/street-hsk2-audio-review/lesson1-20261201"
report = json.loads((review/"import-report.json").read_text())
expected = json.loads((ROOT/"street-hsk2-audio-import/expected.json").read_text())
source = review/"original/luvvoice.com-20261201-Nghw6S.mp3"
assert report["status"]=="imported_pending_review" and report["count"]==31
assert len(report["clips"])==len(expected["items"])==31
assert sha(source.read_bytes())==report["source_sha256"]==expected["source_sha256"]
archive=ROOT/"street-hsk2-audio-import/incoming/Panda_Street_HSK2_L01_31_audio_review.zip"
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    assert z.read("original/"+source.name)==source.read_bytes()
    for item,want in zip(report["clips"],expected["items"]):
        assert item["id"]==want["id"] and item["zh"]==want["zh"]
        assert item["status"]=="pending_text_tone_review"
        assert item["src"]=="clips/"+item["id"]+".mp3"
        file=review/item["src"]
        data=file.read_bytes()
        assert sha(data)==item["sha256"]
        assert data==z.read(item["src"])
        subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(file),"-f","null","-"],check=True)
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(source),"-f","null","-"],check=True)
assert len(list((review/"clips").glob("*.mp3")))==31
assert (review/"index.html").read_text().count("<audio controls")==31
pack=json.loads((ROOT/"assets/offline-pack.json").read_text())["files"]
required=[
  "panda-street-hsk2-pilot.html",
  "assets/panda-street-hsk2-design-lock-v1.css",
  "assets/panda-street-hsk2-lesson1-flow.mjs",
  "assets/panda-street-hsk2-lesson1-content.mjs",
  "assets/panda-street-hsk2-dialogue-v1.mjs",
  "assets/panda-street-hsk2-writing-v1.mjs",
  "assets/panda-street-hsk2-lesson1-v1.json",
  "assets/panda-street-hsk2-reference-art-v1.mjs",
  "docs/design-lock/references/hsk2-v1-part-01/03-listening.png",
  "docs/design-lock/references/hsk2-v1-part-01/04-tones.png",
  "docs/design-lock/references/hsk2-v1-part-02/05-messages.png",
  "docs/design-lock/references/hsk2-v1-part-02/08-recap.png",
  "docs/design-lock/references/hsk2-v1-part-01/02a-phrases.png",
  "docs/design-lock/references/hsk2-v1-part-01/02b-secrets.png",
  "docs/design-lock/references/hsk2-v1-part-01/02c-builder.png",
  "docs/design-lock/references/hsk2-v1-part-01/02d-practice.png",
  "assets/panda-street-hsk2-lesson1-flow.mjs?v=20261202h",
  "assets/panda-street-hsk2-design-lock-v1.css?v=20261202h",
  "assets/panda-street-approved-male-mp3-v1.mjs",
  "assets/hanzi-data/忙.json",
  "assets/hanzi-data/累.json",
  "assets/hanzi-data/近.json",
  "assets/panda-street-male-voice-v1/05.mp3",
  "assets/panda-street-male-voice-v1/06.mp3",
  "docs/design-lock/references/hsk2-v1-part-01/00-cover.png",
  "docs/design-lock/references/hsk2-v1-part-01/01-words.png",
  "docs/design-lock/references/hsk2-v1-part-02/07-challenge.png",
  "docs/design-lock/references/hsk2-v1-part-02/06-original-user-call.webp",
  "docs/design-lock/references/hsk2-v1-part-02/06a-incoming.png",
  "assets/vendor/hanzi-writer.min.js",
  "assets/hanzi-data/ARPHICPL.TXT",
  "assets/panda-street-male-voice-v1/01.mp3",
  "assets/panda-street-male-voice-v1/02.mp3",
  "assets/panda-street-male-voice-v1/03.mp3",
  "assets/panda-street-voice-v20261125/08.mp3",
  "assets/panda-street-voice-v20261125/19.mp3",
  "assets/panda-street-voice-v20261125/25.mp3",
  "assets/panda-street-voice-v20261125/07.mp3",
  "assets/panda-street-voice-v20261125/26.mp3",
  "assets/panda-street-voice-v20261125/31.mp3",
  "assets/panda-street-voice-v20261125/33.mp3",
  "assets/panda-street-voice-v20261125/09.mp3",
  "assets/panda-street-voice-v20261125/27.mp3",
  "assets/panda-street-voice-v20261125/29.mp3",
  "assets/panda-street-voice-v20261125/57.mp3"
]
for path in required:
    assert (ROOT/path.split("?")[0]).is_file(), "Missing runtime file: "+path
    assert "./"+path in pack, "Missing exact offline URL: "+path
flow=(ROOT/"assets/panda-street-hsk2-lesson1-flow.mjs").read_text()
registry=(ROOT/"assets/panda-street-approved-male-mp3-v1.mjs").read_text()
assert "docs/street-hsk2-audio-review/" not in flow+registry
assert not any("street-hsk2-audio-review/" in path for path in pack), "Unreviewed voices must not enter learning download"
print("PASS: 31 pending clips and original, exact archive/manifest bytes, full MP3 decoding; pilot offline dependencies; native review boundary intact.")

# Owner approved implementation of pack01; staged 31-clip review stays isolated.
import re
registry=(ROOT/"assets/panda-street-voice-v20261125.js").read_text()
batch=json.loads(re.search(r"/\* street-audio-batches \*/(.*?)/\* end street-audio-batches \*/",registry,re.S)[1])["hsk2-pack01-20261202"]
manifest=json.loads((ROOT/"assets/panda-street-audio/hsk2-pack01-20261202/manifest.json").read_text())
assert len(batch["clips"])==len(manifest)==15
assert len({c["src"] for c in batch["clips"]})==15
for row,clip in zip(manifest,batch["clips"]):
    assert clip["file"]==row["file"] and clip["hanzi"]==row["text"] and clip["role"]=="male"
    data=(ROOT/clip["src"]).read_bytes()
    assert len(data)==clip["bytes"] and sha(data)==clip["sha256"]
    assert clip["src"] in pack
    pcm=subprocess.run(["ffmpeg","-v","error","-xerror","-i","pipe:0","-map","0:a:0","-ac","1","-ar","12000","-f","s16le","pipe:1"],input=data,check=True,capture_output=True).stdout
    assert any(pcm) and abs(len(pcm)/24000-clip["seconds"])<=.05,clip["file"]
assert "./assets/panda-street-hsk2-lesson1-flow.mjs?v=20261202h-pack01" in pack
assert "lookupPack01(text)" in flow
print("PASS: pack01, 15 exact MP3 and offline references; original 31 pending-review clips remain isolated.")
