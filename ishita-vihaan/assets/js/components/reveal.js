// The grand one-tap reveal: envelope + wax seal → seal breaks → silk panels part → full-screen couple.
import { html, $, reducedMotion } from '../core/dom.js';

export function revealMarkup(cfg, guest) {
  const c = cfg.couple, r = cfg.reveal, [i1, i2] = [c.bride.first[0], c.groom.first[0]];
  return html`
  <div id="reveal" role="dialog" aria-modal="true" aria-label="Invitation">
    <canvas id="dust" aria-hidden="true"></canvas>
    <div class="silk silk-l" aria-hidden="true"></div><div class="silk silk-r" aria-hidden="true"></div>
    <div class="rv-stage">
      <p class="rv-for">${r.envelopeNote || 'An invitation for'}</p>
      <p class="rv-guest">${guest || r.defaultGuest || ''}</p>
      <button class="envelope" id="unveil" aria-label="${r.cta || 'Open the invitation'}">
        <span class="env-back"></span>
        <span class="env-card"><span class="env-names">${c.bride.first} <i>&amp;</i> ${c.groom.first}</span></span>
        <span class="env-front"></span>
        <span class="env-flap"></span>
        <span class="seal"><span class="seal-half seal-a"></span><span class="seal-half seal-b"></span>
          <span class="seal-mono">${i1}<small>&amp;</small>${i2}</span></span>
      </button>
      <p class="rv-cta"><span>${r.cta || 'Tap to Unveil the Celebration'}</span></p>
      <p class="rv-date">${r.dateLine || ''}</p>
    </div>
  </div>`;
}

function dust(canvas) {
  const x = canvas.getContext('2d'); let W, H, P = [], raf, dpr = Math.min(2, devicePixelRatio || 1);
  const size = () => { W = canvas.width = innerWidth * dpr; H = canvas.height = innerHeight * dpr; };
  size(); addEventListener('resize', size);
  for (let i = 0; i < 60; i++) P.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + .4, s: Math.random() * .00025 + .00008, a: Math.random() * Math.PI * 2 });
  const tick = (t) => {
    x.clearRect(0, 0, W, H);
    P.forEach((p) => {
      p.y -= p.s; p.x += Math.sin(t / 3000 + p.a) * .00012; if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); }
      const tw = .35 + .65 * Math.abs(Math.sin(t / 1400 + p.a));
      x.beginPath(); x.arc(p.x * W, p.y * H, p.r * dpr, 0, 7); x.fillStyle = `rgba(201,164,92,${.55 * tw})`; x.fill();
    });
    raf = requestAnimationFrame(tick);
  };
  if (!reducedMotion()) raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); };
}

export function mountReveal(onOpen) {
  const el = $('#reveal'); if (!el) return onOpen();
  document.documentElement.classList.add('locked');
  const stop = dust($('#dust'));
  const btn = $('#unveil');
  let opened = false;
  const open = () => {
    if (opened) return; opened = true;
    const fast = reducedMotion();
    el.classList.add('opening');                      // seal breaks, flap opens
    setTimeout(() => el.classList.add('parting'), fast ? 0 : 900);   // envelope away, silk parts
    setTimeout(() => { document.documentElement.classList.remove('locked'); document.body.classList.add('revealed'); onOpen(); }, fast ? 50 : 1250);
    setTimeout(() => { stop(); el.remove(); }, fast ? 300 : 2900);
  };
  btn.addEventListener('click', open);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
}
