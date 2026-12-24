// Fahrzeug-Puzzle: Bildschirme, Speicherstand, Bilder. Mechanik in puzzle.js, Feier in fest.js, PDF in pdf.js.
import { Puzzle, GRIDS, rnd } from './puzzle.js';
import { Fest } from './fest.js';
import { ton, weck, tonAn } from './ton.js';
import { machePdf, teilePdf } from './pdf.js';
import { magnetbau } from './magnetbau.js';
import { fehlersuche } from './fehlersuche.js';
import { szene } from './mb-vorschau.js';
import * as EIGEN from './eigene.js';

const $ = s => document.querySelector(s);
const STUFEN = [48, 96, 150];   // 24 und 35 seit 0.17.0 nicht mehr wählbar, angefangene laufen weiter
const KEY = 'fahrzeug-puzzle.v1';
window.APP_VERSION = '0.17.0';

// ---------- Speicherstand (nur auf diesem Gerät) ----------
const S = Object.assign({ settings: { name: '', ghost: false, sound: true }, last: { n: 48 }, done: {}, runs: {}, album: [] }, lade());
function lade() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
function sichern() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* voll oder gesperrt: weiter ohne */ } }
if (!S.ohneGeist) { S.settings.ghost = false; S.ohneGeist = 1; }   // blasses Hintergrundbild ab 0.6 aus
if (!STUFEN.includes(S.last.n)) S.last.n = 48;
// Hilfen (Eltern-Bereich): -1 = immer, 0 = aus, sonst so oft je Puzzle; auto = Sekunden bis der Platz leuchtet (0 = aus)
const HILFEN = { eye: -1, hint: -1, edge: true, grid: true, auto: 20, hand: true, daneben: false, fs: 0 };
S.settings.hilfen = Object.assign({}, HILFEN, S.settings.hilfen || {});
delete S.settings.szene; delete S.szeneNr;   // Fertig-Szenen aus 0.12 gibt es nicht mehr
tonAn(S.settings.sound);

let K = { kategorien: [], bilder: [] }, FARBE = {};
let puzzle = null, aktuell = null, aktRun = null;
const fest = new Fest($('#s-puzzle'));
let MB = null, FS = null;   // Magnetbau und Fehlersuche, werden unten eingerichtet
window.FEST = fest;   // für den automatischen Test

// ---------- Hilfen ----------
function show(name) {
  document.querySelectorAll('.scr').forEach(s => { s.hidden = s.id !== 's-' + name; });
  if (name !== 'puzzle') { fest.stop(); }
  if (name !== 'mbbau' && MB) MB.stop();
  if (name !== 'fehler' && FS) FS.stop();
  if (name === 'willkommen') willkommen();
}
// Übergang: Bild-Kopie liegt fest über allem und fliegt von einer Stelle zur nächsten
const RUHIG = matchMedia('(prefers-reduced-motion: reduce)');
function klon(el, src, rad) {
  const r = el.getBoundingClientRect(), k = document.createElement('div'); k.className = 'klon';
  Object.assign(k.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: rad, backgroundImage: `url("${src}")` });
  document.body.appendChild(k); return k;
}
// neuen Bildschirm über dem alten einblenden (der alte bleibt kurz darunter sichtbar)
function blende(alt, neu, ms = 300) {
  const a = $('#s-' + alt), n = $('#s-' + neu); a.hidden = false;
  n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' }).finished.then(() => { if (!n.hidden) a.hidden = true; });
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
  btn.addEventListener('pointerdown', e => { e.preventDefault(); btn.classList.add('holding'); t = setTimeout(() => { ende(); fn(); }, 2000); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, ende));
  btn.addEventListener('contextmenu', e => e.preventDefault());
}
document.addEventListener('pointerdown', weck, { capture: true });
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { $('#albumBig').hidden = true; ladeStart(); show(g.dataset.go); } });

