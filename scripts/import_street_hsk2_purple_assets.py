#!/usr/bin/env python3
"""Import the exact user-approved lesson-one graphic bundle; never touch other lessons."""
import hashlib
import io
import json
import pathlib
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / "Panda-Street-HSK2-L01-asset-import.zip"
EXPECTED = "6eefcced24afb26f34e55decd5e609f3b488b4258457583cf70f637cddef8871"
PREFIXES = ("assets/panda-street-hsk2-purple/", "docs/design-lock/lesson1-purple/")
MANIFEST_PATH = ROOT / "docs/design-lock/lesson1-purple/asset-sha256.json"
def sha(data):
    return hashlib.sha256(data).hexdigest()
def allowed(name):
    p = pathlib.PurePosixPath(name)
    return (not p.is_absolute() and ".." not in p.parts and "\\" not in name
            and any(name.startswith(prefix) for prefix in PREFIXES)
            and p.suffix in (".png", ".webp"))
def validate_manifest(manifest):
    if not isinstance(manifest, dict) or len(manifest) != 39:
        raise SystemExit("Unexpected approved asset count")
    for name, digest in manifest.items():
        if not allowed(name) or not isinstance(digest, str) or len(digest) != 64:
            raise SystemExit("Unexpected asset manifest entry: " + name)
def verify(manifest):
    validate_manifest(manifest)
    for name, digest in manifest.items():
        p = ROOT / name
        if not p.is_file() or sha(p.read_bytes()) != digest:
            raise SystemExit("Missing or altered original: " + name)
    print("All 39 approved assets verified byte-for-byte")
if "--verify" in sys.argv:
    verify(json.loads(MANIFEST_PATH.read_text()))
    sys.exit(0)
raw = ARCHIVE.read_bytes()
if sha(raw) != EXPECTED:
    raise SystemExit("Incorrect archive: import stopped without changing any files")
with zipfile.ZipFile(io.BytesIO(raw)) as bundle:
    manifest = json.loads(bundle.read("SHA256SUMS.json"))
    validate_manifest(manifest)
    names = bundle.namelist()
    if len(names) != len(set(names)) or set(names) != set(manifest) | {"IMPORT.md", "SHA256SUMS.json"}:
        raise SystemExit("Unexpected archive members")
    validated = {}
    for name, digest in manifest.items():
        data = bundle.read(name)
        if sha(data) != digest:
            raise SystemExit("Incorrect image bytes: " + name)
        validated[name] = data
    for name, data in validated.items():
        dest = ROOT / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
verify(manifest)
