from pathlib import Path
import re

files = [
    Path("src/app/(tabs)/adhkar.tsx"),
    Path("src/app/(tabs)/quran.tsx"),
]

def recover(text):
    def fix(match):
        chunk = match.group(0)
        data = bytearray()

        try:
            for char in chunk:
                try:
                    data.extend(char.encode("cp1252"))
                except UnicodeEncodeError:
                    data.extend(char.encode("latin-1"))

            return data.decode("utf-8")
        except (UnicodeDecodeError, UnicodeEncodeError):
            return chunk

    return re.sub(r"[^\x00-\x7F]+", fix, text)

for file in files:
    if not file.exists():
        print(f"Not found: {file}")
        continue

    original = file.read_text(encoding="utf-8")
    backup = file.with_suffix(file.suffix + ".bak")
    backup.write_text(original, encoding="utf-8")

    repaired = recover(original)
    file.write_text(repaired, encoding="utf-8")

    print(f"Repaired: {file}")
    print(f"Backup: {backup}")

print("\nQuran JSON inspection:")
json_file = Path("assets/data/quran.json")

if json_file.exists():
    import json
    data = json.loads(json_file.read_text(encoding="utf-8-sig"))

    surahs = data.get("surahs") or data.get("data", {}).get("surahs", [])

    if surahs:
        print("First Surah:", surahs[0].get("name"))
        print("First Ayah:", surahs[0].get("ayahs", [{}])[0].get("text"))
    else:
        print("Unexpected Quran JSON structure")
else:
    print("Quran JSON file not found")
