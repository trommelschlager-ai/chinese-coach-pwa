#!/usr/bin/env python3
"""Import the exact owner-provided 107-clip package, on a dedicated QA branch."""
import collections
import hashlib
import io
import json
import re
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PACKAGE_SHA = "0048316501906d69d81b4201c677a2a35cb09f0951c9fdbd1cb850ab5759b453"
BATCHES = [
    (4, "panda_street_lesson4_10_clips.zip", "top0o5", 10, "phrases"),
    (5, "panda_street_lesson5_11_clips.zip", "GI0CrW", 11, "phrases"),
    (6, "panda_street_lesson6_6_clips.zip", "9hio8i", 6, "phrases"),
    (7, "panda_street_lesson7_8_clips.zip", "jeAWNj", 8, "phrases"),
    (4, "panda_street_lesson4_18_examples.zip", "BzzfZv", 18, "examples"),
    (5, "panda_street_lesson5_18_examples.zip", "w2eRDg", 18, "examples"),
    (6, "panda_street_lesson6_18_examples_corrected.zip", "wSk1eg", 18, "examples"),
    (7, "panda_street_lesson7_18_examples_corrected.zip", "buo6lj", 18, "examples"),
]
REGISTRY = ROOT / "assets/panda-street-voice-v20261125.js"
PACK = ROOT / "assets/offline-pack.json"
SW = ROOT / "sw.js"
def require(ok, message):
    if not ok:
        raise ValueError(message)
def main():
    package = Path(sys.argv[1])
    require(hashlib.sha256(package.read_bytes()).hexdigest() == PACKAGE_SHA, "Unexpected package SHA256")
    expected = collections.defaultdict(list)
    lesson = None
    for line in (ROOT / "docs/panda-street-hsk1-lessons4-7-audio.md").read_text().splitlines():
        match = re.match(r"## Урок (\d+)", line)
        if match:
            lesson = int(match[1])
        if lesson in (4,5,6,7) and line.startswith("- "):
            expected[lesson].append(line[2:].split(" — ", 1)[0])
    actual = collections.defaultdict(list)
    jobs = []
    with zipfile.ZipFile(package) as outer, tempfile.TemporaryDirectory() as temp:
        require(outer.testzip() is None, "Package CRC failed")
        for lesson, archive, suffix, count, kind in BATCHES:
            source = "luvvoice.com-20261129-" + suffix + ".mp3"
            payload = outer.read("batches/" + archive)
            with zipfile.ZipFile(io.BytesIO(payload)) as inner:
                rows = json.loads(inner.read("manifest.json"))
                require(len(rows) == count and inner.testzip() is None, "Batch count or CRC failed: " + archive)
                actual[lesson].extend(r["expected_text"] for r in rows)
            a = Path(temp) / archive
            o = Path(temp) / source
            a.write_bytes(payload)
            o.write_bytes(outer.read("originals/" + source))
            name = f"lesson{lesson}-{kind}-20261129"
            jobs.append((lesson, name, a, o))
        require(actual == expected and sum(map(len, actual.values())) == 107, "Audio text manifest differs from lesson queue")
        before = REGISTRY.stat().st_size
        for lesson, name, a, o in jobs:
            subprocess.run([sys.executable, str(ROOT / "scripts/import-panda-street-audio.py"),
                "--lesson", str(lesson), "--batch", name, str(a), str(o)], cwd=ROOT, check=True)
        subprocess.run([sys.executable, str(ROOT / "scripts/import-panda-street-audio.py"), "--check"], cwd=ROOT, check=True)
        raw = REGISTRY.read_text()
        batches = json.loads(re.search(r"/\* street-audio-batches \*/(.*?)/\* end street-audio-batches \*/", raw, re.S)[1])
        clips = [c for _, name, _, _ in jobs for c in batches[name]["clips"]]
        require(len(clips) == 107 and len({c["src"] for c in clips}) == 107, "Incomplete import")
        pack = json.loads(PACK.read_text())
        added = [c for c in clips if c["src"] not in pack["files"]]
        pack["files"].extend(c["src"] for c in added)
        pack["bytes"] += sum(c["bytes"] for c in added) + REGISTRY.stat().st_size - before
        PACK.write_text(json.dumps(pack, ensure_ascii=False, indent=2) + "\n")
        sw = SW.read_text()
        if "-street-audio107" not in sw.splitlines()[0]:
            sw, n = re.subn(r"^(const CACHE='[^']+)';", r"\1-street-audio107';", sw, count=1)
            require(n == 1, "Cache marker not found")
            SW.write_text(sw)
    print("PASS 107 exact text mappings, eight sources, MP3 integrity and offline pack")
if __name__ == "__main__":
    main()
