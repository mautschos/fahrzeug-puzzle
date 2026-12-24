"""iPad-Test der App in WebKit (Technik hinter Safari) mit iPad-Pro-Profil.

Aufruf (lokaler Server auf Port 8092 muss laufen, z. B.  python -m http.server 8092):
  C:\\Users\\weberm2\\Claude\\.venv-playwright\\Scripts\\python.exe tests/ipad_test.py [basis-url]

Nur wenn alles grün ist, wird gepusht. Bildschirmfotos: tests/screens/ (nicht im Repo).
Grenzen: kein Ton (fehlt in WebKit für Windows), keine echten Wischgesten.
"""
import sys, pathlib, time
from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8092/").rstrip("/") + "/"
OUT = pathlib.Path(__file__).parent / "screens"; OUT.mkdir(exist_ok=True)
results = []
def check(name, ok, detail=""):
    results.append((name, bool(ok))); print(("OK   " if ok else "FEHL ") + name + (f"  ({detail})" if detail else ""))

GEOM = "() => { const p = window.__puzzle; return p ? p.G : null; }"

def solve(page, limit=None):
    n = 0
    for _ in range(400):
        h = page.query_selector_all("#s-puzzle .pc:not(.placed):not(.gone)")
        if not h or (limit is not None and n >= limit): break
        el = h[0]
        t = page.evaluate("""el => { const P = window.__puzzle, p = P.pieces.find(x => x.el === el), [tx, ty] = P.target(p), G = P.G,
            r = P.sec.getBoundingClientRect(), lift = Math.max(G.F * 0.12, G.v * 3.5); return [r.left + tx, r.top + ty + lift]; }""", el)
        el.evaluate("e => e.scrollIntoView({block:'center'})"); page.wait_for_timeout(30)
        b = el.bounding_box()
        page.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2); page.mouse.down()
        page.mouse.move(b["x"] + b["width"] / 2 - 30, b["y"] + b["height"] / 2, steps=2)
        page.mouse.move(t[0], t[1], steps=6); page.mouse.up(); page.wait_for_timeout(20)
        n += 1
    return n

def fs_tippe(page, f, seite):   # Fehler in einem der beiden Bilder antippen
    b = page.locator(f"#{seite} > svg").bounding_box()
    page.touchscreen.tap(b["x"] + f["k"][0] / 1600 * b["width"], b["y"] + (f["k"][1] + 70) / 1200 * b["height"])

def hold(page, sel, ms=2400):
    b = page.locator(sel).bounding_box()
    page.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2); page.mouse.down(); page.wait_for_timeout(ms); page.mouse.up()

