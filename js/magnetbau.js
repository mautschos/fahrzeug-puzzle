// Magnetbau: mit echten Magnetbausteinen nachbauen. Auswahl der Modelle, dann Schritt für Schritt (1–4 Teile je Schritt).
// Ohne Text: Teile als Symbol mit Anzahl, nächster Schritt gestrichelt und blinkend, Modell mit dem Finger drehen.
import { draw, icon, SORTE } from './mb-render.js';
import { MODELLE } from './mb-modelle.js';
import { vorschau, belebe, szene, weck } from './mb-vorschau.js';

const $ = s => document.querySelector(s);
const RUHIG = matchMedia('(prefers-reduced-motion: reduce)');
const SV = {
  back: '<svg viewBox="0 0 24 24"><path d="M15.4 4.6a1.5 1.5 0 0 1 0 2.1L10.1 12l5.3 5.3a1.5 1.5 0 1 1-2.1 2.1l-6.4-6.4a1.5 1.5 0 0 1 0-2.1l6.4-6.4a1.5 1.5 0 0 1 2.1 0Z"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M8.6 4.6a1.5 1.5 0 0 0 0 2.1l5.3 5.3-5.3 5.3a1.5 1.5 0 1 0 2.1 2.1l6.4-6.4a1.5 1.5 0 0 0 0-2.1l-6.4-6.4a1.5 1.5 0 0 0-2.1 0Z"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 4.8v14.4a1.2 1.2 0 0 0 1.8 1l11.3-7.2a1.2 1.2 0 0 0 0-2L9.8 3.8A1.2 1.2 0 0 0 8 4.8Z"/></svg>',
  again: '<svg viewBox="0 0 24 24"><path d="M12 5V1L7 6l5 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>',
  grid: '<svg viewBox="0 0 24 24"><path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 2.5 2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8Z"/></svg>',
};
// leicht zuerst, innerhalb der Stufe in der Reihenfolge der Modellliste
const REIHE = MODELLE.map((m, i) => ({ m, i })).sort((a, b) => a.m.d - b.m.d || a.i - b.i).map(o => o.m);

