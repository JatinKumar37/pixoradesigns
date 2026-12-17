// "Island Hopping" — an original, breezy score synthesised live with Web Audio.
// It starts only from the guest's tap on "Board now" (never autoplays). No recordings → no copyright issues.
// If config.music.src is set, that audio file is played instead.
let ac, out, rev, on = false, timer = null, nextT = 0, step = 0, el = null, noiseBuf = null;
const C4 = 261.63, hz = (s) => C4 * Math.pow(2, s / 12);
// Fmaj7  Em7  Dm7  G7sus → Cmaj9 feel (semitones from C4)
const CH = [[-7, -3, 0, 4], [-8, -5, -1, 2], [-10, -7, -3, 0], [-5, 0, 2, 5]];
const BASS = [-19, -20, -22, -17];
// marimba melody, 8 eighth-notes per bar (null = rest)
const MEL = [
  [12, null, 9, 7, null, 9, 12, null], [11, null, 7, null, 4, 7, null, 11],
  [9, null, 5, 9, null, 12, null, 14], [12, null, null, 10, null, 7, null, null],
  [16, null, 12, 9, null, 12, 16, null], [14, 11, null, 7, null, 11, 14, null],
  [12, null, 9, 5, null, 9, 12, 14], [12, null, null, null, 7, null, null, null]
];
const EIGHTH = 60 / 100 / 2;     // 100 bpm, swaying

function init() {
  ac = new (window.AudioContext || window.webkitAudioContext)();
  out = ac.createGain(); out.gain.value = 0;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
  out.connect(comp); comp.connect(ac.destination);
  const len = ac.sampleRate * 2.4, ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  rev = ac.createConvolver(); rev.buffer = ir;
  const rg = ac.createGain(); rg.gain.value = .55; rev.connect(rg); rg.connect(out);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * .2, ac.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
}
function send(node, wet = .4, dry = 1) {
  const d = ac.createGain(); d.gain.value = dry; node.connect(d); d.connect(out);
  const w = ac.createGain(); w.gain.value = wet; node.connect(w); w.connect(rev);
}
function marimba(s, t, v = 1) {
  const f = hz(s);
  [[1, .22, .9], [4, .05, .18], [10, .015, .06]].forEach(([m, a, d]) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = f * m;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); send(g, .35, .8); o.start(t); o.stop(t + d + .05);
  });
}
function pad(chord, t, dur) {
  chord.forEach((s) => {
    const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = hz(s);
    f.type = 'lowpass'; f.frequency.value = 1400;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022, t + .5); g.gain.linearRampToValueAtTime(0, t + dur + .3);
    o.connect(f); f.connect(g); send(g, .6, .6); o.start(t); o.stop(t + dur + .4);
  });
}
function bass(s, t, d) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine'; o.frequency.value = hz(s);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g); send(g, .05, 1); o.start(t); o.stop(t + d + .05);
}
function shaker(t, v) {
  const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  n.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 6500;
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05 * v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .09);
  n.connect(f); f.connect(g); send(g, .1, 1); n.start(t); n.stop(t + .12);
}
function schedule() {
  while (nextT < ac.currentTime + .5) {
    const bar = Math.floor(step / 8), e = step % 8, ci = bar % 4;
    if (e === 0) pad(CH[ci], nextT, EIGHTH * 8);
    if (e === 0) bass(BASS[ci], nextT, EIGHTH * 2.6);
    if (e === 3) bass(BASS[ci] + 7, nextT, EIGHTH * 1.6);
    if (e === 5) bass(BASS[ci] + 12, nextT, EIGHTH * 1.6);
    shaker(nextT, e % 2 ? .55 : 1);
    if (bar >= 1) { const n = MEL[bar % MEL.length][e]; if (n != null) marimba(n, nextT, e % 2 ? .7 : 1); }
    nextT += EIGHTH * (e % 2 ? .92 : 1.08);   // a gentle swing
    step++;
  }
}

/* the airport "ding-dong" when a guest boards */
export function chime() {
  try {
    if (!ac) init();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + .03;
    [[16, 0], [12, .42]].forEach(([s, dt]) => {
      [[1, .3, 1.6], [2.01, .07, .7], [3, .03, .4]].forEach(([m, a, d]) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = hz(s) * m;
        g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(a, t + dt + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dt + d);
        const d2 = ac.createGain(); d2.gain.value = 1; o.connect(g); g.connect(d2); d2.connect(ac.destination);
        o.start(t + dt); o.stop(t + dt + d + .05);
      });
    });
  } catch (e) { /* audio is optional */ }
}

/* a split-flap "clack" for the departures board */
export function clack(v = 1) {
  try {
    if (!ac) init();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + Math.random() * .02;
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    n.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = 2200 + Math.random() * 1400; f.Q.value = 1.4;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.18 * v, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + .035);
    n.connect(f); f.connect(g); g.connect(ac.destination); n.start(t); n.stop(t + .05);
  } catch (e) { /* audio is optional */ }
}

/* a jet passing by: filtered noise that swells, brightens and pans left to right, with a low rumble */
export function jet(dur = 7.6, peak = .82) {
  try {
    if (!ac) init();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + .05, T = t + dur * peak, end = t + dur + 1.8;
    const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    let b = 0; for (let i = 0; i < len; i++) { b = .985 * b + .015 * (Math.random() * 2 - 1); d[i] = b * 6 + (Math.random() * 2 - 1) * .25; }
    const n = ac.createBufferSource(); n.buffer = buf; n.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .7;
    lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(2600, T); lp.frequency.exponentialRampToValueAtTime(380, end);
    const g = ac.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05, t + dur * .35); g.gain.exponentialRampToValueAtTime(.42, T); g.gain.exponentialRampToValueAtTime(.0001, end);
    const pan = ac.createStereoPanner ? ac.createStereoPanner() : null;
    n.connect(lp); lp.connect(g);
    if (pan) { pan.pan.setValueAtTime(-.8, t); pan.pan.linearRampToValueAtTime(.2, T); pan.pan.linearRampToValueAtTime(.9, end); g.connect(pan); pan.connect(ac.destination); }
    else g.connect(ac.destination);
    const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(48, t); o.frequency.linearRampToValueAtTime(62, T); o.frequency.linearRampToValueAtTime(41, end);
    og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime(.16, T); og.gain.exponentialRampToValueAtTime(.0001, end);
    o.connect(og); og.connect(ac.destination);
    n.start(t); n.stop(end + .1); o.start(t); o.stop(end + .1);
  } catch (e) { /* audio is optional */ }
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
  on = true; nextT = ac.currentTime + 1.1; step = 0;
  out.gain.cancelScheduledValues(ac.currentTime);
  out.gain.setValueAtTime(out.gain.value, ac.currentTime); out.gain.linearRampToValueAtTime(.8, ac.currentTime + 3);
  schedule(); timer = setInterval(schedule, 120);
}
export function stopMusic() {
  if (!on) return; on = false;
  if (el) { el.pause(); return; }
  out.gain.cancelScheduledValues(ac.currentTime);
  out.gain.setValueAtTime(out.gain.value, ac.currentTime); out.gain.linearRampToValueAtTime(0, ac.currentTime + .8);
  setTimeout(() => { if (!on) clearInterval(timer); }, 900);
}
export const isOn = () => on;
document.addEventListener('visibilitychange', () => { if (!ac || el) return; if (document.hidden) ac.suspend(); else if (on) ac.resume(); });
