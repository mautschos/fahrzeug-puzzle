// Fehlersuche: zwei gezeichnete Bilder nebeneinander, Unterschiede antippen. Ohne Text, ohne Zeitdruck, Danebentippen kostet nichts.
// Wächst mit: 3 Fehler, nach 3 geschafften Bildern 6, nach 5 weiteren 10 (im Eltern-Bereich fest einstellbar).
import { SZENEN } from './fs-szenen.js';

const $ = s => document.querySelector(s);
const RUHIG = matchMedia('(prefers-reduced-motion: reduce)');
const STERN = 'm12 2.5 2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8Z';
const LUPE = '<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5.5 5.5"/></svg>';
const ENTE = '<path d="M-62 0q-22-34-34-30q2 74 62 78h42q62-6 62-60q-34 20-72 4q-22-10-60 8Z" fill="#FFC83D"/><circle cx="38" cy="-42" r="37" fill="#FFC83D"/><path d="M68-48l38 10-36 17Z" fill="#FF7A1A"/><circle cx="49" cy="-52" r="6" fill="#1F2A36"/><path d="M-36 14q30 26 58-4" fill="none" stroke="#E09B12" stroke-width="7" stroke-linecap="round"/>';
const kamm = (h, y) => `M0 ${y}` + Array(6).fill(`q100 ${-h} 200 0t200 0`).join('');
const WEG = 25;   // so viel darf man neben dem Kreis liegen (Bildpunkte im Maß 1600×1200)

