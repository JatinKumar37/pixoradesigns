/* Sage envelope invitation — opening experience
   Vanilla JS, CSS 3D transforms + Web Animations API. Textures are painted on canvas at load. */

const CONFIG = {
  bride: 'Olivia',
  groom: 'James',
  monogram: ['O', 'J'],
  date: 'Saturday · 20 February 2027',
  place: 'Lake Como, Italy',
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const body = document.body;
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CAN3D = CSS.supports('transform-style', 'preserve-3d') && typeof Element.prototype.animate === 'function';
const FLAT = REDUCED || !CAN3D;
if (FLAT) body.classList.add('flat');

/* ---------- content ---------- */
$$('[data-bride]').forEach(e => (e.textContent = CONFIG.bride));
$$('[data-groom]').forEach(e => (e.textContent = CONFIG.groom));
$$('[data-date]').forEach(e => (e.textContent = CONFIG.date));
$$('[data-place]').forEach(e => (e.textContent = CONFIG.place));

/* ---------- seeded random ---------- */
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const url = c => c.toDataURL(c.__jpg ? 'image/jpeg' : 'image/png', .92);

/* ---------- layout ---------- */
let W = 0, H = 0;
function layout() {
  const vw = innerWidth, vh = innerHeight;
  const desk = vw >= 900 && vw / vh >= 1;
  H = Math.round(Math.min(vh * (desk ? .74 : .70), vw * .86 * 1.42));
  W = Math.round(H / 1.42);
  root.style.setProperty('--W', W + 'px');
  root.style.setProperty('--H', H + 'px');
  root.style.setProperty('--bfw', Math.round(Math.min(vw * .42, vh * .2, 190)) + 'px');
}

/* ---------- textures ---------- */
function noiseTile(alpha = 26) {
  const c = cnv(160, 160), x = c.getContext('2d'), d = x.createImageData(160, 160), r = rng(7);
  for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = alpha; }
  x.putImageData(d, 0, 0); return c;
}

function leafPath(len, wid) { // leaf pointing +x from origin
  const p = new Path2D();
  p.moveTo(0, 0);
  p.bezierCurveTo(len * .25, -wid, len * .7, -wid * .9, len, 0);
  p.bezierCurveTo(len * .7, wid * .9, len * .25, wid, 0, 0);
  return p;
}

/* a botanical sprig: list of {path, transform} drawn later in several passes */
function sprig(r, x, y, ang, size) {
  const parts = [];
  const len = size * (0.8 + r() * .5);
  const bend = (r() - .5) * .9;
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, a = ang + bend * t;
    const px = x + Math.cos(ang) * len * t + Math.cos(a + Math.PI / 2) * bend * len * .25 * t * t;
    const py = y + Math.sin(ang) * len * t + Math.sin(a + Math.PI / 2) * bend * len * .25 * t * t;
    pts.push([px, py, a]);
  }
  parts.push({ stem: pts, w: Math.max(1, size * .018) });
  const n = 4 + Math.floor(r() * 4);
  for (let i = 1; i <= n; i++) {
    const k = Math.min(11, Math.round((i / (n + .6)) * 12));
    const [px, py, a] = pts[k];
    const sz = size * (.30 - i * .022) * (0.85 + r() * .3);
    for (const side of [-1, 1]) {
      if (r() < .12) continue;
      parts.push({ leaf: leafPath(sz, sz * .34), x: px, y: py, rot: a + side * (0.75 + r() * .35), gold: r() < .22 });
    }
  }
  const [tx, ty, ta] = pts[12];
  if (r() < .55) parts.push({ bloom: true, x: tx, y: ty, s: size * (.11 + r() * .05), rot: r() * 6 });
  else parts.push({ leaf: leafPath(size * .2, size * .07), x: tx, y: ty, rot: ta, gold: r() < .3 });
  for (let i = 0; i < 3; i++) if (r() < .5) {
    const [bx, by] = pts[3 + Math.floor(r() * 8)];
    parts.push({ berry: true, x: bx + (r() - .5) * size * .2, y: by + (r() - .5) * size * .2, s: size * .022 });
  }
  return parts;
}

function drawParts(x, parts, mode, goldGrad) {
  for (const p of parts) {
    x.save();
    if (p.stem) {
      x.beginPath(); p.stem.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
      x.lineWidth = p.w; x.lineCap = 'round';
      if (mode === 'gold') { x.restore(); continue; }
      x.stroke();
    } else if (p.leaf) {
      x.translate(p.x, p.y); x.rotate(p.rot);
      if (mode === 'gold') {
        if (p.gold) { x.strokeStyle = goldGrad; x.lineWidth = 1.1 * DPR; x.stroke(p.leaf); x.beginPath(); x.moveTo(0, 0); x.lineTo(x.__len || 0, 0); }
      } else x.fill(p.leaf);
    } else if (p.bloom) {
      x.translate(p.x, p.y); x.rotate(p.rot);
      for (let i = 0; i < 5; i++) {
        x.rotate(Math.PI * 2 / 5);
        const pt = new Path2D(); pt.ellipse(p.s * .55, 0, p.s * .5, p.s * .3, 0, 0, Math.PI * 2);
        if (mode === 'gold') { x.strokeStyle = goldGrad; x.lineWidth = .9 * DPR; x.stroke(pt); } else x.fill(pt);
      }
      if (mode === 'gold') { x.fillStyle = goldGrad; x.beginPath(); x.arc(0, 0, p.s * .2, 0, 7); x.fill(); }
    } else if (p.berry) {
      if (mode === 'gold') { x.fillStyle = goldGrad; }
      x.beginPath(); x.arc(p.x, p.y, p.s, 0, 7); x.fill();
    }
    x.restore();
  }
}

