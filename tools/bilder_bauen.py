"""Erzeugt App-Symbole und verkleinerte Vorschaubilder.

Aufruf:  C:\\Users\\weberm2\\Claude\\.venv-playwright\\Scripts\\python.exe tools/bilder_bauen.py
- icons/icon-180.png, -192, -512 (aus dem SVG unten)
- bilder/klein/<name>.jpg für jedes Bild in bilder/ (600 px breit)
- einmalig: bilder/feuerwehr-zeichnung.jpg aus der Skizze (falls noch nicht da)
"""
import pathlib, re, base64
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SKIZZE = pathlib.Path(r"C:\Users\weberm2\OneDrive - Mittelrhein-Verlag GmbH\7 Privat\Puzzle-App\skizze-schlicht.html")

ICON = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBD3AA"/><stop offset="1" stop-color="#D6B485"/></linearGradient></defs>
<rect width="100" height="100" fill="url(#w)"/>
<path d="M24 30 H42 C40 22 44 17 50 17 S60 22 58 30 H76 V48 C84 46 89 50 89 56 S84 66 76 64 V82 H24 Z" fill="#D8392E"/>
<path d="M24 30 H42 C40 22 44 17 50 17 S60 22 58 30 H76 V48 C84 46 89 50 89 56 S84 66 76 64 V82 H24 Z" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/>
<rect x="33" y="44" width="34" height="18" rx="3" fill="#fff" fill-opacity=".9"/>
<circle cx="40" cy="66" r="6" fill="#2B2927"/><circle cx="60" cy="66" r="6" fill="#2B2927"/>
<circle cx="40" cy="66" r="2.4" fill="#ccc"/><circle cx="60" cy="66" r="2.4" fill="#ccc"/>
</svg>"""

with sync_playwright() as pw:
    b = pw.chromium.launch() if False else pw.webkit.launch()
    pg = b.new_page()
    (ROOT / "icons").mkdir(exist_ok=True)
    for s in (180, 192, 512):
        pg.set_viewport_size({"width": s, "height": s})
        pg.set_content(f'<body style="margin:0">{ICON.replace("<svg ", f"<svg width={s} height={s} ", 1)}</body>')
        pg.screenshot(path=str(ROOT / "icons" / f"icon-{s}.png"))

    ziel = ROOT / "bilder" / "feuerwehr-zeichnung.jpg"
    if not ziel.exists() and SKIZZE.exists():
        html = SKIZZE.read_text(encoding="utf-8")
        defs = re.search(r'<svg width="0" height="0".*?</svg>', html, re.S).group(0)
        pg.set_viewport_size({"width": 2000, "height": 1600})
        pg.set_content(f'<body style="margin:0">{defs}<svg width="2000" height="1600" viewBox="0 0 500 400" style="display:block"><use href="#scene" width="500" height="400"/></svg></body>')
        pg.screenshot(path=str(ziel), type="jpeg", quality=90)

    (ROOT / "bilder" / "klein").mkdir(exist_ok=True)
    for f in sorted((ROOT / "bilder").glob("*.jpg")):
        k = ROOT / "bilder" / "klein" / f.name
        if k.exists() and k.stat().st_mtime >= f.stat().st_mtime:
            continue
        data = base64.b64encode(f.read_bytes()).decode()
        pg.set_viewport_size({"width": 600, "height": 450})
        pg.set_content(f'<body style="margin:0"><img src="data:image/jpeg;base64,{data}" style="width:600px;height:450px;object-fit:cover;display:block"></body>')
        pg.wait_for_timeout(100)
        pg.screenshot(path=str(k), type="jpeg", quality=82)
        print("klein:", k.name)
    b.close()
print("fertig")
