// Klänge per WebAudio, alle im Gerät erzeugt (keine Sounddateien, läuft offline). Erst nach der ersten Berührung erlaubt (iPad-Regel).
// Eine Familie: kurze, weiche Klänge; Einrasten ist ein „Klack“, der mit dem Fortschritt leicht höher wird.
let ac = null, an = true, out = null;
export function tonAn(v) { an = v; }
export function weck() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
      out = ac.createGain(); out.gain.value = 0.9; out.connect(comp); comp.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch (e) { ac = null; }
}
const bereit = () => ac && an && ac.state !== 'closed';
const jetzt = d => ac.currentTime + (d || 0);
function huelle(g, t, a, h, r, v) {   // Anschwellen, Halten, Ausklingen
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.setValueAtTime(v, t + a + h); g.gain.exponentialRampToValueAtTime(0.0001, t + a + h + r);
}
function osz(typ, f, t, dauer, v, ziel, a = .005, r) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = typ; o.frequency.setValueAtTime(f, t);
  if (ziel) o.frequency.exponentialRampToValueAtTime(ziel, t + dauer);
  r = r ?? dauer * .8; huelle(g, t, a, Math.max(0, dauer - a - r), r, v);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dauer + .05); return { o, g };
}
let rauschBuf = null;
function rauschen(t, dauer, filt, f, q, v, a = .002, r) {
  if (!rauschBuf) { const n = ac.sampleRate * 2; rauschBuf = ac.createBuffer(1, n, ac.sampleRate); const d = rauschBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), bf = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = rauschBuf; s.loop = true; bf.type = filt; bf.frequency.setValueAtTime(f, t); bf.Q.value = q;
  r = r ?? dauer * .8; huelle(g, t, a, Math.max(0, dauer - a - r), r, v);
  s.connect(bf); bf.connect(g); g.connect(out); s.start(t); s.stop(t + dauer + .05); return { s, bf, g };
}
// warmer Hupenklang: zwei leicht verstimmte Sägezähne durch einen Tiefpass
function horn(t, f, dauer, v, tp = 1600) {
  const lp = ac.createBiquadFilter(), g = ac.createGain(); lp.type = 'lowpass'; lp.frequency.value = tp; lp.Q.value = 1.2;
  huelle(g, t, .025, Math.max(0, dauer - .09), .06, v); lp.connect(g); g.connect(out);
  for (const d of [0, 6]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f + d; o.connect(lp); o.start(t); o.stop(t + dauer + .05); }
}
function glocke(t, f, v, dauer = .9) { osz('sine', f, t, dauer, v, 0, .004, dauer); osz('sine', f * 2.01, t, dauer * .5, v * .35, 0, .004); }
const sicher = fn => (...a) => { if (!bereit()) return; try { fn(...a); } catch (e) { /* ohne Ton weiter */ } };

const FAHRZEUG = {
  // Martinshorn: tatü-tata (a1/d2), zweimal
  feuerwehr: t => { for (let i = 0; i < 4; i++) horn(t + i * .42, i % 2 ? 587 : 440, .4, .07, 2200); },
  autos: t => { horn(t, 415, .14, .09); horn(t + .2, 415, .22, .09); },
  busse: t => { horn(t, 311, .55, .09, 1200); horn(t, 392, .55, .05, 1200); },
  schiffe: t => { horn(t, 98, 1.3, .12, 520); horn(t, 147, 1.3, .07, 520); },
  // Zug: Pfeife (Dreiklang) und danach ein paar „tsch“
  zuege: t => { [622, 740, 932].forEach(f => osz('triangle', f, t, .8, .045, 0, .06, .25)); rauschen(t, .8, 'bandpass', 2400, 1.5, .02, .06, .25);
    for (let i = 0; i < 4; i++) rauschen(t + .95 + i * .22, .16, 'bandpass', 1800, .9, .12, .005, .14); },
  // Traktor: tiefes Tuckern
  traktoren: t => { for (let i = 0; i < 9; i++) { rauschen(t + i * .13, .1, 'lowpass', 260, 2, .5, .004, .09); osz('sine', 52, t + i * .13, .1, .25, 40, .004, .09); } },
  // Bagger: Motor brummt, dann Rückfahr-Piepen
  baustelle: t => { for (let i = 0; i < 6; i++) rauschen(t + i * .11, .1, 'lowpass', 320, 2, .35, .004, .08);
    for (let i = 0; i < 3; i++) osz('square', 1040, t + .8 + i * .32, .16, .035, 0, .004, .03); },
  // Flugzeug: Rauschen, das vorbeizieht
  flugzeuge: t => { const r = rauschen(t, 1.7, 'bandpass', 380, 1.4, .3, .5, .9); r.bf.frequency.exponentialRampToValueAtTime(2200, t + .8); r.bf.frequency.exponentialRampToValueAtTime(500, t + 1.7); },
};

// einfache Bausteine fürs Feuerwerk (fest.js)
export const blip = sicher((f1, f2, dauer, delay = 0, v = .1) => osz('sine', f1, jetzt(delay), dauer, v * .8, f2, .01));
export const rausch = sicher((dauer, f, v, delay = 0) => rauschen(jetzt(delay), dauer, 'bandpass', f, .8, v * .5, .003, dauer * .9));

export const ton = {
  // Teil nehmen: kleines weiches Tick
  nehmen: sicher(() => { const t = jetzt(); rauschen(t, .035, 'bandpass', 3200, 2, .05); }),
  // Einrasten: „Klack“ aus Holz-Tock und kurzem Klick, wird mit dem Fortschritt (0..1) etwas höher
  klick: sicher((f = 0) => { const t = jetzt(), k = 1 + f * .5;
    osz('sine', 190 * k, t, .09, .32, 95 * k, .002, .08); rauschen(t, .03, 'bandpass', 2600 * k, 1.2, .22); osz('triangle', 900 * k, t, .06, .05, 0, .002, .05); }),
  tipp: sicher(() => { const t = jetzt(); glocke(t, 988, .06, .5); glocke(t + .12, 1319, .05, .6); }),
  rahmen: sicher(() => { const t = jetzt(); [523, 659, 784].forEach((f, i) => glocke(t + i * .09, f, .07, .7)); }),
  // Fehlersuche: gefunden (wird höher), daneben (weiches Plopp), Wasser zum Schluss
  fund: sicher((f = 0) => { const t = jetzt(), k = 1 + f * .25; glocke(t, 784 * k, .09, .5); glocke(t + .1, 1047 * k, .08, .7); }),
  daneben: sicher(() => { osz('sine', 240, jetzt(), .16, .1, 150, .005, .13); }),
  wasser: sicher(() => { const t = jetzt(), r = rauschen(t, 4.6, 'lowpass', 300, .7, .3, 1.2, 1.8); r.bf.frequency.linearRampToValueAtTime(1500, t + 1.3); r.bf.frequency.linearRampToValueAtTime(350, t + 4.5); }),
  fertig: sicher(() => { const t = jetzt(); [523, 659, 784, 1047].forEach((f, i) => glocke(t + i * .13, f, .09, 1.1)); }),
  fahrzeug: sicher(kat => { const fn = FAHRZEUG[kat]; if (fn) fn(jetzt(.02)); }),
};