export function magnetbau({ S, sichern, show, ton }) {
  const st = () => (S.mb = S.mb || { done: {} });
  let M = null, cur = -1, th = 0, spin = 0, gebaut = false;

  // ---------- Auswahl ----------
  function wahl() {
    const g = $('#mbGrid');
    if (!gebaut) {
      gebaut = true;
      g.innerHTML = REIHE.map(m => `<button class="tile mbt sz-${szene(m)}" data-id="${m.id}" aria-label="${m.name}"><span class="pic"></span></button>`).join('');
      g.querySelectorAll('.mbt').forEach(el => belebe(el.querySelector('.pic'), MODELLE.find(m => m.id === el.dataset.id)));
    }
    g.querySelectorAll('.mbt').forEach(el => {
      el.querySelectorAll('.mark').forEach(x => x.remove());
      if (st().done[el.dataset.id]) el.insertAdjacentHTML('beforeend', `<span class="mark star">${SV.star}</span>`);
    });
    cancelAnimationFrame(spin);
    show('mbwahl'); weck();
  }
  $('#mbGrid').addEventListener('click', e => { const b = e.target.closest('.mbt'); if (b) start(b.dataset.id); });

  // ---------- Bauen ----------
  function start(id, weiter) {
    M = MODELLE.find(m => m.id === id); th = M.th;
    const l = st().lauf; cur = weiter && l && l.id === id ? Math.min(l.cur, M.steps.length - 1) : -1;
    $('#mbTip').style.opacity = 1; show('mbbau'); render(false); dreh();
  }
  function dreh() {   // Übersicht dreht sich langsam, bis gebaut wird
    cancelAnimationFrame(spin);
    if (cur !== -1 || RUHIG.matches) return;
    const f = () => { th += .006; view(); spin = requestAnimationFrame(f); }; spin = requestAnimationFrame(f);
  }
  function view(pop) {
    const n = M.steps.length;
    $('#mbView').innerHTML = draw(M, cur < 0 ? n : cur, th, { mat: 1, ghost: cur >= 0 && cur < n, pop, hop: cur >= n });
  }
  function render(pop) {
    const n = M.steps.length; view(pop);
    // angefangenes Modell merken (für „Weiter“ auf dem Willkommensbildschirm), fertig gebautes vergessen
    const l = st().lauf;
    if (cur >= 0 && cur < n) { st().lauf = { id: M.id, cur, t: Date.now() }; sichern(); }
    else if (cur >= n && l && l.id === M.id) { delete st().lauf; sichern(); }
    $('#mbSteps').innerHTML = cur < 0 ? '' : M.steps.map((_, i) => `<i class="${i < cur ? 'on' : i === cur ? 'cur' : ''}"></i>`).join('');
    let h = '';
    if (cur < 0) {
      const cnt = {}; M.steps.flat().forEach(p => { (cnt[p.t] = cnt[p.t] || { n: 0, c: p.c }).n++; });
      const sorten = SORTE.filter(t => cnt[t]);
      h = `<div class="mblist${sorten.length > 4 ? ' zwei' : ''}">${sorten.map(t => `<div class="row">${icon(t, cnt[t].c)}<b>${cnt[t].n}</b></div>`).join('')}</div>` +
        `<button class="mbgo" id="mbGo" aria-label="Los">${SV.play}</button>`;
    } else if (cur < n) {
      const s = M.steps[cur];
      h = `<div class="mbparts${s.length === 1 ? ' one' : ''}">${s.map(p => `<div class="pi">${icon(p.t, p.c)}</div>`).join('')}</div>` +
        `<div class="mbnav"><button class="mbsm" id="mbBk" aria-label="Schritt zurück" ${cur === 0 ? 'disabled' : ''}>${SV.back}</button>` +
        `<button class="mbgo" id="mbGo" aria-label="Weiter">${SV.next}</button></div>`;
    } else {
      h = `<div class="mbstars">${SV.star}${SV.star}${SV.star}</div>` +
        `<div class="mbnav"><button class="mbsm" id="mbAgain" aria-label="Nochmal bauen">${SV.again}</button>` +
        `<button class="mbgo" id="mbGo" aria-label="Andere Modelle">${SV.grid}</button></div>`;
    }
    $('#mbSide').innerHTML = h;
    $('#mbGo').onclick = () => {
      if (cur >= n) { wahl(); return; }
      cur++;
      if (cur >= n) { st().done[M.id] = 1; sichern(); ton.fertig(); } else ton.klick(cur / n);
      dreh(); render(true);
    };
    if ($('#mbBk')) $('#mbBk').onclick = () => { if (cur > 0) { cur--; render(false); } };
    if ($('#mbAgain')) $('#mbAgain').onclick = () => { cur = 0; render(false); };
  }
  $('#mbBack').onclick = () => { cancelAnimationFrame(spin); wahl(); };

  // mit dem Finger drehen, Knopf dreht um 90°
  let dx = null; const stg = $('#mbStage');
  stg.addEventListener('pointerdown', e => { if (e.target.closest('.mbrot')) return; dx = e.clientX; cancelAnimationFrame(spin); stg.setPointerCapture(e.pointerId); $('#mbTip').style.opacity = 0; });
  stg.addEventListener('pointermove', e => { if (dx === null) return; th += (e.clientX - dx) * .011; dx = e.clientX; view(); });
  ['pointerup', 'pointercancel'].forEach(ev => stg.addEventListener(ev, () => { dx = null; }));
  $('#mbRot').onclick = () => {
    cancelAnimationFrame(spin); $('#mbTip').style.opacity = 0;
    const a = th, b = th + Math.PI / 2, t0 = performance.now();
    const f = t => { const k = RUHIG.matches ? 1 : Math.min(1, (t - t0) / 450), e = 1 - Math.pow(1 - k, 3); th = a + (b - a) * e; view(); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  };
  // für den automatischen Test
  window.MB = { MODELLE, start, get cur() { return cur; }, set cur(v) { cur = v; render(false); } };
  // angefangenes Modell: Bild und Fortschritt für den Weiter-Knopf
  function angefangen() {
    const l = st().lauf, m = l && MODELLE.find(x => x.id === l.id);
    return m ? { m, cur: l.cur, n: m.steps.length, bild: vorschau(m, m.th, l.cur) } : null;
  }
  return { wahl, angefangen, weiter: () => { const l = st().lauf; if (l) start(l.id, true); }, stop: () => cancelAnimationFrame(spin) };
}
