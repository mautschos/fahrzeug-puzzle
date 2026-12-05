// Feier nach dem Puzzle: Das fertige Bild wächst auf den ganzen Bildschirm, dann eine Mitmach-Szene
// (Sauber wischen, Teile-Party, Seifenblasen, Feuerwerk antippen, Sterne fangen). Danach schrumpft das Bild zurück aufs Brett.
import { blip, rausch, weck } from './ton.js';

const FARBEN = ['#FF4D4D', '#FFB800', '#2F7BFF', '#1FAE5B', '#FF5FC8', '#9B5BFF', '#FF8A00', '#00B7C8'];
export const SZENEN = ['waschen', 'teile', 'blasen', 'feuerwerk', 'sterne'];
const STERN = '<svg viewBox="0 0 24 24"><path d="M12 1.8l3 6.4 7 .8-5.2 4.8 1.4 6.9L12 17.2l-6.2 3.5 1.4-6.9L2 9l7-.8Z" fill="#FFC21A" stroke="#E09A00" stroke-width="1"/><path d="M9 8.6 12 3l1.4 3" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round"/></svg>';

export class Fest {
  constructor(sec) {
    this.sec = sec; this.fx = sec.querySelector('#fx');
    this.ctx = this.fx.getContext('2d'); this.parts = []; this.rockets = []; this.flashes = []; this.ringe = []; this.raf = 0; this.last = 0;
    this.timers = []; this.ov = null; this.ende = null;
  }
  stop() {
    this.timers.forEach(clearTimeout); this.timers = [];
    this.parts = []; this.rockets = []; this.flashes = []; this.ringe = [];
    if (this.ov) { this.ov.remove(); this.ov = null; }
    this.sec.classList.remove('szene'); this.ende = null;
    this.ctx.clearRect(0, 0, this.fx.width, this.fx.height);
  }
  size() { this.dpr = Math.min(2, window.devicePixelRatio || 1); this.fx.width = this.sec.clientWidth * this.dpr; this.fx.height = this.sec.clientHeight * this.dpr; }
  later(fn, ms) { this.timers.push(setTimeout(fn, ms)); }
  // Punkt im Bildschirm (Finger) -> Canvas-Koordinaten
  pos(e) { const r = this.sec.getBoundingClientRect(), k = this.sec.clientWidth / r.width; return [(e.clientX - r.left) * k * this.dpr, (e.clientY - r.top) * k * this.dpr]; }
  mitte(el) { const r = el.getBoundingClientRect(), a = this.sec.getBoundingClientRect(), k = this.sec.clientWidth / a.width;
    return [(r.left - a.left + r.width / 2) * k * this.dpr, (r.top - a.top + r.height / 2) * k * this.dpr]; }
  burst(x, y, n, col, sp, form = 'strich') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.4 + Math.random() * 0.6) * sp;
      this.parts.push({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.007 + Math.random() * 0.006, f: form, r: 2 + Math.random() * 4,
        c: col === 'mix' ? FARBEN[i % FARBEN.length] : col });
    }
    if (form === 'strich') this.flashes.push({ x, y, life: 1 });
    this.kick();
  }
  ring(x, y) { this.ringe.push({ x, y, life: 1 }); this.kick(); }
  // zeitbasiert: gleich schnell bei 60 Hz und 120 Hz (iPad Pro)
  loop(now) {
    const k = this.last ? Math.min(3, (now - this.last) / 16.67) : 1; this.last = now;
    const { ctx, dpr } = this, W = this.fx.width, H = this.fx.height, g = 0.035 * dpr * k, dr = Math.pow(0.975, k);
    ctx.clearRect(0, 0, W, H);
    this.rockets = this.rockets.filter(r => {
      r.py = r.y; r.y += r.vy * k; r.vy += g * 1.2;
      ctx.strokeStyle = 'rgba(255,170,60,.95)'; ctx.lineWidth = 3 * dpr;
      ctx.beginPath(); ctx.moveTo(r.x, r.py + 14 * dpr); ctx.lineTo(r.x, r.y); ctx.stroke();
      if (r.vy >= -0.5 * dpr || r.y <= r.ty) {
        const farbe = Math.random() < .35 ? 'mix' : FARBEN[Math.floor(Math.random() * 8)];
        this.burst(r.x, r.y, 150, farbe, 8.5 * dpr); this.burst(r.x, r.y, 40, '#FFF6C8', 5 * dpr, 'funkel');
        this.ring(r.x, r.y);
        rausch(0.5, 900, 0.5); blip(1200, 400, 0.25, 0.02, 0.04);
        return false;
      }
      return true;
    });
    this.parts = this.parts.filter(p => {
      p.px = p.x; p.py = p.y; p.vx *= dr; p.vy = p.vy * dr + g; p.x += p.vx * k; p.y += p.vy * k; p.life -= p.decay * k;
      if (p.life <= 0) return false;
      ctx.globalAlpha = Math.min(1, p.life * 1.4);
      if (p.f === 'funkel') {   // vierzackiger Glitzer
        const s = p.r * dpr * (0.6 + p.life * 1.4); ctx.fillStyle = p.c; ctx.beginPath();
        ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x + s * .28, p.y - s * .28); ctx.lineTo(p.x + s, p.y); ctx.lineTo(p.x + s * .28, p.y + s * .28);
        ctx.lineTo(p.x, p.y + s); ctx.lineTo(p.x - s * .28, p.y + s * .28); ctx.lineTo(p.x - s, p.y); ctx.lineTo(p.x - s * .28, p.y - s * .28); ctx.fill();
      } else if (p.f === 'tropfen') { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * dpr * .8, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.strokeStyle = p.c; ctx.lineWidth = 4.5 * dpr * p.life + 1.5 * dpr; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke(); }
      return true;
    });
    this.flashes = this.flashes.filter(f => {
      f.life -= 0.08 * k; if (f.life <= 0) return false;
      const rad = (1 - f.life) * 40 * dpr + 8 * dpr, gr = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad);
      gr.addColorStop(0, `rgba(255,200,60,${0.8 * f.life})`); gr.addColorStop(1, 'rgba(255,200,60,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(f.x, f.y, rad, 0, Math.PI * 2); ctx.fill();
      return true;
    });
    this.ringe = this.ringe.filter(r => {
      r.life -= 0.03 * k; if (r.life <= 0) return false;
      ctx.globalAlpha = r.life; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * dpr; ctx.beginPath(); ctx.arc(r.x, r.y, (1 - r.life) * 160 * dpr, 0, Math.PI * 2); ctx.stroke();
      return true;
    });
    ctx.globalAlpha = 1;
    if (this.rockets.length || this.parts.length || this.flashes.length || this.ringe.length) this.raf = requestAnimationFrame(t => this.loop(t));
    else { this.raf = 0; this.last = 0; ctx.clearRect(0, 0, W, H); }
  }
  kick() { if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame(t => this.loop(t)); } }
  glitzern(n = 10) {
    const W = this.fx.width, H = this.fx.height;
    for (let i = 0; i < n; i++) this.later(() => { this.burst(Math.random() * W, Math.random() * H * .75, 40, i % 2 ? '#FFD54A' : 'mix', 5 * this.dpr, 'funkel'); blip(1400 + Math.random() * 900, 2600, .18, 0, .05); }, i * 140);
    this.glanz();
  }
  glanz() { if (!this.bild) return; const g = this.bild.querySelector('.fz-glanz'); g.classList.remove('los'); void g.offsetWidth; g.classList.add('los'); }
  hand() { const h = document.createElement('div'); h.className = 'fz-hand'; h.textContent = '👆'; this.ov.appendChild(h); return h; }

  // ---------- Ablauf einer Szene ----------
  // G = Brett-Maße aus puzzle.js (bx, by, bw, bh), src = Bild, fertig = wird am Ende gerufen
  szene(name, { src, G, fertig }) {
    this.stop(); this.size();
    if (!SZENEN.includes(name)) name = 'feuerwerk';
    this.ende = fertig; this.G = G; this.src = src; this.name = name; this.zu = false;
    this.sec.classList.add('szene');
    const ov = this.ov = document.createElement('div'); ov.className = 'fz'; ov.dataset.szene = name;
    const b = this.bild = document.createElement('div'); b.className = 'fz-bild';
    b.style.backgroundImage = `url("${src}")`; b.innerHTML = '<i class="fz-glanz"></i>';
    Object.assign(b.style, { left: G.bx + 'px', top: G.by + 'px', width: G.bw + 'px', height: G.bh + 'px' });
    ov.appendChild(b); this.sec.appendChild(ov);
    // Auftakt: Bild wächst auf den ganzen Bildschirm, Glanz und Funkeln
    b.animate([{ left: G.bx + 'px', top: G.by + 'px', width: G.bw + 'px', height: G.bh + 'px', borderRadius: '.6cqw' },
      { left: 0, top: 0, width: '100%', height: '100%', borderRadius: 0 }], { duration: 850, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'forwards' });
    ov.animate([{ backgroundColor: 'rgba(245,243,238,0)' }, { backgroundColor: 'rgba(245,243,238,1)' }], { duration: 500, fill: 'forwards' });
    this.later(() => { this.glanz(); for (let i = 0; i < 6; i++) this.later(() => this.burst(Math.random() * this.fx.width, Math.random() * this.fx.height * .8, 14, '#fff', 3 * this.dpr, 'funkel'), i * 120); }, 700);
    this.later(() => this[name](), 1700);
    this.later(() => this.schluss(), 45000);   // spätestens nach 45 s geht es weiter
  }
  // Ende: Glitzern, Bild schrumpft zurück aufs Brett, dann weiter wie bisher (Bild fliegt zum Haus, Weiter-Knopf)
  schluss(sofort) {
    if (this.zu || !this.ov) return; this.zu = true;
    const ov = this.ov, b = this.bild, G = this.G, fertig = this.ende;
    if (!sofort) this.glitzern(6);
    this.later(() => {
      ov.querySelectorAll(':scope > :not(.fz-bild)').forEach(x => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }));
      const r = b.getBoundingClientRect(), a = this.sec.getBoundingClientRect(), k = this.sec.clientWidth / a.width;
      b.getAnimations().forEach(x => x.cancel());
      b.classList.remove('nacht');
      b.animate([{ left: (r.left - a.left) * k + 'px', top: (r.top - a.top) * k + 'px', width: r.width * k + 'px', height: r.height * k + 'px' },
        { left: G.bx + 'px', top: G.by + 'px', width: G.bw + 'px', height: G.bh + 'px', borderRadius: '.6cqw', opacity: 1 }], { duration: 750, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
      ov.classList.remove('nacht');
      ov.animate([{ backgroundColor: 'rgba(245,243,238,1)' }, { backgroundColor: 'rgba(245,243,238,0)' }], { duration: 750, fill: 'forwards' }).finished.then(() => {
        if (this.ov !== ov) return;
        ov.remove(); this.ov = null; this.sec.classList.remove('szene'); this.ende = null;
        fertig && fertig();
      });
    }, sofort ? 0 : 1600);
  }

  // 1 · Sauber wischen: Schaum liegt auf dem Bild, mit dem Finger frei wischen
  waschen() {
    const W = this.fx.width, H = this.fx.height, d = this.dpr;
    const c = document.createElement('canvas'); c.className = 'fz-schaum'; c.width = W; c.height = H; this.ov.appendChild(c);
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(245,250,255,.97)'; g.fillRect(0, 0, W, H);
    const n = Math.round(W * H / (d * d) / 2600);
    for (let i = 0; i < n; i++) {
      const x = Math.random() * W, y = Math.random() * H, r = (14 + Math.random() * 46) * d, gr = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r);
      gr.addColorStop(0, '#fff'); gr.addColorStop(.7, 'rgb(225,238,250)'); gr.addColorStop(1, 'rgb(200,220,240)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < n / 7; i++) {
      const x = Math.random() * W, y = Math.random() * H, r = (6 + Math.random() * 16) * d;
      g.strokeStyle = 'rgba(150,190,230,.6)'; g.lineWidth = 1.5 * d; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x - r * .35, y - r * .35, r * .22, 0, Math.PI * 2); g.fill();
    }
    c.animate([{ opacity: 0, transform: 'translateY(-4%)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'ease-out' });
    rausch(0.6, 3000, 0.25);
    // Fortschritt über ein grobes Raster (schnell, auch auf großen Bildschirmen)
    const GX = 32, GY = 24, frei = new Uint8Array(GX * GY), pinsel = W * 0.05;
    let nFrei = 0, unten = false, zuletzt = null, fertig = false, schrubb = 0;
    const h = this.hand();
    const weg = ms => { fertig = true; c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, fill: 'forwards' }); this.schluss(); };
    const wisch = e => {
      if (!unten || fertig) return; h.remove();
      const [x, y] = this.pos(e), [x0, y0] = zuletzt || [x, y]; zuletzt = [x, y];
      g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineWidth = pinsel * 2;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke();
      for (let t = 0; t <= 1; t += .25) {   // Rasterzellen unter dem Strich als frei markieren
        const px = x0 + (x - x0) * t, py = y0 + (y - y0) * t, rx = Math.ceil(pinsel / (W / GX)), ry = Math.ceil(pinsel / (H / GY));
        const cx = Math.floor(px / W * GX), cy = Math.floor(py / H * GY);
        for (let j = cy - ry; j <= cy + ry; j++) for (let i = cx - rx; i <= cx + rx; i++) {
          if (i < 0 || j < 0 || i >= GX || j >= GY || frei[j * GX + i]) continue;
          if (Math.hypot((i + .5) * W / GX - px, (j + .5) * H / GY - py) < pinsel) { frei[j * GX + i] = 1; nFrei++; }
        }
      }
      if (Math.random() < .35) this.burst(x, y, 2, 'rgba(200,230,255,.9)', 2.5 * d, 'tropfen');
      if (performance.now() - schrubb > 180) { schrubb = performance.now(); rausch(0.12, 2600 + Math.random() * 1500, 0.18); }
      if (nFrei > GX * GY * .8) weg(600);
    };
    c.addEventListener('pointerdown', e => { e.preventDefault(); weck(); unten = true; zuletzt = null; try { c.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } wisch(e); });
    c.addEventListener('pointermove', wisch);
    ['pointerup', 'pointercancel'].forEach(t => c.addEventListener(t, () => { unten = false; }));
    this.later(() => { if (!fertig) weg(900); }, 40000);
  }

  // 2 · Teile-Party: das Bild springt in 12 Teile auseinander, antippen schickt sie zurück
  teile() {
    const W = this.sec.clientWidth, H = this.sec.clientHeight, C = 4, R = 3, w = W / C, h = H / R;
    let heim = 0; const alle = [];
    this.bild.style.opacity = .15;
    blip(300, 900, .3, 0, .08); rausch(.4, 1500, .4);
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const t = document.createElement('div'); t.className = 'fz-teil'; alle.push(t);
      Object.assign(t.style, { left: c * w + 'px', top: r * h + 'px', width: w + 'px', height: h + 'px', backgroundImage: `url("${this.src}")`,
        backgroundSize: `${W}px ${H}px`, backgroundPosition: `${-c * w}px ${-r * h}px` });
      this.ov.appendChild(t);
      const dx = W * (.12 + Math.random() * .76) - (c + .5) * w, dy = H * (.15 + Math.random() * .7) - (r + .5) * h, rot = (Math.random() - .5) * 70, sc = .6 + Math.random() * .25;
      // Ziel immer ganz im Bild
      const weg = `translate(${dx}px,${dy}px) rotate(${rot}deg) scale(${sc})`;
      t.style.transform = weg;
      t.animate([{ transform: 'none' }, { transform: weg }], { duration: 700, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
      const sw = t.animate([{ translate: '0 0' }, { translate: `${(Math.random() - .5) * 40}px ${(Math.random() - .5) * 40}px` }],
        { duration: 1400 + Math.random() * 900, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
      t.heim = sofort => {
        if (t.dataset.da) return; t.dataset.da = 1; sw.cancel(); t.style.transform = 'none'; t.style.zIndex = 5;
        t.animate([{ transform: weg }, { transform: `translate(0,${-h * .5}px) rotate(360deg) scale(1.12)`, offset: .6 }, { transform: 'none' }],
          { duration: sofort ? 500 : 650, easing: 'ease-in-out' }).finished.then(() => {
          if (!this.ov) return;
          const [x, y] = this.mitte(t); this.burst(x, y, 22, 'mix', 4 * this.dpr, 'funkel'); t.classList.add('da');
          blip(500 + heim * 70, 1200 + heim * 70, .14, 0, .07);
          if (++heim === C * R) { this.bild.style.opacity = 1; this.later(() => alle.forEach(x => x.remove()), 200); this.schluss(); }
        });
      };
      t.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); weck(); t.heim(); });
    }
    const hd = this.hand(); this.later(() => hd.remove(), 3000);
    this.later(() => alle.forEach((t, i) => this.later(() => t.heim(true), i * 120)), 40000);
  }

  // 3 · Seifenblasen: große schillernde Blasen, manche mit dem Bild darin, antippen lässt sie platzen
  blasen() {
    const W = this.sec.clientWidth, H = this.sec.clientHeight, N = 46;
    let weg = 0;
    const neu = i => {
      if (!this.ov) return;
      const s = W * (.07 + Math.random() * .1), b = document.createElement('div'); b.className = 'fz-blase';
      Object.assign(b.style, { width: s + 'px', height: s + 'px', left: Math.random() * (W - s) + 'px', top: H + 'px' });
      if (i % 2 === 0) b.innerHTML = `<i style="background-image:url('${this.src}')"></i>`;
      this.ov.appendChild(b);
      const a = b.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${(Math.random() - .5) * W * .15}px,${-(H + s + 40)}px)` }],
        { duration: 6500 + Math.random() * 4000, easing: 'linear' });
      b.animate([{ marginLeft: `${-W * .01}px` }, { marginLeft: `${W * .01}px` }], { duration: 1200, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
      const fort = () => { b.remove(); if (++weg === N) this.schluss(); };
      a.finished.then(fort, fort);
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation(); weck(); if (b.dataset.da) return; b.dataset.da = 1;
        const [x, y] = this.mitte(b); this.burst(x, y, 26, 'rgba(170,220,255,.95)', 4 * this.dpr, 'tropfen'); this.burst(x, y, 10, '#fff', 3 * this.dpr, 'funkel'); this.ring(x, y);
        rausch(0.1, 2400, 0.8); blip(1100, 300, 0.1, 0, 0.07);
        a.cancel();
      });
    };
    for (let i = 0; i < N; i++) this.later(() => neu(i), i * 280);
    const h = this.hand(); this.later(() => h.remove(), 3000);
  }

  // 4 · Feuerwerk antippen: es wird Nacht, das Bild leuchtet, wo man hintippt, explodiert eine Rakete
  feuerwerk() {
    const W = this.fx.width, H = this.fx.height, d = this.dpr;
    this.ov.classList.add('nacht'); this.bild.classList.add('nacht');
    this.bild.animate([{ left: 0, top: 0, width: '100%', height: '100%', borderRadius: 0 },
      { left: '14%', top: '14%', width: '72%', height: '72%', borderRadius: '1.4cqw' }], { duration: 900, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'forwards' });
    const rakete = (x, ty) => {
      const gr = 0.042 * d; this.rockets.push({ x, y: H, ty, vy: -Math.sqrt(2 * gr * (H - ty)) - 1.2 * d });
      blip(300, 900, 0.5, 0, 0.03); this.kick();
    };
    let schuesse = 0;
    const h = this.hand();
    this.ov.addEventListener('pointerdown', e => {
      e.preventDefault(); weck(); h.remove(); if (this.zu) return;
      const [x, y] = this.pos(e); rakete(x + (Math.random() - .5) * 40 * d, Math.max(H * .06, y));
      if (++schuesse === 14) this.later(() => this.schluss(), 1500);
    });
    for (let i = 0; i < 4; i++) this.later(() => rakete(W * (.2 + Math.random() * .6), H * (.12 + Math.random() * .3)), 300 + i * 500);
    this.later(() => this.schluss(), 22000);
  }

  // 5 · Sterne fangen: Goldsterne fallen, antippen sammelt sie oben ein; bei 8 kommt ein Pokal mit dem Bild
  sterne() {
    const W = this.sec.clientWidth, H = this.sec.clientHeight, ZIEL = 8;
    let fang = 0, n = 0;
    const gl = document.createElement('div'); gl.className = 'fz-glas'; gl.innerHTML = '<span>★</span><b>0</b>'; this.ov.appendChild(gl);
    const fall = () => {
      if (fang >= ZIEL || this.zu || !this.ov) return;
      const s = document.createElement('div'); s.className = 'fz-stern'; s.innerHTML = STERN; s.style.left = W * .04 + Math.random() * W * .84 + 'px'; this.ov.appendChild(s);
      const a = s.animate([{ transform: 'translateY(0) rotate(0)' }, { transform: `translateY(${H * 1.25}px) rotate(${(Math.random() - .5) * 720}deg)` }],
        { duration: 4500 + Math.random() * 2500, easing: 'linear' });
      a.finished.then(() => s.remove(), () => {});
      s.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation(); weck(); if (fang >= ZIEL || s.dataset.da) return; s.dataset.da = 1; fang++;
        const [x, y] = this.mitte(s); this.burst(x, y, 16, '#FFC21A', 3.5 * this.dpr, 'funkel'); blip(880 + fang * 110, 1760 + fang * 110, .2, 0, .08);
        const r = s.getBoundingClientRect(), q = gl.getBoundingClientRect(), a2 = this.sec.getBoundingClientRect(), k = this.sec.clientWidth / a2.width;
        a.cancel();   // Stern bleibt, wo er gerade ist, und fliegt von dort ins Glas
        Object.assign(s.style, { left: (r.left - a2.left) * k + 'px', top: (r.top - a2.top) * k + 'px' });
        s.animate([{ transform: 'none' }, { transform: `translate(${(q.left - r.left) * k}px,${(q.top - r.top) * k}px) scale(.4)` }],
          { duration: 550, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished.then(() => {
          s.remove(); gl.querySelector('b').textContent = ++n;
          gl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], 300);
          if (n === ZIEL) this.pokal();
        });
      });
    };
    for (let i = 0; i < 40; i++) this.later(fall, i * 700);
    const h = this.hand(); this.later(() => h.remove(), 3000);
    this.later(() => { if (n < ZIEL) this.pokal(); }, 32000);
  }
  pokal() {
    if (!this.ov || this.ov.querySelector('.fz-pokal')) return;
    this.ov.querySelectorAll('.fz-stern').forEach(x => x.remove());
    const p = document.createElement('div'); p.className = 'fz-pokal';
    p.innerHTML = `<svg viewBox="0 0 200 220"><path d="M40 20h120v40a60 60 0 0 1-120 0Z" fill="#FFC21A" stroke="#D48C00" stroke-width="4"/>
      <path d="M40 35H15a25 25 0 0 0 30 40M160 35h25a25 25 0 0 1-30 40" fill="none" stroke="#FFC21A" stroke-width="10"/>
      <rect x="88" y="118" width="24" height="40" fill="#E8A800"/><rect x="55" y="158" width="90" height="26" rx="6" fill="#8B5A2B"/>
      <clipPath id="fzKreis"><circle cx="100" cy="62" r="34"/></clipPath>
      <image href="${this.src}" x="40" y="28" width="120" height="68" preserveAspectRatio="xMidYMid slice" clip-path="url(#fzKreis)"/>
      <circle cx="100" cy="62" r="34" fill="none" stroke="#fff" stroke-width="4"/></svg>`;
    this.ov.appendChild(p);
    p.animate([{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 700, easing: 'cubic-bezier(.3,1.55,.55,1)', fill: 'forwards' });
    [523, 659, 784, 1047].forEach((f, i) => blip(f, f, .5, i * .12, .09));
    this.later(() => this.schluss(), 900);
  }
}
