// "Our Story in Pictures": a full-screen, story-style walkthrough with progress bars.
import { esc, safeUrl, $, $$, reducedMotion } from '../core/dom.js';

export function openStory(cfg) {
  const st = cfg.story; if (!st?.chapters?.length) return;
  const ch = st.chapters, secs = st.seconds || 5, last = document.activeElement;
  const el = document.createElement('div'); el.className = 'story'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', st.title);
  el.innerHTML = `<div class="st-bars">${ch.map(() => '<span><i></i></span>').join('')}</div>
    <button class="lb-btn st-close" aria-label="Close story"><svg class="ic"><use href="#i-close"/></svg></button>
    <div class="st-slides">${ch.map((c, k) => `<figure class="st-slide" data-k="${k}"><img src="${esc(safeUrl(c.photo))}" alt="${esc(c.title)}" style="object-position:${esc(c.focus || '50% 30%')}">
      <figcaption><span class="st-year">${esc(c.year || '')}</span><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></figcaption></figure>`).join('')}</div>
    <button class="st-tap st-prev" aria-label="Previous chapter"></button><button class="st-tap st-next" aria-label="Next chapter"></button>`;
  document.body.append(el); document.documentElement.classList.add('locked');
  const bars = $$('.st-bars i', el), slides = $$('.st-slide', el);
  let k = 0, t0 = 0, paused = false, elapsed = 0, raf;
  const go = (n) => {
    if (n >= ch.length) return close(); k = Math.max(0, n); elapsed = 0; t0 = performance.now();
    slides.forEach((s, j) => s.classList.toggle('on', j === k)); bars.forEach((b, j) => { b.style.width = j < k ? '100%' : '0'; });
  };
  const loop = (t) => {
    if (!paused) { const p = Math.min(1, (elapsed + t - t0) / (secs * 1000)); bars[k].style.width = p * 100 + '%'; if (p >= 1) go(k + 1); }
    raf = requestAnimationFrame(loop);
  };
  const pause = (on) => { if (on === paused) return; if (on) elapsed += performance.now() - t0; else t0 = performance.now(); paused = on; el.classList.toggle('paused', on); };
  const close = () => { cancelAnimationFrame(raf); el.classList.add('out'); document.documentElement.classList.remove('locked'); removeEventListener('keydown', key); setTimeout(() => el.remove(), 300); last?.focus?.(); };
  const key = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(k + 1); if (e.key === 'ArrowLeft') go(k - 1); if (e.key === ' ') { e.preventDefault(); pause(!paused); } };
  addEventListener('keydown', key);
  $('.st-close', el).onclick = close;
  let downAt = 0, sy = 0;
  ['st-prev', 'st-next'].forEach((c) => {
    const b = $('.' + c, el);
    b.addEventListener('pointerdown', (e) => { downAt = Date.now(); sy = e.clientY; setTimeout(() => { if (downAt) pause(true); }, 220); });
    b.addEventListener('pointerup', (e) => { const held = Date.now() - downAt > 220; downAt = 0; pause(false); if (e.clientY - sy > 80) return close(); if (!held) go(c === 'st-next' ? k + 1 : k - 1); });
    b.addEventListener('pointerleave', () => { downAt = 0; pause(false); });
    b.addEventListener('click', (e) => { if (e.detail === 0) go(c === 'st-next' ? k + 1 : k - 1); }); // keyboard
  });
  go(0); raf = requestAnimationFrame(loop); $('.st-close', el).focus();
  if (reducedMotion()) el.classList.add('still');
}
