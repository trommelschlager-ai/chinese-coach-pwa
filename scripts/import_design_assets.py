"""Import approved PNGs without rewriting bytes; all packs validated before writing."""
import hashlib, json, re, stat, struct, sys, zipfile
from pathlib import Path

LIMIT = 25 * 1024**2
NAME = re.compile(r"[a-z0-9][a-z0-9-]{0,79}\.png")
PACK = re.compile(r"[a-z0-9][a-z0-9-]{0,79}")
def check(ok, msg):
    if not ok: raise ValueError(msg)
def sha(data): return hashlib.sha256(data).hexdigest()
def validate(path):
    check(PACK.fullmatch(path.stem), "Invalid pack name")
    check(path.stat().st_size <= LIMIT, "Archive too large")
    with zipfile.ZipFile(path) as z:
        entries = z.infolist()
        names = [e.filename for e in entries]
        check(2 <= len(entries) <= 102 and len(set(names)) == len(names), "Duplicate or excessive entries")
        check(sum(e.file_size for e in entries) <= 50 * 1024**2, "Uncompressed limit exceeded")
        for e in entries:
            check(not e.is_dir() and not stat.S_ISLNK(e.external_attr >> 16), "Non-regular member")
            check(e.filename in ("manifest.json", "README.txt") or NAME.fullmatch(e.filename), "Unsafe path or file type")
        check("manifest.json" in names, "Missing manifest")
        check(z.getinfo("manifest.json").file_size <= 256 * 1024, "Manifest too large")
        manifest = json.loads(z.read("manifest.json"))
        check(isinstance(manifest, dict) and manifest, "Empty manifest")
        files = {}
        for key, meta in manifest.items():
            name = meta["file"]
            check(NAME.fullmatch(name) and name == key + ".png" and name not in files, "Invalid manifest name")
            data = z.read(name)
            check(len(data) <= 10 * 1024**2 and len(data) >= 33, "Invalid image size")
            check(data[:8] == b"\x89PNG\r\n\x1a\n" and data[8:16] == b"\x00\x00\x00\x0dIHDR", "Not PNG")
            w, h = struct.unpack(">II", data[16:24])
            check(0 < w <= 8192 and 0 < h <= 8192 and (w,h) == (meta["width"],meta["height"]), "Dimension mismatch")
            check(sha(data) == meta["sha256"], "Checksum mismatch: " + name)
            files[name] = data
        check(set(names) - {"manifest.json","README.txt"} == set(files), "Unlisted files")
        return files, manifest

def main():
    root = Path.cwd()
    incoming = root / "design-import/incoming"
    dest = root / "docs/design-lock/references"
    plans = []
    for path in sorted(incoming.glob("*.zip")):
        files, manifest = validate(path)
        folder = dest / path.stem
        for parent in (root/"docs",root/"docs/design-lock",dest,folder):
            check(not parent.is_symlink(), "Symlink destination")
        files["manifest.json"] = (json.dumps(manifest, ensure_ascii=False, indent=2)+"\n").encode()
        files["import-report.json"] = (json.dumps({"archive_sha256":sha(path.read_bytes()),"verified_images":len(manifest),"status":"verified"},indent=2)+"\n").encode()
        for name,data in files.items():
            target=folder/name
            check(not target.is_symlink(), "Symlink destination")
            check(not target.exists() or target.read_bytes() == data, "Refusing to overwrite: "+str(target))
        plans.append((folder,files,len(manifest)))
    check(bool(plans), "No ZIP packages")
    for folder,files,count in plans:
        folder.mkdir(parents=True,exist_ok=True)
        for name,data in files.items(): (folder/name).write_bytes(data)
        print(f"{folder.name}: {count} original PNGs verified")
    print("Total:",sum(p[2] for p in plans))
if __name__ == "__main__":
    try: main()
    except Exception as exc:
        sys.exit("IMPORT FAILED: "+str(exc))