with sync_playwright() as pw:
    dev = pw.devices["iPad Pro 11 landscape"]
    browser = pw.webkit.launch()
    ctx = browser.new_context(**dev, reduced_motion="reduce")   # Übergänge aus; eigener Test unten
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
    page.goto(BASE, wait_until="networkidle"); page.wait_for_timeout(400)
    # Erst-Hand hier aus (eigener Test unten), sonst scrollt ihr Tipp die Leiste mitten im Ziehen
    page.evaluate("localStorage.setItem('fahrzeug-puzzle.v1', JSON.stringify({ handGezeigt: 1 }))"); page.goto(BASE, wait_until="networkidle"); page.wait_for_timeout(300)
    # Puzzle-Objekt für den Test sichtbar machen (nur im Test)
    page.evaluate("""() => import('./js/puzzle.js').then(m => { const C = m.Puzzle.prototype.layout;
        m.Puzzle.prototype.layout = function () { window.__puzzle = this; return C.call(this); }; })""")

    # Willkommen: erster Bildschirm, ohne Sprache, zwei Karten, nichts angefangen
    check("Willkommen: erster Bildschirm", page.is_visible("#s-willkommen") and not page.is_visible("#s-start"))
    check("Willkommen: Gruß ohne Namen", page.inner_text("#s-willkommen .gruss").strip() == "Hallo du!", page.inner_text("#s-willkommen .gruss"))
    check("Willkommen: keine Sprache, kein Lautsprecher", page.evaluate("!document.querySelector('.sprich,[aria-label=Vorlesen]') && !/speechSynthesis|SpeechSynthesisUtterance/.test([...document.scripts].map(s => s.textContent).join(''))"))
    check("Willkommen: Sterne 0, keine Weiter-Knöpfe", page.inner_text("#wSterne") == "0" and not page.is_visible("#wPzWeiter") and not page.is_visible("#wMbWeiter"))
    page.screenshot(path=str(OUT / "a0_willkommen.png"))
    page.tap("#wPuzzle"); page.wait_for_timeout(250)
    check("Start: Tagespuzzle groß vorne", page.is_visible("#feed .tile.today img"))
    n_tiles = page.evaluate("document.querySelectorAll('#feed .tile').length")
    nk = page.evaluate("fetch('bilder/katalog.json').then(r => r.json()).then(k => k.bilder.length)")
    check("Start: alle Puzzles in einer Liste", n_tiles == nk, f"{n_tiles} Kacheln")
    kats = page.evaluate("""() => fetch('bilder/katalog.json').then(r => r.json()).then(k => { const m = Object.fromEntries(k.bilder.map(b => [b.name + '|' + b.kat, b.kat]));
        return [...document.querySelectorAll('#feed .tile:not(.today)')].slice(0, 8).map(e => k.bilder.find(b => b.name === e.getAttribute('aria-label')).kat); })""")
    check("Start: gemischt", len(set(kats)) >= 6, ",".join(kats))
    sz = page.evaluate("[...document.querySelectorAll('#feed .tile:not(.today)')].slice(0, 10).map(e => [e.getBoundingClientRect().width, e.getBoundingClientRect().height])")
    check("Start: Kacheln quadratisch und gleich", all(abs(w - h) < 1.5 and abs(w - sz[0][0]) < 1.5 for w, h in sz), f"{sz[0][0]:.0f} px")
    page.evaluate("document.getElementById('feed').scrollBy(0, 600)"); page.wait_for_timeout(150)
    check("Start: Liste scrollt", page.evaluate("document.getElementById('feed').scrollTop") > 100)
    page.evaluate("document.getElementById('feed').scrollTop = 0")
    page.screenshot(path=str(OUT / "a1_start.png"))

    # Bild -> Teile wählen
    page.tap("#feed .tile:nth-child(2)"); page.wait_for_timeout(250)
    check("Teile wählen: 3 Stufen mit Zahl", page.evaluate("[...document.querySelectorAll('#selOpts .pz b')].map(e => e.textContent).join()") == "48,96,150")
    page.tap("#selOpts .pz:nth-child(2)"); page.wait_for_timeout(250)
    px = page.evaluate("""() => { const c = document.getElementById('selGrid'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n; }""")
    check("Teile wählen: Raster auf dem Bild", px > 1000 and page.is_visible("#s-select") and page.is_visible("#selOpts .pz.on"), f"{px} Pixel, 96er gewählt")
    page.screenshot(path=str(OUT / "a2_teile.png"))

    # 48 Teile, 3 legen, nach Hause, weiterpuzzeln
    page.tap("#selOpts .pz:nth-child(1)"); page.tap("#bGo"); page.wait_for_timeout(600)
    check("Puzzle mit 48 Teilen", page.evaluate("document.querySelectorAll('#s-puzzle .pc').length") == 48)
    solve(page, 3)
    check("3 Teile eingerastet", page.evaluate("document.querySelectorAll('.pc.placed').length") == 3)
    page.screenshot(path=str(OUT / "a3_puzzle.png"))
    page.tap("#bHome"); page.wait_for_timeout(200)
    check("Start zeigt Fortschritt am angefangenen Bild", page.is_visible("#feed .tile:nth-child(2) .mark.ring"))
    page.tap("#feed .tile:nth-child(2)"); page.wait_for_timeout(200)
    check("Weiterpuzzeln-Knopf da", page.is_visible("#selResume"))
    page.tap("#selResume"); page.wait_for_timeout(600)
    check("Stand wiederhergestellt (3 gelegt)", page.evaluate("document.querySelectorAll('.pc.placed').length") == 3)

    # Zweiter Finger darf das gezogene Teil nicht übernehmen
    zf = page.evaluate("""async () => { const P = window.__puzzle, p = P.pieces.find(x => !x.placed && !x.tray) || P.pieces.find(x => !x.placed), el = p.el, b = el.getBoundingClientRect();
        const ev = (t, id, X, Y) => (t == 'pointerdown' ? el : window).dispatchEvent(new PointerEvent(t, {pointerId:id, pointerType:'touch', clientX:X, clientY:Y, bubbles:true, isPrimary:id==1}));
        const w = ms => new Promise(z => setTimeout(z, ms)), x = b.left + b.width/2, y = b.top + b.height/2;
        ev('pointerdown', 1, x, y); await w(260); for (let i=1;i<=4;i++){ ev('pointermove', 1, x - i*15, y); await w(16); }
        const fx = p.fx; window.dispatchEvent(new PointerEvent('pointermove', {pointerId:2, pointerType:'touch', clientX:100, clientY:700, bubbles:true}));
        window.dispatchEvent(new PointerEvent('pointerup', {pointerId:2, pointerType:'touch', clientX:100, clientY:700, bubbles:true}));
        const ok = Math.abs(p.fx - fx) < 1e-6 && !!P.drag; ev('pointerup', 1, x - 60, y); await w(300); return ok; }""")
    check("Zweiter Finger stört nicht", zf)

    # Hilfen
    page.tap("#bEdge"); page.wait_for_timeout(200)
    n_edge = page.evaluate("document.querySelectorAll('#trayScroll .pc').length")
    page.tap("#bEdge"); page.wait_for_timeout(200)
    check("Randteile-Filter", 0 < n_edge < 25, f"{n_edge} Randteile in der Leiste")
    page.tap("#bHint"); page.wait_for_timeout(300)
    check("Tipp leuchtet", page.evaluate("document.getElementById('glow').classList.contains('on')"))

    # Fertig lösen -> Feier
    solve(page); page.wait_for_timeout(700)
    check("Puzzle fertig", page.evaluate("document.getElementById('s-puzzle').classList.contains('done')"))
    page.wait_for_timeout(2200)
    check("Weniger Bewegung: keine Ballons", page.evaluate("!document.querySelector('#balloons .bal')"))

    check("Fertig-Bildschirm ohne Drucker", page.query_selector("#doneBar #bPrint") is None)
    page.wait_for_timeout(3200)
    check("Weiter-Knopf erscheint", page.evaluate("getComputedStyle(document.getElementById('doneBar')).opacity") == "1")

    # Album, dort PDF über Drucker (gedrückt halten)
    page.tap("#bHome"); page.wait_for_timeout(200)
    page.tap("#bAlbum"); page.wait_for_timeout(200)
    check("Album enthält das Puzzle", page.evaluate("document.querySelectorAll('#albumGrid .tile.geschafft').length") == 1)
    check("Garage: fehlende Bilder als Umrisse", page.evaluate("document.querySelectorAll('#albumGrid .tile.offen').length") == nk - 1)
    check("Garage: Teilezahl am geschafften Bild", page.evaluate("document.querySelector('#albumGrid .tile.geschafft .zahl').textContent") == "48")
    page.tap("#albumGrid .tile.geschafft"); page.wait_for_timeout(300)
    hold(page, "#bAlbumPrint")
    page.wait_for_selector("#pShare:not([disabled])", timeout=8000)
    check("PDF-Blatt vorbereitet", page.is_visible("#pShare"))
    pdf = page.evaluate("""async () => { const m = await import('./js/pdf.js'); const i = new Image(); i.src = 'bilder/feuerwehr-04.jpg'; await i.decode();
        const b = await m.machePdf({ img: i, titel: 'Geschafft!', zeilen: ['Feuerwehrauto · 24 Teile', 'gepuzzelt am 28.11.2026 von Test Ä'], fuss: 'Foto: Test, CC BY-SA 4.0, Wikimedia Commons (verkleinert). https://commons.wikimedia.org/wiki/File:Test.jpg' });
        const t = new TextDecoder('latin1').decode(new Uint8Array(await b.arrayBuffer())); return [t.slice(0, 8), b.size, t.includes('CC BY-SA 4.0')]; }""")
    check("PDF gültig mit Bildnachweis", pdf[0].startswith("%PDF-1.4") and pdf[1] > 20000 and pdf[2], f"{pdf[1]} Bytes")
    page.screenshot(path=str(OUT / "a5_pdf.png"))
    page.tap("#pClose"); page.tap("#bAlbumClose")
    page.click("#s-album [data-go=start]")
    page.tap("#bAlbum"); page.wait_for_timeout(200); check("Album öffnet ohne alte Großansicht", page.evaluate("document.getElementById('albumBig').hidden")); page.click("#s-album [data-go=start]")

    # Mehrfachtippen auf Start erzeugt nur ein Puzzle
    page.tap("#feed .tile:nth-child(5)"); page.wait_for_timeout(200); page.tap("#selOpts .pz:nth-child(1)")
    page.evaluate("() => { const b = document.getElementById('bGo'); b.click(); b.click(); b.click(); }"); page.wait_for_timeout(1200)
    check("Dreifach-Tipp: genau ein Puzzle", page.evaluate("document.querySelectorAll('#s-puzzle .pc').length") == 48)
    page.tap("#bHome"); page.wait_for_timeout(200)

    # 150 Teile: Aufbauzeit
    page.tap("#feed .tile.today"); page.wait_for_timeout(200)
    page.tap("#selOpts .pz:last-child"); t0 = time.time(); page.tap("#bGo"); page.wait_for_function("document.querySelectorAll('#s-puzzle .pc').length === 150"); dt = time.time() - t0
    check("150 Teile bauen sich schnell auf", dt < 3, f"{dt:.2f} s")
    page.wait_for_timeout(800)
    check("150er: Leiste sichtbar, nicht im Fertig-Zustand", not page.evaluate("document.getElementById('s-puzzle').classList.contains('done')"))
    page.screenshot(path=str(OUT / "a6_150.png"))
    page.tap("#bHome")

    # Magnetbau: Auswahl, ein Modell Schritt für Schritt bauen, Stern in der Auswahl
    # Willkommen mit angefangenem Puzzle: Weiter-Knopf macht direkt dort weiter
    page.tap("#feed .tile:nth-child(3)"); page.wait_for_timeout(200); page.tap("#selOpts .pz:nth-child(1)"); page.tap("#bGo"); page.wait_for_timeout(600)
    solve(page, 2); page.tap("#bHome"); page.wait_for_timeout(200)
    page.tap("#bStartBack"); page.wait_for_timeout(200)
    check("Willkommen: Weiter-Knopf am Puzzle", page.is_visible("#wPzWeiter") and page.is_visible("#wPzWeiter img"))
    check("Willkommen: Sterne zählen geschaffte Puzzles", page.inner_text("#wSterne") == str(page.evaluate("Object.keys(JSON.parse(localStorage.getItem('fahrzeug-puzzle.v1')).done).length")))
    page.screenshot(path=str(OUT / "a8_willkommen_weiter.png"))
    page.tap("#wPzWeiter"); page.wait_for_timeout(700)
    check("Weiter-Knopf: Puzzle mit Stand (2 gelegt)", page.is_visible("#s-puzzle") and page.evaluate("document.querySelectorAll('.pc.placed').length") == 2)
    page.tap("#bHome"); page.wait_for_timeout(200); page.tap("#bStartBack"); page.wait_for_timeout(200)
    page.tap("#wMagnet"); page.wait_for_timeout(400)
    n_mb = page.evaluate("document.querySelectorAll('#mbGrid .mbt').length")
    check("Magnetbau: Auswahl mit allen Modellen", page.is_visible("#s-mbwahl") and n_mb == page.evaluate("window.MB.MODELLE.length") and n_mb >= 60, f"{n_mb} Modelle")
    check("Magnetbau: leichte Modelle zuerst", page.evaluate("[...document.querySelectorAll('#mbGrid .mbt')].map(e => window.MB.MODELLE.find(m => m.id === e.dataset.id).d).every((d, i, a) => !i || a[i-1] <= d)"))
    check("Magnetbau: Kacheln in Szenen, ohne Schwierigkeits-Punkte", page.evaluate("[...document.querySelectorAll('#mbGrid .mbt')].every(e => /sz-[a-z]+/.test(e.className)) && !document.querySelector('.mbd')"))
    check("Magnetbau: Kacheln zeigen das Modell", page.evaluate("[...document.querySelectorAll('#mbGrid .mbt')].every(e => e.querySelectorAll('svg polygon').length > 3)"))
    page.screenshot(path=str(OUT / "c1_magnet_wahl.png"))
    page.tap("#mbGrid .mbt:nth-child(1)"); page.wait_for_timeout(300)
    check("Magnetbau: Übersicht mit Teileliste", page.is_visible("#s-mbbau") and page.evaluate("document.querySelectorAll('#mbSide .row').length") >= 1)
    page.screenshot(path=str(OUT / "c2_magnet_uebersicht.png"))
    page.tap("#mbGo"); page.wait_for_timeout(300)
    check("Magnetbau: Schritt 1 zeigt 1–4 Teile und den Umriss", 1 <= page.evaluate("document.querySelectorAll('#mbSide .pi').length") <= 4 and page.evaluate("document.querySelectorAll('#mbView .ghost').length") > 0)
    page.tap("#mbGo"); page.wait_for_timeout(300)
    page.screenshot(path=str(OUT / "c3_magnet_schritt.png"))
    page.tap("#mbBk"); page.wait_for_timeout(200)
    check("Magnetbau: Schritt zurück", page.evaluate("window.MB.cur") == 0)
    # Drehen mit dem Finger
    vor = page.inner_html("#mbView")
    sb = page.locator("#mbStage").bounding_box(); page.mouse.move(sb["x"] + 200, sb["y"] + 300); page.mouse.down(); page.mouse.move(sb["x"] + 400, sb["y"] + 300, steps=5); page.mouse.up()
    check("Magnetbau: Modell dreht mit dem Finger", page.inner_html("#mbView") != vor)
    while page.evaluate("window.MB.cur < window.MB.MODELLE.find(m => m.id === document.querySelector('#mbGrid .mbt').dataset.id).steps.length"):
        page.tap("#mbGo"); page.wait_for_timeout(60)
    page.wait_for_timeout(500)
    check("Magnetbau: fertig mit Sternen", page.evaluate("document.querySelectorAll('#mbSide .mbstars svg').length") == 3)
    page.screenshot(path=str(OUT / "c4_magnet_fertig.png"))
    page.tap("#mbGo"); page.wait_for_timeout(300)
    check("Magnetbau: Stern am gebauten Modell", page.is_visible("#mbGrid .mbt:nth-child(1) .mark.star"))
    check("Magnetbau: Stand gespeichert", page.evaluate("Object.keys(JSON.parse(localStorage.getItem('fahrzeug-puzzle.v1')).mb.done).length") == 1)
    # alle Modelle einmal ganz und in jedem Schritt zeichnen
    alle = page.evaluate("""() => { const f = []; for (const m of window.MB.MODELLE) { window.MB.start(m.id);
        for (let i = 0; i <= m.steps.length; i++) { window.MB.cur = i; if (!document.querySelector('#mbView svg polygon') && i) f.push(m.id + ':' + i); } } return f; }""")
    check("Magnetbau: alle Modelle in jedem Schritt zeichenbar", not alle, ", ".join(alle[:3]))
    big = page.evaluate("window.MB.MODELLE.reduce((b, m, i, a) => m.steps.flat().length > a[b].steps.flat().length ? i : b, 0)")
    page.evaluate(f"window.MB.start(window.MB.MODELLE[{big}].id)"); page.evaluate(f"window.MB.cur = Math.floor(window.MB.MODELLE[{big}].steps.length / 2)"); page.wait_for_timeout(300)
    page.screenshot(path=str(OUT / "c5_magnet_gross.png"))
    halb = page.evaluate("window.MB.cur")
    page.tap("#mbBack"); page.wait_for_timeout(200)
    page.click("#s-mbwahl [data-go=willkommen]"); page.wait_for_timeout(200)
    check("Magnetbau: zurück zum Willkommen", page.is_visible("#s-willkommen"))
    check("Willkommen: Weiter-Knopf am Magnetbau", page.is_visible("#wMbWeiter") and page.evaluate("document.querySelectorAll('#wMbWeiter svg polygon').length") > 3)
    check("Willkommen: Sterne = Puzzles + Modelle", page.inner_text("#wSterne") == str(page.evaluate("(s => Object.keys(s.done).length + Object.keys(s.mb.done).length)(JSON.parse(localStorage.getItem('fahrzeug-puzzle.v1')))")))
    page.screenshot(path=str(OUT / "c6_willkommen_weiter.png"))
    page.tap("#wMbWeiter"); page.wait_for_timeout(300)
    check("Weiterbauen: richtiges Modell und Schritt", page.is_visible("#s-mbbau") and page.evaluate("window.MB.cur") == halb, f"Schritt {halb}")
    page.tap("#mbBack"); page.wait_for_timeout(200); page.click("#s-mbwahl [data-go=willkommen]"); page.wait_for_timeout(200)

    # Fehlersuche: alle sechs Szenen durchspielen, Anzahl wächst 3 -> 6
    check("Willkommen: drei Spiele", page.locator("#s-willkommen .spiel:visible").count() == 3)
    st0 = int(page.inner_text("#wSterne")); page.tap("#wFehler"); page.wait_for_timeout(200)
    gem = page.evaluate("['fsLinks', 'fsRechts'].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, r.width / r.height]; }).concat([[innerWidth, innerHeight]])")
    check("Fehlersuche: Bilder nebeneinander, 4:3, ganz im Bild", abs(gem[0][4] - 4 / 3) < .03 and gem[0][2] < gem[1][0] and gem[0][0] >= 0 and gem[1][2] <= gem[2][0] and gem[1][3] < gem[2][1], f"{gem[0][2] - gem[0][0]:.0f} px breit")
    b = page.locator("#fsRechts > svg").bounding_box(); zahl = []; szenen = []
    page.touchscreen.tap(b["x"] + b["width"] * .5, b["y"] + b["height"] * .985); page.wait_for_timeout(50)
    check("Fehlersuche: Danebentippen zählt nicht", page.locator("#fsLupen .da").count() == 0)
    page.tap("#fsTipp"); page.wait_for_timeout(60)
    check("Fehlersuche: Lampe zeigt die Stelle in beiden Bildern", page.locator("#s-fehler .tipp").count() == 2)
    alle_ok = True
    for runde in range(6):
        fe = page.evaluate("FS.an.map(f => ({ id: f.id, k: f.k }))"); zahl.append(len(fe)); szenen.append(page.evaluate("FS.szene"))
        page.screenshot(path=str(OUT / f"d{runde}_fehler_{szenen[-1]}.png"))
        for i, f in enumerate(fe):
            fs_tippe(page, f, "fsLinks" if i % 2 else "fsRechts"); page.wait_for_timeout(30)
            if page.locator("#fsLupen .da").count() != i + 1: alle_ok = False; print("     nicht getroffen:", szenen[-1], f)
        if not page.is_visible("#fsWeiter"): alle_ok = False; break
        page.tap("#fsWeiter"); page.wait_for_timeout(100)
    check("Fehlersuche: jeder Fehler in jeder Szene antippbar", alle_ok)
    check("Fehlersuche: sechs verschiedene Szenen", len(set(szenen)) == 6, ", ".join(szenen))
    check("Fehlersuche: wächst von 3 auf 6", zahl == [3, 3, 3, 6, 6, 6], str(zahl))
    page.tap("#s-fehler [data-go=willkommen]"); page.wait_for_timeout(200)
    check("Fehlersuche: Sterne auf dem Willkommen", int(page.inner_text("#wSterne")) == st0 + 6)
    page.screenshot(path=str(OUT / "d7_willkommen_drei.png"))
    page.evaluate("(() => { const s = JSON.parse(localStorage.getItem('fahrzeug-puzzle.v1')); window.__fsn = s.fs.n; })()")
    check("Fehlersuche: Stand gespeichert", page.evaluate("window.__fsn") == 6)

    # Eltern-Bereich
    hold(page, "#bGear")
    page.click("#s-parents .seg[data-h=fs] [data-v='10']")
    check("Eltern: Fehler je Bild einstellbar", page.evaluate("JSON.parse(localStorage.getItem('fahrzeug-puzzle.v1')).settings.hilfen.fs") == 10)
    check("Eltern-Bereich öffnet nach Halten", page.is_visible("#s-parents"))
    nk = page.evaluate("document.querySelectorAll('#pCredits li').length")
    nb = page.evaluate("fetch('bilder/katalog.json').then(r => r.json()).then(k => k.bilder.filter(b => /^https:/.test(b.quelle)).length)")
    check("Bildnachweis für jedes Foto", nk == nb and nk > 0, f"{nk} Nachweise")
    page.wait_for_timeout(400)
    check("Eltern: Status zu Offline und Speicher", "…" not in page.inner_text("#pOffStat") + page.inner_text("#pPersist"), page.inner_text("#pOffStat") + " / " + page.inner_text("#pPersist"))
    page.screenshot(path=str(OUT / "a7_eltern.png"))
    alb = "JSON.parse(localStorage.getItem('fahrzeug-puzzle.v1')).album.length"
    vorher = page.evaluate(alb)
    page.click("#pReset"); page.wait_for_timeout(100)
    check("Zurücksetzen fragt erst nach", page.evaluate(alb) == vorher and "Nochmal" in page.inner_text("#pReset"))
    page.click("#pReset"); page.wait_for_timeout(100)
    check("Zurücksetzen nach zweitem Tippen", page.evaluate(alb) == 0 and vorher >= 1)
    bad_img = page.evaluate("""() => fetch('bilder/katalog.json').then(r => r.json()).then(async k => {
        const fehl = []; for (const b of k.bilder) for (const u of [b.datei, b.klein]) { const r = await fetch(u, {method: 'HEAD'}); if (!r.ok) fehl.push(u); } return fehl; })""")
    check("Alle Bilddateien vorhanden", not bad_img, ", ".join(bad_img[:3]))
    page.click("#s-parents [data-go=willkommen]")
    check("Eltern: zurück zum Willkommen", page.is_visible("#s-willkommen"))
    page.tap("#wFehler"); page.wait_for_timeout(150)
    lu = page.evaluate("(() => { const l = [...document.querySelectorAll('#fsLupen i')].map(e => e.getBoundingClientRect()); return [l.length, l[0].left, l[l.length - 1].right, innerWidth]; })()")
    check("Fehlersuche: 10 Fehler, Lupen passen nebeneinander", lu[0] == 10 and lu[1] > 0 and lu[2] < lu[3] * .9, str([round(x) for x in lu]))
    page.tap("#s-fehler [data-go=willkommen]"); page.wait_for_timeout(150)

    # Eigene Bilder: hinzufügen, puzzeln, nach Neuladen noch da, entfernen
    nkat = page.evaluate("fetch('bilder/katalog.json').then(r => r.json()).then(k => k.bilder.length)")
    testbild = (pathlib.Path(__file__).parent.parent / "bilder" / "autos-03.jpg").read_bytes()
    hold(page, "#bGear")
    check("Eigene Bilder: anfangs leer", page.is_visible("#pEigenLeer") and page.locator("#pEigenListe .zeile").count() == 0)
    page.set_input_files("#pEigen", files=[{"name": "01 Testbild Wiese.jpg", "mimeType": "image/jpeg", "buffer": testbild}])
    page.wait_for_selector("#pEigenListe .zeile.eigen", timeout=10000)
    check("Eigene Bilder: in der Liste mit Namen", page.input_value("#pEigenListe input") == "Testbild Wiese" and not page.is_visible("#pEigenLeer"), page.input_value("#pEigenListe input"))
    page.screenshot(path=str(OUT / "a8_eigene.png"))
    page.click("#s-parents [data-go=willkommen]"); page.tap("#wPuzzle"); page.wait_for_timeout(300)
    check("Eigene Bilder: Kachel im Start", page.locator("#feed .tile").count() == nkat + 1 and page.is_visible("#feed .tile[data-id^=eigen-] img"))
    page.tap("#feed .tile[data-id^=eigen-]"); page.wait_for_timeout(300); page.tap("#bGo"); page.wait_for_timeout(1200)
    check("Eigene Bilder: lässt sich puzzeln", page.is_visible("#s-puzzle") and page.evaluate("document.querySelectorAll('#s-puzzle .pc').length") >= 48)
    page.tap("#bHome"); page.wait_for_timeout(300)
    page.goto(BASE, wait_until="networkidle"); page.wait_for_timeout(500); page.tap("#wPuzzle"); page.wait_for_timeout(300)
    check("Eigene Bilder: nach Neuladen noch da", page.locator("#feed .tile[data-id^=eigen-]").count() == 1)
    page.click("#bStartBack"); page.wait_for_timeout(200)
    hold(page, "#bGear"); page.click("#pEigenListe .weg"); page.wait_for_timeout(100)
    check("Eigene Bilder: Entfernen fragt erst nach", page.locator("#pEigenListe .zeile").count() == 1)
    page.click("#pEigenListe .weg"); page.wait_for_timeout(400)
    check("Eigene Bilder: entfernt", page.locator("#pEigenListe .zeile").count() == 0 and page.evaluate("!document.querySelector('#feed .tile[data-id^=eigen-]')"))
    page.click("#s-parents [data-go=willkommen]")

    # Hochformat
    page.set_viewport_size({"width": 834, "height": 1194}); page.wait_for_timeout(300)
    check("Hochformat: Dreh-Hinweis", page.is_visible("#rotate"))
    page.set_viewport_size({"width": 1194, "height": 834})

    # Übergänge mit Bewegung: Kachel -> Auswahl -> Brett -> Teile in die Leiste, danach bedienbar
    c2 = browser.new_context(**dev); p2 = c2.new_page()
    p2.on("pageerror", lambda e: errors.append("pageerror (Übergang): " + str(e)))
    p2.goto(BASE, wait_until="networkidle"); p2.wait_for_timeout(300)
    p2.tap("#wPuzzle"); p2.wait_for_timeout(200)
    p2.tap("#feed .tile.today"); p2.wait_for_timeout(120)
    check("Übergang: Kachel fliegt zur Auswahl", p2.evaluate("document.querySelectorAll('.klon').length") == 1)
    p2.wait_for_timeout(700)
    check("Übergang: danach Auswahl sauber", p2.evaluate("!document.querySelector('.klon') && document.getElementById('s-start').hidden && getComputedStyle(document.getElementById('selImg')).opacity === '1'"))
    p2.evaluate("document.querySelector('#selOpts .pz:nth-child(2)').click()"); p2.wait_for_timeout(100); p2.tap("#bGo"); p2.wait_for_timeout(700)
    check("Übergang: 96 Teile, Einstieg läuft", p2.evaluate("document.querySelectorAll('#s-puzzle .pc').length === 96 && document.getElementById('s-puzzle').classList.contains('intro')"))
    p2.wait_for_timeout(2600)
    check("Übergang: fertig, Teile in der Leiste, bedienbar", p2.evaluate("""!document.getElementById('s-puzzle').classList.contains('intro') && !document.querySelector('.klon')
        && document.getElementById('s-select').hidden && document.querySelectorAll('#trayScroll .pc').length === 96
        && [...document.querySelectorAll('#trayScroll .pc')].every(e => e.style.visibility === '' && e.getAnimations().every(a => a.id === 'wig'))"""))
    p2.wait_for_timeout(700)
    check("Erstes Puzzle: Hand zeigt, wie es geht", p2.evaluate("!!document.querySelector('#s-puzzle .hand')"))
    p2.wait_for_timeout(4600)
    check("Hand verschwindet wieder", p2.evaluate("!document.querySelector('#s-puzzle .hand')"))
    p2.tap("#bHome"); p2.wait_for_timeout(120)
    check("Rückweg: Brett schrumpft zur Kachel", p2.evaluate("document.querySelectorAll('.klon').length") == 1)
    p2.wait_for_timeout(700)
    check("Übergang: zurück zum Start ohne Reste", p2.evaluate("!document.querySelector('.klon') && !document.getElementById('s-start').hidden"))
    # Garage: blasses Bild antippen öffnet die Teile-Wahl
    p2.tap("#bAlbum"); p2.wait_for_timeout(200); p2.locator("#albumGrid .tile.offen").nth(3).tap(); p2.wait_for_timeout(800)
    check("Garage: Umriss öffnet Teile-Wahl", p2.evaluate("!document.getElementById('s-select').hidden && document.getElementById('s-album').hidden && !document.querySelector('.klon')"))
    # Hilfe: dasselbe Teil zweimal danebengelegt -> sein Platz leuchtet
    p2.evaluate("document.querySelector('#selOpts .pz:nth-child(1)').click()"); p2.wait_for_timeout(50); p2.tap("#bGo"); p2.wait_for_timeout(2600)
    bb = p2.locator("#board").bounding_box(); mx, my = bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2
    pb = p2.locator("#trayScroll .pc").first.bounding_box()
    p2.mouse.move(pb["x"] + pb["width"] / 2, pb["y"] + pb["height"] / 2); p2.mouse.down(); p2.mouse.move(mx, my, steps=8); p2.mouse.up(); p2.wait_for_timeout(400)
    lose = p2.locator("#layer .pc:not(.placed)").first.bounding_box()
    p2.mouse.move(lose["x"] + lose["width"] / 2, lose["y"] + lose["height"] / 2); p2.mouse.down(); p2.mouse.move(mx + 40, my + 30, steps=6); p2.mouse.up(); p2.wait_for_timeout(600)
    check("Zweimal daneben: Platz leuchtet nicht (vorerst aus)", not p2.evaluate("document.getElementById('glow').classList.contains('on')"))
    # Feier (mit Bewegung): Feuerwerk über dem Brett, Weiter-Knopf erscheint, nichts blockiert die Knöpfe
    p2.evaluate("""async () => { const m = await import('/js/puzzle.js'), C = m.Puzzle.prototype.layout;
        m.Puzzle.prototype.layout = function () { window.__puzzle = this; return C.call(this); }; window.dispatchEvent(new Event('resize')); }"""); p2.wait_for_timeout(400)
    solve(p2); p2.wait_for_timeout(1500)
    check("Feier: Feuerwerk läuft", p2.evaluate("window.FEST.rockets.length + window.FEST.parts.length") > 0)
    check("Feier: keine Vollbild-Szene", p2.evaluate("!document.querySelector('#s-puzzle .fz') && !document.getElementById('s-puzzle').classList.contains('szene')"))
    p2.screenshot(path=str(OUT / "b9_feier.png"))
    p2.wait_for_timeout(2500)
    oben = p2.evaluate("""() => { const b = document.getElementById('bNext').getBoundingClientRect(), h = document.getElementById('bHome').getBoundingClientRect();
        const t = (r) => document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return [t(b).closest('#bNext') !== null, t(h).closest('#bHome') !== null]; }""")
    check("Feier: Weiter und Haus antippbar", all(oben), str(oben))
    # nächstes Puzzle: Ballons, Knöpfe bleiben frei, ein Ballon platzt
    p2.tap("#bNext"); p2.wait_for_timeout(2800); p2.tap("#selOpts .pz:nth-child(1)") if p2.is_visible("#s-select") else None
    if p2.is_visible("#s-select"): p2.tap("#bGo"); p2.wait_for_timeout(2800)
    p2.evaluate("""async () => { const m = await import('/js/puzzle.js'), C = m.Puzzle.prototype.layout;
        m.Puzzle.prototype.layout = function () { window.__puzzle = this; return C.call(this); }; window.dispatchEvent(new Event('resize')); }"""); p2.wait_for_timeout(400)
    solve(p2); p2.wait_for_timeout(3200)
    nb = p2.evaluate("document.querySelectorAll('#balloons .bal').length")
    check("Feier: beim nächsten Puzzle Ballons", nb > 0, f"{nb} Ballons")
    p2.screenshot(path=str(OUT / "b9_ballons.png"))
    oben = p2.evaluate("""() => { const b = document.getElementById('bNext').getBoundingClientRect(), h = document.getElementById('bHome').getBoundingClientRect();
        const t = (r) => document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return [!!t(b).closest('#bNext'), !!t(h).closest('#bHome')]; }""")
    check("Ballons: Weiter und Haus antippbar", all(oben), str(oben))
    p2.tap("#bHome"); p2.wait_for_timeout(700)
    check("Ballons: Haus führt zum Start, Feier weg", p2.evaluate("!document.getElementById('s-start').hidden && !document.querySelector('#balloons .bal')"))
    # Vorschaubilder mit Bewegung: bauen sich auf und drehen sich
    p2.tap("#bStartBack"); p2.wait_for_timeout(200); p2.tap("#wMagnet"); p2.wait_for_timeout(300)
    a1 = p2.inner_html("#mbGrid .mbt:nth-child(1) .pic"); p2.wait_for_timeout(700)
    check("Magnetbau: Vorschaubild bewegt sich", p2.inner_html("#mbGrid .mbt:nth-child(1) .pic") != a1)
    p2.wait_for_timeout(2500); p2.screenshot(path=str(OUT / "c7_magnet_bewegt.png"))
    # Fehlersuche mit Bewegung: Stern fliegt, Wasser steigt, Weiter bleibt frei, Verlassen räumt auf
    p2.click("#s-mbwahl [data-go=willkommen]"); p2.wait_for_timeout(200); p2.tap("#wFehler"); p2.wait_for_timeout(300)
    fe = p2.evaluate("FS.an.map(f => ({ k: f.k }))"); fs_tippe(p2, fe[0], "fsRechts"); p2.wait_for_timeout(250)
    check("Fehlersuche: Funken und Stern beim Fund", p2.locator("#s-fehler .funke").count() == 18 and p2.locator("#fsFx svg").count() == 1)
    p2.screenshot(path=str(OUT / "d8_fund.png")); p2.wait_for_timeout(800)
    check("Fehlersuche: Stern landet in der Lupe", p2.locator("#fsLupen .da").count() == 1 and p2.locator("#fsFx svg").count() == 0)
    for f in fe[1:]: fs_tippe(p2, f, "fsLinks")
    p2.wait_for_timeout(2700); p2.screenshot(path=str(OUT / "d9_welle.png"))
    check("Fehlersuche: Welle auf beiden Bildern, Weiter antippbar", p2.locator("#s-fehler .steigt").count() == 2 and p2.evaluate("(() => { const r = document.getElementById('fsWeiter').getBoundingClientRect(); return !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest('#fsWeiter'); })()"))
    p2.tap("#fsWeiter"); p2.wait_for_timeout(200)
    check("Fehlersuche: nächstes Bild ohne Reste", p2.locator("#s-fehler .steigt").count() == 0 and not p2.is_visible("#fsWeiter") and p2.locator("#fsLupen .da").count() == 0)
    # Alter Spielstand mit 24 Teilen: läuft weiter, das nächste Puzzle hat aber wieder eine wählbare Teilezahl
    p2.evaluate("(() => { const k = 'fahrzeug-puzzle.v1', s = JSON.parse(localStorage.getItem(k)); s.runs = { 'autos-04': { n: 24, seed: 5, state: null, t: Date.now() } }; s.last = { n: 24 }; localStorage.setItem(k, JSON.stringify(s)); })()")
    p2.goto(BASE, wait_until="networkidle"); p2.wait_for_timeout(300); p2.tap("#wPzWeiter"); p2.wait_for_timeout(1500)
    check("Alter Stand mit 24 Teilen läuft weiter", p2.evaluate("document.querySelectorAll('#s-puzzle .pc').length") == 24 and p2.evaluate("JSON.parse(localStorage.getItem('fahrzeug-puzzle.v1')).last.n") == 48)
    # Langsames Netz: vor dem Laden der Bilderliste angetipptes Spiel bleibt offen
    p2.route("**/katalog.json", lambda r: (time.sleep(1.2), r.continue_()))
    p2.goto(BASE, wait_until="commit"); p2.wait_for_function("window.FS"); p2.tap("#wFehler"); p2.wait_for_timeout(2500)
    check("Start: früh angetipptes Spiel bleibt offen", p2.is_visible("#s-fehler")); p2.unroute("**/katalog.json")
    check("Keine Fehler in der Konsole", not errors, "; ".join(errors[:3]))
    browser.close()

bad = [r for r in results if not r[1]]
print(f"\n{len(results) - len(bad)} von {len(results)} Prüfungen ok.")
sys.exit(1 if bad else 0)
