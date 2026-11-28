// Fahrzeug-Puzzle: Bildschirme, Speicherstand, Bilder. Mechanik in puzzle.js, Feier in fest.js, PDF in pdf.js.
import { Puzzle, GRIDS, rnd } from './puzzle.js';
import { Fest } from './fest.js';
import { ton, weck, tonAn } from './ton.js';
import { machePdf, teilePdf } from './pdf.js';

const $ = s => document.querySelector(s);
const STUFEN = [12, 24, 48, 96, 150];
const KEY = 'fahrzeug-puzzle.v1';
window.APP_VERSION = '0.3.0';

// ---------- Speicherstand (nur auf diesem Gerät) ----------
const S = Object.assign({ settings: { name: '', ghost: true, sound: true }, last: { n: 24 }, done: {}, runs: {}, album: [] }, lade());
function lade() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
function sichern() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* voll oder gesperrt: weiter ohne */ } }
tonAn(S.settings.sound);

let K = { kategorien: [], bilder: [] };
let puzzle = null, aktuell = null;
const fest = new Fest($('#s-puzzle'));

// ---------- Hilfen ----------
function show(name) {
  document.querySelectorAll('.scr').forEach(s => { s.hidden = s.id !== 's-' + name; });
  if (name !== 'puzzle') { fest.stop(); }
}
function toast(t, ms = 3000) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, ms); }
function bild(id) { return K.bilder.find(b => b.id === id); }
function datumHeute() { return new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
function ladeBild(src) {
  return new Promise((ok, err) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = err; i.src = src; });
}
function hash(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
// Gedrückt halten (2 s) für Eltern-Funktionen, mit Ring als Fortschritt
function halten(btn, fn) {
  let t = null;
  const ende = () => { clearTimeout(t); btn.classList.remove('holding'); };
  btn.addEventListener('pointerdown', e => { e.preventDefault(); btn.classList.add('holding'); t = setTimeout(() => { ende(); fn(); }, 1600); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, ende));
  btn.addEventListener('contextmenu', e => e.preventDefault());
}
document.addEventListener('pointerdown', weck, { capture: true });
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { ladeStart(); show(g.dataset.go); } });

// ---------- Start ----------
const FARBE = { feuerwehr: '#FBE1DC', autos: '#DCEAFB', baustelle: '#FFF0C7', zuege: '#E6E3F3', flugzeuge: '#D9EEFA',
  traktoren: '#E2F1D5', busse: '#FFE9C2', schiffe: '#D6EEF2' };
function bilderVon(kat) { return K.bilder.filter(b => b.kat === kat); }
function tagesBild() { return K.bilder[hash(new Date().toDateString()) % K.bilder.length]; }
function ladeStart() {
  const t = tagesBild();
  $('#bToday img').src = t.klein || t.datei;
  $('#bToday').onclick = () => { $('#bSelBack').dataset.kat = ''; waehle(t.id); };
  const cats = $('#cats'); cats.innerHTML = '';
  K.kategorien.forEach(k => {
    const b = bilderVon(k.id); if (!b.length) return;
    const el = document.createElement('button'); el.className = 'cat'; el.setAttribute('aria-label', k.name);
    el.style.setProperty('--c', FARBE[k.id] || '#fff');
    el.innerHTML = `<svg viewBox="0 0 64 48"><use href="#k-${k.id}"/></svg>`;
    el.onclick = () => galerie(k.id);
    cats.appendChild(el);
  });
}

