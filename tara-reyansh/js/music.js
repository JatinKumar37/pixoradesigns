// "Taaron ki Dhun" — an original celestial score, synthesised live with Web Audio.
// Starts only from the guest's tap (never autoplays). No recordings → no copyright issues.
// If config.music.src is set, that audio file is played instead.
let ac, out, rev, on = false, timer = null, nextT = 0, step = 0, el = null;
const A3 = 220, hz = (s) => A3 * Math.pow(2, s / 12);
// A major: A  F#m  D  E   (semitones from A3)
const CH = [[0, 4, 7, 12], [-3, 0, 4, 9], [-7, -3, 0, 5], [-5, -1, 2, 7]];
// bell melody (A major pentatonic, semitones from A4), one per beat, null = rest
const MEL = [
  [16, null, 14, 12, null, 9, 12, null], [9, null, 7, 4, null, 7, 9, null],
  [12, null, 14, 16, null, 19, 16, null], [14, null, 12, 9, null, null, 7, null],
  [16, null, 19, 21, null, 19, 16, null], [14, 12, null, 9, null, 12, 9, null],
  [7, null, 9, 12, null, 14, 12, 9], [7, null, null, 4, null, null, null, null]
];
const BEAT = 60 / 66;            // 66 bpm, unhurried

function init() {
  ac = new (window.AudioContext || window.webkitAudioContext)();
  out = ac.createGain(); out.gain.value = 0;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3;
  out.connect(comp); comp.connect(ac.destination);
  // long, airy reverb
  const len = ac.sampleRate * 4.2, ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2); }
  rev = ac.createConvolver(); rev.buffer = ir;
  const rg = ac.createGain(); rg.gain.value = .9; rev.connect(rg); rg.connect(out);
}
function send(node, wet = .7, dry = 1) {
  const d = ac.createGain(); d.gain.value = dry; node.connect(d); d.connect(out);
  const w = ac.createGain(); w.gain.value = wet; node.connect(w); w.connect(rev);
}
function pad(chord, t, dur) {
  chord.forEach((s, i) => {
    [-6, 6].forEach((det) => {
      const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = i % 2 ? 'triangle' : 'sawtooth'; o.frequency.value = hz(s); o.detune.value = det;
      f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1100, t + dur / 2); f.frequency.linearRampToValueAtTime(600, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.018, t + dur * .35); g.gain.linearRampToValueAtTime(0, t + dur + .6);
      o.connect(f); f.connect(g); send(g, .8, .6); o.start(t); o.stop(t + dur + .8);
    });
  });
}
function bell(s, t, v = 1) {
  // glassy bell: a few inharmonic partials with quick attack and long ring
  const f0 = hz(s + 12);
  [[1, .5, 2.6], [2.76, .18, 1.4], [5.4, .07, .7], [2, .12, 2]].forEach(([m, a, d]) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = f0 * m;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * .16 * v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); send(g, .9, .7); o.start(t); o.stop(t + d + .05);
  });
}
function drone(t, dur) {
  [0, 7].forEach((s) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = hz(s - 12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + 2); g.gain.linearRampToValueAtTime(0, t + dur + 1);
    o.connect(g); send(g, .4, .8); o.start(t); o.stop(t + dur + 1.2);
  });
}
function schedule() {
  while (nextT < ac.currentTime + .6) {
    const bar = Math.floor(step / 8), beat = step % 8, phrase = bar % MEL.length;
    if (beat === 0) {
      pad(CH[bar % 4], nextT, BEAT * 8);
      if (bar % 4 === 0) drone(nextT, BEAT * 32);
    }
    const n = MEL[phrase][beat];
    if (n != null && bar >= 1) bell(n, nextT, beat % 2 ? .75 : 1);
    if (beat === 4 && bar % 2 === 1) bell(CH[bar % 4][3] + 12, nextT + BEAT / 2, .35);   // a soft sparkle
    nextT += BEAT; step++;
  }
}

export async function startMusic(src) {
  if (on) return;
  if (src) {
    el = el || Object.assign(new Audio(src), { loop: true, volume: 0 });
    await el.play(); on = true;
    const t0 = performance.now(); (function f() { const k = Math.min(1, (performance.now() - t0) / 2500); el.volume = .7 * k; if (k < 1 && on) requestAnimationFrame(f); })();
    return;
  }
  if (!ac) init();
  if (ac.state === 'suspended') await ac.resume();
  on = true; nextT = ac.currentTime + .1; step = 0;
  out.gain.cancelScheduledValues(ac.currentTime);
  out.gain.setValueAtTime(out.gain.value, ac.currentTime); out.gain.linearRampToValueAtTime(.9, ac.currentTime + 3);
  schedule(); timer = setInterval(schedule, 200);
}
export function stopMusic() {
  if (!on) return; on = false;
  if (el) { el.pause(); return; }
  out.gain.cancelScheduledValues(ac.currentTime);
  out.gain.setValueAtTime(out.gain.value, ac.currentTime); out.gain.linearRampToValueAtTime(0, ac.currentTime + .8);
  clearInterval(timer);
}
export const isPlaying = () => on;
// a rising run of glass bells, only while the guest has the music on
export function chime(notes, gap = .24) {
  if (!on || !ac || el) return;
  const t = ac.currentTime + .03;
  notes.forEach((s, i) => bell(s, t + i * gap, .95));
}
document.addEventListener('visibilitychange', () => { if (document.hidden && on) { stopMusic(); document.dispatchEvent(new Event('music:paused')); } });