// ---------- Start: alle Puzzles gemischt ----------
// Reihenfolge: reihum aus den Sorten (Feuerwehr, Auto, Bagger, Zug …), damit es bunt gemischt ist. Immer gleich, damit man Bilder wiederfindet.
let MIX = [];
function mische() {
  const fotos = K.bilder.filter(b => /^https:/.test(b.quelle || '')), eigen = K.bilder.filter(b => b.eigen);
  const rest = K.bilder.filter(b => !fotos.includes(b) && !b.eigen);
  const je = K.kategorien.map(k => fotos.filter(b => b.kat === k.id)), out = [];
  for (let i = 0; je.some(l => i < l.length); i++) je.forEach(l => { if (l[i]) out.push(l[i]); });
  MIX = out.concat(rest);
  // eigene Bilder gleichmäßig dazwischen, das erste schon an zweiter Stelle
  const schritt = Math.max(2, Math.floor(MIX.length / (eigen.length + 1)));
  eigen.forEach((b, i) => MIX.splice(Math.min(1 + i * (schritt + 1), MIX.length), 0, b));
}
function tagesBild() { return MIX[hash(new Date().toDateString()) % MIX.length]; }
function fortschritt(id) { const r = S.runs[id]; return r && r.state ? Math.round(100 * r.state.placed.filter(Boolean).length / r.n) : (r ? 0 : null); }
// Fortschritt als kleiner Ring (ohne Zahl), geschafft als Stern
function marke(el, id) {
  el.querySelectorAll('.mark').forEach(m => m.remove());
  const p = fortschritt(id);
  if (p !== null) el.insertAdjacentHTML('beforeend', `<span class="mark ring" style="--p:${Math.max(6, p)}"></span>`);
  else if (S.done[id]) el.insertAdjacentHTML('beforeend', '<span class="mark star"><svg><use href="#i-star"/></svg></span>');
}
function kachel(b, onclick, heute) {
  const el = document.createElement('button'); el.className = 'tile' + (heute ? ' today' : ''); el.setAttribute('aria-label', b.name); el.dataset.id = b.id;
  if (FARBE[b.id]) el.style.backgroundColor = FARBE[b.id];   // Grundfarbe des Bildes, bis es geladen ist
  el.innerHTML = `<img alt="" loading="lazy" decoding="async" src="${heute ? b.datei : (b.klein || b.datei)}">`;
  const img = el.querySelector('img'); img.onload = () => el.classList.add('da');
  if (heute) el.insertAdjacentHTML('beforeend', '<span class="sun"><svg><use href="#i-sun"/></svg></span><span class="go"><svg><use href="#i-play"/></svg></span>');
  marke(el, b.id);
  el.onclick = onclick;
  return el;
}
// Start einmal aufbauen; bei Rückkehr nur Marken und Reihenfolge anpassen (kein Flackern, Bilder bleiben geladen)
let startTag = '';
function ladeStart() {
  const f = $('#feed'), t = tagesBild(), tag = new Date().toDateString();
  if (startTag !== tag) {
    startTag = tag; f.innerHTML = '';
    f.appendChild(kachel(t, e => waehle(t.id, e.currentTarget), true));
    MIX.forEach(b => { if (b !== t) f.appendChild(kachel(b, e => waehle(b.id, e.currentTarget))); });
  }
  const tiles = [...f.querySelectorAll('.tile:not(.today)')];
  tiles.forEach(el => marke(el, el.dataset.id));
  marke(f.querySelector('.tile.today'), t.id);
  // angefangene Puzzles direkt hinter das Tagespuzzle, zuletzt gespielte zuerst
  const lauf = tiles.filter(el => S.runs[el.dataset.id]).sort((a, b) => (S.runs[b.dataset.id].t || 0) - (S.runs[a.dataset.id].t || 0));
  const rest = tiles.filter(el => !S.runs[el.dataset.id]).sort((a, b) => MIX.indexOf(bild(a.dataset.id)) - MIX.indexOf(bild(b.dataset.id)));
  const soll = [...lauf, ...rest];
  if (soll.some((el, i) => tiles[i] !== el)) soll.forEach(el => f.appendChild(el));
}