// ---------- Galerie ----------
function karte(b, onclick) {
  const el = document.createElement('button'); el.className = 'card'; el.setAttribute('aria-label', b.name);
  el.innerHTML = `<img alt="" loading="lazy" src="${b.klein || b.datei}">`;
  const run = S.runs[b.id];
  if (run) {
    const p = Math.round(100 * (run.state.placed.filter(Boolean).length / run.n));
    el.insertAdjacentHTML('beforeend', `<span class="badge half" style="--p:${p}"></span>`);
  } else if (S.done[b.id]) el.insertAdjacentHTML('beforeend', '<span class="badge done"><svg><use href="#i-star"/></svg></span>');
  el.onclick = onclick;
  return el;
}
function galerie(kat) {
  const g = $('#gal'); g.innerHTML = '';
  bilderVon(kat).forEach(b => g.appendChild(karte(b, () => waehle(b.id))));
  g.scrollTop = 0; show('gallery');
  $('#bSelBack').dataset.kat = kat;
}

// ---------- Teile wählen ----------
// Antippen wählt die Teilezahl (Raster erscheint sanft auf dem Bild), das Bild oder ein zweiter Tipp startet.
let wahl = 24;
function waehle(id) {
  const b = bild(id); aktuell = b; wahl = S.last.n;
  $('#selImg').src = b.klein || b.datei;
  ladeBild(b.datei).then(i => { if (aktuell === b) $('#selImg').src = i.src; }).catch(() => {});
  $('#bSelBack').onclick = () => { const k = $('#bSelBack').dataset.kat; k ? galerie(k) : (ladeStart(), show('start')); };
  const box = $('#selOpts'); box.innerHTML = '';
  const run = S.runs[id];
  if (run) {
    const r = document.createElement('button'); r.className = 'opt resume'; r.setAttribute('aria-label', 'Weiterpuzzeln');
    r.innerHTML = '<svg><use href="#i-play"/></svg>'; r.onclick = () => spiele(id, run.n, true);
    box.appendChild(r);
  }
  STUFEN.forEach(n => {
    const [c, rr] = GRIDS[n], o = document.createElement('button');
    o.className = 'opt'; o.dataset.n = n; o.setAttribute('aria-label', n + ' Teile');
    o.innerHTML = `<span class="mini" style="--ar:${c}/${rr};grid-template-columns:repeat(${c},1fr);grid-template-rows:repeat(${rr},1fr)">${'<i></i>'.repeat(c * rr)}</span><span class="num">${n}</span>`;
    o.onclick = () => { if (wahl === n) spiele(id, n, false); else setzeWahl(n); };
    box.appendChild(o);
  });
  $('#selPic').onclick = () => spiele(id, wahl, false);
  show('select'); setzeWahl(wahl);
}
function setzeWahl(n) {
  wahl = n;
  document.querySelectorAll('#selOpts .opt[data-n]').forEach(o => o.classList.toggle('last', +o.dataset.n === n));
  const [c, r] = GRIDS[n]; $('#selPic').style.setProperty('--ar', `${c}/${r}`);
  requestAnimationFrame(() => zeichneRaster(c, r));
}
// Puzzle-Raster mit Nasen, weiß und halb durchsichtig
function zeichneRaster(c, r) {
  const cv = $('#selGrid'), box = $('#selPic'), d = Math.min(window.devicePixelRatio || 1, 2);
  const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
  cv.width = Math.round(W * d); cv.height = Math.round(H * d);
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  const sw = W / c, sh = H / r, R = rnd(c * 131 + r);
  const kante = (x0, y0, x1, y1, s) => {
    const dx = x1 - x0, dy = y1 - y0, nx = -dy * s, ny = dx * s, P = (t, o) => [x0 + dx * t + nx * o, y0 + dy * t + ny * o];
    g.moveTo(...P(0, 0)); g.lineTo(...P(.36, 0));
    g.bezierCurveTo(...P(.42, .07), ...P(.30, .25), ...P(.5, .25));
    g.bezierCurveTo(...P(.70, .25), ...P(.58, .07), ...P(.64, 0)); g.lineTo(...P(1, 0));
  };
  g.beginPath();
  for (let i = 1; i < r; i++) for (let j = 0; j < c; j++) kante(j * sw, i * sh, (j + 1) * sw, i * sh, R() < .5 ? 1 : -1);
  for (let j = 1; j < c; j++) for (let i = 0; i < r; i++) kante(j * sw, i * sh, j * sw, (i + 1) * sh, R() < .5 ? 1 : -1);
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = 'rgba(60,40,20,.18)'; g.lineWidth = 3; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.4; g.stroke();
}