function frontTexture(w, h) {
  const c = cnv(w, h), x = c.getContext('2d'), r = rng(20270220);
  // base: sage → olive with soft top-left light
  let g = x.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#b0b3a4'); g.addColorStop(.45, '#a2a595'); g.addColorStop(1, '#878c7b');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  g = x.createRadialGradient(w * .3, h * .2, 0, w * .3, h * .2, h * .8);
  g.addColorStop(0, 'rgba(255,255,245,.16)'); g.addColorStop(1, 'rgba(255,255,245,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  // paper grain + fibres
  x.globalAlpha = .9; x.fillStyle = x.createPattern(noiseTile(22), 'repeat'); x.fillRect(0, 0, w, h); x.globalAlpha = 1;
  x.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const fx = r() * w, fy = r() * h, l = (6 + r() * 22) * DPR, a = r() * 6.28;
    x.strokeStyle = r() < .5 ? 'rgba(235,236,222,.10)' : 'rgba(70,74,60,.08)'; x.lineWidth = .6 * DPR;
    x.beginPath(); x.moveTo(fx, fy); x.quadraticCurveTo(fx + Math.cos(a + .6) * l * .5, fy + Math.sin(a + .6) * l * .5, fx + Math.cos(a) * l, fy + Math.sin(a) * l); x.stroke();
  }
  // botanical composition: corner clusters + edge sprigs, the centre stays calm for the seal
  const S = w;
  const all = [];
  const cluster = (cx, cy, baseAng, count, size) => { for (let i = 0; i < count; i++) all.push(sprig(r, cx + (r() - .5) * S * .06, cy + (r() - .5) * S * .06, baseAng + (r() - .5) * 1.3, size * (.75 + r() * .45))); };
  cluster(0, 0, Math.PI * .25, 5, S * .36);
  cluster(w, 0, Math.PI * .75, 5, S * .36);
  cluster(0, h, -Math.PI * .25, 5, S * .36);
  cluster(w, h, -Math.PI * .75, 5, S * .36);
  cluster(w * .5, h, -Math.PI * .5, 4, S * .3);
  cluster(w * .5, 0, Math.PI * .5, 3, S * .26);
  cluster(0, h * .5, 0, 3, S * .26);
  cluster(w, h * .5, Math.PI, 3, S * .26);
  for (let i = 0; i < 16; i++) { // scattered small sprigs away from the seal
    let px, py; do { px = r() * w; py = r() * h; } while (Math.hypot(px - w / 2, py - h / 2) < S * .3);
    all.push(sprig(r, px, py, r() * 6.28, S * (.1 + r() * .08)));
  }
  const d = Math.max(1, 1.1 * DPR);
  // emboss: shadow, highlight, raised body
  x.save(); x.translate(d, d * 1.2); x.fillStyle = x.strokeStyle = 'rgba(58,62,48,.30)'; all.forEach(p => drawParts(x, p, 'fill')); x.restore();
  x.save(); x.translate(-d * .8, -d); x.fillStyle = x.strokeStyle = 'rgba(244,244,232,.30)'; all.forEach(p => drawParts(x, p, 'fill')); x.restore();
  x.fillStyle = x.strokeStyle = 'rgba(168,172,154,.92)'; all.forEach(p => drawParts(x, p, 'fill'));
  // fine grain over the emboss so it reads as pressed paper
  x.globalAlpha = .5; x.fillStyle = x.createPattern(noiseTile(18), 'repeat'); x.fillRect(0, 0, w, h); x.globalAlpha = 1;
  // champagne-gold foil accents
  const gg = x.createLinearGradient(0, 0, w, h);
  gg.addColorStop(0, '#c8b783'); gg.addColorStop(.3, '#ece0bb'); gg.addColorStop(.55, '#D7C69A'); gg.addColorStop(.8, '#f1e7c7'); gg.addColorStop(1, '#b8a571');
  x.globalAlpha = .9; all.forEach(p => drawParts(x, p, 'gold', gg)); x.globalAlpha = 1;
  for (let i = 0; i < 70; i++) { // gold flecks
    let px, py; do { px = r() * w; py = r() * h; } while (Math.hypot(px - w / 2, py - h / 2) < S * .26);
    x.fillStyle = gg; x.globalAlpha = .5 + r() * .5; x.beginPath(); x.arc(px, py, (.5 + r() * 1.1) * DPR, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  return c;
}

function linerTexture(w, h) {
  const c = cnv(w, h), x = c.getContext('2d'), r = rng(51);
  let g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f4f0e6'); g.addColorStop(1, '#ebe6d8');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = x.createPattern(noiseTile(14), 'repeat'); x.fillRect(0, 0, w, h);
  // fine gold line-art sprigs on a loose grid
  const gg = x.createLinearGradient(0, 0, w, h);
  gg.addColorStop(0, 'rgba(196,178,128,.75)'); gg.addColorStop(.5, 'rgba(222,206,160,.8)'); gg.addColorStop(1, 'rgba(184,165,113,.75)');
  const step = w / 4.2;
  for (let yy = step * .3; yy < h + step; yy += step * .9) for (let xx = (Math.round(yy / step) % 2) * step * .5; xx < w + step; xx += step) {
    const parts = sprig(r, xx + (r() - .5) * step * .2, yy + (r() - .5) * step * .2, r() * 6.28, step * .42);
    x.save(); x.strokeStyle = gg; x.lineWidth = .8 * DPR;
    for (const p of parts) {
      x.save();
      if (p.stem) { x.beginPath(); p.stem.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); }
      else if (p.leaf) { x.translate(p.x, p.y); x.rotate(p.rot); x.stroke(p.leaf); }
      else if (p.berry || p.bloom) { x.fillStyle = gg; x.beginPath(); x.arc(p.x, p.y, 1.3 * DPR, 0, 7); x.fill(); }
      x.restore();
    }
    x.restore();
  }
  // gentle inner shading
  g = x.createRadialGradient(w / 2, h / 2, h * .2, w / 2, h / 2, h * .8);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(90,86,64,.12)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  return c;
}

function insideTexture(w, h) {
  const c = cnv(w, h), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#b3b6a8'); g.addColorStop(1, '#9a9e8d');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = x.createPattern(noiseTile(20), 'repeat'); x.fillRect(0, 0, w, h);
  return c;
}

function cardTexture(w, h) {
  const c = cnv(w, h), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#faf7ef'); g.addColorStop(1, '#f0ebdf');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = x.createPattern(noiseTile(12), 'repeat'); x.fillRect(0, 0, w, h);
  return c;
}

function waxBlob(x, cx, cy, R, r) {
  const n = 64, ph = [r() * 6, r() * 6, r() * 6];
  x.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2;
    const k = 1 + .028 * Math.sin(a * 5 + ph[0]) + .02 * Math.sin(a * 9 + ph[1]) + .012 * Math.sin(a * 17 + ph[2]);
    const px = cx + Math.cos(a) * R * k, py = cy + Math.sin(a) * R * k;
    i ? x.lineTo(px, py) : x.moveTo(px, py);
  }
  x.closePath();
}