// ---------- Teile wählen ----------
// Antippen wählt die Teilezahl (Raster erscheint auf dem Bild). Start über „Los geht's“, das Bild oder ein zweites Antippen.
let wahl = 48;
function waehle(id, von) {
  const b = bild(id); aktuell = b; wahl = S.last.n;
  $('#selImg').src = b.klein || b.datei; $('#selPic').style.backgroundColor = FARBE[id] || '';
  ladeBild(b.datei).then(i => { if (aktuell === b) $('#selImg').src = i.src; }).catch(() => {});
  const box = $('#selOpts'); box.innerHTML = '';
  const run = S.runs[id], rb = $('#selResume');
  rb.hidden = !run;
  if (run) { rb.querySelector('.ring').style.setProperty('--p', Math.max(6, fortschritt(id))); rb.onclick = () => spiele(id, run.n, true, $('#selPic')); }
  STUFEN.forEach(n => {
    const o = document.createElement('button');
    o.className = 'pz'; o.dataset.n = n; o.setAttribute('aria-label', n + ' Teile');
    o.innerHTML = `<svg><use href="#i-piece"/></svg><b>${n}</b>`;
    o.onclick = () => { if (wahl === n) spiele(id, n, false, $('#selPic')); else setzeWahl(n); };
    box.appendChild(o);
  });
  $('#selPic').onclick = $('#bGo').onclick = () => spiele(id, wahl, false, $('#selPic'));
  const alt = ([...document.querySelectorAll('.scr')].find(x => !x.hidden) || { id: 's-start' }).id.slice(2);
  show('select'); setzeWahl(wahl);
  // Kachel wächst zum Auswahlbild
  if (von && !RUHIG.matches) {
    const vi = von.querySelector('img'), si = $('#selImg'), k = klon(vi || von, vi ? vi.src : b.klein, '1.6cqw');
    si.style.opacity = 0; blende(alt, 'select');
    requestAnimationFrame(() => {
      const r = si.getBoundingClientRect();
      k.animate([{ left: k.style.left, top: k.style.top, width: k.style.width, height: k.style.height, borderRadius: '1.6cqw' },
        { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '1.2cqw' }],
        { duration: 480, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'forwards' }).finished.then(() => { si.style.opacity = ''; k.remove(); });
    });
  }
}
$('#bSelBack').onclick = () => { ladeStart(); show('start'); };
function setzeWahl(n) {
  wahl = n;
  document.querySelectorAll('#selOpts .pz').forEach(o => o.classList.toggle('on', +o.dataset.n === n));
  const [c, r] = GRIDS[n]; $('#selPic').style.setProperty('--ar', `${c}/${r}`);
  requestAnimationFrame(() => zeichneRaster(c, r));
}
// Puzzle-Raster mit Nasen: feiner dunkler Strich mit hellem Saum, wie ein echtes Puzzle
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
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2.4; g.stroke();
  g.strokeStyle = 'rgba(25,25,30,.72)'; g.lineWidth = 1.1; g.stroke();
}

