// Magnetbau-Vorschaubilder: Steine deckend und schattiert, jedes Modell in seiner Szene (Wiese, Wasser, Himmel, Nacht …).
// Beim ersten Erscheinen baut sich das Modell auf, danach dreht es sich langsam. Bewegt wird nur, was gerade zu sehen ist.
import { COL, DK, parts } from './mb-render.js';

function prep(m) {
  if (m._v) return m._v;
  const steps = m.steps.map(st => st.flatMap(p => parts(p))), pts = steps.flat().flatMap(f => f.v);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const R = Math.max(...pts.map(p => Math.hypot(p[0] - cx, p[1] - cy))) + .3, zmax = Math.max(...pts.map(p => p[2]));
  return (m._v = { steps, cx, cy, R, zmax });
}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const HELL = {};   // Farbe je Helligkeitsstufe zwischenspeichern
const mix = (h, t) => { const k = h + Math.round(t * 20); return HELL[k] || (HELL[k] = `rgb(${rgb(h).map(v => Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t))).join(',')})`); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const L = (v => v.map(x => x / Math.hypot(...v)))([.55, .15, 1]);   // Licht von oben, leicht von vorn (mitgedreht mit dem Blick)
const f1 = n => n.toFixed(1);

// Modell als SVG: th = Drehung, cur = sichtbare Schritte, k = Einblenden des neuesten Schritts (0..1)
export function vorschau(m, th = m.th, cur = m.steps.length, k = 1) {
  const g = prep(m), c = Math.cos(th), s = Math.sin(th); cur = Math.min(cur, g.steps.length);
  const P = p => { const dx = p[0] - g.cx, dy = p[1] - g.cy, xr = dx * c - dy * s, yr = dx * s + dy * c; return [(xr - yr) * 86.6, (xr + yr) * 50 - p[2] * 100, xr + yr]; };
  const items = [];
  for (let i = 0; i < cur; i++) {
    const neu = i === cur - 1 && k < 1, dz = neu ? (1 - k) * 1.2 : 0;
    for (const f of g.steps[i]) {
      const v = dz ? f.v.map(p => [p[0], p[1], p[2] + dz]) : f.v, Q = v.map(P);
      let d = 0, z = 0; for (let j = 0; j < Q.length; j++) { d += Q[j][2]; z += v[j][2]; }
      items.push({ f, Q, op: neu ? Math.min(1, k * 1.6) : 1, d: d / Q.length + z / Q.length * .22 + (f.k === 'wheel' ? .3 : 0) });
    }
  }
  items.sort((a, b) => a.d - b.d);
  const w = g.R * 122.5, top = g.zmax * 100 + g.R * 70.7;
  let out = `<svg viewBox="${f1(-w - 30)} ${f1(-top - 30)} ${f1(2 * w + 60)} ${f1(top + g.R * 70.7 + 60)}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">` +
    `<ellipse cx="0" cy="${f1(g.R * 8)}" rx="${f1(g.R * 95)}" ry="${f1(g.R * 32)}" fill="rgba(31,42,54,.13)"/>`;
  for (const it of items) {
    const pts = it.Q.map(q => f1(q[0]) + ',' + f1(q[1])).join(' '), op = it.op < 1 ? ` opacity="${f1(it.op)}"` : '';
    if (it.f.k === 'wheel') { out += `<polygon points="${pts}" fill="#2A3138"${op}/>`; continue; }
    const v = it.f.v, n = cross(sub(v[1], v[0]), sub(v[2], v[0])), nl = Math.hypot(...n) || 1;
    const b = Math.abs(((n[0] * c - n[1] * s) * L[0] + (n[0] * s + n[1] * c) * L[1] + n[2] * L[2]) / nl), fill = mix(COL[it.f.c], -.28 + .62 * b);
    if (it.f.k === 'solid') { out += `<polygon points="${pts}" fill="${fill}" stroke="${DK[it.f.c]}" stroke-width="4" stroke-linejoin="round"${op}/>`; continue; }
    out += `<polygon points="${pts}" fill="${fill}" fill-opacity=".9" stroke="${DK[it.f.c]}" stroke-width="6" stroke-linejoin="round"${op}/>`;
  }
  return out + '</svg>';
}

// Szene je Thema (CSS-Klassen sz-…)
const SZ = { Matchbox: 'strasse', Murmelbahn: 'zimmer', Fahrzeuge: 'wiese', Baustelle: 'baustelle', 'Feuerwehr & Polizei': 'strasse', 'Häuser & Burgen': 'wiese', Weltall: 'nacht', Tiere: 'wiese', Dinos: 'dschungel', 'Formen & Fest': 'fest' };
const SZID = { schiff: 'wasser', grossesschiff: 'wasser', segelboot: 'wasser', jet: 'himmel', flugzeug: 'himmel', minirakete: 'nacht', grosserakete: 'nacht', ente: 'wasser', schildkroete: 'wasser', pinguin: 'schnee', tannenbaum: 'schnee' };
export const szene = m => SZID[m.id] || SZ[m.thema] || 'wiese';

// Animation: ein gemeinsamer Takt (~30 Bilder/s), nur für sichtbare Kacheln
const RUHIG = matchMedia('(prefers-reduced-motion: reduce)');
const lauf = new Set();
const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(es => es.forEach(e => { const a = e.target._mb; if (!a) return; if (e.isIntersecting) { lauf.add(a); takt(); } else lauf.delete(a); }), { threshold: .1 }) : null;
let raf = 0, last = 0;
function takt() { if (!raf) raf = requestAnimationFrame(schritt); }
function schritt(t) {
  raf = 0; if (!lauf.size) return;
  if (t - last > 33) { last = t; for (const a of lauf) { if (!a.el.isConnected || a.el.closest('[hidden]')) { lauf.delete(a); continue; } a.fn(t); } }
  raf = requestAnimationFrame(schritt);
}
// Kachel beleben: baut sich beim ersten Erscheinen auf, dreht dann langsam. Ohne Bewegung (Einstellung) nur das fertige Bild.
export function belebe(el, m) {
  el.innerHTML = vorschau(m);
  if (RUHIG.matches || !io) return;
  const n = m.steps.length, dt = Math.max(70, Math.min(300, 2600 / n));
  let t0 = null;
  el._mb = { el, fn: t => {
    if (t0 === null) t0 = t; const tt = t - t0, bau = n * dt;
    el.innerHTML = tt < bau ? vorschau(m, m.th, Math.floor(tt / dt) + 1, (tt % dt) / dt) : vorschau(m, m.th + (tt - bau) * .00035);
  } };
  io.observe(el);
}
// wieder einhängen, wenn die Auswahl erneut gezeigt wird (versteckte Kacheln fallen aus dem Takt)
export function weck() { document.querySelectorAll('.mbt .pic').forEach(el => { if (el._mb && el.isConnected) { io.unobserve(el); io.observe(el); } }); }
