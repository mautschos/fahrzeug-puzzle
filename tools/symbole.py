"""App-Symbol (weißes Puzzleteil auf Koralle) und Startbilder fürs iPad rendern.
Aufruf: C:\\Users\\weberm2\\Claude\\.venv-playwright\\Scripts\\python.exe tools/symbole.py"""
import pathlib
from playwright.sync_api import sync_playwright

R = pathlib.Path(__file__).resolve().parent.parent
TEIL = "M20 20H40C40 28 44 30 50 30S60 28 60 20H80V40C88 40 90 44 90 50S88 60 80 60V80H60C60 72 56 70 50 70S40 72 40 80H20V60C12 60 10 56 10 50S12 40 20 40Z"
KORALLE, HELL = "#FF6B5B", "#F5F3EE"

def svg(teil=1.08, rund=0):
    # rund: Ecken für das Startbild (dort liegt das Symbol frei auf hellem Grund)
    bg = f'<rect width="100" height="100" rx="{rund}" fill="{KORALLE}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{bg}<g transform="translate(50 50) scale({teil}) translate(-50 -50)"><path d="{TEIL}" fill="#fff"/></g></svg>'

SYMBOLE = [("icon-180.png", 180, 1.08), ("icon-192.png", 192, 1.08), ("icon-512.png", 512, 1.08), ("icon-512-maskable.png", 512, .86)]
# iPad quer (Bildpunkte): 11" Pro/Air, 12,9" Pro, 10,9"/10,2", mini, 13" M4, 11" M4
START = [(2388, 1668), (2732, 2048), (2360, 1640), (2160, 1620), (2266, 1488), (2752, 2064), (2420, 1668)]

with sync_playwright() as pw:
    b = pw.webkit.launch()
    for name, px, teil in SYMBOLE:
        p = b.new_page(viewport={"width": px, "height": px})
        p.set_content(f'<html><body style="margin:0">{svg(teil).replace("<svg ", f"<svg width={px} height={px} ")}</body></html>')
        p.screenshot(path=str(R / "icons" / name), omit_background=False); p.close(); print(name)
    for w, h in START:
        p = b.new_page(viewport={"width": w, "height": h})
        z = round(h * .2)
        p.set_content(f'<html><body style="margin:0;background:{HELL};display:grid;place-items:center;height:100vh">'
                      f'<div style="width:{z}px;height:{z}px;filter:drop-shadow(0 {z*.05}px {z*.12}px rgba(31,42,54,.18))">{svg(1.08, 22.5).replace("<svg ", f"<svg width={z} height={z} ")}</div></body></html>')
        p.screenshot(path=str(R / "icons" / f"start-{w}x{h}.png")); p.close(); print("start", w, h)
    b.close()
