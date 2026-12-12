"""خوارزمي: توليد ملفات تجربة الصوت بالموديل الرابع.
يقرا المفتاح من ملف مشروع البودكاست (ما بينسخه)، ويحفظ النتائج في private\\voice\\tests."""
import json, os, sys, urllib.request, urllib.error
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]                       # ...\عمران
OUT = ROOT / "private" / "voice" / "tests"
ENV = Path(r"C:\Users\ambsa\Documents\grow-english-vera-oscar\generator\.env")
VOICE_FILE = HERE / "voice_id.txt"

def api_key():
    for line in ENV.read_text(encoding="utf-8").splitlines():
        if line.strip().startswith("ELEVENLABS_API_KEY="):
            return line.split("=", 1)[1].strip().strip('"').strip("'")
    sys.exit("Key not found in " + str(ENV))

def voice_id():
    if VOICE_FILE.exists() and VOICE_FILE.read_text().strip():
        return VOICE_FILE.read_text().strip()
    v = input("Paste the Voice ID and press Enter: ").strip()
    if not v: sys.exit("No Voice ID.")
    VOICE_FILE.write_text(v)
    return v

def main():
    cfg = json.loads((HERE / "tests.json").read_text(encoding="utf-8"))
    key, vid = api_key(), voice_id()
    OUT.mkdir(parents=True, exist_ok=True)
    ok = 0
    for t in cfg["tests"]:
        dst = OUT / (t["id"] + ("-" + cfg["version"] if cfg.get("version") else "") + ".mp3")
        if dst.exists():
            print("skip (exists):", dst.name); ok += 1; continue
        payload = {"text": t["text"], "model_id": t.get("model_id", cfg["model_id"]), "voice_settings": t.get("voice_settings", cfg["voice_settings"])}
        if cfg.get("previous_text"): payload["previous_text"] = cfg["previous_text"]
        body = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            f"https://api.elevenlabs.io/v1/text-to-speech/{vid}?output_format=mp3_44100_192",
            data=body, method="POST",
            headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg"})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                dst.write_bytes(r.read())
            print("OK:", dst.name); ok += 1
        except urllib.error.HTTPError as e:
            print("FAILED:", t["id"], e.code, e.read().decode("utf-8", "replace")[:400])
            if e.code in (401, 403, 404): break
    print(f"\nDone: {ok}/{len(cfg['tests'])} files in {OUT}")

if __name__ == "__main__":
    main()
