// Procedural textures for the palace (no image downloads): teak wood, carved relief normal maps,
// sandstone, marble with inlay, light-ray gradients and dust sprites. Everything is drawn once on
// small canvases, so the whole palace costs a few hundred KB of GPU memory and no network.
import * as THREE from '../../vendor/three.module.min.js';

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// value noise for organic variation
function noiseField(w, h, cell, seed) {
  const r = rng(seed), gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2, g = new Float32Array(gw * gh).map(() => r());
  const out = new Float32Array(w * h), sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0, tx = sm(fx - ix), ty = sm(fy - iy);
    const a = g[iy * gw + ix], b = g[iy * gw + ix + 1], c = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1];
    out[y * w + x] = a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  }
  return out;
}
function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += src[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) { tmp[y * w + x] = s / (2 * r + 1); s += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) { out[y * w + x] = s / (2 * r + 1); s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
  return out;
}
// height field → tangent-space normal map
function normalFromHeight(hgt, w, h, strength) {
  const c = cv(w, h), ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const L = hgt[y * w + ((x - 1 + w) % w)], R = hgt[y * w + ((x + 1) % w)], U = hgt[((y - 1 + h) % h) * w + x], D = hgt[((y + 1) % h) * w + x];
    let nx = (L - R) * strength, ny = (D - U) * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * w + x) * 4; d[i] = (nx * .5 + .5) * 255; d[i + 1] = (ny * .5 + .5) * 255; d[i + 2] = (nz * .5 + .5) * 255; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); return c;
}
function heightFromCanvas(c) {
  const { width: w, height: h } = c, d = c.getContext('2d').getImageData(0, 0, w, h).data, out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = d[i * 4] / 255; return out;
}
const tex = (c, srgb = true, rep = [1, 1]) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 4; return t;
};

// ---------------- teak wood ----------------
export function woodTextures() {
  const w = 256, h = 1024, c = cv(w, h), x = c.getContext('2d'), r = rng(7);
  const n = noiseField(w, h, 24, 3), n2 = noiseField(w, h, 6, 9);
  const img = x.createImageData(w, h), d = img.data, rough = cv(w, h), rx = rough.getContext('2d'), rimg = rx.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
    const k = y * w + i;
    const grain = Math.sin((i + n[k] * 38 + Math.sin(y * .011) * 6) * .55) * .5 + .5;   // long vertical grain
    const fine = n2[k];
    const t = .55 + grain * .28 + fine * .17;
    const p = k * 4;
    d[p] = 92 * t + 18; d[p + 1] = 50 * t + 10; d[p + 2] = 26 * t + 6; d[p + 3] = 255;
    const rv = 150 + (1 - grain) * 70 + fine * 20; rimg.data[p] = rimg.data[p + 1] = rimg.data[p + 2] = rv; rimg.data[p + 3] = 255;
  }
  x.putImageData(img, 0, 0); rx.putImageData(rimg, 0, 0);
  // a few darker streaks
  x.globalAlpha = .12; for (let s = 0; s < 18; s++) { x.fillStyle = '#1a0b04'; x.fillRect(r() * w, 0, 1 + r() * 3, h); }
  return { map: tex(c, true, [1.2, .55]), roughnessMap: tex(rough, false, [1.2, .55]) };
}