function sealTexture(S) {
  const c = cnv(S, S), x = c.getContext('2d'), r = rng(9), cx = S / 2, cy = S / 2, R = S * .47;
  // wax body
  waxBlob(x, cx, cy, R, r);
  let g = x.createRadialGradient(cx - R * .35, cy - R * .4, R * .05, cx, cy, R * 1.05);
  g.addColorStop(0, '#f3e8c6'); g.addColorStop(.35, '#d9c793'); g.addColorStop(.75, '#b9a46c'); g.addColorStop(1, '#8e7a49');
  x.fillStyle = g; x.fill();
  x.save(); x.clip();
  x.globalAlpha = .55; x.fillStyle = x.createPattern(noiseTile(30), 'repeat'); x.fillRect(0, 0, S, S); x.globalAlpha = 1;
  // pooled rim: darker band near the outer edge
  g = x.createRadialGradient(cx, cy, R * .74, cx, cy, R * 1.02);
  g.addColorStop(0, 'rgba(120,100,55,0)'); g.addColorStop(.55, 'rgba(255,246,215,.25)'); g.addColorStop(1, 'rgba(110,92,50,.45)');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  x.restore();
  // pressed die: recessed disk
  const r1 = R * .74;
  x.save(); x.beginPath(); x.arc(cx, cy, r1, 0, 7); x.clip();
  g = x.createLinearGradient(cx - r1, cy - r1, cx + r1, cy + r1);
  g.addColorStop(0, '#b9a66f'); g.addColorStop(.5, '#cdbb87'); g.addColorStop(1, '#dccb9b');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  x.globalAlpha = .4; x.fillStyle = x.createPattern(noiseTile(26), 'repeat'); x.fillRect(0, 0, S, S); x.globalAlpha = 1;
  // inner shadow of the recess (top-left dark, bottom-right lit)
  x.lineWidth = S * .03;
  x.strokeStyle = 'rgba(92,76,40,.45)'; x.beginPath(); x.arc(cx + S * .008, cy + S * .01, r1, 0, 7); x.stroke();
  x.restore();
  x.lineWidth = S * .008;
  x.strokeStyle = 'rgba(255,248,224,.7)'; x.beginPath(); x.arc(cx, cy, r1 + S * .006, Math.PI * .1, Math.PI * .9); x.stroke();
  x.strokeStyle = 'rgba(100,82,44,.55)'; x.beginPath(); x.arc(cx, cy, r1 + S * .006, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
  // beaded ring
  for (let i = 0; i < 44; i++) {
    const a = i / 44 * Math.PI * 2, br = r1 * .88, px = cx + Math.cos(a) * br, py = cy + Math.sin(a) * br, s = S * .0075;
    x.fillStyle = 'rgba(96,80,42,.45)'; x.beginPath(); x.arc(px + s * .5, py + s * .6, s, 0, 7); x.fill();
    x.fillStyle = 'rgba(250,242,214,.95)'; x.beginPath(); x.arc(px - s * .2, py - s * .25, s * .85, 0, 7); x.fill();
  }
  // two intertwined rings (raised)
  const rr = r1 * .36, th = S * .028, off = rr * .55;
  const A = [cx - off, cy + rr * .08], B = [cx + off, cy - rr * .08];
  const ring = (p, a0 = 0, a1 = Math.PI * 2) => {
    const pass = (dx, dy, style, lw) => { x.strokeStyle = style; x.lineWidth = lw; x.beginPath(); x.arc(p[0] + dx, p[1] + dy, rr, a0, a1); x.stroke(); };
    pass(S * .007, S * .009, 'rgba(84,68,34,.55)', th * 1.05);
    pass(-S * .004, -S * .005, 'rgba(255,250,230,.9)', th * .9);
    const gg = x.createLinearGradient(p[0] - rr, p[1] - rr, p[0] + rr, p[1] + rr);
    gg.addColorStop(0, '#f2e6c2'); gg.addColorStop(.45, '#d4c08a'); gg.addColorStop(1, '#a9935a');
    pass(0, 0, gg, th * .78);
    x.strokeStyle = 'rgba(255,252,238,.55)'; x.lineWidth = th * .18; x.beginPath(); x.arc(p[0] - th * .12, p[1] - th * .14, rr, a0, a1); x.stroke();
  };
  x.lineCap = 'butt';
  ring(A); ring(B);
  ring(A, -Math.PI * .28, Math.PI * .06); // A passes over B at the upper crossing → interlock
  // solitaire on ring B
  const dpx = B[0] + Math.cos(-Math.PI * .5) * rr, dpy = B[1] + Math.sin(-Math.PI * .5) * rr;
  x.save(); x.translate(dpx, dpy - th * .6); x.rotate(Math.PI / 4);
  const ds = th * .9; x.fillStyle = 'rgba(84,68,34,.5)'; x.fillRect(-ds / 2 + 2, -ds / 2 + 2, ds, ds);
  x.fillStyle = '#fbf4dc'; x.fillRect(-ds / 2, -ds / 2, ds, ds);
  x.fillStyle = 'rgba(200,180,120,.8)'; x.fillRect(0, -ds / 2, ds / 2, ds);
  x.restore();
  // specular highlight on the wax
  g = x.createRadialGradient(cx - R * .45, cy - R * .5, 0, cx - R * .45, cy - R * .5, R * .5);
  g.addColorStop(0, 'rgba(255,253,240,.55)'); g.addColorStop(1, 'rgba(255,253,240,0)');
  x.fillStyle = g; waxBlob(x, cx, cy, R, rng(9)); x.fill();
  return c;
}

function monoTexture(S) {
  const c = cnv(S, S), x = c.getContext('2d'), cx = S / 2;
  const gg = x.createLinearGradient(0, 0, S, S);
  gg.addColorStop(0, '#bba875'); gg.addColorStop(.45, '#e6d8b0'); gg.addColorStop(1, '#a8955f');
  x.strokeStyle = gg; x.lineWidth = S * .012;
  x.beginPath(); x.arc(cx, cx, S * .45, 0, 7); x.stroke();
  x.lineWidth = S * .006; x.beginPath(); x.arc(cx, cx, S * .41, 0, 7); x.stroke();
  x.fillStyle = gg; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `400 ${S * .34}px "Cormorant Garamond", serif`;
  x.fillText(CONFIG.monogram[0], cx - S * .14, cx + S * .01);
  x.fillText(CONFIG.monogram[1], cx + S * .14, cx + S * .01);
  x.lineWidth = S * .008; x.beginPath(); x.moveTo(cx, cx - S * .2); x.lineTo(cx, cx + S * .2); x.stroke();
  return c;
}

function wingTexture() {
  // two wings side by side; each drawn from the body (x=0) outward. Pale ivory-sage, fine veins, gold-brown margins.
  const w = 640, h = 512, half = 320, c = cnv(w, h), x = c.getContext('2d');
  const drawWing = () => {
    const fore = new Path2D();
    fore.moveTo(6, h * .40);
    fore.bezierCurveTo(40, h * .16, 150, h * .02, 262, h * .03);
    fore.bezierCurveTo(300, h * .04, 312, h * .10, 300, h * .2);
    fore.bezierCurveTo(286, h * .33, 250, h * .44, 210, h * .5);
    fore.bezierCurveTo(150, h * .55, 60, h * .53, 6, h * .5);
    const hind = new Path2D();
    hind.moveTo(6, h * .5);
    hind.bezierCurveTo(90, h * .5, 200, h * .52, 236, h * .62);
    hind.bezierCurveTo(262, h * .72, 236, h * .86, 190, h * .93);
    hind.bezierCurveTo(140, h * .99, 70, h * .9, 30, h * .72);
    hind.bezierCurveTo(18, h * .64, 8, h * .57, 6, h * .5);
    const body = (path, cx, cy) => {
      x.save(); x.clip(path);
      let g = x.createRadialGradient(0, h * .48, 10, 0, h * .48, 330);
      g.addColorStop(0, 'rgba(206,208,190,.97)'); g.addColorStop(.25, 'rgba(236,236,224,.96)'); g.addColorStop(.7, 'rgba(246,244,234,.93)'); g.addColorStop(1, 'rgba(240,236,220,.92)');
      x.fillStyle = g; x.fillRect(0, 0, half, h);
      // faint sage tint pooling near the veins
      g = x.createLinearGradient(0, 0, half, h);
      g.addColorStop(0, 'rgba(176,184,160,.18)'); g.addColorStop(1, 'rgba(176,184,160,0)');
      x.fillStyle = g; x.fillRect(0, 0, half, h);
      x.restore();
    };
    body(hind); body(fore);
    // veins
    x.lineCap = 'round';
    const vein = (path, from, ends, lw) => {
      x.save(); x.clip(path); x.strokeStyle = 'rgba(132,118,82,.55)'; x.lineWidth = lw;
      for (const [ex, ey, qx, qy] of ends) { x.beginPath(); x.moveTo(...from); x.quadraticCurveTo(qx, qy, ex, ey); x.stroke(); }
      x.restore();
    };
    vein(fore, [8, h * .45], [[270, h * .03, 120, h * .12], [300, h * .12, 150, h * .2], [292, h * .24, 160, h * .28], [260, h * .38, 150, h * .36], [218, h * .48, 120, h * .44], [150, h * .54, 80, h * .5]], 1.4);
    vein(fore, [8, h * .45], [[200, h * .2, 90, h * .3]], 2);
    vein(hind, [8, h * .52], [[238, h * .64, 120, h * .56], [236, h * .8, 120, h * .64], [200, h * .92, 110, h * .72], [140, h * .97, 80, h * .76], [70, h * .88, 40, h * .7]], 1.3);
    // gold-brown margins (heavier toward the forewing tip)
    x.save(); x.clip(fore);
    x.strokeStyle = 'rgba(150,112,58,.9)'; x.lineWidth = 9; x.stroke(fore);
    let g = x.createRadialGradient(300, h * .1, 0, 300, h * .1, 90);
    g.addColorStop(0, 'rgba(140,98,46,.8)'); g.addColorStop(1, 'rgba(140,98,46,0)');
    x.fillStyle = g; x.fillRect(180, 0, 140, h * .4);
    x.restore();
    x.save(); x.clip(hind); x.strokeStyle = 'rgba(160,122,66,.8)'; x.lineWidth = 7; x.stroke(hind); x.restore();
    x.strokeStyle = 'rgba(110,84,44,.75)'; x.lineWidth = 1.4; x.stroke(fore); x.stroke(hind);
    // champagne fleck spots along the edge
    x.fillStyle = 'rgba(250,244,222,.95)';
    for (const [dx, dy, r] of [[284, h * .09, 3.2], [294, h * .17, 2.6], [276, h * .3, 2.4], [226, h * .86, 2.6], [200, h * .9, 2.2]]) { x.beginPath(); x.arc(dx, dy, r, 0, 7); x.fill(); }
  };
  x.save(); x.translate(half, 0); drawWing(); x.restore();
  x.save(); x.translate(half, 0); x.scale(-1, 1); drawWing(); x.restore();
  return c;
}

function bfBodyTexture() {
  const w = 60, h = 400, c = cnv(w, h), x = c.getContext('2d'), cx = w / 2;
  x.strokeStyle = 'rgba(96,78,48,.9)'; x.lineWidth = 1.6; x.lineCap = 'round';
  x.beginPath(); x.moveTo(cx - 2, 70); x.quadraticCurveTo(cx - 10, 30, cx - 24, 6); x.stroke();
  x.beginPath(); x.moveTo(cx + 2, 70); x.quadraticCurveTo(cx + 10, 30, cx + 24, 6); x.stroke();
  x.fillStyle = 'rgba(96,78,48,.95)'; x.beginPath(); x.arc(cx - 24, 6, 3, 0, 7); x.arc(cx + 24, 6, 3, 0, 7); x.fill();
  const g = x.createLinearGradient(cx - 10, 0, cx + 10, 0);
  g.addColorStop(0, '#6f5b38'); g.addColorStop(.45, '#c9b384'); g.addColorStop(1, '#5e4b2c');
  x.fillStyle = g;
  x.beginPath(); x.ellipse(cx, 78, 8, 9, 0, 0, 7); x.fill();       // head
  x.beginPath(); x.ellipse(cx, 130, 10, 42, 0, 0, 7); x.fill();    // thorax
  for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(cx, 184 + i * 20, 8 - i * .55, 12, 0, 0, 7); x.fill(); } // abdomen segments
  x.strokeStyle = 'rgba(250,240,210,.35)'; x.lineWidth = 1;
  for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(cx - 6 + i * .5, 194 + i * 20); x.lineTo(cx + 6 - i * .5, 194 + i * 20); x.stroke(); }
  return c;
}