// ---------- Puzzle ----------
let startNr = 0, festT = 0;
async function spiele(id, n, weiter, von) {
  const nr = ++startNr, b = bild(id); aktuell = b;   // schnelles Mehrfachtippen: nur der letzte Start zählt
  if (puzzle) { puzzle.destroy(); puzzle = null; }
  document.querySelectorAll('.klon').forEach(k => k.remove());
  // Auswahlbild fliegt gleich aufs Brett; bis das Bild geladen ist, liegt die Kopie still an ihrer Stelle
  const k = von && !RUHIG.matches ? klon(von.querySelector('img') || von, $('#selImg').src, '1.2cqw') : null;
  clearTimeout(festT); fest.stop();
  let run = weiter ? S.runs[id] : null;
  if (!run) { run = { n, seed: (Date.now() ^ hash(id)) & 0xffffff, state: null }; }   // erst beim ersten Zug speichern
  if (!run.used) run.used = { eye: 0, hint: 0 };
  aktRun = run; knoepfe();
  if (STUFEN.includes(run.n)) S.last.n = run.n; sichern();
  show('puzzle'); $('#s-puzzle').classList.add('laedt');
  if (k) blende('select', 'puzzle', 260);
  zeigeGrid(); $('#bEdge').classList.remove('on'); $('#progFill').style.width = '0';
  let img;
  try { img = await ladeBild(b.datei); }
  catch (e) { try { img = await ladeBild(b.klein); } catch (e2) { img = null; } }
  if (nr !== startNr) { k && k.remove(); return; }
  $('#s-puzzle').classList.remove('laedt');
  if (!img) { k && k.remove(); toast('Bild konnte nicht geladen werden.'); ladeStart(); show('start'); return; }
  puzzle = new Puzzle({
    root: $('#s-puzzle'), img, n: run.n, seed: run.seed, saved: run.state, ghost: S.settings.ghost, grid: S.settings.grid !== false,
    idleMs: S.settings.hilfen.auto * 1000, hand: S.settings.hilfen.hand, daneben: S.settings.hilfen.daneben,
    cb: {
      touch: weck, pick: ton.nehmen, snap: f => ton.klick(f), tipp: ton.tipp,
      progress: f => { $('#progFill').style.width = (f * 100) + '%'; },
      change: st => { run.state = st; run.t = Date.now(); S.runs[id] = run; sichern(); },
      edgeDone: () => { $('#bEdge').classList.remove('on'); $('#bEdge').setAttribute('aria-pressed', false); ton.rahmen(); },
      done: () => {
        delete S.runs[id];
        S.done[id] = { n: run.n, datum: datumHeute() };
        S.album = S.album.filter(a => a.id !== id); S.album.unshift({ id, n: run.n, datum: datumHeute() });
        sichern(); ton.fertig();
        // Fahrzeug-Moment: das Fahrzeug macht sein Geräusch, dann Feuerwerk oder Ballons über dem Brett; das Bild fliegt klein zum Haus.
        // Die Feier blockiert nichts: Haus und Weiter bleiben antippbar.
        festT = setTimeout(() => { if (nr !== startNr) return; ton.fahrzeug(b.kat);
          if (!RUHIG.matches) fest.los();
          festT = setTimeout(() => { if (nr === startNr) insHaus(img.src); }, 1800); }, 600);
      },
    },
  });
  puzzle.img = img;
  puzzle.intro(k);
  // allererstes Puzzle: eine Hand zeigt einmal, wie es geht
  if (!S.handGezeigt && S.settings.hilfen.hand) { S.handGezeigt = 1; sichern(); const P = puzzle;
    setTimeout(() => { if (puzzle === P && !P.done && !P.drag && !P.pend) P.zeigeHand(P.hint()); }, RUHIG.matches ? 600 : 2600); }
}
// fertiges Bild fliegt klein zum Haus-Knopf (dort geht es zum Album)
function insHaus(src) {
  if ($('#s-puzzle').hidden || RUHIG.matches) return;
  const k = klon($('#board'), src, '.6cqw'), h = $('#bHome').getBoundingClientRect(), z = h.width * .9;
  k.animate([{ opacity: 1 }, { left: h.left + (h.width - z) / 2 + 'px', top: h.top + (h.height - z) / 2 + 'px', width: z + 'px', height: z + 'px', borderRadius: '50%', opacity: .9 }],
    { duration: 750, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished.then(() => {
    k.remove(); ton.klick(1);
    $('#bHome').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
  });
}
$('#bHome').onclick = () => {
  startNr++; clearTimeout(festT);
  const src = puzzle && puzzle.img && puzzle.img.src, id = aktuell && aktuell.id, bo = $('#board').getBoundingClientRect();
  if (puzzle) { puzzle.destroy(); puzzle = null; }
  document.querySelectorAll('.klon').forEach(k => k.remove());
  ladeStart(); show('start');
  // Brett schrumpft zurück auf seine Kachel (nur wenn die Kachel zu sehen ist)
  const t = id && $(`#feed .tile[data-id="${id}"]`), f = $('#feed').getBoundingClientRect();
  if (!src || !t || RUHIG.matches || !bo.width) return;
  const r = t.getBoundingClientRect(); if (r.bottom < f.top || r.top > f.bottom) return;
  const k = document.createElement('div'); k.className = 'klon';
  Object.assign(k.style, { left: bo.left + 'px', top: bo.top + 'px', width: bo.width + 'px', height: bo.height + 'px', borderRadius: '.6cqw', backgroundImage: `url("${src}")` });
  document.body.appendChild(k); blende('puzzle', 'start', 280);
  const ti = t.querySelector('img'); if (ti) ti.style.visibility = 'hidden';
  k.animate([{ left: k.style.left, top: k.style.top, width: k.style.width, height: k.style.height, borderRadius: '.6cqw' },
    { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '2cqw' }],
    { duration: 460, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'forwards' }).finished.then(() => { k.remove(); if (ti) ti.style.visibility = ''; });
};
$('#bEdge').onclick = () => { if (!puzzle) return; const on = puzzle.toggleEdge(); $('#bEdge').classList.toggle('on', on); $('#bEdge').setAttribute('aria-pressed', on); };
// Linien-Knopf: Teilumrisse auf dem Brett an/aus, bleibt für alle Puzzles gemerkt
function zeigeGrid() { const on = S.settings.grid !== false; $('#bGrid').setAttribute('aria-pressed', on); $('#bGrid use').setAttribute('href', on ? '#i-grid' : '#i-grid-off'); }
$('#bGrid').onclick = () => { S.settings.grid = S.settings.grid === false; sichern(); zeigeGrid(); if (puzzle) puzzle.setGrid(S.settings.grid); };
// Hilfe-Knöpfe: ausblenden (aus), Punkte für die übrigen Male, blass wenn verbraucht; freie Plätze von rechts auffüllen
function rest(k) { const h = S.settings.hilfen[k]; return h < 0 ? Infinity : Math.max(0, h - ((aktRun && aktRun.used && aktRun.used[k]) || 0)); }
function knoepfe() {
  const H = S.settings.hilfen;
  $('#bEye').hidden = H.eye === 0; $('#bHint').hidden = H.hint === 0; $('#bEdge').hidden = !H.edge; $('#bGrid').hidden = !H.grid;
  for (const [id, k] of [['#bEye', 'eye'], ['#bHint', 'hint']]) {
    const b = $(id), r = rest(k), pk = b.querySelector('.pk');
    b.classList.toggle('leer', r === 0);
    pk.innerHTML = H[k] < 0 ? '' : H[k] >= 5 ? (r ? `<b>${r}</b>` : '') : Array.from({ length: H[k] }, (_, i) => `<i class="${i < r ? '' : 'weg'}"></i>`).join('');
  }
  let x = 2; for (const id of ['#bHint', '#bEdge', '#bEye', '#bGrid']) { const b = $(id); if (!b.hidden) { b.style.right = x + 'cqw'; x += 9; } }
}
// eine Hilfe verbrauchen; nichts mehr übrig: Knopf schüttelt sich nur
function nutze(k, btn) {
  if (rest(k) <= 0) { btn.animate([{ translate: '0' }, { translate: '-.8cqw' }, { translate: '.8cqw' }, { translate: '0' }], 260); return false; }
  if (S.settings.hilfen[k] > 0 && aktRun) { aktRun.used[k] = (aktRun.used[k] || 0) + 1; if (S.runs[aktuell.id] === aktRun) sichern(); knoepfe(); }
  return true;
}
$('#bEye').onclick = () => { if (!puzzle || !nutze('eye', $('#bEye'))) return; puzzle.peek(true); clearTimeout($('#bEye').t); $('#bEye').t = setTimeout(() => puzzle && puzzle.peek(false), 1800); };
$('#bHint').onclick = () => { if (puzzle && !puzzle.done && nutze('hint', $('#bHint'))) { puzzle.hint(); ton.tipp(); } };
$('#bNext').onclick = () => {
  const i = MIX.indexOf(aktuell), nx = MIX[(i + 1) % MIX.length];
  spiele(nx.id, S.last.n, false);
};
let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (puzzle) puzzle.layout(); if (!$('#s-select').hidden) setzeWahl(wahl); }, 150); });

