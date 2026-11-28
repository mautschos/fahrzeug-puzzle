"""Durchschnittsfarbe je Bild nach bilder/farben.json (Kachel zeigt sie sofort, bis das Bild da ist).
Nach neuen Bildern einmal laufen lassen:  python tools/farben.py"""
import json, pathlib
from PIL import Image
R = pathlib.Path(__file__).resolve().parent.parent
k = json.loads((R / "bilder/katalog.json").read_text(encoding="utf-8"))
f = {}
for b in k["bilder"]:
    q = R / (b.get("klein") or b["datei"])
    if q.exists():
        r, g, bl = Image.open(q).convert("RGB").resize((1, 1), Image.LANCZOS).getpixel((0, 0)); f[b["id"]] = "#%02X%02X%02X" % (r, g, bl)
(R / "bilder/farben.json").write_text(json.dumps(f, indent=0) + "\n", encoding="utf-8")
print(len(f), "Farben")
