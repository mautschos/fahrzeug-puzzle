// Puzzle-Mechanik: Teile schneiden, Leiste rechts (scrollbar), Ziehen, Einrasten, Tipp, Randteile.
// Jedes Teil ist ein eigenes <canvas>, das einmal gezeichnet und dann nur noch verschoben wird (schnell auf dem iPad).

const MR = 0.28;          // Nasen-Rand: so viel ragt eine Nase höchstens über das Quadrat hinaus (Anteil der Teilgröße)

export function rnd(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Form einer Nase (Kante in Einheiten der Teilgröße: l entlang, w nach außen). Nach dem bekannten Muster
// „Hals – Kopf – Hals“ mit drei Bézier-Bögen, jede Kante mit etwas Zufall für Lage, Größe und Neigung.
function nase(R) {
  const j = () => (R() - .5) * 2, t = .094 + R() * .014, k = .8;   // k staucht die Höhe, damit die Nase kräftig, aber nicht zu lang ist
  const a = j() * .03, b = j() * .045, c = j() * .012, d = j() * .025, e = j() * .03;
  return [[0, 0], [.2, a], [.5 + b + d, -t + c], [.5 - t + b, t + c], [.5 - 2 * t + b - d, 3 * t + c],
    [.5 + 2 * t + b - d, 3 * t + c], [.5 + t + b, t + c], [.5 + b + d, -t + c], [.8, e], [1, 0]].map(([l, w]) => [l, w * k]);
}

// Raster zur Teilezahl (Bild wird passend zugeschnitten)
export const GRIDS = { 12: [4, 3], 24: [6, 4], 35: [7, 5], 48: [8, 6], 96: [12, 8], 150: [15, 10] };   // 12, 24 und 35 nur noch für alte Spielstände

export class Puzzle {
  constructor(o) {
    Object.assign(this, { cb: {}, ghost: true, grid: true, daneben: false, idleMs: 18000, hand: true }, o);   // daneben: nach 2× daneben Platz zeigen (vorerst aus)
    this.sec = o.root;
    this.boardEl = this.sec.querySelector('#board');
    this.layer = this.sec.querySelector('#layer');
    this.trayEl = this.sec.querySelector('#tray');
    this.scroll = this.sec.querySelector('#trayScroll');
    this.space = this.sec.querySelector('#traySpace');
    this.glow = this.sec.querySelector('#glow');
    [this.cols, this.rows] = GRIDS[o.n];
    const R = rnd(o.seed);
    // Jede Kante bekommt eine eigene Nase: Richtung, Lage, Kopfgröße, Neigung und leicht gewellte Ränder.
    this.hT = []; this.vT = []; this.hE = []; this.vE = [];
    for (let r = 0; r < this.rows; r++) {
      this.hT.push([]); this.vT.push([]); this.hE.push([]); this.vE.push([]);
      for (let c = 0; c < this.cols; c++) {
        this.hT[r].push(R() < .5 ? 1 : -1); this.vT[r].push(R() < .5 ? 1 : -1);
        this.hE[r].push(nase(R)); this.vE[r].push(nase(R));
      }
    }
    this.pieces = [];
    for (let i = 0; i < this.cols * this.rows; i++) {
      const r = Math.floor(i / this.cols), c = i % this.cols;
      const el = document.createElement('canvas'); el.className = 'pc';
      const p = { i, r, c, el, placed: false, tray: true, fx: .5, fy: .5, slot: 0, fehl: 0,
        edge: r === 0 || c === 0 || r === this.rows - 1 || c === this.cols - 1 };
      this.pieces.push(p); this.bind(p);
    }
    this.order = this.pieces.slice();
    for (let k = this.order.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [this.order[k], this.order[j]] = [this.order[j], this.order[k]]; }
    this.order.sort((a, b) => b.edge - a.edge);   // Randteile zuerst in der Leiste, sonst gemischt
    if (o.saved) {
      (o.saved.placed || []).forEach((v, i) => { const p = this.pieces[i]; if (v && p) { p.placed = true; p.tray = false; p.el.classList.add('placed'); p.el.style.zIndex = 1; } });
      Object.entries(o.saved.loose || {}).forEach(([i, xy]) => { const p = this.pieces[i]; if (p && !p.placed) { p.tray = false; p.fx = xy[0]; p.fy = xy[1]; } });
    }
    this.edgeOnly = false; this.drag = null; this.pend = null; this.z = 10; this.done = false;
    this.layer.innerHTML = ''; this.scroll.querySelectorAll('.pc').forEach(x => x.remove()); this.scroll.scrollTop = 0;
    this.sec.classList.remove('done');
    this.onMove = e => this.pmove(e); this.onUp = e => this.pup(e);

    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    // jede Berührung setzt die Hilfe-Uhr zurück
    this.onDown = () => this.ruhe(); this.sec.addEventListener('pointerdown', this.onDown, true);
    this.layout();
    this.progress();
    this.ruhe();
  }

  destroy() {
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    clearTimeout(this.holdT); clearTimeout(this.idleT); this.handWeg();
    this.sec.removeEventListener('pointerdown', this.onDown, true);
    clearTimeout(this.hintT); this.glow.classList.remove('on'); this.sec.classList.remove('done');
    this.introEnde && this.introEnde();
    this.layer.innerHTML = ''; this.scroll.querySelectorAll('.pc').forEach(x => x.remove());
  }

  // ---------- Geometrie und Zeichnen ----------
  layout() {
    const W = this.sec.clientWidth, H = this.sec.clientHeight, u = W / 100, v = H / 100;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    // Leiste je Stufe: bis 35 Teile eine Spalte mit großen Teilen, ab 48 zwei Spalten
    const zwei = this.cols * this.rows >= 48, tw = (zwei ? 17 : 15) * u;
    const tray = { x: W - 2 * u - tw, y: 14 * v, w: tw, h: 84 * v };
    const area = { x: 2 * u, y: 14 * v, w: tray.x - 4 * u, h: 84 * v };
    const s = Math.min(area.w / this.cols, area.h / this.rows);
    const bw = s * this.cols, bh = s * this.rows;
    const bx = area.x + (area.w - bw) / 2, by = area.y + (area.h - bh) / 2;
    const m = s * MR, F = s + 2 * m;
    const tcols = zwei ? 2 : 1;
    const ts = Math.min(tray.w / tcols * (zwei ? 0.98 : 0.86) / F, 1.3);
    const slotH = F * ts * 0.86;
    this.G = { W, H, u, v, dpr, tray, s, bw, bh, bx, by, m, F, ts, tcols, slotH, colW: tray.w / tcols };

    // Bild einmal auf Brettgröße skalieren (Zuschnitt auf das Raster-Seitenverhältnis, mittig)
    const img = this.img, A = this.cols / this.rows, iw = img.naturalWidth, ih = img.naturalHeight;
    let cw = iw, ch = ih, cx = 0, cy = 0;
    if (iw / ih > A) { cw = ih * A; cx = (iw - cw) / 2; } else { ch = iw / A; cy = (ih - ch) / 2; }
    const off = this.off = document.createElement('canvas');
    off.width = Math.round(bw * dpr); off.height = Math.round(bh * dpr);
    const oc = off.getContext('2d'); oc.imageSmoothingQuality = 'high';
    oc.drawImage(img, cx, cy, cw, ch, 0, 0, off.width, off.height);

    Object.assign(this.boardEl.style, { left: bx + 'px', top: by + 'px', width: bw + 'px', height: bh + 'px' });
    this.boardEl.width = off.width; this.boardEl.height = off.height;
    this.drawBoard(this.done ? 1 : (this.ghost ? 0.16 : 0));
    Object.assign(this.trayEl.style, { left: tray.x + 'px', top: tray.y + 'px', width: tray.w + 'px', height: tray.h + 'px' });

    for (const p of this.pieces) this.drawPiece(p);
    this.reslot();
    this.pieces.forEach(p => this.place(p, true));
  }

  drawBoard(alpha) {
    const c = this.boardEl.getContext('2d');
    c.clearRect(0, 0, this.boardEl.width, this.boardEl.height);
    if (alpha > 0) { c.globalAlpha = alpha; c.drawImage(this.off, 0, 0); c.globalAlpha = 1; }
    if (alpha >= 1) return;
    // feine Teilumrisse in der Mulde: zeigen, wo etwas hingehört (bei wenigen Teilen etwas deutlicher)
    const { s, m, dpr, bw, bh } = this.G;
    c.save(); c.lineJoin = 'round'; c.lineWidth = Math.max(1, s * .012);
    c.strokeStyle = `rgba(31,42,54,${this.pieces.length <= 35 ? .13 : .09})`;
    if (this.grid) for (const p of this.pieces) { c.setTransform(dpr, 0, 0, dpr, (p.c * s - m) * dpr, (p.r * s - m) * dpr); c.stroke(new Path2D(this.path(p))); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineWidth = Math.max(1.5, s * .02); c.strokeStyle = 'rgba(31,42,54,.16)'; c.strokeRect(0, 0, bw, bh);
    c.restore();
  }

  path(p) {
    const { s, m } = this.G, f = q => q[0].toFixed(1) + ' ' + q[1].toFixed(1);
    // Eine Seite von A nach B. Die Nasen-Punkte sind je Kante einmal festgelegt (Richtung oben→unten bzw. links→rechts);
    // läuft das Nachbarteil die Kante rückwärts ab, wird die Punktliste gespiegelt, damit beide Teile genau passen.
    const side = (A, B, t, e, rev) => {
      if (!t) return ' L' + f(B);
      const ux = (B[0] - A[0]) / s, uy = (B[1] - A[1]) / s, nx = uy, ny = -ux;
      const pt = (a, h) => [A[0] + ux * a * s + nx * h * s * t, A[1] + uy * a * s + ny * h * s * t];
      const q = rev ? e.slice().reverse().map(([l, w]) => [1 - l, w]) : e;
      let d = '';
      for (let k = 1; k < 10; k += 3) d += ' C' + f(pt(...q[k])) + ' ' + f(pt(...q[k + 1])) + ' ' + f(pt(...q[k + 2]));
      return d;
    };
    const { r, c } = p, C = this.cols, R = this.rows;
    const T = [r > 0 ? -this.vT[r - 1][c] : 0, c < C - 1 ? this.hT[r][c] : 0, r < R - 1 ? this.vT[r][c] : 0, c > 0 ? -this.hT[r][c - 1] : 0];
    const E = [r > 0 && this.vE[r - 1][c], this.hE[r][c], this.vE[r][c], c > 0 && this.hE[r][c - 1]];
    const REV = [false, false, true, true];
    const P = [[m, m], [m + s, m], [m + s, m + s], [m, m + s]];
    let d = 'M' + f(P[0]);
    for (let k = 0; k < 4; k++) d += side(P[k], P[(k + 1) % 4], T[k], E[k], REV[k]);
    return d + ' Z';
  }

  drawPiece(p) {
    const { F, dpr, s, m, bw, bh } = this.G, el = p.el;
    el.width = Math.ceil(F * dpr); el.height = Math.ceil(F * dpr);
    el.style.width = F + 'px'; el.style.height = F + 'px';
    const ctx = el.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const path = new Path2D(this.path(p));
    ctx.save(); ctx.clip(path);
    // nur den Ausschnitt des vorskalierten Bildes, der unter dem Teil liegt
    const x0 = p.c * s - m, y0 = p.r * s - m;
    const sx = Math.max(0, x0), sy = Math.max(0, y0), ex = Math.min(bw, x0 + F), ey = Math.min(bh, y0 + F);
    if (ex > sx && ey > sy) ctx.drawImage(this.off, sx * dpr, sy * dpr, (ex - sx) * dpr, (ey - sy) * dpr, sx - x0, sy - y0, ex - sx, ey - sy);
    // Prägung wie bei einem Pappteil: heller Saum oben links, Schatten unten rechts, feine dunkle Kontur
    const b = Math.max(1, s * 0.014);
    ctx.lineJoin = 'round';
    ctx.translate(b * .6, b * .6); ctx.lineWidth = b; ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.stroke(path);
    ctx.translate(-b * 1.2, -b * 1.2); ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.stroke(path);
    ctx.restore();
    ctx.lineWidth = Math.max(.5, s * .004); ctx.strokeStyle = 'rgba(30,25,20,.3)'; ctx.stroke(path);
  }

  // ---------- Einstieg: Bild fliegt aufs Brett, zerfällt, Teile gleiten in die Leiste ----------
  // k: Bild-Kopie (fixed), die schon an der Startstelle liegt; ohne k blendet das Brett nur kurz ein.
  intro(k) {
    const G = this.G, sb = this.sec.getBoundingClientRect(), ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (ruhig || !G) { k && k.remove(); return; }
    const ziel = { left: sb.left + G.bx + 'px', top: sb.top + G.by + 'px', width: G.bw + 'px', height: G.bh + 'px', borderRadius: '.6cqw' };
    if (!k) { k = document.createElement('div'); k.className = 'klon'; Object.assign(k.style, ziel, { backgroundImage: `url("${this.img.src}")` }); document.body.appendChild(k); }
    const FLUG = k.style.left === ziel.left ? 0 : 520, ab = FLUG + 120;
    this.sec.classList.add('intro');
    const anims = [];
    if (FLUG) anims.push(k.animate([{ left: k.style.left, top: k.style.top, width: k.style.width, height: k.style.height, borderRadius: k.style.borderRadius }, ziel],
      { duration: FLUG, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'forwards' }));
    anims.push(k.animate([{ opacity: 1 }, { opacity: 0 }], { delay: FLUG + 60, duration: 120, fill: 'forwards' }));
    // nur die Teile fliegen, die in der Leiste gleich zu sehen sind; der Rest erscheint am Ende unten in der Leiste
    const sicht = Math.floor(G.tray.h / G.slotH) * G.tcols, versteckt = [];
    let n = 0;
    for (const p of this.order) {
      if (!p.tray || p.slot < 0) continue;
      if (p.slot >= sicht) { p.el.style.visibility = 'hidden'; versteckt.push(p); continue; }
      const [tx, ty] = this.target(p);
      const start = `translate3d(${tx - G.F / 2 - G.tray.x}px,${ty - G.F / 2 - G.tray.y + this.scroll.scrollTop}px,0) scale(1)`;
      anims.push(p.el.animate([{ transform: start }, { transform: p.el.style.transform }],
        { delay: ab + n * 32, duration: 620, easing: 'cubic-bezier(.34,1.25,.64,1)', fill: 'backwards' }));
      n++;
    }
    const ende = this.introEnde = () => {
      clearTimeout(this.introT); this.introEnde = null;
      anims.forEach(a => a.cancel()); k.remove();
      versteckt.forEach(p => { p.el.style.visibility = ''; });
      this.sec.classList.remove('intro');
    };
    this.introT = setTimeout(ende, ab + n * 32 + 640);
  }

  // ---------- Leiste ----------
  home(p, box) { if (p.el.parentNode !== box) { box.appendChild(p.el); p.jump = true; } }
  reslot() {
    let k = 0;
    for (const p of this.order) {
      if (p.placed || !p.tray) { p.el.classList.remove('gone'); this.home(p, this.layer); continue; }
      const skip = this.edgeOnly && !p.edge;
      p.el.classList.toggle('gone', skip);
      if (skip) { p.slot = -1; this.home(p, this.layer); continue; }
      p.slot = k++; this.home(p, this.scroll); p.el.style.zIndex = '';
    }
    this.space.style.height = (Math.ceil(k / this.G.tcols) * this.G.slotH + this.G.slotH * 0.4) + 'px';
  }
  target(p) { const G = this.G; return [G.bx + p.c * G.s + G.s / 2, G.by + p.r * G.s + G.s / 2]; }
  place(p, instant) {
    const G = this.G; let cx, cy, sc = 1;
    if (p.placed) { [cx, cy] = this.target(p); }
    else if (p.tray) { if (p.slot < 0) return; cx = G.colW * (p.slot % G.tcols + .5); cy = G.slotH * (Math.floor(p.slot / G.tcols) + .5); sc = G.ts; }
    else { cx = p.fx * G.W; cy = p.fy * G.H; }
    const jump = instant || p.jump;
    if (jump) p.el.style.transition = 'none';
    p.el.style.transform = `translate3d(${cx - G.F / 2}px,${cy - G.F / 2}px,0) scale(${sc * (p.zoom || 1)})`;   // Zoom nur hier, nie über CSS scale (das verschiebt)
    if (jump) { void p.el.offsetWidth; p.el.style.transition = ''; p.jump = false; }
  }

  // ---------- Ziehen ----------
  // In der Leiste scrollt Safari selbst (senkrecht wischen). Teil nehmen: kurz festhalten oder zur Seite ziehen.
  bind(p) {
    p.el.addEventListener('pointerdown', e => {
      if (p.placed || this.drag || this.pend || this.done) return;
      this.cb.touch && this.cb.touch();
      if (p.tray) { if (e.pointerType === 'mouse') e.preventDefault(); this.halte(p, e); return; }
      e.preventDefault(); this.start(p, e);
    });
  }
  halte(p, e) {
    if (this.drag || this.pend || this.done) return;
    this.pend = { p, id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, top: this.scroll.scrollTop, mouse: e.pointerType === 'mouse' };
    clearTimeout(this.holdT);
    this.holdT = setTimeout(() => {   // still gehalten (Finger kaum bewegt, Leiste nicht gescrollt) -> Teil nehmen
      const q = this.pend;
      if (q && q.p === p && Math.hypot(q.lx - q.x, q.ly - q.y) < 12 && Math.abs(this.scroll.scrollTop - q.top) < 4)
        this.start(p, { clientX: q.lx, clientY: q.ly, pointerId: q.id });
    }, 220);
  }
  start(p, e) {
    this.pend = null; this.drag = { p, id: e.pointerId };
    // Größenwechsel Leiste -> Brett weich: Teil startet in Leistengröße unter dem Finger und wächst in 0,18 s
    const von = p.tray ? this.G.ts : 1;
    p.el.classList.add('drag'); p.el.getAnimations().forEach(a => { if (a.id === 'wig') a.cancel(); });
    p.tray = false; this.reslot();
    p.el.style.zIndex = ++this.z;
    try { p.el.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
    // in 0,18 s von Leistengröße auf Brettgröße (leicht angehoben); bei jeder Bewegung und jedem Bild nachgeführt
    this.drag.von = von; this.drag.t0 = performance.now(); p.zoom = von; this.moveTo(e);
    const grow = () => { if (!this.drag || this.drag.p !== p) return; this.moveTo(null); if (p.zoom < 1.04) requestAnimationFrame(grow); };
    requestAnimationFrame(grow);
    this.pieces.forEach(q => { if (q !== p) this.place(q); });
    this.cb.pick && this.cb.pick();
  }
  ptr(e) { const r = this.sec.getBoundingClientRect(), k = this.G.W / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; }
  moveTo(e) {
    const d = this.drag, p = d.p;
    if (e) { const q = this.ptr(e); p.lx = q[0]; p.ly = q[1]; }
    const k = Math.min(1, (performance.now() - d.t0) / 180);
    p.zoom = d.von + (1.04 - d.von) * (1 - Math.pow(1 - k, 3));
    const lift = Math.max(this.G.F * 0.12, this.G.v * 3.5) * Math.min(1, (p.zoom || 1));   // wächst mit dem Teil mit
    p.fx = p.lx / this.G.W; p.fy = (p.ly - lift) / this.G.H;
    this.place(p);
  }
  pmove(e) {
    const q = this.pend;
    if (q) {
      if (e.pointerId !== q.id) return;
      const dx = e.clientX - q.x, dy = e.clientY - q.y;
      q.lx = e.clientX; q.ly = e.clientY;
      if (q.mouse ? Math.hypot(dx, dy) > 4 : (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 0.7)) { clearTimeout(this.holdT); this.start(q.p, e); return; }
      if (!q.mouse && Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * 1.3) { clearTimeout(this.holdT); this.pend = null; }   // senkrecht: Safari scrollt
      return;
    }
    if (this.drag && e.pointerId === this.drag.id) this.moveTo(e);
  }
  pup(e) {
    if (this.drag && e.pointerId !== this.drag.id) return;   // zweiter Finger: ignorieren
    if (this.pend && e.pointerId !== this.pend.id) return;
    clearTimeout(this.holdT);
    this.pend = null;
    if (!this.drag) return;
    const p = this.drag.p, q = this.ptr(e), G = this.G; this.drag = null;
    p.el.classList.remove('drag'); p.zoom = 1;
    const cx = p.fx * G.W, cy = p.fy * G.H, t = this.target(p), n = this.pieces.length;
    const tol = Math.max(G.s * (n <= 12 ? 0.4 : n <= 24 ? 0.33 : n <= 48 ? 0.28 : 0.24), G.W * 0.034);   // großzügig, mind. ca. 40 px
    if (Math.hypot(cx - t[0], cy - t[1]) < tol) {
      p.placed = true; p.el.classList.add('placed', 'snapin'); p.el.style.zIndex = 1; p.fehl = 0;
      this.cb.snap && this.cb.snap(this.pieces.filter(x => x.placed).length / n);
      p.zoom = 1.08; setTimeout(() => { p.zoom = 1; this.place(p); }, 150);   // kurzes Aufploppen, dann federn
      this.einrasten(p);
      if (this.edgeOnly && p.edge && this.pieces.every(x => !x.edge || x.placed)) {   // Rahmen fertig: feiern, Filter aus
        this.edgeOnly = false; this.cb.edgeDone && this.cb.edgeDone();
      }
    } else if (q[0] > G.tray.x - G.u) {
      p.tray = true;
    } else {
      const hx = G.F * 0.3 / G.W, hy = G.F * 0.3 / G.H;   // ganz sichtbar, nicht unter der Kopfzeile, nicht in der Leiste
      p.fx = Math.min((G.tray.x - G.u) / G.W - hx, Math.max(hx, p.fx)); p.fy = Math.min(1 - hy, Math.max(G.tray.y / G.H + hy * .5, p.fy));
      // bleibt genau dort liegen; nur das leichte Anheben geht in 0,25 s zurück
      // zweimal danebengelegt: Platz zeigen (nur wenn es auf dem Brett lag)
      const aufBrett = cx > G.bx && cx < G.bx + G.bw && cy > G.by && cy < G.by + G.bh;
      if (this.daneben && aufBrett && ++p.fehl >= 2) { p.fehl = 0; setTimeout(() => { if (!p.placed && !this.drag) { this.hint(p); this.cb.tipp && this.cb.tipp(); } }, 350); }
    }
    this.reslot(); this.pieces.forEach(x => this.place(x)); this.progress();
    this.cb.change && this.cb.change(this.state());
    if (this.pieces.every(x => x.placed)) this.finish();
  }

  // Einrasten sichtbar machen: Teil federt an seinen Platz, leuchtet kurz auf, kleine Funken fliegen
  einrasten(p) {
    const [x, y] = this.target(p), s = this.G.s;
    setTimeout(() => {
      p.el.classList.remove('flash'); void p.el.offsetWidth; p.el.classList.add('flash');
      const n = 12;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + Math.random() * .5, d = Math.max(s, 60) * (.6 + Math.random() * .4), z = Math.max(10, s * (.09 + Math.random() * .06));
        const sp = document.createElement('i'); sp.className = 'spark' + (k % 3 ? '' : ' w');
        Object.assign(sp.style, { left: x + 'px', top: y + 'px', width: z + 'px', height: z + 'px' });
        sp.style.setProperty('--dx', Math.cos(a) * d + 'px'); sp.style.setProperty('--dy', Math.sin(a) * d + 'px');
        this.layer.appendChild(sp); setTimeout(() => sp.remove(), 650);
      }
    }, 60);
    setTimeout(() => p.el.classList.remove('snapin', 'flash'), 900);
  }

  finish() {
    this.done = true; this.glow.classList.remove('on'); clearTimeout(this.idleT); this.handWeg();
    setTimeout(() => {
      this.drawBoard(1); this.sec.classList.add('done'); this.cb.done && this.cb.done();
      // Glanz läuft einmal übers fertige Bild
      const G = this.G, gl = document.createElement('div'); gl.className = 'glanz';
      Object.assign(gl.style, { left: G.bx + 'px', top: G.by + 'px', width: G.bw + 'px', height: G.bh + 'px' });
      this.sec.appendChild(gl); setTimeout(() => gl.remove(), 1700);
    }, 300);
  }

  progress() {
    const n = this.pieces.filter(p => p.placed).length;
    this.cb.progress && this.cb.progress(n / this.pieces.length);
  }
  state() {
    const loose = {};
    this.pieces.forEach(p => { if (!p.placed && !p.tray) loose[p.i] = [+p.fx.toFixed(4), +p.fy.toFixed(4)]; });
    return { placed: this.pieces.map(p => p.placed ? 1 : 0), loose };
  }

  // ---------- Hilfen ----------
  toggleEdge() { this.edgeOnly = !this.edgeOnly; this.reslot(); this.pieces.forEach(p => this.place(p)); return this.edgeOnly; }
  peek(on) { if (!this.done) this.drawBoard(on ? 1 : (this.ghost ? 0.16 : 0)); }
  setGhost(on) { this.ghost = on; this.peek(false); }
  setGrid(on) { this.grid = on; this.peek(false); }
  hint(p) {
    const open = this.order.filter(p => !p.placed && !p.el.classList.contains('gone'));
    if (!open.length) return null;
    const near = p => this.pieces.some(q => q.placed && Math.abs(q.r - p.r) + Math.abs(q.c - p.c) === 1);
    const next = p || open.find(p => !p.tray) || open.find(near) || open.find(p => p.edge) || open[0];
    if (next.tray) this.scroll.scrollTo({ top: Math.max(0, this.G.slotH * (Math.floor(next.slot / this.G.tcols) - 1)), behavior: 'smooth' });
    this.wig(next);
    const G = this.G;
    Object.assign(this.glow.style, { left: G.bx + next.c * G.s + 'px', top: G.by + next.r * G.s + 'px', width: G.s + 'px', height: G.s + 'px' });
    this.glow.classList.add('on');
    clearTimeout(this.hintT);
    this.hintT = setTimeout(() => this.glow.classList.remove('on'), 2400);
    return next;
  }
  // Wackeln um die eigene Mitte: per Animation, die zur Lage dazukommt (CSS rotate würde das Teil um eine falsche Mitte schwenken)
  wig(p) {
    p.el.getAnimations().forEach(a => { if (a.id === 'wig') a.cancel(); });
    const a = p.el.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(0deg)' }],
      { duration: 480, iterations: 3, easing: 'ease-in-out', composite: 'add' });
    a.id = 'wig';
  }
  // Hilfe-Uhr (einstellbar, Standard 20 s): nach einer Pause ohne Berührung zeigt ein Teil seinen Platz, nach weiteren 25 s kommt die Hand dazu
  ruhe() {
    clearTimeout(this.idleT); this.handWeg();
    if (!this.done && this.idleMs) this.idleT = setTimeout(() => this.idle(1), this.idleMs);
  }
  idle(stufe) {
    if (this.done) return;
    if (!this.drag && !this.pend) {
      const p = this.hint(); this.cb.tipp && this.cb.tipp();
      if (stufe >= 2 && p && this.hand) this.zeigeHand(p);
    }
    this.idleT = setTimeout(() => this.idle(stufe + 1), 25000);
  }
  // Hand zieht ein Teil vor: von seiner Stelle zum Platz auf dem Brett, zweimal
  zeigeHand(p) {
    this.handWeg();
    if (!p || p.placed || this.done) return;
    this.handT = setTimeout(() => {   // erst nach dem Scrollen der Leiste messen
      if (p.placed || this.done) return;
      const G = this.G, r = this.sec.getBoundingClientRect(), k = G.W / r.width, b = p.el.getBoundingClientRect();
      const x0 = (b.left + b.width / 2 - r.left) * k, y0 = (b.top + b.height / 2 - r.top) * k, [x1, y1] = this.target(p);
      const h = this.handEl = document.createElement('div'); h.className = 'hand'; h.textContent = '👆'; this.sec.appendChild(h);
      const at = (x, y, s, o, off) => ({ transform: `translate(${x}px,${y}px) scale(${s})`, opacity: o, offset: off });
      const an = h.animate([at(x0, y0 + G.F * .3, 1.15, 0, 0), at(x0, y0, 1.15, 1, .15), at(x0, y0, .9, 1, .25), at(x1, y1, .9, 1, .7),
        at(x1, y1, 1.15, 1, .8), at(x1, y1 - G.F * .2, 1.15, 0, 1)], { duration: 2300, iterations: 2, easing: 'ease-in-out' });
      an.finished.then(() => this.handWeg()).catch(() => {});
    }, 450);
  }
  handWeg() { clearTimeout(this.handT); if (this.handEl) { this.handEl.remove(); this.handEl = null; } }
}