// ---------------- carved floral relief (normal map) ----------------
export function carvedNormal(kind = 'floral', size = 512) {
  const c = cv(size, size), x = c.getContext('2d'), S = size;
  x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.fillStyle = '#fff'; x.strokeStyle = '#fff';
  const petals = (cx, cy, R, n, wr) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; x.save(); x.translate(cx, cy); x.rotate(a);
    x.beginPath(); x.ellipse(0, -R * .55, R * wr, R * .5, 0, 0, Math.PI * 2); x.fill(); x.restore(); } };
  if (kind === 'floral') {
    // tiled jaal: rosettes on a lattice with vines between them
    for (const [cx, cy] of [[0, 0], [S, 0], [0, S], [S, S], [S / 2, S / 2]]) {
      x.globalAlpha = .9; petals(cx, cy, S * .17, 8, .18); x.globalAlpha = 1; x.beginPath(); x.arc(cx, cy, S * .05, 0, 7); x.fill();
    }
    for (const [cx, cy] of [[S / 2, 0], [0, S / 2], [S, S / 2], [S / 2, S]]) { x.globalAlpha = .75; petals(cx, cy, S * .09, 6, .22); }
    x.globalAlpha = .7; x.lineWidth = S * .018; x.lineCap = 'round';
    for (let q = 0; q < 4; q++) { x.save(); x.translate(S / 2, S / 2); x.rotate(q * Math.PI / 2);
      x.beginPath(); x.moveTo(S * .08, 0); x.bezierCurveTo(S * .2, -S * .14, S * .32, S * .1, S * .46, -S * .02); x.stroke();
      x.beginPath(); x.ellipse(S * .26, -S * .07, S * .05, S * .02, -.6, 0, 7); x.fill(); x.restore(); }
  } else if (kind === 'stone') {
    const n = noiseField(S, S, 40, 11), n2 = noiseField(S, S, 7, 5), img = x.createImageData(S, S);
    for (let i = 0; i < S * S; i++) { const v = (n[i] * .7 + n2[i] * .3) * 120; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    x.putImageData(img, 0, 0);
    x.fillStyle = '#000'; for (let y = 0; y < S; y += S / 4) x.fillRect(0, y, S, 3);                 // ashlar joints
    for (let row = 0; row < 4; row++) for (let k = 0; k < 2; k++) x.fillRect(((row % 2) * .5 + k * .5) * S, row * S / 4, 3, S / 4);
  } else if (kind === 'lotus') {
    x.globalAlpha = .55; petals(S / 2, S / 2, S * .46, 16, .16); x.globalAlpha = .85; petals(S / 2, S / 2, S * .32, 12, .2);
    x.globalAlpha = 1; petals(S / 2, S / 2, S * .18, 8, .24); x.beginPath(); x.arc(S / 2, S / 2, S * .07, 0, 7); x.fill();
  }
  const hgt = boxBlur(heightFromCanvas(c), S, S, kind === 'stone' ? 1 : 3);
  return tex(normalFromHeight(hgt, S, S, kind === 'stone' ? 2.2 : 7), false);
}

// ---------------- sandstone ----------------
export function sandstoneMap() {
  const S = 512, c = cv(S, S), x = c.getContext('2d'), n = noiseField(S, S, 48, 21), n2 = noiseField(S, S, 5, 4), img = x.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { const t = .82 + n[i] * .12 + n2[i] * .08; const p = i * 4;
    img.data[p] = 232 * t; img.data[p + 1] = 206 * t; img.data[p + 2] = 168 * t; img.data[p + 3] = 255; }
  x.putImageData(img, 0, 0);
  x.fillStyle = 'rgba(120,80,40,.22)'; for (let y = 0; y < S; y += S / 4) x.fillRect(0, y, S, 2);
  for (let row = 0; row < 4; row++) for (let k = 0; k < 2; k++) x.fillRect(((row % 2) * .5 + k * .5) * S, row * S / 4, 2, S / 4);
  return tex(c);
}

// ---------------- marble floor with inlay ----------------
export function marbleMaps() {
  const S = 1024, c = cv(S, S), x = c.getContext('2d'), n = noiseField(S, S, 90, 31), n2 = noiseField(S, S, 14, 8), img = x.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { const v = Math.abs(Math.sin((n[i] * 6 + n2[i] * 1.4 + (i % S) / S * 2) * 3.1));
    const vein = Math.pow(1 - v, 18) * .55; const t = .93 + n2[i] * .07 - vein * .5; const p = i * 4;
    img.data[p] = 246 * t; img.data[p + 1] = 238 * t - vein * 10; img.data[p + 2] = 224 * t - vein * 20; img.data[p + 3] = 255; }
  x.putImageData(img, 0, 0);
  // inlay: each tile S×S = one 2.4 m slab; gold-brown border and a central star medallion
  x.strokeStyle = 'rgba(120,78,40,.85)'; x.lineWidth = 10; x.strokeRect(5, 5, S - 10, S - 10);
  x.strokeStyle = 'rgba(176,130,70,.9)'; x.lineWidth = 4; x.strokeRect(40, 40, S - 80, S - 80);
  x.save(); x.translate(S / 2, S / 2); x.fillStyle = 'rgba(150,100,55,.55)';
  for (let i = 0; i < 8; i++) { x.rotate(Math.PI / 4); x.beginPath(); x.moveTo(0, 0); x.lineTo(38, 120); x.lineTo(0, 210); x.lineTo(-38, 120); x.closePath(); x.fill(); }
  x.fillStyle = 'rgba(92,26,43,.75)'; x.beginPath(); x.arc(0, 0, 46, 0, 7); x.fill(); x.restore();
  return { map: tex(c, true, [1, 1]) };
}

// ---------------- light & atmosphere ----------------
export function rayTexture() {
  const c = cv(64, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,214,150,0)'); g.addColorStop(.15, 'rgba(255,214,150,.55)'); g.addColorStop(1, 'rgba(255,200,130,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 256);
  const h = x.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)');
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function glowTexture(inner = 'rgba(255,226,170,1)', outer = 'rgba(255,180,90,0)') {
  const c = cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(.35, inner.replace(/[\d.]+\)$/, '.35)')); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function shadowBlob() {
  const c = cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 8, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
