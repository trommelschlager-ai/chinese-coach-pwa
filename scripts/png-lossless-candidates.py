#!/usr/bin/env python3
"""Read-only, lossless PNG recompression candidates. No original is overwritten."""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import zlib

SIGNATURE = b"\x89PNG\r\n\x1a\n"


def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xffffffff)


def parse(blob):
    if not blob.startswith(SIGNATURE):
        raise ValueError("not PNG")
    pos = len(SIGNATURE)
    chunks = []
    while pos < len(blob):
        if pos + 12 > len(blob):
            raise ValueError("truncated chunk")
        n = struct.unpack_from(">I", blob, pos)[0]
        end = pos + 12 + n
        if end > len(blob):
            raise ValueError("truncated data")
        kind, data = blob[pos+4:pos+8], blob[pos+8:end-4]
        if chunk(kind, data) != blob[pos:end]:
            raise ValueError("invalid CRC")
        chunks.append((kind, data))
        pos = end
    kinds = [k for k, _ in chunks]
    if not kinds or kinds[0] != b"IHDR" or kinds[-1] != b"IEND" or kinds.count(b"IEND") != 1:
        raise ValueError("invalid PNG structure")
    ids = [i for i,k in enumerate(kinds) if k == b"IDAT"]
    if not ids or ids != list(range(ids[0], ids[-1]+1)):
        raise ValueError("invalid IDAT sequence")
    return chunks


def fingerprint(chunks):
    packed = b"".join(d for k,d in chunks if k == b"IDAT")
    stream = zlib.decompressobj()
    raw = stream.decompress(packed) + stream.flush()
    if not stream.eof or stream.unused_data or stream.unconsumed_tail:
        raise ValueError("invalid zlib stream")
    return raw, [(k,d) for k,d in chunks if k != b"IDAT"]


def optimize(blob):
    chunks = parse(blob)
    if any(k in (b"acTL", b"fcTL", b"fdAT", b"dSIG") for k,_ in chunks):
        return blob
    raw, metadata = fingerprint(chunks)
    best = blob
    for strategy in (zlib.Z_DEFAULT_STRATEGY, zlib.Z_FILTERED, zlib.Z_RLE):
        comp = zlib.compressobj(9, zlib.DEFLATED, 15, 9, strategy)
        encoded = comp.compress(raw) + comp.flush()
        out = bytearray(SIGNATURE)
        written = False
        for kind, data in chunks:
            if kind == b"IDAT":
                if not written:
                    out.extend(chunk(kind, encoded))
                    written = True
            else:
                out.extend(chunk(kind, data))
        candidate = bytes(out)
        if len(candidate) < len(best):
            if fingerprint(parse(candidate)) != (raw, metadata):
                raise ValueError("decoded stream or metadata mismatch")
            best = candidate
    return best


def self_test():
    header = struct.pack(">IIBBBBB", 64, 64, 8, 6, 0, 0, 0)
    scanlines = (b"\x00" + bytes([40, 100, 220, 128])*64)*64
    source = SIGNATURE + chunk(b"IHDR", header) + chunk(b"tEXt", b"Note\x00test") + chunk(b"IDAT", zlib.compress(scanlines, 0)) + chunk(b"IEND", b"")
    candidate = optimize(source)
    assert len(candidate) < len(source)
    assert fingerprint(parse(source)) == fingerprint(parse(candidate))
    assert optimize(candidate) == candidate
    try:
        optimize(source[:-1])
    except ValueError:
        pass
    else:
        raise AssertionError("corruption accepted")
    print("PNG lossless self-test passed")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=Path("."))
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--min-bytes", type=int, default=1000000)
    args = parser.parse_args()
    self_test()
    root = args.root.resolve()
    out = args.out.resolve()
    if out == root or out.is_relative_to(root / "assets") or out.is_relative_to(root / "street-hsk2-lesson1-preview"):
        raise ValueError("candidate output must not overwrite assets")
    manifest = json.loads((root / "assets/offline-pack.json").read_text(encoding="utf-8"))
    paths = sorted({p.split("?")[0].split("#")[0].removeprefix("./") for p in manifest["files"]})
    rows = []
    for path in paths:
        src = (root / path).resolve()
        if not src.is_relative_to(root) or not path.lower().endswith(".png"):
            continue
        if not src.is_file() or src.stat().st_size < args.min_bytes:
            continue
        data = src.read_bytes()
        candidate = optimize(data)
        saved = len(data) - len(candidate)
        row = {"path": path, "before": len(data), "after": len(candidate), "saved": saved,
               "original_sha256": hashlib.sha256(data).hexdigest(),
               "candidate_sha256": hashlib.sha256(candidate).hexdigest()}
        if saved > 0:
            dst = out / "candidates" / path
            dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_bytes(candidate)
        rows.append(row)
        print(json.dumps(row, ensure_ascii=False))
    out.mkdir(parents=True, exist_ok=True)
    (out / "report.json").write_text(json.dumps({"files": rows, "saved": sum(r["saved"] for r in rows)}, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
