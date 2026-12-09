// The Royal Palace Door opening: renderer, camera framing, heavy-door motion, sound, hand-off to the site.
import * as THREE from '../../vendor/three.module.min.js';
import { buildPalace, DOOR } from './scene.js';

// cubic-bezier easing (same maths as CSS) — used for weighty, non-linear motion
function bezier(x1, y1, x2, y2) {
  const A = (a, b) => 1 - 3 * b + 3 * a, B = (a, b) => 3 * b - 6 * a, C = (a) => 3 * a;
  const calc = (t, a, b) => ((A(a, b) * t + B(a, b)) * t + C(a)) * t, slope = (t, a, b) => 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a);
  return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x; for (let i = 0; i < 6; i++) { const s = slope(t, x1, x2); if (!s) break; t -= (calc(t, x1, x2) - x) / s; } return calc(t, y1, y2); };
}
const doorEase = bezier(0.62, 0.0, 0.22, 1.0);   // slow release of a heavy door, then natural deceleration
const camEase = bezier(0.5, 0.0, 0.18, 1.0);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));

export function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}

function loadPhoto(src) {
  return new Promise((ok) => {
    const l = new THREE.TextureLoader(); l.setCrossOrigin('anonymous');
    l.load(src, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ok(t); }, undefined, () => {
      const c = document.createElement('canvas'); c.width = 2; c.height = 3; c.getContext('2d').fillStyle = '#d9c3a0'; c.getContext('2d').fillRect(0, 0, 2, 3); ok(new THREE.CanvasTexture(c));
    });
  });
}

