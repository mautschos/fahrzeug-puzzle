// Eigene Bilder: Fotos vom iPad als Puzzle. Sie liegen nur auf diesem Gerät (IndexedDB) und kommen nie ins Netz.
const DB = 'fp-eigene', ST = 'bilder';

function offen() {
  return new Promise((ok, err) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' });
    r.onsuccess = () => ok(r.result); r.onerror = () => err(r.error);
  });
}
async function tx(mode, fn) {
  const db = await offen();
  return new Promise((ok, err) => {
    const t = db.transaction(ST, mode), req = fn(t.objectStore(ST));
    t.oncomplete = () => { db.close(); ok(req ? req.result : undefined); };
    t.onerror = t.onabort = () => { db.close(); err(t.error); };
  });
}
export async function alle() { try { return ((await tx('readonly', s => s.getAll())) || []).sort((a, b) => a.t - b.t); } catch (e) { return []; } }
export const speichere = rec => tx('readwrite', s => s.put(rec));
export const loesche = id => tx('readwrite', s => s.delete(id));

// als ArrayBuffer speichern: Blobs in IndexedDB scheitern in manchen WebKit-Fassungen
const jpeg = (cv, q) => new Promise((ok, err) => cv.toBlob(b => b ? b.arrayBuffer().then(ok, err) : err(new Error('toBlob')), 'image/jpeg', q));
const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Foto aufbereiten: großes Bild max. 1920 px lange Seite, Vorschau 600×450 mittig zugeschnitten, Grundfarbe für die Kachel
export async function aufbereiten(file, nr) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = err; i.src = url; });
    const w = img.naturalWidth, h = img.naturalHeight, f = Math.min(1, 1920 / Math.max(w, h));
    const gross = leinwand(Math.round(w * f), Math.round(h * f));
    gross.getContext('2d').drawImage(img, 0, 0, gross.width, gross.height);
    const klein = leinwand(600, 450), s = Math.max(600 / w, 450 / h), kc = klein.getContext('2d');
    kc.imageSmoothingQuality = 'high'; kc.drawImage(img, (600 - w * s) / 2, (450 - h * s) / 2, w * s, h * s);
    const p = leinwand(1, 1), pc = p.getContext('2d'); pc.drawImage(klein, 0, 0, 1, 1);
    const [r, g, b] = pc.getImageData(0, 0, 1, 1).data;
    // Dateiname als Bildname (ohne Endung und Nummer vorne); Kamera-Namen wie IMG_1234 zählen nicht
    let name = (file.name || '').replace(/\.[^.]+$/, '').replace(/^\d+[\s._-]+/, '').trim();
    if (!name || /^(IMG|DSC|PXL|image|photo|Foto)[\s_-]*\d*$/i.test(name)) name = 'Eigenes Bild ' + nr;
    return {
      id: 'eigen-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name.slice(0, 60),
      groesse: [w, h], farbe: `rgb(${r},${g},${b})`, datei: await jpeg(gross, .9), klein: await jpeg(klein, .82), t: Date.now(),
    };
  } finally { URL.revokeObjectURL(url); }
}
