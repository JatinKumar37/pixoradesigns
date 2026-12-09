// Cinematic gallery: category filter, balanced masonry, lightbox (swipe, pinch/double-tap zoom,
// keyboard, slideshow), optional videos, lazy loading.
import { html, safeUrl, icon, $, $$, esc } from '../core/dom.js';
import { imgThumb } from '../core/config.js';
import { head } from './sections.js';

const ytId = (s) => (String(s || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1] || (/^[\w-]{11}$/.test(s) ? s : '');

export function galleryMarkup(cfg) {
  const g = cfg.gallery; if (!g.items.length && !g.videos.length) return '';
  const cats = g.categories.filter((c) => g.items.some((i) => i.category === c.id));
  return html`
  <section id="gallery" class="sec gallery">
    ${head('Moments', g.title || 'Gallery', '')}
    <div class="chips fx" role="tablist" aria-label="Gallery categories">
      <button class="chip on" role="tab" aria-selected="true" data-cat="all">All</button>
      ${cats.map((c) => html`<button class="chip" role="tab" aria-selected="false" data-cat="${c.id}">${c.label}</button>`)}
      ${g.videos.length ? html`<button class="chip" role="tab" aria-selected="false" data-cat="video">Videos</button>` : ''}
    </div>
    <div class="g-actions fx">
      <button class="btn btn-ghost btn-sm" data-story>${icon('play')} ${cfg.story?.title || 'Our Story in Pictures'}</button>
      <button class="btn btn-ghost btn-sm" data-slideshow>${icon('slides')} Slideshow</button>
    </div>
    <div class="masonry" aria-live="polite"></div>
  </section>`;
}

export function mountGallery(cfg) {
  const root = $('#gallery'); if (!root) return;
  const g = cfg.gallery;
  const all = [
    ...g.items.map((i) => ({ ...i, kind: 'img' })),
    ...g.videos.map((v) => ({ ...v, kind: 'video', category: 'video', caption: v.title, src: v.src, w: 16, h: 9 })),
  ];
  let filter = 'all', visible = all;
  const grid = $('.masonry', root);
  const tile = (it, i) => {
    const th = it.kind === 'video' ? (it.poster || (ytId(it.youtube) ? `https://i.ytimg.com/vi/${ytId(it.youtube)}/hqdefault.jpg` : '')) : imgThumb(it.src, it.thumb);
    return `<button class="g-item fx" data-i="${i}" aria-label="${esc(it.caption || 'Open photo')}">
      ${th ? `<img loading="lazy" decoding="async" src="${esc(safeUrl(th))}" alt="${esc(it.caption || '')}" width="${+it.w || 4}" height="${+it.h || 5}" style="object-position:${esc(it.focus || '50% 50%')}">` : '<span class="g-ph"></span>'}
      ${it.kind === 'video' ? '<span class="g-play" aria-hidden="true"><svg class="ic"><use href="#i-play"/></svg></span>' : ''}
      ${it.caption ? `<span class="g-cap">${esc(it.caption)}</span>` : ''}</button>`;
  };
  const layout = () => {
    const w = grid.clientWidth, n = w > 1100 ? 4 : w > 700 ? 3 : 2;
    const cols = Array.from({ length: n }, () => ({ h: 0, html: [] }));
    visible.forEach((it, i) => {
      const c = cols.reduce((a, b) => (b.h < a.h ? b : a));
      c.html.push(tile(it, i)); c.h += (+it.h || 5) / (+it.w || 4) + 0.08;
    });
    grid.style.setProperty('--cols', n);
    grid.innerHTML = cols.map((c) => `<div class="m-col">${c.html.join('')}</div>`).join('');
    requestAnimationFrame(() => $$('.g-item', grid).forEach((el, k) => setTimeout(() => el.classList.add('in'), 40 * Math.min(k, 12))));
  };
  layout();
  let rw = grid.clientWidth; new ResizeObserver(() => { if (Math.abs(grid.clientWidth - rw) > 40) { rw = grid.clientWidth; layout(); } }).observe(grid);
  $$('.chip', root).forEach((b) => b.addEventListener('click', () => {
    $$('.chip', root).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
    filter = b.dataset.cat; visible = filter === 'all' ? all : all.filter((i) => i.category === filter); layout();
  }));
  grid.addEventListener('click', (e) => { const b = e.target.closest('.g-item'); if (b) openLightbox(visible, +b.dataset.i, g.slideshowSeconds); });
  $('[data-slideshow]', root).addEventListener('click', () => openLightbox(visible.filter((i) => i.kind === 'img'), 0, g.slideshowSeconds, true));
}

// ---------------- Lightbox ----------------
export function openLightbox(items, start = 0, seconds = 4, autoplay = false) {
  if (!items.length) return;
  const last = document.activeElement;
  const lb = document.createElement('div');
  lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Photo viewer');
  lb.innerHTML = `
    <div class="lb-top"><span class="lb-count" aria-live="polite"></span>
      <button class="lb-btn" data-play aria-label="Play slideshow"><svg class="ic"><use href="#i-play"/></svg></button>
      <button class="lb-btn" data-zoom aria-label="Zoom"><svg class="ic"><use href="#i-zoom"/></svg></button>
      <button class="lb-btn" data-close aria-label="Close"><svg class="ic"><use href="#i-close"/></svg></button></div>
    <div class="lb-stage"><div class="lb-media"></div></div>
    <p class="lb-cap"></p>
    <button class="lb-nav lb-prev" aria-label="Previous"><svg class="ic"><use href="#i-left"/></svg></button>
    <button class="lb-nav lb-next" aria-label="Next"><svg class="ic"><use href="#i-right"/></svg></button>
    <div class="lb-bar"><i></i></div>`;
  document.body.append(lb); document.documentElement.classList.add('locked');
  const media = $('.lb-media', lb), cap = $('.lb-cap', lb), count = $('.lb-count', lb), bar = $('.lb-bar i', lb);
  let i = start, z = 1, px = 0, py = 0, timer = null, playing = false;
  const apply = () => { const el = media.firstElementChild; if (el && el.tagName === 'IMG') el.style.transform = `translate(${px}px,${py}px) scale(${z})`; lb.classList.toggle('zoomed', z > 1); };
  const resetZoom = () => { z = 1; px = py = 0; apply(); };
  const show = (n, dir = 0) => {
    i = (n + items.length) % items.length; const it = items[i]; resetZoom();
    media.classList.remove('in'); media.style.setProperty('--dx', `${dir * 40}px`);
    if (it.kind === 'video') {
      const y = ytId(it.youtube);
      media.innerHTML = y ? `<iframe src="https://www.youtube-nocookie.com/embed/${y}?rel=0" title="${esc(it.caption || 'Video')}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
        : `<video src="${esc(safeUrl(it.src))}" ${it.poster ? `poster="${esc(safeUrl(it.poster))}"` : ''} controls playsinline preload="metadata"></video>`;
    } else media.innerHTML = `<img src="${esc(safeUrl(it.src))}" alt="${esc(it.caption || '')}" draggable="false">`;
    requestAnimationFrame(() => media.classList.add('in'));
    cap.textContent = it.caption || ''; count.textContent = `${i + 1} / ${items.length}`;
    [items[i + 1], items[i - 1]].forEach((p) => { if (p && p.kind === 'img') { const im = new Image(); im.src = p.src; } });
    if (playing) restartBar();
  };
  const restartBar = () => { bar.style.transition = 'none'; bar.style.width = '0'; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = `width ${seconds}s linear`; bar.style.width = '100%'; })); clearTimeout(timer); timer = setTimeout(() => show(i + 1, 1), seconds * 1000); };
  const play = (on) => { playing = on; lb.classList.toggle('playing', on); $('[data-play] use', lb).setAttribute('href', on ? '#i-pause' : '#i-play'); $('[data-play]', lb).setAttribute('aria-label', on ? 'Pause slideshow' : 'Play slideshow'); if (on) restartBar(); else { clearTimeout(timer); bar.style.transition = 'none'; bar.style.width = '0'; } };
  const close = () => { clearTimeout(timer); lb.classList.add('out'); document.documentElement.classList.remove('locked'); setTimeout(() => lb.remove(), 250); removeEventListener('keydown', key); last?.focus?.(); };
  const key = (e) => {
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') show(i + 1, 1); else if (e.key === 'ArrowLeft') show(i - 1, -1);
    else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); play(!playing); }
    else if (e.key === 'Tab') { const f = $$('button', lb); const k = f.indexOf(document.activeElement); if (e.shiftKey && k <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && k === f.length - 1) { e.preventDefault(); f[0].focus(); } }
  };
  addEventListener('keydown', key);
  $('[data-close]', lb).onclick = close; $('.lb-prev', lb).onclick = () => show(i - 1, -1); $('.lb-next', lb).onclick = () => show(i + 1, 1);
  $('[data-play]', lb).onclick = () => play(!playing);
  $('[data-zoom]', lb).onclick = () => { z = z > 1 ? 1 : 2.4; px = py = 0; apply(); };
  // pointer gestures: swipe, drag-to-pan when zoomed, pinch zoom, double-tap zoom
  const stage = $('.lb-stage', lb), pts = new Map(); let sx = 0, sy = 0, spx = 0, spy = 0, pinch0 = 0, z0 = 1, lastTap = 0, moved = false;
  stage.addEventListener('pointerdown', (e) => {
    if (items[i].kind === 'video') return;
    stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); moved = false;
    if (pts.size === 1) { sx = e.clientX; sy = e.clientY; spx = px; spy = py; }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); z0 = z; }
  });
  stage.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; z = Math.min(4, Math.max(1, z0 * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch0)); apply(); moved = true; return; }
    const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
    if (z > 1) { px = spx + dx; py = spy + dy; apply(); } else media.style.transform = `translateX(${dx}px)`;
  });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if (pts.size) return;
    const dx = e.clientX - sx, dy = e.clientY - sy; media.style.transform = '';
    if (z === 1 && moved) { if (dx < -50) show(i + 1, 1); else if (dx > 50) show(i - 1, -1); else if (dy > 90) close(); return; }
    if (!moved) { const now = Date.now(); if (now - lastTap < 300) { z = z > 1 ? 1 : 2.4; px = py = 0; apply(); } lastTap = now; }
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', (e) => { if (items[i].kind === 'video') return; e.preventDefault(); z = Math.min(4, Math.max(1, z * (e.deltaY < 0 ? 1.15 : 0.87))); if (z === 1) px = py = 0; apply(); }, { passive: false });
  show(start); $('[data-close]', lb).focus();
  if (autoplay) play(true);
}