export function fehlersuche({ S, sichern, show, ton }) {
  const st = () => (S.fs = S.fs || { n: 0, nr: 0 });
  let sz = null, an = [], da = new Set(), zeit = [];
  const spaeter = (fn, ms) => zeit.push(setTimeout(fn, ms));
  const lagen = k => document.querySelectorAll('#s-fehler .' + k);

  function anzahl() {
    const fest = (S.settings.hilfen || {}).fs; if (fest) return fest;
    return st().n < 3 ? 3 : st().n < 8 ? 6 : 10;
  }
  function stop() { zeit.forEach(clearTimeout); zeit = []; $('#fsFx').innerHTML = ''; lagen('w').forEach(w => { w.innerHTML = ''; }); }
  function start() {
    stop(); da.clear(); sz = SZENEN[st().nr % SZENEN.length];
    const n = anzahl();
    // bei 3 Fehlern nur aus den großen, gut sichtbaren wählen
    const topf = [...sz.fehler].sort((a, b) => b.k[2] - a.k[2]).slice(0, n === 3 ? 8 : undefined);
    an = topf.map(f => [Math.random(), f]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
    const mal = fehler => `<svg viewBox="0 -70 1600 1200">${sz.zeichne(fehler)}<g class="o"></g><g class="w"></g></svg>`;
    $('#fsLinks').innerHTML = mal([]); $('#fsRechts').innerHTML = mal(an);
    $('#fsLupen').innerHTML = an.map(() => `<i>${LUPE}</i>`).join('');
    $('#fsWeiter').hidden = true; show('fehler');
  }

  // Abstand zum Fehler: bis 1 getroffen. Längliche Teile haben zusätzlich eine rechteckige Trefferfläche z.
  function abstand(f, x, y) {
    const d = Math.hypot(f.k[0] - x, f.k[1] - y) / (f.k[2] + WEG), z = f.z;
    return z && x >= z[0] && x <= z[0] + z[2] && y >= z[1] && y <= z[1] + z[3] ? Math.min(d, .99) : d;
  }
  const kreis = (f, k, r = f.k[2]) => `<circle class="${k}" cx="${f.k[0]}" cy="${f.k[1]}" r="${r}"/>`;
  function tippe(e) {
    if (da.size === an.length) return;
    const svg = e.currentTarget.firstElementChild, r = svg.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 1600, y = (e.clientY - r.top) / r.height * 1200 - 70;
    const f = an.filter(g => !da.has(g.id)).map(g => [abstand(g, x, y), g]).sort((a, b) => a[0] - b[0])[0];
    if (f[0] <= 1) gefunden(f[1], r);
    else if (!an.some(g => da.has(g.id) && abstand(g, x, y) <= 1)) {   // schon Gefundenes nochmal antippen: nichts
      ton.daneben();
      const o = svg.querySelector('.o'); o.insertAdjacentHTML('beforeend', `<circle class="neben" cx="${x}" cy="${y}" r="60"/>`);
      const c = o.lastElementChild; spaeter(() => c.remove(), 500);
    }
  }
  function gefunden(f, r) {
    const nr = da.size, lupe = $('#fsLupen').children[nr]; da.add(f.id);
    lagen('tipp').forEach(t => t.remove());
    lagen('o').forEach(o => o.insertAdjacentHTML('beforeend', `<g class="treffer">${kreis(f, 'ring')}${kreis(f, 'ring g')}</g>`));
    const voll = da.size === an.length;
    if (voll) fertig(); else ton.fund(nr / an.length);
    if (RUHIG.matches) { lupe.classList.add('da'); return; }
    // Funken an der Stelle in beiden Bildern, ein Stern fliegt in die nächste Lupe
    lagen('o').forEach(o => { o.insertAdjacentHTML('beforeend', `<g transform="translate(${f.k[0]} ${f.k[1]})">` + Array.from({ length: 9 }, (_, i) => {
      const a = i * Math.PI * 2 / 9, d = f.k[2] + 85;
      return `<g class="funke" style="--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px"><path transform="scale(3) translate(-12 -12)" d="${STERN}"/></g>`;
    }).join('') + '</g>'); const g = o.lastElementChild; spaeter(() => g.remove(), 800); });
    const A = $('#s-fehler').getBoundingClientRect(), L = lupe.getBoundingClientRect();
    const x = r.left - A.left + f.k[0] / 1600 * r.width, y = r.top - A.top + (f.k[1] + 70) / 1200 * r.height;
    const zx = L.left - A.left + L.width / 2 - x, zy = L.top - A.top + L.height / 2 - y;
    $('#fsFx').insertAdjacentHTML('beforeend', `<svg viewBox="0 0 24 24"><path d="${STERN}"/></svg>`);
    const s = $('#fsFx').lastElementChild, h = s.getBoundingClientRect().width / 2; s.style.left = x - h + 'px'; s.style.top = y - h + 'px';
    s.animate([{ transform: 'scale(.4)' }, { transform: 'scale(1.9) rotate(40deg)', offset: .35 }, { transform: `translate(${zx}px,${zy}px) scale(.8) rotate(360deg)` }], { duration: 750, easing: 'ease-in-out', fill: 'forwards' });
    spaeter(() => { s.remove(); lupe.classList.add('da'); }, 750);
  }
  function fertig() {
    st().n++; st().nr++; sichern(); ton.fertig();
    $('#fsWeiter').hidden = false; if (!RUHIG.matches) spaeter(welle, 800);
  }
  // Geschafft: Wasser steigt über beide Bilder und läuft wieder ab. Liegt nur auf den Bildern, die Knöpfe bleiben frei.
  function welle() {
    ton.wasser();
    lagen('w').forEach((w, nr) => { w.innerHTML = `<g class="steigt"><path class="rollt lang" d="${kamm(75, 0)}V1500H0Z" fill="#8AD4F7" opacity=".5"/>` +
      (nr ? '' : `<g class="ente"><g class="wippt"><g transform="scale(1.7)">${ENTE}</g></g></g>`) +
      `<g class="rollt"><path d="${kamm(60, 55)}V1500H0Z" fill="#2F9BE6" opacity=".6"/><path d="${kamm(60, 55)}" fill="none" stroke="#fff" stroke-width="16"/></g>` +
      Array.from({ length: 12 }, () => `<circle class="blase" cx="${80 + Math.random() * 1440}" cy="${800 + Math.random() * 250}" r="${10 + Math.random() * 20}" fill="#fff8" stroke="#fff" stroke-width="4" style="animation-delay:${Math.random() * 1.8}s"/>`).join('') + '</g>'; });
    spaeter(() => lagen('w').forEach(w => { w.innerHTML = ''; }), 5000);
  }
  function tipp() {
    const f = an.find(g => !da.has(g.id)); if (!f) return;
    ton.tipp(); lagen('tipp').forEach(t => t.remove());
    lagen('o').forEach(o => { o.insertAdjacentHTML('beforeend', kreis(f, 'tipp', f.k[2] + 20)); const t = o.lastElementChild; spaeter(() => t.remove(), 2500); });
  }
  $('#fsLinks').addEventListener('click', tippe); $('#fsRechts').addEventListener('click', tippe);
  $('#fsTipp').onclick = tipp; $('#fsWeiter').onclick = start;
  window.FS = { SZENEN, get an() { return an; }, get szene() { return sz && sz.id; } };   // für den automatischen Test
  return { start, stop, geschafft: () => st().n };
}