/* ---------- per-flap gold edge lines ---------- */
const FLAPS = {
  t: [[0, 0], [100, 0], [50, 56]],
  b: [[0, 100], [100, 100], [50, 44]],
  l: [[0, 0], [0, 100], [56, 50]],
  r: [[100, 0], [100, 100], [44, 50]],
};
function insetTri(tri, px) { // pixel-space inset towards the incentre
  const P = tri.map(([a, b]) => [a / 100 * W, b / 100 * H]);
  const L = i => Math.hypot(P[(i + 1) % 3][0] - P[(i + 2) % 3][0], P[(i + 1) % 3][1] - P[(i + 2) % 3][1]);
  const la = L(0), lb = L(1), lc = L(2), s = la + lb + lc;
  const I = [(la * P[0][0] + lb * P[1][0] + lc * P[2][0]) / s, (la * P[0][1] + lb * P[1][1] + lc * P[2][1]) / s];
  const area = Math.abs((P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1])) / 2;
  const inr = 2 * area / s, k = (inr - px) / inr;
  return P.map(([a, b]) => [(I[0] + (a - I[0]) * k) / W * 100, (I[1] + (b - I[1]) * k) / H * 100].map(v => v.toFixed(2)).join(',')).join(' ');
}
function flapLines() {
  for (const f of $$('.flap')) {
    const tri = FLAPS[f.dataset.flap], front = $('.front', f);
    front.querySelector('.lines')?.remove();
    front.insertAdjacentHTML('beforeend', `<div class="lines"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polygon points="${insetTri(tri, 7)}" fill="none" stroke="url(#goldLine)" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
      <polygon points="${insetTri(tri, 10.5)}" fill="none" stroke="url(#goldLine)" stroke-width=".6" opacity=".8" vector-effect="non-scaling-stroke"/>
      <polygon points="${tri.map(p => p.join(',')).join(' ')}" fill="none" stroke="rgba(236,238,224,.55)" stroke-width="1" vector-effect="non-scaling-stroke"/></svg></div>`);
  }
}

