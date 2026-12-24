# Fahrzeug-Puzzle

Werbefreie Puzzle-App fürs iPad, mit Fahrzeugbildern. Läuft als Web-App im Browser und kann über Safari auf den Home-Bildschirm gelegt werden. Danach geht sie auch offline.

**Spielen:** https://mautschos.github.io/fahrzeug-puzzle/

## Aufs iPad holen

1. Die Adresse oben in **Safari** öffnen.
2. Auf den Teilen-Knopf tippen (Quadrat mit Pfeil nach oben), dann **Zum Home-Bildschirm**.
3. Ab jetzt die App über das neue Symbol starten. Sie läuft dann im Vollbild ohne Adressleiste.

Updates kommen von selbst: Beim nächsten Öffnen nach einer neuen Fassung lädt die App im Hintergrund nach, beim übernächsten Öffnen ist sie aktiv.

## Bedienung

- **Start:** alle Puzzles gemischt zum Durchscrollen, vorne groß das Puzzle des Tages. Oben rechts Album und Zahnrad.
- **Teile wählen:** Puzzleteil mit der Zahl antippen (48, 96 oder 150), das Raster erscheint auf dem Bild. „Los geht's“ startet, „Weiterpuzzeln“ setzt ein angefangenes Puzzle fort.
- **Puzzle:** Teil in der Leiste kurz festhalten oder schräg zur Seite ziehen, dann aufs Bild legen. Hoch und runter wischen blättert durch die Leiste. Auge: ganzes Bild kurz zeigen, Rahmen: nur Randteile, Glühbirne: Tipp.
- **Magnetbau:** bunter Würfel oben rechts. 65 Modelle zum Nachbauen mit echten Magnetbausteinen, leichte zuerst. Schritt für Schritt je 1–4 Teile, das nächste Teil blinkt gestrichelt, Modell mit dem Finger drehen. Gebaute Modelle bekommen einen Stern.
- **Fehlersuche:** Lupe auf dem Startbildschirm. Zwei gezeichnete Bilder vergleichen und die Unterschiede antippen, egal in welchem Bild. Sechs Szenen, jede Runde andere Fehler. Beginnt mit 3 Fehlern und wächst auf 6 und 10 (im Eltern-Bereich fest einstellbar).
- **Eltern:** Das Zahnrad oben rechts und der Drucker 2 Sekunden gedrückt halten. Zahnrad: Name fürs PDF, Hintergrundbild, Töne, alle Bilder für unterwegs speichern, Bildnachweise. Drucker: PDF-Blatt mit Bild, Name, Datum und Teilezahl zum Mailen oder Drucken.

Ohne Internet gehen alle Bilder, die schon einmal angesehen wurden. Vor einer Fahrt im Eltern-Bereich „Alle Bilder für unterwegs speichern“ tippen (rund 35 MB).

Alles wird nur auf dem iPad gespeichert, nichts wird verschickt.

## Für Entwickler

- Reines HTML, CSS und JavaScript ohne Build-Schritt. `index.html`, `css/`, `js/`, `bilder/katalog.json`.
- `js/puzzle.js` Mechanik, `js/fest.js` Feuerwerk und Luftballons, `js/pdf.js` PDF ohne Bibliothek, `js/magnetbau.js` Magnetbau (Zeichnung in `js/mb-render.js`, Modelle in `js/mb-modelle.js`), `js/fehlersuche.js` Fehlersuche (Szenen in `js/fs-szenen.js`, geprüft mit `tests/fehlersuche_szenen.py`), `sw.js` Offline-Speicher.
- Neue Fassung: `VERSION` in `sw.js` und `APP_VERSION` in `js/app.js` hochzählen.
- Test: lokaler Server (`python -m http.server 8092`), dann `python tests/ipad_test.py` (Playwright, WebKit, iPad-Pro-Profil).
- Bilder: großes Bild nach `bilder/`, Eintrag in `bilder/katalog.json` mit Quelle und Lizenz, dann `python tools/bilder_bauen.py` für Vorschaubilder und Symbole.

## Bildnachweise

Die Fotos stammen von [Wikimedia Commons](https://commons.wikimedia.org/) und stehen unter freien Lizenzen (gemeinfrei, CC0, CC BY oder CC BY-SA). Für die App wurden sie nur verkleinert. Urheber, Lizenz und Link zur Originaldatei stehen je Bild in `bilder/katalog.json` (Felder `urheber`, `lizenz`, `quelle`) und in der App im Eltern-Bereich unter „Bildnachweise“. Die verkleinerten Fassungen stehen unter derselben Lizenz wie das jeweilige Original.