// ---------- Album ----------
// Garage: oben die geschafften Bilder (neueste zuerst, mit Teilezahl), danach alle anderen als blasse Umrisse zum Antippen
$('#bAlbum').onclick = () => { $('#albumBig').hidden = true;
  const g = $('#albumGrid'); g.innerHTML = '';
  S.album.forEach(a => { const b = bild(a.id); if (!b) return; const el = kachel(b, () => albumGross(a)); el.classList.add('geschafft');
    el.querySelectorAll('.mark').forEach(m => m.remove()); el.insertAdjacentHTML('beforeend', `<span class="zahl">${a.n}</span>`); g.appendChild(el); });
  const da = new Set(S.album.map(a => a.id));
  MIX.forEach(b => { if (da.has(b.id)) return; const el = kachel(b, e => waehle(b.id, e.currentTarget)); el.classList.add('offen');
    el.setAttribute('aria-label', b.name + ' (noch nicht gepuzzelt)'); el.querySelectorAll('.mark').forEach(m => m.remove()); g.appendChild(el); });
  show('album'); g.scrollTop = 0;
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
  box.className = 'scr'; box.id = 's-pdf'; box.style.cssText = 'background:rgba(31,42,54,.55);z-index:30;display:grid;place-items:center';
  box.innerHTML = `<div class="dialog">
    <h1>PDF-Blatt</h1><p class="hint">Wird vorbereitet …</p>
    <div style="display:flex;gap:12px;flex-wrap:wrap"><button class="txtbtn" id="pShare" disabled>Teilen, Mailen oder Drucken</button>
    <button class="txtbtn alt" id="pClose">Schließen</button></div></div>`;
  $('#app').appendChild(box);
  box.querySelector('#pClose').onclick = () => box.remove();
  const name = (S.settings.name || '').trim();
  const zeilen = [`${b.name} · ${n} Teile`, `gepuzzelt am ${datum}` + (name ? ` von ${name}` : '')];
  try {
    const img = await ladeBild(b.datei);
    const fuss = /^https:/.test(b.quelle || '') ? `Foto: ${b.urheber}, ${b.lizenz}, Wikimedia Commons (verkleinert). ${b.quelle}` : '';
    const blob = await machePdf({ img, titel: 'Geschafft!', zeilen, fuss });
    const datei = `Puzzle ${b.name} ${datum.replace(/\./g, '-')}.pdf`;
    box.querySelector('.hint').textContent = zeilen.join(' · ');
    const sb = box.querySelector('#pShare'); sb.disabled = false;
    sb.onclick = async () => { const r = await teilePdf(blob, datei); if (r !== 'abgebrochen') box.remove(); };
  } catch (e) { box.querySelector('.hint').textContent = 'Das PDF konnte nicht erstellt werden.'; }
}

