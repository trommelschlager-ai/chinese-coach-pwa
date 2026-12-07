"""Durable opt-in public teaching audio archive. No expiry or automatic eviction.
Only enable when rights for retaining and reusing provider output are established.
The database must be on a backed-up persistent disk, not a transient deployment.
"""
import hashlib
import json
import sqlite3
import unicodedata
from contextlib import closing
from pathlib import Path

def read_catalog(path):
    line = next(s for s in Path(path).read_text(encoding="utf-8").splitlines() if s.startswith("const phrases="))
    return frozenset(json.loads(line.removeprefix("const phrases=").removesuffix(";")))

class VoiceArchive:
    def __init__(self, path, phrases, max_bytes=512*1024*1024):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.phrases = frozenset(phrases)
        self.max_bytes = max_bytes
        with closing(self.connect()) as db, db:
            db.execute("CREATE TABLE IF NOT EXISTS clips (key TEXT PRIMARY KEY, audio BLOB NOT NULL)")
    def connect(self):
        return sqlite3.connect(self.path, timeout=5)
    def key(self, provider, mode, profile, text):
        text = unicodedata.normalize("NFC", text).strip()
        if text not in self.phrases:
            return None
        raw = json.dumps([provider, mode, list(profile), text], ensure_ascii=False, separators=(",", ":"))
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()
    def get(self, key):
        if not key:
            return None
        with closing(self.connect()) as db:
            row = db.execute("SELECT audio FROM clips WHERE key=?", (key,)).fetchone()
            return bytes(row[0]) if row else None
    def save(self, key, audio):
        if not key or not audio or len(audio)>2*1024*1024:
            return "skipped"
        with closing(self.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            if db.execute("SELECT 1 FROM clips WHERE key=?", (key,)).fetchone():
                return "exists"
            total = db.execute("SELECT COALESCE(SUM(length(audio)),0) FROM clips").fetchone()[0]
            if total+len(audio)>self.max_bytes:
                return "full"
            db.execute("INSERT INTO clips(key,audio) VALUES(?,?)", (key, bytes(audio)))
            return "saved"
