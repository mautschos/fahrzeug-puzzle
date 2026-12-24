// Offline-Speicher: Die App läuft auch ohne Internet (z. B. im Auto).
// Neue Fassung: VERSION hochzählen. Bilder liegen in einem eigenen Speicher, der bei Updates erhalten bleibt.
const VERSION = 'fp-0.16.0';
const BILDER = 'fp-bilder';
const KERN = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/puzzle.js', 'js/fest.js', 'js/ton.js', 'js/pdf.js', 'js/magnetbau.js', 'js/mb-render.js', 'js/mb-modelle.js', 'js/mb-vorschau.js', 'js/eigene.js', 'js/fehlersuche.js', 'js/fs-szenen.js',
  'manifest.webmanifest', 'bilder/katalog.json', 'bilder/farben.json', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    await (await caches.open(VERSION)).addAll(KERN);
    // alle Vorschaubilder gleich mitnehmen, damit die Startseite offline vollständig ist
    try {
      const k = await (await fetch('bilder/katalog.json', { cache: 'no-cache' })).json(), b = await caches.open(BILDER);
      const fehlt = [];
      for (const x of k.bilder) if (!(await b.match(x.klein))) fehlt.push(x.klein);
      for (let i = 0; i < fehlt.length; i += 8) await Promise.all(fehlt.slice(i, i + 8).map(u => b.add(u).catch(() => {})));
    } catch (err) { /* offline installiert: später */ }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== BILDER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (/\/bilder\/.+\.jpg$/.test(url.pathname)) {   // Bilder ändern sich nicht: aus dem Bild-Speicher, sonst laden und merken
    e.respondWith(caches.open(BILDER).then(async c => (await c.match(req, { ignoreSearch: true })) ||
      fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; })));
    return;
  }
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