// ---------- Eltern-Bereich ----------
halten($('#bGear'), () => {
  $('#pName').value = S.settings.name; $('#pGhost').checked = S.settings.ghost; $('#pSound').checked = S.settings.sound;
  elternHilfen();
  info(); eigeneListe();
  elternStatus();
  const ol = $('#pCredits'); ol.textContent = '';
  for (const b of K.bilder) {
    if (!/^https:\/\//.test(b.quelle || '')) continue;
    const li = document.createElement('li');
    li.textContent = `${b.name} · ${b.urheber} · ${b.lizenz} · Wikimedia Commons, verkleinert · ${b.quelle.replace('https://', '')}`; ol.append(li);
  }
  show('parents');
});
// Alle Bilder einmal laden, damit der Offline-Speicher sie hat (z. B. vor einer Autofahrt)
$('#pOffline').addEventListener('click', async e => {
  const btn = e.currentTarget, liste = K.bilder.filter(b => !b.eigen).flatMap(b => [b.datei, b.klein]);
  btn.disabled = true; let n = 0, fehl = 0;
  for (let i = 0; i < liste.length; i += 6) {
    await Promise.all(liste.slice(i, i + 6).map(u => fetch(u).then(r => { if (!r.ok) fehl++; }).catch(() => fehl++)));
    n = Math.min(i + 6, liste.length); btn.textContent = `Speichere … ${Math.round(n / liste.length * 100)} %`;
  }
  btn.textContent = fehl ? `${fehl} Bilder fehlen, bitte mit Internet nochmal tippen` : 'Alle Bilder gespeichert';
  btn.disabled = false;
});
// Spielstand: dauerhaft speichern lassen, Status zeigen, sichern, laden, zurücksetzen
async function schuetze() { try { if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch (e) { /* egal */ } }
async function elternStatus() {
  try { $('#pPersist').textContent = navigator.storage && navigator.storage.persisted && await navigator.storage.persisted() ? 'Ja' : 'Nein – App über den Home-Bildschirm starten'; }
  catch (e) { $('#pPersist').textContent = 'unbekannt'; }
  try { const c = await caches.open('fp-bilder'), n = (await c.keys()).filter(r => !/\/klein\//.test(r.url)).length; const nk = K.bilder.filter(b => !b.eigen).length; $('#pOffStat').textContent = `${Math.min(n, nk)} von ${nk}`; }
  catch (e) { $('#pOffStat').textContent = 'unbekannt'; }
}
$('#pSichern').addEventListener('click', async () => {
  const datei = new File([JSON.stringify(S)], `Puzzle-Spielstand ${datumHeute().replace(/\./g, '-')}.json`, { type: 'application/json' });
  try { if (navigator.canShare && navigator.canShare({ files: [datei] })) { await navigator.share({ files: [datei] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = datei.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});
$('#pLaden').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text()); if (!d || typeof d !== 'object' || !d.settings || !d.done) throw new Error('kein Spielstand');
    Object.assign(S, d); sichern(); tonAn(S.settings.sound); startTag = ''; ladeStart(); toast('Spielstand geladen.');
  } catch (err) { toast('Die Datei ist kein Spielstand.'); }
});
$('#pReset').addEventListener('click', e => {
  const b = e.currentTarget, text = 'Fortschritt und Album zurücksetzen';
  if (!b.dataset.sicher) { b.dataset.sicher = 1; b.textContent = 'Wirklich alles zurücksetzen? Nochmal tippen'; clearTimeout(b.t);
    b.t = setTimeout(() => { delete b.dataset.sicher; b.textContent = text; }, 4000); return; }
  clearTimeout(b.t); delete b.dataset.sicher; b.textContent = text;
  S.done = {}; S.runs = {}; S.album = []; S.mb = { done: {} }; S.fs = { n: 0, nr: 0 }; sichern(); startTag = ''; ladeStart(); toast('Fortschritt und Album sind zurückgesetzt.');
  info();
});
$('#pName').addEventListener('input', e => { S.settings.name = e.target.value.slice(0, 40); sichern(); });
$('#pGhost').addEventListener('change', e => { S.settings.ghost = e.target.checked; sichern(); if (puzzle) puzzle.setGhost(S.settings.ghost); });
// Hilfen einstellen
function elternHilfen() {
  const H = S.settings.hilfen;
  document.querySelectorAll('#s-parents .seg').forEach(seg => { const k = seg.dataset.h, v = String(H[k]);
    seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); });
  $('#pEdge').checked = H.edge; $('#pGridK').checked = H.grid; $('#pHand').checked = H.hand; $('#pDaneben').checked = H.daneben;
}
document.querySelectorAll('#s-parents .seg').forEach(seg => seg.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const k = seg.dataset.h;
  S.settings.hilfen[k] = +b.dataset.v;
  sichern(); elternHilfen();
}));
[['#pEdge', 'edge'], ['#pGridK', 'grid'], ['#pHand', 'hand'], ['#pDaneben', 'daneben']].forEach(([id, k]) =>
  $(id).addEventListener('change', e => { S.settings.hilfen[k] = e.target.checked; sichern(); }));
$('#pSound').addEventListener('change', e => { S.settings.sound = e.target.checked; tonAn(S.settings.sound); sichern(); });

function info() {
  const ne = K.bilder.filter(b => b.eigen).length;
  $('#pInfo').textContent = `${Object.keys(S.done).length} Puzzles geschafft · ${K.bilder.length} Bilder${ne ? `, davon ${ne} eigene` : ''} · Fassung ${window.APP_VERSION || ''}`;
}

// ---------- Eigene Bilder (nur auf diesem iPad) ----------
let EIGENE = [];
const url = d => URL.createObjectURL(d instanceof Blob ? d : new Blob([d], { type: 'image/jpeg' }));
function eigeneInKatalog() {
  K.bilder.filter(b => b.eigen).forEach(b => { URL.revokeObjectURL(b.datei); URL.revokeObjectURL(b.klein); });
  K.bilder = K.bilder.filter(b => !b.eigen);
  for (const r of EIGENE) {
    K.bilder.push({ id: r.id, name: r.name, kat: 'eigene', eigen: true, datei: url(r.datei), klein: url(r.klein) });
    FARBE[r.id] = r.farbe;
  }
  mische(); startTag = '';
}
function eigeneListe() {
  const box = $('#pEigenListe'); box.textContent = '';
  for (const r of EIGENE) {
    const b = bild(r.id), z = document.createElement('div'); z.className = 'zeile eigen';
    z.innerHTML = `<img alt=""><input maxlength="60" autocomplete="off" aria-label="Name des Bildes"><button class="weg" aria-label="Bild entfernen">Entfernen</button>`;
    z.querySelector('img').src = b ? b.klein : '';
    const inp = z.querySelector('input'); inp.value = r.name;
    inp.addEventListener('change', async () => { r.name = inp.value.trim() || r.name; inp.value = r.name; if (b) b.name = r.name; await EIGEN.speichere(r).catch(() => {}); });
    const weg = z.querySelector('.weg');
    weg.addEventListener('click', async () => {
      if (!weg.dataset.sicher) { weg.dataset.sicher = 1; weg.textContent = 'Wirklich?'; clearTimeout(weg.t); weg.t = setTimeout(() => { delete weg.dataset.sicher; weg.textContent = 'Entfernen'; }, 4000); return; }
      await EIGEN.loesche(r.id).catch(() => {});
      EIGENE = EIGENE.filter(x => x !== r); delete S.runs[r.id]; delete S.done[r.id]; S.album = S.album.filter(a => a.id !== r.id); sichern();
      eigeneInKatalog(); ladeStart(); eigeneListe(); info();
    });
    box.appendChild(z);
  }
  $('#pEigenLeer').hidden = EIGENE.length > 0;
}
$('#pEigen').addEventListener('change', async e => {
  const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
  const lab = $('#pEigenKnopf'), text = lab.firstChild.textContent; let ok = 0, fehl = 0;
  for (const [i, f] of files.entries()) {
    lab.firstChild.textContent = `Bilder werden aufbereitet … ${i + 1} von ${files.length}`;
    try { const r = await EIGEN.aufbereiten(f, EIGENE.length + 1); await EIGEN.speichere(r); EIGENE.push(r); ok++; }
    catch (err) { fehl++; }
  }
  lab.firstChild.textContent = text;
  eigeneInKatalog(); ladeStart(); eigeneListe(); info(); schuetze();
  toast(fehl ? `${ok} Bilder hinzugefügt, ${fehl} ließen sich nicht öffnen.` : `${ok} ${ok === 1 ? 'Bild' : 'Bilder'} hinzugefügt.`);
});

// ---------- Magnetbau ----------
MB = magnetbau({ S, sichern, show, ton });

// ---------- Fehlersuche ----------
FS = fehlersuche({ S, sichern, show, ton });

// ---------- Willkommen: Gruß, Sterne, die drei Spiele, Weiter-Knöpfe für Angefangenes ----------
function willkommen() {
  $('#wName').textContent = (S.settings.name || '').trim() || 'du';
  $('#wSterne').textContent = Object.keys(S.done).length + Object.keys((S.mb && S.mb.done) || {}).length + FS.geschafft();
  // Puzzle: das zuletzt gespielte angefangene
  const id = Object.keys(S.runs).filter(k => bild(k)).sort((a, b) => (S.runs[b].t || 0) - (S.runs[a].t || 0))[0], pw = $('#wPzWeiter');
  pw.hidden = !id;
  if (id) { const b = bild(id); pw.dataset.id = id;
    pw.querySelector('.mini-bild').innerHTML = `<img alt="" src="${b.klein || b.datei}">`;
    pw.querySelector('.wring').style.setProperty('--p', Math.max(6, fortschritt(id) || 0)); }
  // Magnetbau: das angefangene Modell
  const m = MB && MB.angefangen(), mw = $('#wMbWeiter');
  mw.hidden = !m;
  if (m) { const mb = mw.querySelector('.mini-bild'); mb.className = 'mini-bild sz-' + szene(m.m); mb.innerHTML = `<span class="pic">${m.bild}</span>`;
    mw.querySelector('.wring').style.setProperty('--p', Math.max(6, Math.round(100 * m.cur / m.n))); }
}
$('#wPuzzle').addEventListener('click', () => { ladeStart(); show('start'); });
$('#wMagnet').addEventListener('click', () => MB.wahl());
$('#wFehler').addEventListener('click', () => FS.start());
$('#wPzWeiter').addEventListener('click', e => { const id = e.currentTarget.dataset.id, r = S.runs[id];
  if (r && bild(id)) { aktuell = bild(id); spiele(id, r.n, true); } });
$('#wMbWeiter').addEventListener('click', () => MB.weiter());

// ---------- Start der App ----------
(async function () {
  try { K = await (await fetch('bilder/katalog.json', { cache: 'no-cache' })).json(); }
  catch (e) { toast('Bilder konnten nicht geladen werden.'); return; }
  try { FARBE = await (await fetch('bilder/farben.json')).json(); } catch (e) { /* ohne Farben weiter */ }
  schuetze();
  EIGENE = await EIGEN.alle(); eigeneInKatalog();
  ladeStart(); if (!$('#s-willkommen').hidden) show('willkommen');   // wer schon ein Spiel angetippt hat, bleibt dort
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
