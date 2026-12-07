// Magnetbau: Bausteine und isometrische Zeichnung als SVG (aus Mockup A „Mit echten Steinen bauen“).
// Koordinaten in Kantenlängen eines Quadrats, z nach oben. HC = Höhe des Fahrgestells.
export const COL = { r: '#FF5A4F', o: '#FF9A3C', y: '#FFC23D', g: '#2FBF71', t: '#22B8C4', b: '#3D8BFF', p: '#9B6BFF', k: '#FF7EB6' };
export const DK = { r: '#D63A30', o: '#D9741A', y: '#D99A12', g: '#1C9653', t: '#14919A', b: '#1F67D6', p: '#7448D9', k: '#D9478A' };
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => a.map(x => x * s);
export const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], Zh = [0, 0, .5];
export const Q = (t, c, o, U, V) => ({ t, c, o, U, V, v: [o, add(o, U), add(add(o, U), V), add(o, V)] });
export const T = (t, c, ...v) => ({ t, c, v });
export const HC = .35;
export const car = (x, y, c = 'b') => ({ t: 'car', c, x, y });
const edges = (x, y, z) => [[[x, y, z], [x + 1, y, z]], [[x + 1, y, z], [x + 1, y + 1, z]], [[x + 1, y + 1, z], [x, y + 1, z]], [[x, y + 1, z], [x, y, z]]];
export const pyr = (t, x, y, z, cs, h) => { const a = [x + .5, y + .5, z + h]; return edges(x, y, z).map(([p, q], i) => T(t, cs[i % cs.length], p, q, a)); };
export const fin = (x, y, dx, dy, c) => T('rt', c, [x, y, 0], [x, y, 1], [x + dx * .707, y + dy * .707, 0]);