// ---------- synthesised sound (created only after the guest's tap) ----------
function doorSounds() {
  const A = new (window.AudioContext || window.webkitAudioContext)(), out = A.createGain(); out.gain.value = 0.9; out.connect(A.destination);
  const noise = (sec) => { const b = A.createBuffer(1, A.sampleRate * sec, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = A.createBufferSource(); s.buffer = b; return s; };
  const t0 = A.currentTime + 0.02;
  // 1. latch release: a dull metallic clunk
  { const n = noise(0.2), f = A.createBiquadFilter(), g = A.createGain(); f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(0.5, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16); n.connect(f).connect(g).connect(out); n.start(t0);
    const o = A.createOscillator(), og = A.createGain(); o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(55, t0 + 0.3); og.gain.setValueAtTime(0.45, t0); og.gain.exponentialRampToValueAtTime(0.001, t0 + 0.4); o.connect(og).connect(out); o.start(t0); o.stop(t0 + 0.45);
    const r = A.createOscillator(), rg = A.createGain(); r.type = 'triangle'; r.frequency.value = 1320; rg.gain.setValueAtTime(0.05, t0 + 0.05); rg.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.6); r.connect(rg).connect(out); r.start(t0 + 0.05); r.stop(t0 + 0.65); }
  // 2. the heavy wood groan of hinges (stick–slip creak) + low rumble of the moving mass
  const cs = t0 + 0.45, cd = 3.0;
  { const o = A.createOscillator(), f1 = A.createBiquadFilter(), f2 = A.createBiquadFilter(), g = A.createGain(), am = A.createOscillator(), amg = A.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(62, cs); o.frequency.linearRampToValueAtTime(88, cs + 1.2); o.frequency.linearRampToValueAtTime(70, cs + cd);
    f1.type = 'bandpass'; f1.frequency.value = 520; f1.Q.value = 6; f2.type = 'bandpass'; f2.frequency.value = 1250; f2.Q.value = 9;
    am.type = 'square'; am.frequency.setValueAtTime(14, cs); am.frequency.linearRampToValueAtTime(22, cs + cd); amg.gain.value = 0.5;
    g.gain.setValueAtTime(0, cs); g.gain.linearRampToValueAtTime(0.07, cs + 0.35); g.gain.setValueAtTime(0.07, cs + cd - 1.0); g.gain.linearRampToValueAtTime(0, cs + cd);
    am.connect(amg).connect(g.gain); o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(out); o.start(cs); am.start(cs); o.stop(cs + cd + 0.1); am.stop(cs + cd + 0.1);
    const n = noise(cd), lp = A.createBiquadFilter(), ng = A.createGain(); lp.type = 'lowpass'; lp.frequency.value = 160; ng.gain.setValueAtTime(0, cs); ng.gain.linearRampToValueAtTime(0.35, cs + 0.6); ng.gain.linearRampToValueAtTime(0, cs + cd); n.connect(lp).connect(ng).connect(out); n.start(cs); }
  // 3. warm air + a soft shimmer as the golden light pours out
  { const st = t0 + 1.9; const n = noise(3), bp = A.createBiquadFilter(), g = A.createGain(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6; g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(0.06, st + 1); g.gain.linearRampToValueAtTime(0, st + 3); n.connect(bp).connect(g).connect(out); n.start(st);
    const dl = A.createDelay(1), fb = A.createGain(); dl.delayTime.value = 0.28; fb.gain.value = 0.35; dl.connect(fb).connect(dl); dl.connect(out);
    [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => { const o = A.createOscillator(), og = A.createGain(), at = st + 0.5 + i * 0.16; o.frequency.value = f; og.gain.setValueAtTime(0, at); og.gain.linearRampToValueAtTime(0.045, at + 0.02); og.gain.exponentialRampToValueAtTime(0.0005, at + 2.6); o.connect(og); og.connect(out); og.connect(dl); o.start(at); o.stop(at + 2.7); }); }
  return { mute: () => { out.gain.setTargetAtTime(0, A.currentTime, 0.05); }, close: () => setTimeout(() => A.close(), 6500) };
}

/**
 * Mounts the palace on `root` (an element containing .pl-canvas and the overlay UI).
 * Resolves `onOpen` when the couple portrait should take over; returns false if WebGL failed.
 */
export async function mountPalace(root, cfg, onOpen) {
  const canvas = root.querySelector('.pl-canvas');
  const mobile = Math.min(innerWidth, innerHeight) < 700;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { console.warn('WebGL unavailable', e); return false; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.75 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const photo = await loadPhoto(cfg.reveal.photo);
  const { scene, anim } = buildPalace({ renderer, photoTexture: photo, mobile });
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);

  // ---------- framing: monumental low angle, adapted (not cropped) for portrait and landscape ----------
  const home = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
  function frame() {
    const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight, aspect = w / h;
    renderer.setSize(w, h, false); camera.aspect = aspect;
    const portrait = aspect < 1;
    camera.fov = portrait ? 46 : 38;
    const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), th = tv * aspect;
    // portrait: keep the doorway + carved arch band across the width; landscape: keep the full height incl. parapet
    const dist = portrait ? Math.max(2.62 / th, 4.6 / tv) : Math.max(5.6 / tv, 4.0 / th);
    home.pos.set(0, portrait ? 0.95 : 0.9, 0.35 + dist);
    home.look.set(0, portrait ? 3.55 : 4.15, 0);
    camera.updateProjectionMatrix();
  }
  frame(); camera.position.copy(home.pos); camera.lookAt(home.look);
  const onResize = () => { frame(); if (state === 'idle') { camera.position.copy(home.pos); } };
  addEventListener('resize', onResize);

  // ---------- pointer parallax (desktop) ----------
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e) => { par.tx = (e.clientX / innerWidth - 0.5); par.ty = (e.clientY / innerHeight - 0.5); };
  addEventListener('pointermove', onMove, { passive: true });

  // ---------- render loop ----------
  let state = 'idle', tOpen = 0, raf = 0, done = false, sounds = null, finished = false;
  const clock = new THREE.Clock(), look = new THREE.Vector3(), endPos = new THREE.Vector3(), endLook = new THREE.Vector3();
  const L = anim.doors.left, Rr = anim.doors.right, MAX = THREE.MathUtils.degToRad(96);
  const dpos = anim.dust.pts.geometry.attributes.position;

  function tick() {
    const t = clock.getElapsedTime();
    par.x += (par.tx - par.x) * 0.04; par.y += (par.ty - par.y) * 0.04;
    // lantern flicker
    for (const ln of anim.lanterns) { const f = 0.92 + Math.sin(t * 13 + ln.base * 9) * 0.04 + Math.sin(t * 7.3) * 0.04; ln.s.material.opacity = ln.base * f; if (ln.l) ln.l.intensity = ln.lbase * f; }
    // dust drift
    if (!reduced) { const a = dpos.array; for (let i = 0; i < a.length; i += 3) { a[i + 1] += 0.0016 + Math.sin(t * 0.7 + i) * 0.0008; a[i] += Math.sin(t * 0.3 + i * 0.37) * 0.0012; if (a[i + 1] > 6.6) a[i + 1] = 0; } dpos.needsUpdate = true; }

    if (state === 'idle') {
      const sx = reduced ? 0 : Math.sin(t * 0.23) * 0.1 + par.x * 0.5, sy = reduced ? 0 : Math.sin(t * 0.31) * 0.05 - par.y * 0.25;
      camera.position.set(home.pos.x + sx, home.pos.y + sy, home.pos.z);
      look.copy(home.look); look.x += par.x * 0.15; camera.lookAt(look);
    } else {
      const k = (performance.now() - tOpen) / 1000, S = reduced ? 0.35 : 1;   // reduced motion: same story, much shorter
      // 0 – 0.4 s : press response — knockers swing, doors unlatch with a tiny recoil
      const press = seg(k, 0, 0.4 * S);
      anim.knockers.forEach((kn) => { kn.rotation.x = -Math.sin(press * Math.PI) * 0.55 + (k > 0.4 * S ? -Math.sin(Math.min(1, (k - 0.4 * S) / 1.2) * Math.PI * 3) * 0.08 * (1 - Math.min(1, (k - 0.4 * S) / 1.2)) : 0); });
      const recoil = Math.sin(press * Math.PI) * THREE.MathUtils.degToRad(0.7);
      // 0.45 – 3.75 s : the heavy doors swing out from their outer hinges
      const u = seg(k, 0.45 * S, 3.75 * S), ang = doorEase(u) * MAX;
      const settle = u >= 1 ? Math.sin((k - 3.75 * S) * 5) * Math.exp(-(k - 3.75 * S) * 3) * 0.012 : 0;
      L.rotation.y = -(ang + settle) + recoil; Rr.rotation.y = (ang + settle) - recoil;
      // light pours out
      const lu = seg(k, 0.6 * S, 2.8 * S), le = lu * lu * (3 - 2 * lu);
      anim.interiorLights.forEach((x) => { x.l.intensity = x.max * le; });
      anim.plaster.emissiveIntensity = 0.15 + le * 0.35;
      anim.lamps.forEach((s) => { s.material.opacity = 0.3 + le * 0.7; });
      renderer.toneMappingExposure = 0.98 + le * 0.18;
      // camera: slight push on press, then glides through the doorway towards the portrait
      const cu = camEase(seg(k, 0.75 * S, 5.4 * S));
      const push = Math.sin(press * Math.PI) * 0.06;
      camera.position.lerpVectors(home.pos, endPos, cu); camera.position.z -= push;
      look.lerpVectors(home.look, endLook, Math.min(1, cu * 1.25)); camera.lookAt(look);
      // additive light shafts fade as the camera nears the doorway, so they never wash the screen white
      const near = THREE.MathUtils.smoothstep(camera.position.z, 0.6, 3.6);
      anim.glows.forEach((g) => { g.m.material.opacity = g.max * le * (1 - seg(k, 3.4 * S, 4.6 * S) * 0.7) * (0.25 + 0.75 * near); });
      anim.rays.forEach((r) => { r.m.material.opacity = r.max * le * (1 - seg(k, 3.2 * S, 4.4 * S)) * near; });
      camera.fov = THREE.MathUtils.lerp(camera.fov, camera.aspect < 1 ? 44 : 36, 0.02); camera.updateProjectionMatrix();
      // hand-off: golden veil, then the full-screen portrait page
      if (!finished && k > 4.55 * S) { finished = true; root.classList.add('pl-done'); onOpen(); }
      if (k > 6.6 * S && !done) { done = true; cleanup(); return; }
    }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  }

  function open() {
    if (state !== 'idle') return;
    state = 'opening'; tOpen = performance.now(); root.classList.add('pl-opening');
    if (navigator.vibrate) try { navigator.vibrate(18); } catch {}
    if (root.dataset.sound !== 'off' && !reduced) { try { sounds = doorSounds(); } catch {} }
    // end camera: in front of the portrait, framed so it fills the screen like the page that follows
    const P = anim.photo, a = camera.aspect, tv = Math.tan(THREE.MathUtils.degToRad((a < 1 ? 44 : 36) / 2));
    const need = a < 1 ? Math.max((P.h * 0.5) / tv, (P.w * 0.5) / (tv * a)) * 0.95 : (P.h * 0.62) / tv;
    endPos.set(0, P.y - 0.05, P.z + need); endLook.set(0, P.y - 0.05, P.z);
  }
  root.addEventListener('click', (e) => { if (e.target.closest('.pl-sound')) return; open(); });
  root.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('.pl-sound')) { e.preventDefault(); open(); } });
  const sb = root.querySelector('.pl-sound');
  sb?.addEventListener('click', () => { const off = root.dataset.sound !== 'off'; root.dataset.sound = off ? 'off' : 'on'; sb.setAttribute('aria-pressed', String(!off)); sb.querySelector('span').textContent = off ? 'Sound off' : 'Sound on'; if (off) sounds?.mute(); });
  const onVis = () => { if (document.hidden) cancelAnimationFrame(raf); else if (!done) { cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); } };
  document.addEventListener('visibilitychange', onVis);

  function cleanup() {
    cancelAnimationFrame(raf); removeEventListener('resize', onResize); removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', onVis);
    sounds?.close();
    scene.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach((mm) => { Object.values(mm).forEach((v) => v?.isTexture && v.dispose()); mm.dispose(); }); });
    scene.environment?.dispose(); renderer.dispose(); renderer.forceContextLoss?.();
    root.remove();
  }

  // first frame, then show
  renderer.render(scene, camera);
  root.classList.add('pl-ready');
  raf = requestAnimationFrame(tick);
  root.querySelector('.pl-enter')?.focus({ preventScroll: true, focusVisible: false });
  // debug hook for automated checks
  root._palace = { open, get state() { return state; }, scene, camera, DOOR };
  return true;
}