/* ---------- swaying leaf shadow ---------- */
function shadowBranch() {
  const r = rng(3), g = $('#shadowBranch'); let s = '';
  for (let b = 0; b < 3; b++) {
    const x0 = 10 + b * 60, y0 = -10 + b * 30, ang = .7 + b * .18;
    const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([x0 + Math.cos(ang) * 520 * t + Math.sin(t * 3) * 20, y0 + Math.sin(ang) * 520 * t]); }
    s += `<path d="M${pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join(' L')}" stroke="#2f3328" stroke-width="3" fill="none"/>`;
    pts.slice(1).forEach(([px, py], i) => {
      for (const side of [-1, 1]) {
        const a = ang * 57.3 + side * (50 + r() * 25), l = 46 + r() * 30 - i * 2;
        s += `<path transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${a.toFixed(1)})" d="M0 0C${l * .3} -${l * .3} ${l * .7} -${l * .28} ${l} 0C${l * .7} ${l * .28} ${l * .3} ${l * .3} 0 0Z"/>`;
      }
    });
  }
  g.innerHTML = s;
}

/* ---------- textures to CSS ---------- */
let painted = '';
function paint() {
  const key = W + 'x' + H; if (key === painted) return; painted = key;
  const tw = Math.round(Math.min(W * DPR, 1100)), th = Math.round(tw * H / W);
  const set = (k, c) => root.style.setProperty(k, `url(${url(c)})`);
  const f = frontTexture(tw, th); f.__jpg = true; set('--front', f);
  const l = linerTexture(tw, th); l.__jpg = true; set('--liner', l);
  const ins = insideTexture(tw, th); ins.__jpg = true; set('--inside', ins);
  const cd = cardTexture(Math.round(tw * .86), Math.round(th * .84)); cd.__jpg = true; set('--card', cd);
  set('--seal', sealTexture(Math.round(Math.min(W * .34 * DPR * 1.25, 520))));
  set('--mono', monoTexture(Math.round(W * .2 * DPR * 1.5)));
  flapLines();
}
root.style.setProperty('--linen', `url(${url(noiseTile(40))})`);
root.style.setProperty('--wing', `url(${url(wingTexture())})`);
root.style.setProperty('--bfbody', `url(${url(bfBodyTexture())})`);

