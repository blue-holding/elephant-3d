// Every sound is synthesised; the audio context only opens after a tap.
let ac, out, on = true;
export const setSound = v => { on = v; };
function ready() {
  if (!on) return false;
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); out ||= (() => { const g = ac.createGain(), c = ac.createDynamicsCompressor(); g.gain.value = .5; g.connect(c).connect(ac.destination); return g; })(); return true; } catch { return false; }
}
function tone(type, f, t, d, v, o = {}) {
  const s = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + t; s.type = type; s.frequency.setValueAtTime(f[0], n); f.slice(1).forEach((x, i) => s.frequency.exponentialRampToValueAtTime(x, n + d * (i + 1) / (f.length - 1)));
  g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + (o.a || .012)); g.gain.setValueAtTime(v, n + d * (o.h || .2)); g.gain.exponentialRampToValueAtTime(.0001, n + d);
  if (o.vib) { const l = ac.createOscillator(), k = ac.createGain(); l.frequency.value = o.vib; k.gain.value = o.dep || 12; l.connect(k).connect(s.frequency); l.start(n); l.stop(n + d); }
  let e = s; if (o.lp) { const b = ac.createBiquadFilter(); b.type = o.bp ? 'bandpass' : 'lowpass'; b.frequency.setValueAtTime(o.lp[0], n); b.frequency.linearRampToValueAtTime(o.lp[1], n + d); b.Q.value = o.q || 1; e = s.connect(b); } e.connect(g).connect(out); s.start(n); s.stop(n + d + .02);
}
function noise(t, d, v, f0, f1, q = 1) {
  const n = ac.currentTime + t, b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + d); g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + d * .25); g.gain.exponentialRampToValueAtTime(.0001, n + d); s.connect(f).connect(g).connect(out); s.start(n);
}
const S = {
  trumpet() { for (const [t, f, d] of [[.34, [250, 430, 460, 390], .5], [.86, [300, 560, 620, 520, 330], 1.05]]) { tone('sawtooth', f, t, d, .24, { a: .05, h: .7, vib: 27, dep: 26, lp: [700, 2600], q: 3 }); tone('square', f.map(x => x * 1.006), t, d, .07, { a: .06, h: .7, vib: 31, dep: 20, lp: [900, 2100] }); noise(t, d, .05, 1200, 2400); } },
  flap() { for (let i = 0; i < 5; i++) noise(i * .24, .17, .22, 260, 620, .8); }, clap() { noise(.16, .09, .9, 1500, 1100, .9); tone('triangle', [660, 990], .2, .28, .22); tone('triangle', [990, 1320], .3, .3, .18); },
  giggle() { for (let i = 0; i < 6; i++) tone('triangle', [430 + i % 2 * 90, 620 + i % 3 * 60, 400], i * .15, .12, .22); }, boing() { tone('sine', [160, 520, 240, 380, 280], 0, .5, .34, { vib: 18, dep: 30 }); }, pop() { tone('sine', [320, 880], 0, .09, .34); },
  kiss() { tone('sine', [900, 1700], 0, .07, .2); tone('triangle', [1050, 1400], .1, .26, .14); }, thud() { tone('sine', [130, 46], 0, .24, .8); noise(0, .12, .2, 300, 120); }, whoosh() { noise(0, .5, .26, 350, 1500, .8); }, sweep() { noise(0, 1.1, .1, 500, 3200, 2); [523, 659, 784, 1047].forEach((f, i) => tone('sine', [f, f], .12 + i * .16, .4, .1)); },
  tick() { tone('sine', [700, 900], 0, .05, .2); }, hello() { [523, 659, 784].forEach((f, i) => tone('triangle', [f, f], i * .11, .24, .2)); },
  tune() { const m = [392, 523, 659, 523, 587, 494, 392, 0, 392, 523, 659, 784, 698, 587, 523]; m.forEach((f, i) => { if (f) tone('triangle', [f, f], i * .327, .3, .2); if (i % 2 === 0) tone('sine', [130, 98], i * .327, .2, .4); else noise(i * .327, .06, .16, 5200, 4200); }); },
};
export function sfx(n) { if (ready()) try { S[n]?.(); } catch { /* sound is optional */ } }
