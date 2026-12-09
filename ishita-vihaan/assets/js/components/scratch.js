// "Scratch to reveal the grand date": a small gold-foil strip under the couple's names in the hero.
// The date underneath is real text (readable by screen readers); the foil is a decorative canvas on top.
// Revealing it sets off a shower of rose petals.
import { html, $, reducedMotion } from '../core/dom.js';
import { at, fDay, fDate } from '../core/config.js';

const mainEvent = (cfg) => cfg.events.find((e) => e.id === cfg.scratch?.event) || cfg.events.find((e) => e.type === 'wedding') || cfg.events[0];

export function scratchMarkup(cfg) {
  const s = cfg.scratch; if (!s || s.enabled === false) return '';
  const e = mainEvent(cfg); if (!e) return '';
  const d = at(e.date, e.start);
  return html`
  <div class="hsc" role="group" aria-label="${s.title || 'Scratch to reveal the grand date'}">
    <div class="hsc-card">
      <div class="hsc-under">
        <p class="hsc-day">${fDay(d)}${s.city ? html` · ${s.city}` : ''}</p>
        <p class="hsc-date">${fDate(d)}</p>
        ${s.note ? html`<p class="hsc-note">${s.note}</p>` : ''}
      </div>
      <canvas class="hsc-foil" aria-hidden="true"></canvas>
    </div>
    <button class="hsc-skip" type="button">Reveal the date</button>
  </div>`;
}

export function mountScratch(cfg) {
  const box = $('.hsc'); if (!box) return;
  const card = $('.hsc-card', box), cv = $('.hsc-foil', box), ctx = cv.getContext('2d', { willReadFrequently: true });
  const key = `wk-scratched:${cfg.meta.id}`;
  try { localStorage.removeItem(key); } catch {} // the foil shows on every visit
  let done = false, W = 0, H = 0, dpr = 1, last = null, moves = 0;
  const s = cfg.scratch;

  function paint() {
    const r = card.getBoundingClientRect(); if (!r.width) return;
    dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createLinearGradient(0, 0, W, H);
    [[0, '#8a6420'], [0.2, '#d8b264'], [0.4, '#f6e3a8'], [0.55, '#c99a45'], [0.75, '#f2d58f'], [1, '#8a6420']].forEach(([o, col]) => g.addColorStop(o, col));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.07;
    for (let y = 0; y < H; y += 2) { ctx.fillStyle = (y / 2) % 2 ? '#fff' : '#000'; ctx.fillRect(0, y, W, 1); }
    ctx.globalAlpha = 0.15; ctx.strokeStyle = '#5a3c0e'; ctx.lineWidth = 0.7;
    const st = 18;
    for (let y = -st; y < H + st; y += st) for (let x = ((y / st) % 2 ? st / 2 : 0) - st; x < W + st; x += st) {
      ctx.beginPath(); ctx.moveTo(x, y - 3.5); ctx.lineTo(x + 3.5, y); ctx.lineTo(x, y + 3.5); ctx.lineTo(x - 3.5, y); ctx.closePath(); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,240,200,.75)'; ctx.lineWidth = 1; ctx.strokeRect(6.5, 6.5, W - 13, H - 13);
    const css = getComputedStyle(document.documentElement);
    const script = css.getPropertyValue('--f-script').trim() || 'cursive', sans = css.getPropertyValue('--f-sans').trim() || 'sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const emboss = (t, font, y) => { ctx.font = font; ctx.fillStyle = 'rgba(255,246,220,.8)'; ctx.fillText(t, W / 2 + 1, y + 1); ctx.fillStyle = 'rgba(92,58,10,.78)'; ctx.fillText(t, W / 2, y); };
    emboss((s.foilText || 'Scratch to reveal').toUpperCase(), `500 11px ${sans}`, H * 0.36);
    emboss(s.foilScript || 'the grand date', `${Math.round(H * 0.3)}px ${script}`, H * 0.64);
    ctx.globalCompositeOperation = 'destination-out';
  }
  const pos = (ev) => { const r = cv.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
  function scratch(p) {
    const r = Math.max(14, H * 0.2);
    ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = r * 2;
    ctx.beginPath(); ctx.moveTo((last || p).x, (last || p).y); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    last = p; if (++moves % 5 === 0) check();
  }
  function check() {
    const step = Math.max(4, Math.round(8 * dpr)), data = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let clear = 0, n = 0;
    for (let y = 0; y < cv.height; y += step) for (let x = 0; x < cv.width; x += step) { n++; if (data[(y * cv.width + x) * 4 + 3] < 40) clear++; }
    if (clear / n > 0.5) reveal(true);
  }
  function reveal(celebrate) {
    if (done) return; done = true;
    box.classList.add('hsc-revealed');
    $('.hsc-skip', box).remove();
    if (celebrate) { navigator.vibrate?.([14, 40, 22]); if (!reducedMotion()) roseShower(); }
    setTimeout(() => cv.remove(), 1100);
  }

  paint(); document.fonts?.ready.then(() => !done && moves === 0 && paint());
  new ResizeObserver(() => { if (!done && moves === 0) paint(); }).observe(card);
  cv.addEventListener('pointerdown', (ev) => { if (done) return; cv.setPointerCapture(ev.pointerId); last = null; box.classList.add('hsc-active'); scratch(pos(ev)); });
  cv.addEventListener('pointermove', (ev) => { if (!done && cv.hasPointerCapture(ev.pointerId)) scratch(pos(ev)); });
  const up = () => { last = null; if (!done && moves) check(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  $('.hsc-skip', box).onclick = () => reveal(true);
}

// Rose petals drifting down over the whole screen for a few seconds.
export function roseShower(count = 70) {
  const wrap = document.createElement('div'); wrap.className = 'rose-shower'; wrap.setAttribute('aria-hidden', 'true');
  const tones = [['#b3122e', '#7d0a1f'], ['#d42a4a', '#8e1028'], ['#e2577a', '#a51d40'], ['#c41e3a', '#6e0918'], ['#f08aa0', '#c2385a']];
  const vw = innerWidth;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i'), [a, b] = tones[i % tones.length], size = 12 + Math.random() * 16;
    const dur = 3.6 + Math.random() * 2.8, delay = Math.random() * 1.6;
    p.style.cssText = `left:${Math.random() * vw}px;width:${size}px;height:${size * 1.15}px;background:radial-gradient(120% 90% at 30% 20%, ${a}, ${b});` +
      `--sway:${(Math.random() * 2 - 1) * 90}px;--spin:${Math.random() * 720 - 360}deg;--tilt:${Math.random() * 60 - 30}deg;animation-duration:${dur}s;animation-delay:${delay}s`;
    wrap.append(p);
  }
  document.body.append(wrap);
  setTimeout(() => wrap.remove(), 7200);
}
