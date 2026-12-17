// The living night sky (background canvas) and the constellation layer (overlay canvas)
// that writes the couple's names in stars. One rAF loop drives both.
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function sprite(size, stops) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return c;
}
const SPR = {
  white: sprite(64, [[0, 'rgba(255,255,255,1)'], [.12, 'rgba(255,255,255,.9)'], [.3, 'rgba(210,225,255,.25)'], [1, 'rgba(210,225,255,0)']]),
  gold: sprite(64, [[0, 'rgba(255,250,235,1)'], [.14, 'rgba(255,233,180,.95)'], [.34, 'rgba(232,201,138,.32)'], [1, 'rgba(232,201,138,0)']]),
  blue: sprite(64, [[0, 'rgba(240,246,255,1)'], [.14, 'rgba(190,210,255,.85)'], [.34, 'rgba(150,180,255,.2)'], [1, 'rgba(150,180,255,0)']]),
  rose: sprite(64, [[0, 'rgba(255,245,245,1)'], [.14, 'rgba(255,200,200,.85)'], [.34, 'rgba(233,184,182,.22)'], [1, 'rgba(233,184,182,0)']])
};

export function createSky(bgCanvas, fgCanvas) {
  const bg = bgCanvas.getContext('2d'), fg = fgCanvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, mobile = false, stars = [], milky = null, shooters = [];
  let scrollY = 0, px = 0, py = 0, tpx = 0, tpy = 0, t0 = performance.now();
  const sky = { bright: .55, drift: 0 };          // animated by the opening
  // the constellation that spells the names
  const cons = { pts: [], links: [], p: 0, link: 0, glow: 0, alpha: 1, dy: 0, scale: 1, cx: 0, cy: 0, active: false };

  function makeStars() {
    const n = mobile ? 420 : 820;
    stars = Array.from({ length: n }, () => {
      const z = Math.pow(Math.random(), 1.8);          // most stars far away
      const c = Math.random();
      return {
        x: Math.random(), y: Math.random() * 1.6, z,
        r: .35 + z * (mobile ? 1.6 : 2.1) + (Math.random() < .03 ? 1.4 : 0),
        a: .35 + Math.random() * .65, tw: Math.random() * 6.28, ts: .6 + Math.random() * 2.2,
        spr: c < .7 ? SPR.white : c < .85 ? SPR.blue : c < .95 ? SPR.gold : SPR.rose
      };
    });
  }
  function makeMilky() {
    // a soft diagonal band of dust, rendered once
    const c = document.createElement('canvas'); c.width = Math.round(W * .7); c.height = Math.round(H * .7);
    const g = c.getContext('2d'), w = c.width, h = c.height;
    g.translate(w / 2, h / 2); g.rotate(-.42);
    for (let i = 0; i < 90; i++) {
      const x = rand(-w * .8, w * .8), y = rand(-h * .09, h * .09) * (1 + Math.random()), r = rand(w * .04, w * .14);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      const hue = Math.random() < .5 ? '150,140,220' : Math.random() < .5 ? '235,190,170' : '170,190,240';
      gr.addColorStop(0, `rgba(${hue},${rand(.025, .07)})`); gr.addColorStop(1, `rgba(${hue},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < (mobile ? 900 : 2200); i++) {
      const x = rand(-w * .8, w * .8), y = (Math.random() + Math.random() + Math.random() - 1.5) * h * .12;
      g.fillStyle = `rgba(255,255,255,${rand(.05, .4)})`; g.fillRect(x, y, Math.random() < .9 ? .6 : 1.1, Math.random() < .9 ? .6 : 1.1);
    }
    for (let i = 0; i < 26; i++) {   // dark dust lanes
      const x = rand(-w * .7, w * .7), y = rand(-h * .03, h * .03), r = rand(w * .02, w * .06);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(6,9,28,.35)'); gr.addColorStop(1, 'rgba(6,9,28,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    milky = c;
  }
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight; mobile = W < 760;
    for (const cv of [bgCanvas, fgCanvas]) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    makeStars(); makeMilky();
  }

  function shoot(o = {}) {
    const fromLeft = o.fromLeft ?? Math.random() < .5;
    const x0 = o.x0 ?? (fromLeft ? rand(-.05, .4) : rand(.6, 1.05)) * W, y0 = o.y0 ?? rand(-.05, .35) * H;
    const ang = o.ang ?? (fromLeft ? rand(.35, .6) : Math.PI - rand(.35, .6));
    const len = o.len ?? rand(.35, .6) * Math.max(W, H);
    shooters.push({ x0, y0, dx: Math.cos(ang) * len, dy: Math.sin(ang) * len, t: 0, dur: o.dur ?? rand(.7, 1.1), tail: o.tail ?? .22, w: o.w ?? (mobile ? 1.6 : 2.2) });
  }

  /* ---------- names → star points ---------- */
  function formNames(lines, font, box) {
    // draw text off-screen, sample a grid of lit pixels → constellation points
    const c = document.createElement('canvas'), g = c.getContext('2d');
    const w = Math.round(box.w), h = Math.round(box.h); c.width = w; c.height = h;
    let fs = box.fs;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineJoin = 'round';
    const lh = fs * (box.lh || 1);
    const fit = () => { g.font = font.replace('{fs}', fs); return Math.max(...lines.map((l) => g.measureText(l).width)); };
    while (fit() > w * .96 && fs > 20) fs -= 4;
    const total = lh * lines.length;
    g.lineWidth = fs * (box.thick || 0);
    lines.forEach((l, i) => { g.font = font.replace('{fs}', fs); const yy = h / 2 - total / 2 + lh * (i + .5); g.fillText(l, w / 2, yy); if (box.thick) g.strokeText(l, w / 2, yy); });
    const data = g.getImageData(0, 0, w, h).data, step = box.step, pts = [];
    for (let y = 0; y < h; y += step) for (let x = (y / step) % 2 ? step / 2 : 0; x < w; x += step) {
      const jx = x + rand(-step * .3, step * .3), jy = y + rand(-step * .3, step * .3);
      const ix = Math.min(w - 1, Math.max(0, Math.round(jx))), iy = Math.min(h - 1, Math.max(0, Math.round(jy)));
      if (data[(iy * w + ix) * 4 + 3] > 140) pts.push({ x: jx + box.x, y: jy + box.y });
    }
    // links: each star to its nearest neighbours, drawn left → right like handwriting
    const maxD = step * 1.75, links = [];
    pts.forEach((a, i) => {
      const near = [];
      for (let j = 0; j < pts.length; j++) {
        if (j === i) continue;
        const d = Math.hypot(pts[j].x - a.x, pts[j].y - a.y);
        if (d < maxD) near.push([d, j]);
      }
      near.sort((p, q) => p[0] - q[0]).slice(0, 2).forEach(([, j]) => { if (j > i || !links.some((l) => l[0] === j && l[1] === i)) links.push([i, j]); });
    });
    links.sort((p, q) => Math.min(pts[p[0]].x, pts[p[1]].x) - Math.min(pts[q[0]].x, pts[q[1]].x));
    // where each star flies in from: somewhere in the sky
    pts.forEach((p) => {
      const a = Math.random() * Math.PI * 2, r = Math.max(W, H) * rand(.35, .8);
      p.sx = W / 2 + Math.cos(a) * r; p.sy = H / 2 + Math.sin(a) * r * .7;
      p.d = (p.x - box.x) / w * .55 + Math.random() * .35;          // stagger: left first
      p.r = rand(.9, 1.9) * (mobile ? 1.05 : 1); p.tw = Math.random() * 6.28;
      p.spr = Math.random() < .78 ? SPR.gold : SPR.white;
    });
    cons.pts = pts; cons.links = links; cons.cx = box.x + w / 2; cons.cy = box.y + h / 2;
    cons.p = 0; cons.link = 0; cons.glow = 0; cons.alpha = 1; cons.dy = 0; cons.scale = 1; cons.active = true;
    return cons;
  }

  /* ---------- render ---------- */
  function frame(now) {
    const t = (now - t0) / 1000;
    px += (tpx - px) * .04; py += (tpy - py) * .04;
    bg.setTransform(dpr, 0, 0, dpr, 0, 0); bg.clearRect(0, 0, W, H);
    // milky way
    if (milky) {
      bg.globalAlpha = .55 + sky.bright * .45;
      bg.drawImage(milky, W * .5 - milky.width * .72 + px * 12, H * .42 - milky.height * .72 - scrollY * .04 + py * 8, milky.width * 1.44, milky.height * 1.44);
    }
    // stars
    for (const s of stars) {
      const yy = ((s.y * H - scrollY * (.05 + s.z * .22) - sky.drift * s.z) % (H * 1.6) + H * 1.6) % (H * 1.6) - H * .3;
      if (yy < -10 || yy > H + 10) continue;
      const xx = s.x * W + px * (6 + s.z * 26), yv = yy + py * (4 + s.z * 16);
      const tw = RM ? 1 : .55 + .45 * Math.sin(t * s.ts + s.tw);
      const a = s.a * tw * (.35 + sky.bright * .65);
      if (a < .03) continue;
      const sz = s.r * 4.2;
      bg.globalAlpha = Math.min(1, a);
      bg.drawImage(s.spr, xx - sz / 2, yv - sz / 2, sz, sz);
    }
    bg.globalAlpha = 1;
    // shooting stars
    if (!RM && Math.random() < (mobile ? .0018 : .0026)) shoot();
    shooters = shooters.filter((s) => {
      s.t += 1 / 60 / s.dur;
      if (s.t >= 1.25) return false;
      const head = Math.min(1, s.t), tail = Math.max(0, s.t - s.tail);
      const hx = s.x0 + s.dx * head, hy = s.y0 + s.dy * head, tx = s.x0 + s.dx * tail, ty = s.y0 + s.dy * tail;
      const g = bg.createLinearGradient(tx, ty, hx, hy);
      const fade = s.t > 1 ? 1 - (s.t - 1) / .25 : 1;
      g.addColorStop(0, 'rgba(255,240,210,0)'); g.addColorStop(1, `rgba(255,248,232,${.95 * fade})`);
      bg.strokeStyle = g; bg.lineWidth = s.w; bg.lineCap = 'round';
      bg.beginPath(); bg.moveTo(tx, ty); bg.lineTo(hx, hy); bg.stroke();
      if (s.t < 1) { bg.globalAlpha = fade; bg.drawImage(SPR.gold, hx - 12, hy - 12, 24, 24); bg.globalAlpha = 1; }
      return true;
    });

    // constellation of names
    fg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.clearRect(0, 0, W, H);
    if (cons.active && cons.alpha > .01) {
      fg.save();
      fg.globalAlpha = cons.alpha;
      fg.translate(cons.cx, cons.cy + cons.dy); fg.scale(cons.scale, cons.scale); fg.translate(-cons.cx, -cons.cy);
      const P = cons.pts, pos = new Array(P.length);
      for (let i = 0; i < P.length; i++) {
        const p = P[i], k = ease(Math.max(0, Math.min(1, (cons.p - p.d) / .45)));
        // curved flight: a little arc on the way in
        const mx = (p.sx + p.x) / 2 + (p.sy - p.y) * .18, my = (p.sy + p.y) / 2 - (p.sx - p.x) * .18;
        const x = (1 - k) * (1 - k) * p.sx + 2 * (1 - k) * k * mx + k * k * p.x;
        const y = (1 - k) * (1 - k) * p.sy + 2 * (1 - k) * k * my + k * k * p.y;
        pos[i] = [x, y, k];
      }
      // links
      const nL = Math.floor(cons.links.length * cons.link);
      if (nL > 0) {
        fg.lineWidth = mobile ? .7 : .9; fg.strokeStyle = `rgba(240,214,160,${.42 + cons.glow * .25})`;
        fg.beginPath();
        for (let i = 0; i < nL; i++) {
          const [a, b] = cons.links[i];
          if (pos[a][2] < .98 || pos[b][2] < .98) continue;
          fg.moveTo(pos[a][0], pos[a][1]); fg.lineTo(pos[b][0], pos[b][1]);
        }
        fg.stroke();
      }
      // stars (with motion streaks while flying)
      for (let i = 0; i < P.length; i++) {
        const p = P[i], [x, y, k] = pos[i];
        if (k <= 0 && cons.p < p.d) { continue; }
        const tw = RM ? 1 : .75 + .25 * Math.sin(t * 2.2 + p.tw);
        const sz = p.r * (5 + cons.glow * 3) * tw * (k < 1 ? 1.2 : 1);
        fg.globalAlpha = cons.alpha * Math.min(1, k * 1.6 + .15);
        fg.drawImage(p.spr, x - sz / 2, y - sz / 2, sz, sz);
      }
      fg.restore();
    }
    requestAnimationFrame(frame);
  }

  size();
  addEventListener('resize', () => { const w = innerWidth; if (Math.abs(w - W) > 40 || Math.abs(innerHeight - H) > 160) size(); });
  addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });
  addEventListener('pointermove', (e) => { tpx = e.clientX / innerWidth - .5; tpy = e.clientY / innerHeight - .5; }, { passive: true });
  if (window.DeviceOrientationEvent) addEventListener('deviceorientation', (e) => { if (e.gamma != null) { tpx = Math.max(-.5, Math.min(.5, e.gamma / 60)); tpy = Math.max(-.5, Math.min(.5, (e.beta - 45) / 80)); } });
  requestAnimationFrame(frame);
  return { sky, cons, shoot, formNames, get W() { return W; }, get H() { return H; }, get mobile() { return mobile; } };
}

/* ---------- small constellations for the events (SVG) ---------- */
// points in a 200×200 box; edges by index
export const SHAPES = {
  sun: { p: [[100, 100], [100, 40], [142, 58], [160, 100], [142, 142], [100, 160], [58, 142], [40, 100], [58, 58], [100, 14], [186, 100], [100, 186], [14, 100]],
    e: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 1], [1, 9], [3, 10], [5, 11], [7, 12], [0, 1], [0, 5]] },
  bloom: { p: [[100, 104], [100, 46], [150, 82], [132, 144], [68, 144], [50, 82], [100, 20], [176, 74], [150, 178], [50, 178], [24, 74]],
    e: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 6], [2, 7], [3, 8], [4, 9], [5, 10], [6, 7], [7, 8], [8, 9], [9, 10], [10, 6]] },
  note: { p: [[60, 150], [40, 166], [62, 182], [84, 164], [80, 60], [160, 36], [158, 130], [138, 146], [160, 160], [180, 142], [80, 92], [160, 68]],
    e: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 6], [10, 11], [4, 10], [5, 11]] },
  flame: { p: [[100, 18], [124, 62], [146, 104], [138, 150], [100, 178], [62, 150], [54, 104], [76, 62], [100, 82], [116, 122], [100, 146], [84, 122], [60, 186], [140, 186]],
    e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [8, 9], [9, 10], [10, 11], [11, 8], [0, 8], [12, 4], [4, 13]] },
  crown: { p: [[30, 150], [170, 150], [178, 60], [136, 104], [100, 40], [64, 104], [22, 60], [100, 120], [30, 172], [170, 172]],
    e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [4, 7], [0, 8], [8, 9], [9, 1]] },
  ring: { p: Array.from({ length: 12 }, (_, i) => [100 + Math.cos(i / 12 * 6.283) * 60, 100 + Math.sin(i / 12 * 6.283) * 60]).concat([[100, 22]]),
    e: Array.from({ length: 12 }, (_, i) => [i, (i + 1) % 12]).concat([[9, 12]]) }
};
export function shapeSVG(name, label) {
  const s = SHAPES[name] || SHAPES.ring;
  const lines = s.e.map(([a, b]) => `<line x1="${s.p[a][0]}" y1="${s.p[a][1]}" x2="${s.p[b][0]}" y2="${s.p[b][1]}" pathLength="1"/>`).join('');
  const dots = s.p.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 0 ? 3.6 : 2.6}" style="--d:${(i * .07).toFixed(2)}s"/>`).join('');
  return `<svg class="cons" viewBox="0 0 200 200" role="img" aria-label="${label}"><g class="c-lines">${lines}</g><g class="c-dots">${dots}</g></svg>`;
}