/* ---------- gold dust particles ---------- */
const dust = $('#dust'), dx = dust.getContext('2d');
let P = [], running = false, ambient = 0, trail = false;
function sizeDust() { dust.width = innerWidth * DPR; dust.height = innerHeight * DPR; }
function burst(x, y, n, spd = 1, spread = Math.PI * 2, dir = -Math.PI / 2) {
  for (let i = 0; i < n; i++) {
    const a = dir + (Math.random() - .5) * spread, v = (40 + Math.random() * 160) * spd;
    P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 30 + Math.random() * 40, life: 0, max: .9 + Math.random() * 1.4, s: .8 + Math.random() * 2.4, star: Math.random() < .18 });
  }
  run();
}
let last = 0;
function frame(t) {
  const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
  dx.setTransform(DPR, 0, 0, DPR, 0, 0); dx.clearRect(0, 0, innerWidth, innerHeight);
  if (ambient > 0) for (let i = 0; i < ambient; i++) if (Math.random() < dt * 9) {
    P.push({ x: innerWidth * (.2 + Math.random() * .6), y: innerHeight * (.45 + Math.random() * .4), vx: (Math.random() - .5) * 14, vy: -18 - Math.random() * 30, g: -4, life: 0, max: 2.5 + Math.random() * 2, s: .6 + Math.random() * 1.6, star: Math.random() < .1 });
  }
  if (trail) {
    const b = bf.getBoundingClientRect();
    if (b.width) for (let i = 0; i < 2; i++) P.push({ x: b.left + b.width / 2 + (Math.random() - .5) * 18, y: b.top + b.height * .6, vx: (Math.random() - .5) * 20, vy: 10 + Math.random() * 20, g: 18, life: 0, max: .8 + Math.random() * .9, s: .6 + Math.random() * 1.5, star: Math.random() < .2 });
  }
  dx.globalCompositeOperation = 'lighter';
  P = P.filter(p => (p.life += dt) < p.max);
  for (const p of P) {
    p.vx *= 1 - dt * 1.4; p.vy = p.vy * (1 - dt * 1.4) + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const k = p.life / p.max, a = Math.sin(Math.PI * Math.min(1, k * 1.4)) * (1 - k * .5);
    const rr = p.s * 3;
    const gr = dx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr);
    gr.addColorStop(0, `rgba(255,246,214,${.95 * a})`); gr.addColorStop(.35, `rgba(222,200,140,${.55 * a})`); gr.addColorStop(1, 'rgba(215,198,154,0)');
    dx.fillStyle = gr; dx.beginPath(); dx.arc(p.x, p.y, rr, 0, 7); dx.fill();
    if (p.star) {
      dx.strokeStyle = `rgba(255,248,225,${.8 * a})`; dx.lineWidth = .7;
      const L = p.s * 5 * (0.7 + .3 * Math.sin(p.life * 12));
      dx.beginPath(); dx.moveTo(p.x - L, p.y); dx.lineTo(p.x + L, p.y); dx.moveTo(p.x, p.y - L); dx.lineTo(p.x, p.y + L); dx.stroke();
    }
  }
  if (P.length || ambient || trail) requestAnimationFrame(frame); else { running = false; last = 0; }
}
function run() { if (!running) { running = true; requestAnimationFrame(frame); } }

/* ---------- elements ---------- */
const stage = $('#stage'), scene = $('#scene'), cam = $('#cam'), env = $('#env'), seal = $('#seal'), card = $('#card');
const invite = $('#invite'), bfSpot = $('#bfSpot');
const bf = $('#butterfly'), bloom = $('#bloom'), reveal = $('#reveal'), photo = $('#couplePhoto'), frameSvg = $('#frame'), replayBtn = $('#replay');
const flap = k => $(`.flap-${k}`);
const BASEZ = { l: 2, r: 2.5, b: 4, t: 1 };
// layering: the top flap tucks underneath; the bottom flap is uppermost and carries the seal
for (const k in BASEZ) flap(k).style.transform = `translateZ(${BASEZ[k]}px)`;

let anims = [], timers = [], opened = false;
const A = (el, kf, o) => { const a = el.animate(kf, { fill: 'forwards', easing: 'cubic-bezier(.45,.05,.25,1)', ...o }); anims.push(a); return a; };
const at = (ms, fn) => timers.push(setTimeout(fn, ms));
const center = el => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };

