// Feier nach dem Puzzle: abwechselnd Feuerwerk und Luftballons (zum Zerplatzen antippen).
// Liegt nur als dünne Ebene über dem Brett: Knöpfe (Haus, Weiter) bleiben jederzeit erreichbar, nichts muss erledigt werden.
import { blip, rausch, weck } from './ton.js';

const FARBEN = ['#FF4D4D', '#FFB800', '#2F7BFF', '#1FAE5B', '#FF5FC8', '#9B5BFF', '#FF8A00', '#00B7C8'];
const BALLON = ['#E63946', '#FFB703', '#219EBC', '#2FA866', '#F072B6', '#8E6CEF', '#FB8500'];

export class Fest {
  constructor(sec) {
    this.sec = sec; this.fx = sec.querySelector('#fx');
    this.box = document.createElement('div'); this.box.id = 'balloons'; this.fx.after(this.box);
    this.ctx = this.fx.getContext('2d'); this.parts = []; this.rockets = []; this.flashes = []; this.raf = 0; this.last = 0; this.n = 0;
    this.timers = [];
  }
  stop() {
    this.timers.forEach(clearTimeout); this.timers = [];
    this.parts = []; this.rockets = []; this.flashes = []; this.box.innerHTML = '';
    this.ctx.clearRect(0, 0, this.fx.width, this.fx.height);
  }
  // abwechselnd: erst Feuerwerk, beim nächsten Puzzle Ballons
  los() { this.stop(); (this.n++ % 2 === 0 ? this.feuerwerk : this.ballons).call(this); }
  size() { this.dpr = Math.min(2, window.devicePixelRatio || 1); this.fx.width = this.sec.clientWidth * this.dpr; this.fx.height = this.sec.clientHeight * this.dpr; }
  later(fn, ms) { this.timers.push(setTimeout(fn, ms)); }
  burst(x, y, n, col, sp) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.4 + Math.random() * 0.6) * sp;
      this.parts.push({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.007 + Math.random() * 0.006, c: col === 'mix' ? FARBEN[i % FARBEN.length] : col });
    }
    this.flashes.push({ x, y, life: 1 });
  }
  // zeitbasiert: gleich schnell bei 60 Hz und 120 Hz (iPad Pro)
  loop(now) {
    const k = this.last ? Math.min(3, (now - this.last) / 16.67) : 1; this.last = now;
    const { ctx, dpr } = this, W = this.fx.width, H = this.fx.height, g = 0.035 * dpr * k, dr = Math.pow(0.975, k);
    ctx.clearRect(0, 0, W, H);
    this.rockets = this.rockets.filter(r => {
      r.py = r.y; r.y += r.vy * k; r.vy += g * 1.2;
      ctx.strokeStyle = 'rgba(255,150,40,.9)'; ctx.lineWidth = 2.5 * dpr;
      ctx.beginPath(); ctx.moveTo(r.x, r.py + 10 * dpr); ctx.lineTo(r.x, r.y); ctx.stroke();
      if (r.vy >= -0.5 * dpr || r.y <= r.ty) {
        this.burst(r.x, r.y, 90, Math.random() < .35 ? 'mix' : FARBEN[Math.floor(Math.random() * 6)], 5.6 * dpr);
        rausch(0.5, 900, 0.5); blip(1200, 400, 0.25, 0.02, 0.04);
        return false;
      }
      return true;
    });
    this.parts = this.parts.filter(p => {
      p.px = p.x; p.py = p.y; p.vx *= dr; p.vy = p.vy * dr + g; p.x += p.vx * k; p.y += p.vy * k; p.life -= p.decay * k;
      if (p.life <= 0) return false;
      ctx.globalAlpha = Math.min(1, p.life * 1.4); ctx.strokeStyle = p.c; ctx.lineWidth = 3.4 * dpr * p.life + dpr; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
      return true;
    });
    this.flashes = this.flashes.filter(f => {
      f.life -= 0.08 * k; if (f.life <= 0) return false;
      const rad = (1 - f.life) * 40 * dpr + 8 * dpr, gr = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad);
      gr.addColorStop(0, `rgba(255,200,60,${0.8 * f.life})`); gr.addColorStop(1, 'rgba(255,200,60,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(f.x, f.y, rad, 0, Math.PI * 2); ctx.fill();
      return true;
    });
    ctx.globalAlpha = 1;
    if (this.rockets.length || this.parts.length || this.flashes.length) this.raf = requestAnimationFrame(t => this.loop(t));
    else { this.raf = 0; this.last = 0; ctx.clearRect(0, 0, W, H); }
  }
  kick() { if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame(t => this.loop(t)); } }

  feuerwerk() {
    this.size();
    const W = this.fx.width, H = this.fx.height, shots = 9;
    for (let i = 0; i < shots; i++) this.later(() => {
      this.rockets.push({ x: W * (0.1 + Math.random() * 0.68), y: H, vy: -(10.5 + Math.random() * 2.5) * this.dpr, ty: H * (0.12 + Math.random() * 0.3) });
      blip(300, 900, 0.5, 0, 0.03); this.kick();
    }, i * 420 + (i % 3) * 90);
  }

  ballons() {
    this.size();
    let h = '';
    for (let i = 0; i < 11; i++) {
      const c = BALLON[i % BALLON.length], w = 8 + Math.random() * 4, x = 2 + Math.random() * 80;
      h += `<div class="bal" style="left:${x.toFixed(1)}cqw;--w:${w.toFixed(1)}cqw;--d:${(6 + Math.random() * 3).toFixed(1)}s;--dl:${(i * 0.28).toFixed(2)}s" data-c="${c}">` +
        '<svg viewBox="0 0 60 120"><path d="M30 76 C32 88 26 96 31 106 S28 116 30 120" fill="none" stroke="rgba(90,70,50,.6)" stroke-width="1.2"/>' +
        `<path d="M30 2 C48 2 58 18 58 36 C58 56 42 72 30 74 C18 72 2 56 2 36 C2 18 12 2 30 2Z" fill="${c}"/>` +
        `<path d="M26 74 L34 74 L32 79 L28 79Z" fill="${c}"/>` +
        '<ellipse cx="19" cy="22" rx="6" ry="10" fill="#fff" opacity=".35" transform="rotate(-20 19 22)"/></svg></div>';
    }
    this.box.innerHTML = h;
    this.box.querySelectorAll('.bal').forEach(b => {
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation(); weck();
        if (b.classList.contains('popped')) return;
        const r = b.getBoundingClientRect(), a = this.sec.getBoundingClientRect(), k = this.sec.clientWidth / a.width;
        const cx = (r.left - a.left + r.width / 2) * k * this.dpr, cy = (r.top - a.top + r.width * 0.6) * k * this.dpr;
        const t = getComputedStyle(b).transform;
        b.style.animation = 'none'; b.style.transform = t; b.classList.add('popped');
        this.burst(cx, cy, 26, b.dataset.c, 3.4 * this.dpr); this.kick();
        rausch(0.12, 2200, 0.9); blip(900, 200, 0.12, 0, 0.08);
        setTimeout(() => b.remove(), 200);
      });
      b.addEventListener('animationend', ev => { if (ev.animationName === 'rise') b.remove(); });
    });
  }
}
