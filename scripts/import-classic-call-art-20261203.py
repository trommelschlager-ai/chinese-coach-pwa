"""Import only the exact seven user-reference crops from the expected ZIP."""
import hashlib
import pathlib
import zipfile

root = pathlib.Path(__file__).resolve().parents[1]
dest = root / "assets/panda-ai-call-art-20261203"
archive = dest / "Panda_AI_call_art.zip"
expected = "e1baf35f3614c3e2cbe60f33f3ff551b0b203c82174fe7f30e4486016935c72b"
names = {"conversation-hero.webp", "incoming-hero.webp", "wave.webp", "answer.webp", "decline.webp", "speak.webp", "hangup.webp", "manifest.json"}
if not archive.is_file():
    raise SystemExit("Reference ZIP not uploaded")
if archive.stat().st_size != 285524 or hashlib.sha256(archive.read_bytes()).hexdigest() != expected:
    raise SystemExit("Unexpected reference ZIP bytes")
with zipfile.ZipFile(archive) as z:
    if len(z.infolist()) != len(names) or set(z.namelist()) != names:
        raise SystemExit("Unexpected reference entries")
    data = {n: z.read(n) for n in names}
    if any(len(v) > 400000 for v in data.values()):
        raise SystemExit("Oversize crop")
    for n, v in data.items():
        (dest / n).write_bytes(v)
print("Imported 7 exact reference crops and manifest")