// ---------- Puzzle ----------
async function spiele(id, n, weiter) {
  const b = bild(id); aktuell = b;
  if (puzzle) { puzzle.destroy(); puzzle = null; }
  fest.stop();
  let run = weiter ? S.runs[id] : null;
  if (!run) { run = { n, seed: (Date.now() ^ hash(id)) & 0xffffff, state: null }; }
  S.last.n = run.n; S.runs[id] = run; sichern();
  show('puzzle');
  $('#bEdge').classList.remove('on');
  const img = await ladeBild(b.datei);
  puzzle = new Puzzle({
    root: $('#s-puzzle'), img, n: run.n, seed: run.seed, saved: run.state, ghost: S.settings.ghost,
    cb: {
      touch: weck, pick: ton.nehmen, snap: ton.klick,
      progress: f => { $('#progFill').style.width = (f * 100) + '%'; },
      change: st => { run.state = st; sichern(); },
      done: () => {
        delete S.runs[id];
        S.done[id] = { n: run.n, datum: datumHeute() };
        S.album = S.album.filter(a => a.id !== id); S.album.unshift({ id, n: run.n, datum: datumHeute() });
        sichern(); ton.fertig(); setTimeout(() => fest.los(), 900);
      },
    },
  });
  puzzle.img = img;
}
$('#bHome').onclick = () => { if (puzzle) { puzzle.destroy(); puzzle = null; } ladeStart(); show('start'); };
$('#bEdge').onclick = () => { if (!puzzle) return; const on = puzzle.toggleEdge(); $('#bEdge').classList.toggle('on', on); $('#bEdge').setAttribute('aria-pressed', on); };
$('#bEye').onclick = () => { if (!puzzle) return; puzzle.peek(true); clearTimeout($('#bEye').t); $('#bEye').t = setTimeout(() => puzzle && puzzle.peek(false), 1800); };
$('#bHint').onclick = () => { if (puzzle) { puzzle.hint(); ton.tipp(); } };
$('#bNext').onclick = () => {
  const liste = K.bilder.filter(x => x.kat === aktuell.kat);
  const i = liste.findIndex(x => x.id === aktuell.id), nx = liste[(i + 1) % liste.length];
  spiele(nx.id, S.last.n, false);
};
halten($('#bPrint'), () => pdfBlatt(aktuell.id, S.done[aktuell.id] ? S.done[aktuell.id].n : S.last.n, datumHeute()));
let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (puzzle) puzzle.layout(); if (!$('#s-select').hidden) setzeWahl(wahl); }, 150); });

// ---------- Album ----------
$('#bAlbum').onclick = () => {
  const g = $('#albumGrid'); g.innerHTML = '';
  S.album.forEach(a => { const b = bild(a.id); if (b) g.appendChild(karte(b, () => albumGross(a))); });
  show('album');
};
let albumEintrag = null;
function albumGross(a) { albumEintrag = a; $('#albumBig img').src = bild(a.id).datei; $('#albumBig').hidden = false; }
$('#bAlbumClose').onclick = () => { $('#albumBig').hidden = true; };
halten($('#bAlbumPrint'), () => albumEintrag && pdfBlatt(albumEintrag.id, albumEintrag.n, albumEintrag.datum));

