"""Import one exact, unapproved HSK2 L01 recording batch. Never modify playback registry."""
import hashlib
import html
import json
from pathlib import Path
import re
import subprocess
import zipfile

ARCHIVE = Path("street-hsk2-audio-import/incoming/Panda_Street_HSK2_L01_31_audio_review.zip")
DEST = Path("docs/street-hsk2-audio-review/lesson1-20261201")
EXPECTED = json.loads(Path("street-hsk2-audio-import/expected.json").read_text(encoding="utf-8"))
def require(ok, message):
    if not ok:
        raise ValueError(message)
def sha(data):
    return hashlib.sha256(data).hexdigest()
def norm(text):
    return re.sub(r"[\s，。！？、,.?!]", "", text)
def check_mp3(data):
    result = subprocess.run(["ffmpeg","-v","error","-f","mp3","-i","pipe:0","-f","null","-"],input=data,capture_output=True)
    require(result.returncode == 0 and not result.stderr, "MP3 decode error")
def main():
    if not ARCHIVE.exists():
        print("No incoming archive; no changes.")
        return
    require(ARCHIVE.stat().st_size < 5_000_000, "Archive too large")
    with zipfile.ZipFile(ARCHIVE) as z:
        info = z.infolist()
        source = "original/" + EXPECTED["source"]
        names = {source, "manifest.json"} | {"clips/"+x["id"]+".mp3" for x in EXPECTED["items"]}
        require(len(info) == len(names) and set(z.namelist()) == names, "Unexpected archive entries")
        require(sum(x.file_size for x in info) < 10_000_000, "Expanded archive too large")
        require(z.testzip() is None, "ZIP CRC error")
        m = json.loads(z.read("manifest.json"))
        original = z.read(source)
        require(m["source"] == EXPECTED["source"] and sha(original) == m["source_sha256"] == EXPECTED["source_sha256"], "Original SHA mismatch")
        require(m["voice_profile_reported"] == EXPECTED["voice_profile_reported"], "Profile mismatch")
        require(len(m["clips"]) == len(EXPECTED["items"]), "Wrong clip count")
        check_mp3(original)
        files = {source: original, "manifest.json": z.read("manifest.json")}
        report = []
        last_end = 0
        for clip, expected in zip(m["clips"], EXPECTED["items"]):
            cid = expected["id"]
            require(clip["id"] == cid and clip["file"] == cid+".mp3", "Clip ID mismatch")
            require(norm(clip["hanzi"]) == norm(expected["zh"]), "Label mismatch")
            require(clip["status"] == "pending_text_tone_review", "Unexpected approval")
            start, end = clip["source_start"], clip["source_end"]
            require(last_end <= start < end <= 54, "Invalid source timing")
            last_end = end
            name = "clips/"+clip["file"]
            data = z.read(name)
            require(sha(data) == clip["sha256"], "Clip SHA mismatch: "+cid)
            check_mp3(data)
            files[name] = data
            report.append({**expected, "src":name,"sha256":sha(data),"status":"pending_text_tone_review"})
        def esc(s): return html.escape(str(s),quote=True)
        cards = "".join("<article><small>"+esc(x["id"])+"</small><h2 lang='zh-CN'>"+esc(x["zh"])+"</h2><p>"+esc(x["py"])+" · "+esc(x["ru"])+"</p><audio controls preload='none' src='"+esc(x["src"])+"'></audio></article>" for x in report)
        page = """<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Panda Street HSK2 — проверка 31 записи</title><style>body{font:17px system-ui;background:#f8e9d4;color:#302219;margin:12px auto;padding:10px;max-width:540px}article{padding:14px;background:white;border-radius:12px;margin:12px 0}h2{font-size:30px;margin:5px 0}audio{width:100%}small{color:#785f49}</style><h1>Проверка озвучки / 录音校对</h1><p>31 запись. Технический импорт не является подтверждением текста, тонов или тембра. 请逐条检查文字、声调和自然度。</p>"""+cards+"</html>"
        files["index.html"] = page.encode("utf-8")
        files["import-report.json"] = (json.dumps({"source_sha256":sha(original),"count":len(report),"status":"imported_pending_review","clips":report},ensure_ascii=False,indent=2)+"\n").encode("utf-8")
    # Validate entire batch before writing; never replace different bytes.
    for name,data in files.items():
        target = DEST/name
        require(not target.exists() or target.read_bytes() == data, "Refusing to overwrite: "+name)
    for name,data in files.items():
        target = DEST/name
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_bytes(data)
    print("Imported 31 SHA-verified, decodable clips; text and tone review pending.")
if __name__ == "__main__":
    main()