function arc(cx, cy, r, a0, a1, n) { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; }
const DOOR = [[.22, .06], [.22, .55], ...arc(.5, .55, .28, Math.PI, 0, 10), [.78, .06]];
// Baustein -> Zeichenflächen (Fahrgestell = Kasten + 4 Räder)
export function parts(p) {
  if (p.t === 'car') {
    const x0 = p.x, y0 = p.y, x1 = x0 + 2, y1 = y0 + 1, z0 = .1, z1 = HC, c = (x, y, z) => [x, y, z];
    const box = [[c(x0, y0, z1), c(x1, y0, z1), c(x1, y1, z1), c(x0, y1, z1)], [c(x0, y0, z0), c(x1, y0, z0), c(x1, y0, z1), c(x0, y0, z1)], [c(x0, y1, z0), c(x1, y1, z0), c(x1, y1, z1), c(x0, y1, z1)], [c(x0, y0, z0), c(x0, y1, z0), c(x0, y1, z1), c(x0, y0, z1)], [c(x1, y0, z0), c(x1, y1, z0), c(x1, y1, z1), c(x1, y0, z1)]].map(v => ({ k: 'solid', v, c: p.c }));
    const wh = [[.45, -.02], [1.55, -.02], [.45, 1.02], [1.55, 1.02]].map(([dx, dy]) => ({ k: 'wheel', v: arc(0, 0, .19, 0, Math.PI * 2, 18).map(([a, b]) => [x0 + dx + a, y0 + dy, .19 + b]) }));
    return [...box, ...wh];
  }
  const deco = [];
  if (p.o) {
    const m = ([u, v]) => add(add(p.o, mul(p.U, u)), mul(p.V, v));
    if (p.t === 'win') deco.push([[.5, .1], [.5, .9]].map(m), [[.1, .5], [.9, .5]].map(m));
    if (p.t === 'door') deco.push(DOOR.map(m));
  }
  return [{ k: 'tile', v: p.v, c: p.c, deco }];
}
function proj(p, th, cx, cy) { const dx = p[0] - cx, dy = p[1] - cy, c = Math.cos(th), s = Math.sin(th), xr = dx * c - dy * s, yr = dx * s + dy * c; return { X: (xr - yr) * 86.6, Y: (xr + yr) * 50 - p[2] * 100, d: xr + yr }; }
function geo(m) {
  if (m._g) return m._g;
  const pts = m.steps.flat().flatMap(p => parts(p)).flatMap(f => f.v);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const R = Math.max(...pts.map(p => Math.hypot(p[0] - cx, p[1] - cy))) + .3, zmax = Math.max(...pts.map(p => p[2]));
  return (m._g = { pts, cx, cy, R, zmax });
}
const f1 = n => n.toFixed(1);
// Modell bis Schritt cur zeichnen. o.fit: eng zuschneiden (Kachel), o.mat: Bauplatte, o.ghost: nächster Schritt gestrichelt, o.pop: letzter Schritt fällt ein, o.hop: fertiges Modell hüpft
export function draw(m, cur, th, o = {}) {
  const g = geo(m), items = [];
  m.steps.forEach((st, i) => {
    const kind = i < cur ? (i === cur - 1 && o.pop ? 'pop' : 'n') : i === cur && o.ghost ? 'g' : null; if (!kind) return;
    st.forEach(p => parts(p).forEach(f => items.push({ f, kind })));
  });
  items.forEach(it => { it.P = it.f.v.map(p => proj(p, th, g.cx, g.cy)); it.d = it.P.reduce((a, q) => a + q.d, 0) / it.P.length + it.f.v.reduce((a, p) => a + p[2], 0) / it.P.length * .22 + (it.f.k === 'wheel' ? .3 : 0); });
  items.sort((a, b) => a.d - b.d);
  let vb;
  if (o.fit) { const P = g.pts.map(p => proj(p, th, g.cx, g.cy)), xs = P.map(q => q.X), ys = P.map(q => q.Y); vb = [Math.min(...xs) - 40, Math.min(...ys) - 40, Math.max(...xs) - Math.min(...xs) + 80, Math.max(...ys) - Math.min(...ys) + 90]; }
  else { const w = g.R * 122.5, top = g.zmax * 100 + g.R * 70.7; vb = [-w - 30, -top - 50, 2 * w + 60, top + g.R * 70.7 + 120]; }
  let s = `<svg viewBox="${vb.map(f1).join(' ')}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">`;
  if (o.mat) s += `<ellipse cx="0" cy="0" rx="${f1(g.R * 122.5)}" ry="${f1(g.R * 70.7)}" fill="#F4EFE6"/><ellipse cx="0" cy="0" rx="${f1(g.R * 113)}" ry="${f1(g.R * 65)}" fill="none" stroke="#9CC3E8" stroke-width="8"/><ellipse cx="0" cy="0" rx="${f1(g.R * 101)}" ry="${f1(g.R * 58)}" fill="none" stroke="#DCD4C6" stroke-width="5"/>`;
  else s += `<ellipse cx="0" cy="${f1(g.R * 6)}" rx="${f1(g.R * 90)}" ry="${f1(g.R * 34)}" fill="rgba(31,42,54,.07)"/>`;
  s += o.hop ? '<g class="hop">' : '<g>';
  for (const it of items) {
    const pts = it.P.map(q => f1(q.X) + ',' + f1(q.Y)).join(' '), cls = it.kind === 'pop' ? ' class="pop"' : '';
    if (it.kind === 'g') { s += `<polygon class="ghost" points="${pts}" fill="rgba(255,255,255,.7)" stroke="#1F2A36" stroke-width="4" stroke-dasharray="12 9" stroke-linejoin="round"/>`; continue; }
    if (it.f.k === 'wheel') { s += `<polygon${cls} points="${pts}" fill="#2A3138" stroke="#59626C" stroke-width="5"/>`; continue; }
    if (it.f.k === 'solid') { s += `<polygon${cls} points="${pts}" fill="${COL[it.f.c]}" stroke="${DK[it.f.c]}" stroke-width="4" stroke-linejoin="round"/>`; continue; }
    const cx = it.P.reduce((a, q) => a + q.X, 0) / it.P.length, cy = it.P.reduce((a, q) => a + q.Y, 0) / it.P.length;
    const inner = it.P.map(q => f1(cx + (q.X - cx) * .8) + ',' + f1(cy + (q.Y - cy) * .8)).join(' ');
    s += `<g${cls}><polygon points="${pts}" fill="${COL[it.f.c]}" fill-opacity=".42" stroke="${DK[it.f.c]}" stroke-width="8" stroke-linejoin="round"/><polygon points="${inner}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.5" stroke-linejoin="round"/>`;
    for (const l of it.f.deco) s += `<polyline points="${l.map(p => { const q = proj(p, th, g.cx, g.cy); return f1(q.X) + ',' + f1(q.Y); }).join(' ')}" fill="none" stroke="${DK[it.f.c]}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
    s += '</g>';
  }
  return s + '</g></svg>';
}
// Baustein als flaches Symbol (Teileliste)
const ICON = { sq: '14,14 86,14 86,86 14,86', win: '14,14 86,14 86,86 14,86', door: '14,14 86,14 86,86 14,86', half: '10,32 90,32 90,68 10,68', tri: '50,12 92,86 8,86', tall: '50,4 74,96 26,96', rt: '14,12 14,88 90,88' };
export const SORTE = ['sq', 'win', 'door', 'half', 'tri', 'tall', 'rt', 'car'];
export function icon(t, c) {
  if (t === 'car') return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="6" y="36" width="88" height="26" rx="5" fill="${COL[c]}" stroke="${DK[c]}" stroke-width="5"/><circle cx="26" cy="68" r="11" fill="#2A3138"/><circle cx="74" cy="68" r="11" fill="#2A3138"/></svg>`;
  let s = `<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="${ICON[t]}" fill="${COL[c]}" fill-opacity=".5" stroke="${DK[c]}" stroke-width="7" stroke-linejoin="round"/>`;
  if (t === 'win') s += `<path d="M50 22v56M22 50h56" stroke="${DK[c]}" stroke-width="5" stroke-linecap="round"/>`;
  if (t === 'door') s += `<path d="M30 84V52a20 20 0 0 1 40 0v32" fill="none" stroke="${DK[c]}" stroke-width="5" stroke-linecap="round"/>`;
  return s + '</svg>';
}
