// Kleine Töne per WebAudio (keine Sounddateien). Erst nach der ersten Berührung erlaubt (iPad-Regel).
let ac = null, an = true;
export function tonAn(v) { an = v; }
export function weck() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch (e) { ac = null; }
}
export function blip(f1, f2, dur, delay = 0, vol = 0.14) {
  if (!ac || !an) return;
  try {
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.05);
  } catch (e) { /* ohne Ton weiter */ }
}
export function rausch(dur, freq, vol, delay = 0) {
  if (!ac || !an) return;
  try {
    const t = ac.currentTime + delay, n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
    const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 0.8; g.gain.value = vol;
    src.connect(bp); bp.connect(g); g.connect(ac.destination); src.start(t);
  } catch (e) { /* ohne Ton weiter */ }
}
export const ton = {
  nehmen: () => blip(300, 340, 0.05, 0, 0.06),
  klick: () => blip(700, 1100, 0.08, 0, 0.12),
  tipp: () => blip(500, 620, 0.12, 0, 0.08),
  fertig: () => [659, 784, 988, 1319].forEach((f, i) => blip(f, f, 0.5, i * 0.12, 0.12)),
};