// ---------- PDF-Blatt (Eltern) ----------
// Teilen muss direkt auf einen Fingertipp folgen (iPad-Regel). Deshalb: erst Blatt vorbereiten, dann Knopf "Teilen".
async function pdfBlatt(id, n, datum) {
  const b = bild(id); if (!b) return;
  const box = document.createElement('div');
  box.className = 'scr'; box.id = 's-pdf'; box.style.cssText = 'background:rgba(40,30,20,.88);z-index:30;display:grid;place-items:center';
  box.innerHTML = `<div class="parents" style="background:#fff;border-radius:16px;padding:24px;margin:0;max-width:560px">
    <h1>PDF-Blatt</h1><p class="hint">Wird vorbereitet …</p>
    <div style="display:flex;gap:12px;flex-wrap:wrap"><button class="txtbtn" id="pShare" disabled>Teilen, Mailen oder Drucken</button>
    <button class="txtbtn" id="pClose" style="background:#CDBFA9;color:#3E3226">Schließen</button></div></div>`;
  $('#app').appendChild(box);
  box.querySelector('#pClose').onclick = () => box.remove();
  const name = (S.settings.name || '').trim();
  const zeilen = [`${b.name} · ${n} Teile`, `gepuzzelt am ${datum}` + (name ? ` von ${name}` : '')];
  try {
    const img = await ladeBild(b.datei);
    const blob = await machePdf({ img, titel: 'Geschafft!', zeilen });
    const datei = `Puzzle ${b.name} ${datum.replace(/\./g, '-')}.pdf`;
    box.querySelector('.hint').textContent = zeilen.join(' · ');
    const sb = box.querySelector('#pShare'); sb.disabled = false;
    sb.onclick = async () => { const r = await teilePdf(blob, datei); if (r !== 'abgebrochen') box.remove(); };
  } catch (e) { box.querySelector('.hint').textContent = 'Das PDF konnte nicht erstellt werden.'; }
}

// ---------- Eltern-Bereich ----------
halten($('#bGear'), () => {
  $('#pName').value = S.settings.name; $('#pGhost').checked = S.settings.ghost; $('#pSound').checked = S.settings.sound;
  $('#pInfo').textContent = `${Object.keys(S.done).length} Puzzles geschafft · ${K.bilder.length} Bilder · Fassung ${window.APP_VERSION || ''}`;
  const ol = $('#pCredits'); ol.textContent = '';
  for (const b of K.bilder) {
    if (!/^https:\/\//.test(b.quelle || '')) continue;
    const li = document.createElement('li'), a = document.createElement('a');
    a.href = b.quelle; a.target = '_blank'; a.rel = 'noopener'; a.textContent = b.name;
    li.append(a, ` · ${b.urheber} · ${b.lizenz} · Wikimedia Commons`); ol.append(li);
  }
  show('parents');
});
// Alle Bilder einmal laden, damit der Offline-Speicher sie hat (z. B. vor einer Autofahrt)
$('#pOffline').addEventListener('click', async e => {
  const btn = e.currentTarget, liste = K.bilder.flatMap(b => [b.datei, b.klein]);
  btn.disabled = true; let n = 0, fehl = 0;
  for (let i = 0; i < liste.length; i += 6) {
    await Promise.all(liste.slice(i, i + 6).map(u => fetch(u).then(r => { if (!r.ok) fehl++; }).catch(() => fehl++)));
    n = Math.min(i + 6, liste.length); btn.textContent = `Speichere … ${Math.round(n / liste.length * 100)} %`;
  }
  btn.textContent = fehl ? `${fehl} Bilder fehlen, bitte mit Internet nochmal tippen` : 'Alle Bilder gespeichert';
  btn.disabled = false;
});
$('#pName').addEventListener('input', e => { S.settings.name = e.target.value.slice(0, 40); sichern(); });
$('#pGhost').addEventListener('change', e => { S.settings.ghost = e.target.checked; sichern(); if (puzzle) puzzle.setGhost(S.settings.ghost); });
$('#pSound').addEventListener('change', e => { S.settings.sound = e.target.checked; tonAn(S.settings.sound); sichern(); });

// ---------- Start der App ----------
(async function () {
  try { K = await (await fetch('bilder/katalog.json', { cache: 'no-cache' })).json(); }
  catch (e) { toast('Bilder konnten nicht geladen werden.'); return; }
  ladeStart(); show('start');
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