/* ---------- reveal frame (subtle gold) ---------- */
function buildFrame() {
  const w = innerWidth, h = innerHeight, m = Math.max(14, Math.min(w, h) * .035), m2 = m + 5;
  frameSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const corner = (x, y, sx, sy) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><path class="sp" d="M6 30C10 18 18 10 30 6M14 22c-6-2-9-6-9-10 5 0 9 4 9 10zM22 14c-2-6 0-10 4-12 2 4 0 9-4 12zM30 6c4-1 8 0 10 3-4 1-8 0-10-3z"/></g>`;
  frameSvg.innerHTML = `<rect class="ln" x="${m}" y="${m}" width="${w - 2 * m}" height="${h - 2 * m}"/><rect class="ln" x="${m2}" y="${m2}" width="${w - 2 * m2}" height="${h - 2 * m2}" opacity=".55"/>` +
    corner(m2 + 4, m2 + 4, 1, 1) + corner(w - m2 - 4, m2 + 4, -1, 1) + corner(m2 + 4, h - m2 - 4, 1, -1) + corner(w - m2 - 4, h - m2 - 4, -1, -1);
}

/* ---------- the opening ---------- */
function showReveal(fast) {
  reveal.hidden = false;
  buildFrame();
  const d = fast ? .25 : 1;
  A(photo, [{ opacity: 0 }, { opacity: 1 }], { duration: 1600 * d, easing: 'ease-out' });
  A(photo, [{ transform: 'scale(1.12)' }, { transform: 'scale(1.0)' }], { duration: 11000 * d, easing: 'cubic-bezier(.25,.6,.3,1)' });
  A($('.veil', reveal), [{ opacity: 0 }, { opacity: 1 }], { duration: 1600 * d, delay: 300 * d });
  $$('.ln', frameSvg).forEach((r, i) => {
    const L = r.getTotalLength ? r.getTotalLength() : 4000; r.style.strokeDasharray = L; r.style.strokeDashoffset = L;
    A(r, [{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 2400 * d, delay: (700 + i * 250) * d, easing: 'cubic-bezier(.6,0,.2,1)' });
  });
  $$('.sp', frameSvg).forEach(s => A(s, [{ opacity: 0 }, { opacity: .9 }], { duration: 1200 * d, delay: 2200 * d }));
  $$('.r-in', reveal).forEach((e, i) => A(e, [{ opacity: 0, transform: 'translateY(16px)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 1300 * d, delay: (900 + i * 260) * d, easing: 'cubic-bezier(.2,.7,.2,1)' }));
  A(replayBtn, [{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: 3200 * d });
  ambient = 2; run();
}

function openFlat() {
  A(seal, [{ opacity: 1 }, { opacity: 0 }], { duration: 500 });
  A(bloom, [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 1600, easing: 'ease-in-out' });
  at(800, () => { stage.style.visibility = 'hidden'; showReveal(true); });
}

function open() {
  if (opened) return; opened = true;
  body.classList.add('is-open');
  seal.setAttribute('aria-expanded', 'true');
  if (FLAT) return openFlat();

  // 1 · seal reacts: press, tilt, golden shimmer, crack
  A(seal, [
    { transform: 'translateZ(9px) scale(1)' },
    { transform: 'translateZ(5px) scale(.93) rotateX(8deg)', offset: .25 },
    { transform: 'translateZ(16px) scale(1.06) rotateY(-10deg)', offset: .6 },
    { transform: 'translateZ(12px) scale(1.02) rotateY(6deg)' }], { duration: 760 });
  A($('.seal-shine'), [{ opacity: 1, filter: 'brightness(1)' }, { opacity: 1, filter: 'brightness(2.2)', offset: .4 }, { opacity: 0 }], { duration: 1100 });
  at(260, () => { const [x, y] = center(seal); burst(x, y, 46, 1.1); });
  A($('.seal-a'), [{ transform: 'none', opacity: 1 }, { transform: 'translate(-26%, 6%) rotate(-24deg)', opacity: 1, offset: .55 }, { transform: 'translate(-60%, 50%) rotate(-40deg)', opacity: 0 }], { duration: 1100, delay: 640, easing: 'cubic-bezier(.4,0,.6,1)' });
  A($('.seal-b'), [{ transform: 'none', opacity: 1 }, { transform: 'translate(26%, 4%) rotate(22deg)', opacity: 1, offset: .55 }, { transform: 'translate(60%, 46%) rotate(40deg)', opacity: 0 }], { duration: 1100, delay: 640, easing: 'cubic-bezier(.4,0,.6,1)' });

  // camera eases back and tilts so the opening reads in depth
  const fit = Math.min(.66, innerWidth * .96 / (W * 2.1), innerHeight * .92 / (H * 2.15));
  // zoom out with depth, not scale(): Chrome drops parts of rotated layers when scale() and rotateX() are combined here
  const depth = Math.round(1600 * (1 / fit - 1));
  A(cam, [{ transform: 'translateY(0) translateZ(0) rotateX(0)' }, { transform: `translateY(${H * .04}px) translateZ(-${depth}px) rotateX(20deg)` }], { duration: 2800, delay: 600, easing: 'cubic-bezier(.5,0,.2,1)' });
  A($('.env-shadow'), [{ opacity: 1 }, { opacity: .55 }], { duration: 2600, delay: 500 });

  // 2 · front flaps unfold (bottom, then the sides)
  const swing = (k, rot, delay, dur, deg) => {
    const z = BASEZ[k];
    A(flap(k), [{ transform: `translateZ(${z}px) ${rot}(0deg)` }, { transform: `translateZ(${z}px) ${rot}(${deg * .55}deg)`, offset: .45 }, { transform: `translateZ(${z}px) ${rot}(${deg}deg)` }], { duration: dur, delay, easing: 'cubic-bezier(.55,.05,.3,1)' });
    A($('.front .shade', flap(k)), [{ opacity: 0 }, { opacity: .22 }], { duration: dur, delay });
    A($('.back .shade', flap(k)), [{ opacity: .35 }, { opacity: .04 }], { duration: dur, delay });
  };
  swing('b', 'rotateX', 900, 1700, -168);
  swing('l', 'rotateY', 1250, 1700, -166);
  swing('r', 'rotateY', 1400, 1700, 166);
  // 3 · the top flap lifts slowly, 4 · revealing the ivory interior
  swing('t', 'rotateX', 2100, 2100, 172);

  // 5 · a delicate butterfly rises out of the envelope
  at(2900, () => {
    const [x, y] = center(card), vw = innerWidth, vh = innerHeight;
    bf.style.opacity = 1; trail = true; run();
    burst(x, y, 30, .7);
    A(bf, [
      { transform: `translate(${x}px, ${y}px) scale(.15) rotate(0deg)`, opacity: 0 },
      { transform: `translate(${x - vw * .06}px, ${y - vh * .1}px) scale(.42) rotate(-14deg)`, opacity: 1, offset: .18 },
      { transform: `translate(${x + vw * .14}px, ${y - vh * .2}px) scale(.5) rotate(16deg)`, opacity: 1, offset: .42 },
      { transform: `translate(${x - vw * .08}px, ${y - vh * .33}px) scale(.48) rotate(-12deg)`, opacity: 1, offset: .68 },
      { transform: `translate(${x + vw * .1}px, ${y - vh * .62}px) scale(.38) rotate(10deg)`, opacity: 0 }], { duration: 4000, easing: 'cubic-bezier(.4,.1,.5,1)' })
      .finished.then(() => { trail = false; }).catch(() => {});
  });
  // 6 · soft golden light and rising dust
  at(3000, () => { ambient = 3; run(); });
  A($('.pocket'), [{ filter: 'brightness(1)' }, { filter: 'brightness(1.08)' }], { duration: 1600, delay: 3000 });

  // 7 · the invitation card glides out
  A(card, [
    { transform: 'translateZ(.6px) translateY(0) rotateX(0) scale(1)' },
    { transform: `translateZ(${H * .14}px) translateY(-${H * .2}px) rotateX(-8deg) scale(1)`, offset: .55 },
    { transform: `translateZ(${H * .32}px) translateY(-${H * .06}px) rotateX(-16deg) scale(1.04)` }], { duration: 2600, delay: 3900, easing: 'cubic-bezier(.45,0,.2,1)' });

  // bloom → full-screen card: the butterfly lands, the words appear
  A(bloom, [{ opacity: 0 }, { opacity: 1, offset: .45 }, { opacity: 1, offset: .55 }, { opacity: 0 }], { duration: 2000, delay: 6300, easing: 'ease-in-out' });
  at(7200, () => { stage.style.visibility = 'hidden'; showInvite(); });
}

function splitLetters() {
  $$('.cordial > span', invite).forEach(sp => {
    if (sp.dataset.split) return; sp.dataset.split = 1;
    sp.innerHTML = [...sp.textContent].map(ch => `<span class="ch">${ch === "'" ? '&rsquo;' : ch}</span>`).join('');
  });
}

function showInvite() {
  invite.hidden = false; invite.style.opacity = 1;
  splitLetters();
  const vw = innerWidth, vh = innerHeight, [sx, sy] = center(bfSpot);
  // flies in from the upper right, circles once and settles on the card
  bf.classList.remove('rest'); bf.style.opacity = 1; trail = true; run();
  A(bf, [
    { transform: `translate(${vw * 1.15}px, ${vh * .08}px) scale(.55) rotate(-30deg)`, opacity: 1 },
    { transform: `translate(${vw * .68}px, ${vh * .14}px) scale(.8) rotate(-18deg)`, offset: .3 },
    { transform: `translate(${vw * .3}px, ${sy - vh * .02}px) scale(.95) rotate(12deg)`, offset: .58 },
    { transform: `translate(${sx + vw * .06}px, ${sy - vh * .07}px) scale(1.04) rotate(-6deg)`, offset: .82 },
    { transform: `translate(${sx}px, ${sy}px) scale(1) rotate(-4deg)`, opacity: 1 }], { duration: 2600, delay: 300, easing: 'cubic-bezier(.35,.1,.3,1)' })
    .finished.then(() => { trail = false; bf.classList.add('rest'); const [x, y] = center(bfSpot); burst(x, y + 10, 14, .35); }).catch(() => {});
  // letters fade up one by one, softly embossed
  const chs = $$('.ch', invite);
  chs.forEach((c, i) => A(c, [{ opacity: 0, transform: 'translateY(.25em)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 1100, delay: 1500 + i * 85, easing: 'cubic-bezier(.2,.7,.2,1)' }));
  const tEnd = 1500 + chs.length * 85 + 900;
  A($('.inv-names', invite), [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 1400, delay: tEnd, easing: 'ease-out' });
  // the butterfly takes off and the couple appears
  at(tEnd + 3600, () => {
    bf.classList.remove('rest'); trail = true;
    const [x, y] = center(bfSpot);
    A(bf, [
      { transform: `translate(${x}px, ${y}px) scale(1) rotate(-4deg)`, opacity: 1 },
      { transform: `translate(${x - vw * .1}px, ${y - vh * .12}px) scale(.9) rotate(-16deg)`, opacity: 1, offset: .4 },
      { transform: `translate(${x + vw * .2}px, ${y - vh * .5}px) scale(.6) rotate(12deg)`, opacity: 0 }], { duration: 2000, easing: 'cubic-bezier(.5,0,.6,1)' })
      .finished.then(() => { trail = false; }).catch(() => {});
  });
  at(tEnd + 4300, () => {
    showReveal(false);
    A(invite, [{ opacity: 1 }, { opacity: 0 }], { duration: 1500, easing: 'ease-in-out' }).finished.then(() => { invite.hidden = true; }).catch(() => {});
  });
}

function replay() {
  anims.forEach(a => a.cancel()); anims = [];
  timers.forEach(clearTimeout); timers = [];
  P = []; ambient = 0; trail = false;
  reveal.hidden = true; invite.hidden = true; bf.style.opacity = 0; bf.classList.remove('rest');
  stage.style.visibility = '';
  body.classList.remove('is-open');
  seal.removeAttribute('aria-expanded');
  $$('.ln', frameSvg).forEach(r => (r.style.strokeDashoffset = ''));
  opened = false;
  scene.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 900, easing: 'ease-out' });
  seal.focus({ preventScroll: true });
}

/* ---------- interaction ---------- */
seal.addEventListener('click', e => { e.stopPropagation(); open(); });
env.addEventListener('click', open);
replayBtn.addEventListener('click', replay);
// gentle parallax tilt before opening (pointer devices)
if (!FLAT && matchMedia('(hover: hover)').matches) {
  addEventListener('pointermove', e => {
    if (opened) return;
    const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
    scene.style.transform = `rotateY(${nx * 7}deg) rotateX(${-ny * 6}deg)`;
  });
}

/* ---------- boot ---------- */
function boot() {
  layout(); sizeDust(); paint(); shadowBranch();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layout(); sizeDust(); if (!opened) paint(); }, 200); });
  const ready = Promise.all([
    document.fonts ? document.fonts.ready : 0,
    photo.decode ? photo.decode().catch(() => {}) : 0,
  ]);
  Promise.race([ready, new Promise(r => setTimeout(r, 2500))]).then(() => {
    root.style.setProperty('--mono', `url(${url(monoTexture(Math.round(W * .2 * DPR * 1.5)))})`);
    body.classList.remove('is-loading');
    window.__envReady = true;
  });
}
boot();
