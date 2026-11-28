// Offline-Speicher: Die App läuft auch ohne Internet (z. B. im Auto).
// Neue Fassung: VERSION hochzählen, dann holt sich das iPad beim nächsten Öffnen alles neu.
const VERSION = 'fp-0.5.0';
const KERN = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/puzzle.js', 'js/fest.js', 'js/ton.js', 'js/pdf.js',
  'manifest.webmanifest', 'bilder/katalog.json', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(KERN)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Erst aus dem Speicher (schnell, offline), im Hintergrund aktualisieren. Bilder werden beim ersten Ansehen gespeichert.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
