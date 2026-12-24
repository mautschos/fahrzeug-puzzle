"""Prüft die gezeichneten Szenen der Fehlersuche: Jeder mögliche Fehler muss deutlich sichtbar sein,
in seinem Trefferkreis liegen, und kein Kreis darf die Mitte eines anderen verdecken.

Aufruf (Server auf Port 8092 muss laufen, braucht Pillow und numpy):
  python tests/fehlersuche_szenen.py malen [basis-url]    im venv-playwright: malt alles nach tests/screens/fs/
  python tests/fehlersuche_szenen.py pruefen              mit dem normalen Python: vergleicht die Bilder
"""
import sys, pathlib, json
OUT = pathlib.Path(__file__).parent / "screens" / "fs"
if sys.argv[1] == "malen":
    from playwright.sync_api import sync_playwright
    base = (sys.argv[2] if len(sys.argv) > 2 else "http://localhost:8092/").rstrip("/") + "/"
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.webkit.launch(); p = b.new_page(viewport={"width": 800, "height": 600})
        p.goto(base + "css/app.css")
        p.set_content("""<body style="margin:0"><svg width="0" height="0" style="position:absolute"><defs><linearGradient id="fsHimmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7CC8F2"/><stop offset="1" stop-color="#D8F1FB"/></linearGradient></defs></svg><div id="b"></div>""")
        info = p.evaluate("base => import(base + 'js/fs-szenen.js').then(m => { window.SZ = m.SZENEN; return SZ.map(s => ({ id: s.id, fehler: s.fehler })); })", base)
        mal = "([i, ids]) => { const s = SZ[i]; document.getElementById('b').innerHTML = `<svg viewBox=\"0 -70 1600 1200\" width=\"800\" height=\"600\" style=\"display:block\">${s.zeichne(s.fehler.filter(f => ids.includes(f.id)))}</svg>`; }"
        for i, s in enumerate(info):
            alle = [f["id"] for f in s["fehler"]]
            for name, ids in [("0", []), ("alle", alle)] + [(x, [x]) for x in alle]:
                p.evaluate(mal, [i, ids]); p.screenshot(path=str(OUT / f"{s['id']}_{name}.png"))
        (OUT / "info.json").write_text(json.dumps(info), encoding="utf-8"); b.close()
else:
    import math, numpy as np
    from PIL import Image
    schlecht = 0; lade = lambda n: np.asarray(Image.open(OUT / (n + ".png")).convert("RGB")).astype(int)
    for s in json.loads((OUT / "info.json").read_text(encoding="utf-8")):
        a = lade(s["id"] + "_0"); yy, xx = np.mgrid[0:600, 0:800]
        for f in s["fehler"]:
            x, y, r = f["k"]; d = np.abs(lade(f"{s['id']}_{f['id']}") - a).max(-1) > 40
            ab = np.hypot(xx * 2 - x, yy * 2 - 70 - y); n = int(d.sum()); z = f.get('z', [0, 0, 0, 0]); X, Y = xx * 2, yy * 2 - 70
            drin = (ab <= r + 25) | ((X >= z[0]) & (X <= z[0] + z[2]) & (Y >= z[1]) & (Y <= z[1] + z[3])); innen = d[drin].sum() / max(1, n)
            m = []
            if n < 150: m.append(f"kaum sichtbar ({n} Punkte)")
            if innen < .85: m.append(f"nur {innen:.0%} im Kreis, Mitte {xx[d].mean()*2:.0f},{yy[d].mean()*2-70:.0f}" if n else "nichts")
            for g in s["fehler"]:
                if g is not f and math.hypot(g["k"][0] - x, g["k"][1] - y) < max(r, g["k"][2]) + 12: m.append("zu nah an " + g["id"])
            if m: schlecht += 1; print("FEHL", s["id"], f["id"], "; ".join(m))
        print(s["id"], len(s["fehler"]), "Fehler geprüft")
    print("alles ok" if not schlecht else f"{schlecht} Beanstandungen"); sys.exit(1 if schlecht else 0)
