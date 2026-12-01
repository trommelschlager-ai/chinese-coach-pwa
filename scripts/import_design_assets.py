"""Import approved images without rewriting bytes; all packs validated before writing."""
import hashlib, json, re, stat, struct, sys, zipfile
from pathlib import Path

LIMIT = 25 * 1024**2
NAME = re.compile(r"[a-z0-9][a-z0-9-]{0,79}\.(?:png|webp)")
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
            check(NAME.fullmatch(name) and name.rsplit(".",1)[0] == key and name not in files, "Invalid manifest name")
            data = z.read(name)
            check(len(data) <= 10 * 1024**2 and len(data) >= 33, "Invalid image size")
            if name.endswith(".png"):
                check(data[:8] == b"\x89PNG\r\n\x1a\n" and data[8:16] == b"\x00\x00\x00\x0dIHDR", "Not PNG")
                w, h = struct.unpack(">II", data[16:24])
            else:
                check(data[:4] == b"RIFF" and data[8:12] == b"WEBP" and int.from_bytes(data[4:8],"little")+8 == len(data), "Not WebP")
                kind=data[12:16]
                if kind == b"VP8X":
                    w,h=1+int.from_bytes(data[24:27],"little"),1+int.from_bytes(data[27:30],"little")
                elif kind == b"VP8L":
                    check(data[20]==47,"Invalid WebP lossless header")
                    bits=int.from_bytes(data[21:25],"little")
                    w,h=1+(bits&16383),1+((bits>>14)&16383)
                elif kind == b"VP8 ":
                    check(data[23:26]==b"\x9d\x01\x2a","Invalid WebP lossy header")
                    w,h=int.from_bytes(data[26:28],"little")&16383,int.from_bytes(data[28:30],"little")&16383
                else: raise ValueError("Unsupported WebP header")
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
        print(f"{folder.name}: {count} original images verified")
    print("Total:",sum(p[2] for p in plans))
if __name__ == "__main__":
    try: main()
    except Exception as exc:
        sys.exit("IMPORT FAILED: "+str(exc))
