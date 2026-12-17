import { createSky } from './sky.js';
import { startMusic, stopMusic, isPlaying, chime } from './music.js';
import { saveRsvp, listStars, saveFile, blessingStore } from './platform.js';

const C = window.WEDDING;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), C);
const isMobile = () => innerWidth < 760;
const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2600); };

/* ------------------------------------------------------------ text fill */
function fill() {
  $$('[data-k]').forEach((el) => { const v = get(el.dataset.k); if (v != null) el.textContent = v; });
  $$('.n-b').forEach((e) => (e.textContent = C.couple.bride));
  $$('.n-g').forEach((e) => (e.textContent = C.couple.groom));
  $$('.h-l1,.h-g1').forEach((e) => (e.textContent = C.couple.monogram[0])); $$('.h-l2,.h-g2').forEach((e) => (e.textContent = C.couple.monogram[1]));
  $$('.bm-l1').forEach((e) => (e.textContent = C.couple.monogram[0])); $$('.bm-l2').forEach((e) => (e.textContent = C.couple.monogram[1]));
  const guest = new URLSearchParams(location.search).get('guest');
  if (guest) { const g = $('.in-guest'); g.textContent = 'Dear ' + guest.slice(0, 60) + ','; g.hidden = false; }
  const img = $('#heroImg'); img.src = C.hero.photo;
  const setFocus = () => (img.style.objectPosition = isMobile() ? C.hero.focusM : C.hero.focus);
  setFocus(); addEventListener('resize', setFocus);
}

/* ------------------------------------------------------------ dates */
const pad = (n) => String(n).padStart(2, '0');
const fmtTime = (hm) => { const [h, m] = hm.split(':').map(Number); return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };
const istToUtc = (date, hm) => { const d = new Date(`${date}T${hm}:00+05:30`); return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
function gcalUrl(ev) {
  const end = ev.end === '23:59' ? '23:59' : ev.end;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: `${ev.name} · ${C.couple.bride} & ${C.couple.groom}`,
    dates: `${istToUtc(ev.date, ev.start)}/${istToUtc(ev.date, end)}`, details: `${ev.note}\nDress code: ${ev.dress}`,
    location: `${ev.venue}, ${C.venue.name}, ${C.venue.address}` });
  return 'https://calendar.google.com/calendar/render?' + q;
}
function icsAll() {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pixora Designs//Written in the Stars//EN', 'CALSCALE:GREGORIAN'];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  C.events.forEach((ev) => lines.push('BEGIN:VEVENT', `UID:${ev.id}-${ev.date}@written-in-the-stars`, `DTSTAMP:${stamp}`,
    `DTSTART:${istToUtc(ev.date, ev.start)}`, `DTEND:${istToUtc(ev.date, ev.end)}`,
    `SUMMARY:${ev.name} · ${C.couple.bride} & ${C.couple.groom}`, `LOCATION:${(ev.venue + ', ' + C.venue.name + ', ' + C.venue.address).replace(/,/g, '\\,')}`,
    `DESCRIPTION:${(ev.note + ' Dress code: ' + ev.dress).replace(/,/g, '\\,')}`, 'END:VEVENT'));
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/* ------------------------------------------------------------ the opening */
let SKY;
function lock(on) { document.body.classList.toggle('is-locked', on); }

async function opening() {
  const tap = $('#tapBtn');
  gsap.from('.in-pre > *:not([hidden])', { autoAlpha: 0, y: 16, duration: 1.4, stagger: .18, ease: 'power3.out', delay: .3 });
  tap.addEventListener('click', run, { once: true });

  async function run() {
    if (C.music.enabled) startMusic(C.music.src).then(syncMusic).catch(() => {});
    syncMusic(true);
    // the names must be drawn in the real script font
    try { await Promise.race([document.fonts.load('80px Parisienne'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* fallback font */ }
    if (RM) { gsap.to('#intro', { autoAlpha: 0, duration: .6, onComplete: () => { $('#intro').hidden = true; $('.palace').hidden = true; revealHero(true); } }); return; }

    const m = SKY.mobile, W = SKY.W, H = SKY.H;
    const box = m
      ? { x: W * .04, y: H * .07, w: W * .92, h: H * .42, fs: W * .36, lh: .95, step: 4.2, thick: .05 }
      : { x: W * .05, y: H * .04, w: W * .9, h: H * .3, fs: Math.min(W * .16, 250), lh: 1, step: 6, thick: .025 };
    const lines = m ? [C.couple.bride, '& ' + C.couple.groom] : [`${C.couple.bride} & ${C.couple.groom}`];
    const cons = SKY.formNames(lines, '400 {fs}px Parisienne, cursive', box);

    const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
    window.__open = tl;
    tl.to('.in-pre', { autoAlpha: 0, duration: .8, ease: 'power2.in' }, 0)
      .to(SKY.sky, { bright: 1, duration: 3 }, 0)
      // 1 · the house: a luxury monogram reveal
      .set('.house', { visibility: 'visible' }, .6)
      .to('.h-ring', { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' }, .7)
      .to('.h-ring2', { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' }, .95)
      .to('.h-ticks path', { opacity: 1, duration: .8 }, 1.8)
      .fromTo('.h-l', { opacity: 0, scale: 1.25, filter: 'blur(8px)', transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.4, stagger: .18, ease: 'power3.out' }, 1.3)
      .fromTo('.h-star', { opacity: 0, scale: 0, rotate: -90 }, { opacity: 1, scale: 1, rotate: 0, duration: 1.2, ease: 'back.out(2)' }, 2.1)
      .fromTo('.h-word', { opacity: 0, letterSpacing: '1.3em' }, { opacity: 1, letterSpacing: '.62em', duration: 1.8, ease: 'power3.out' }, 2.3)
      .fromTo('.h-est', { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 1 }, 3)
      .fromTo('#shine', { attr: { gradientTransform: 'translate(-300 0)' } }, { attr: { gradientTransform: 'translate(300 0)' }, duration: 1.5, ease: 'power2.inOut' }, 3.4)
      // 2 · the house dissolves, a shooting star crosses
      .to('.house', { opacity: 0, scale: 1.08, filter: 'blur(6px)', duration: 1, ease: 'power2.in' }, 4.9)
      // the palace lights up as the shooting star passes
      .to('.palace img', { filter: 'brightness(1) saturate(1)', duration: 2.6, ease: 'power2.inOut' }, 5.0)
      .add(() => SKY.shoot({ fromLeft: true, x0: -W * .05, y0: H * .08, ang: .32, len: W * 1.2, dur: 1.2, tail: .3, w: m ? 2 : 3 }), 4.9)
      // 3 · stars fly in and write the names
      .fromTo(cons, { p: 0 }, { p: 1.4, duration: 3.8, ease: 'power1.inOut' }, 5.5)
      .fromTo(cons, { link: 0 }, { link: 1, duration: 2.4, ease: 'none' }, 7.7)
      .to(cons, { glow: 1, duration: .6, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 9.9)
      // 4 · "Our stars aligned"
      .set('.in-aligned', { visibility: 'visible' }, 9.6)
      .fromTo('.in-aligned > *', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1.1, stagger: .25 }, 9.6)
      // 5 · the couple appears beneath the stars
      .to('.in-aligned', { opacity: 0, duration: .8, ease: 'power2.in' }, 12.2)
      .to(cons, { dy: -H * .26, scale: .62, duration: 2.2, ease: 'power2.inOut' }, 12.3)
      .to(cons, { alpha: 0, duration: 1.1, ease: 'power1.in' }, 12.3)
      .to('.palace', { autoAlpha: 0, duration: 1.4, ease: 'power1.in' }, 12.5)
      .add(() => revealHero(false), 12.9)
      .add(() => { $('#intro').hidden = true; $('.palace').hidden = true; cons.active = false; }, 14.6);
  }
}

function revealHero(instant) {
  const hero = $('#hero');
  gsap.set(hero, { visibility: 'visible' });
  paintScratch();
  $('#bar').classList.add('on');
  if (instant) { gsap.set(hero, { opacity: 1 }); lock(false); return; }
  gsap.timeline()
    .to(hero, { opacity: 1, duration: 1.8, ease: 'power2.out' }, 0)
    .fromTo('.hero-photo img', { scale: 1.14, filter: 'saturate(.6) brightness(.5) blur(6px)' }, { scale: 1, filter: 'saturate(.92) brightness(1) blur(0px)', duration: 3.2, ease: 'power3.out' }, 0)
    .from('.hero-copy > *', { opacity: 0, y: 22, duration: 1.2, stagger: .14, ease: 'power3.out' }, .8)
    .from('.scroll-cue', { opacity: 0, duration: 1 }, 2)
    .add(() => lock(false), 1.6);
}

/* ------------------------------------------------------------ music */
function syncMusic(force) {
  const on = force === true ? true : isPlaying();
  const b = $('#musicBtn'); b.setAttribute('aria-pressed', String(on)); $('.mlabel', b).textContent = on ? 'Playing' : 'Music';
}
function setupMusic() {
  $('#musicBtn').addEventListener('click', async () => {
    if (isPlaying()) { stopMusic(); syncMusic(); }
    else { try { await startMusic(C.music.src); } catch (e) { toast('Music could not start on this device.'); } syncMusic(); }
  });
  document.addEventListener('music:paused', () => syncMusic());
}

/* ------------------------------------------------------------ story path */
function setupStory() {
  $('#chapters').innerHTML = C.story.map((s, i) => `<li class="ch">
      <span class="ch-star" aria-hidden="true"></span>
      <figure class="ch-photo" style="margin:0"><img src="${esc(s.photo)}" alt="${esc(s.title)}, ${esc(s.year)}" loading="lazy"></figure>
      <div class="ch-copy rv"><p class="ch-year">${esc(s.year)}</p><h3 class="ch-title">${esc(s.title)}</h3><p class="ch-text">${esc(s.text)}</p></div>
    </li>`).join('');
  const svg = $('.path-line'), d = $('#pathD'), lit = $('#pathLit');
  let len = 0;
  const build = () => {
    const box = $('.path').getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const pts = $$('.ch-star').map((s) => { const r = s.getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]; });
    if (!pts.length) return;
    let p = `M${pts[0][0]} ${pts[0][1] - 80}L${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], sw = (i % 2 ? 1 : -1) * box.width * .16;
      p += ` C${x0 + sw} ${y0 + (y1 - y0) * .35} ${x1 + sw} ${y1 - (y1 - y0) * .35} ${x1} ${y1}`;
    }
    d.setAttribute('d', p); lit.setAttribute('d', p);
    len = lit.getTotalLength(); lit.style.strokeDasharray = `${len} ${len}`; progress();
  };
  const progress = () => {
    if (!len) return;
    const r = $('.path').getBoundingClientRect(), k = Math.max(0, Math.min(1, (innerHeight * .6 - r.top) / r.height));
    lit.style.strokeDashoffset = String(len * (1 - k));
  };
  addEventListener('scroll', progress, { passive: true });
  addEventListener('resize', () => setTimeout(build, 100));
  addEventListener('load', build); setTimeout(build, 400);
  $$('#chapters img').forEach((im) => im.addEventListener('load', build, { once: true }));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('lit'); } }), { rootMargin: '0px 0px -35% 0px' });
  $$('.ch').forEach((c) => io.observe(c));
}

/* ------------------------------------------------------------ events */
function setupEvents() {
  $('#eventList').innerHTML = C.events.map((ev, i) => `<article class="ev" id="ev-${ev.id}" aria-labelledby="evn-${ev.id}">
      <div class="ev-art">
        <div class="ev-ph"><img src="${esc(ev.photo)}" alt="" loading="lazy"></div>
      </div>
      <div class="ev-copy rv">
        <p class="ev-n">Celebration ${['I', 'II', 'III', 'IV', 'V', 'VI'][i]}</p>
        <h3 class="ev-name" id="evn-${ev.id}">${esc(ev.name)}</h3>
        <p class="ev-when">${esc(ev.day)}</p>
        <p class="ev-time">${fmtTime(ev.start)}${ev.end === '23:59' ? ' onwards' : ' — ' + fmtTime(ev.end)}</p>
        <p class="ev-venue">${esc(ev.venue)}</p>
        <p class="ev-note">${esc(ev.note)}</p>
        ${ev.schedule ? `<ul class="ev-sched">${ev.schedule.map(([t, w]) => `<li><b>${esc(t)}</b><span>${esc(w)}</span></li>`).join('')}</ul>` : ''}
        <p class="ev-dress"><span class="sw">${ev.swatches.map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</span>${esc(ev.dress)}</p>
        <a class="ev-cal" href="${gcalUrl(ev)}" target="_blank" rel="noopener">Add to calendar</a>
      </div>
    </article>`).join('');
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.classList.add('on'); }), { rootMargin: '0px 0px -25% 0px' });
  $$('.ev').forEach((e) => io.observe(e));
}

/* ------------------------------------------------------------ countdown */
function setupClock() {
  const target = new Date(C.countdown.target).getTime();
  const tick = () => {
    let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
    $('#cdD').textContent = d; $('#cdH').textContent = pad(h); $('#cdM').textContent = pad(m); $('#cdS').textContent = pad(s);
    $('#ckNote').textContent = d > 0 ? `${d} nights left to count the stars.` : 'Tonight, our stars meet.';
  };
  tick(); setInterval(tick, 1000);
}

/* ------------------------------------------------------------ venue, gallery */
function setupVenue() {
  const dir = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(C.venue.mapsQuery);
  $('#dirBtn').href = dir; $('#nightCard').href = dir;
  $('#venueNotes').innerHTML = C.venue.notes.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  $('#copyAddr').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(`${C.venue.name}, ${C.venue.address}`); toast('Address copied'); }
    catch (e) { toast(C.venue.address); }
  });
}
function setupGallery() {
  $('#gal').innerHTML = C.gallery.map((src, i) => `<button type="button" data-i="${i}" aria-label="Open photo ${i + 1}"><img src="${esc(src)}" alt="Pre-wedding portrait ${i + 1}" loading="lazy"></button>`).join('');
  const lb = $('#lb'), img = $('img', lb);
  let last = null;
  const close = () => { lb.hidden = true; document.body.style.overflow = ''; last && last.focus(); };
  $('#gal').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; last = b; img.src = C.gallery[+b.dataset.i]; lb.hidden = false; document.body.style.overflow = 'hidden'; $('.lb-x', lb).focus(); });
  lb.addEventListener('click', (e) => { if (e.target !== img) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lb.hidden) close(); });
}

/* ------------------------------------------------------------ RSVP + guest sky */
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967295; };
function placeStar(name, isNew) {
  const host = $('#guestSky'), n = $$('.gs-star', host).length;
  const x = 6 + hash(name + n) * 88, y = 10 + hash(n + name + 'y') * 70;
  const el = document.createElement('span'); el.className = 'gs-star' + (isNew ? ' new' : '');
  el.style.left = x + '%'; el.style.top = y + '%';
  el.innerHTML = `<i></i>${esc(name)}`;
  host.appendChild(el);
}
async function loadGuestSky() {
  let stars = null;
  try { stars = await listStars(); } catch (e) { stars = null; }
  const count = $('#gsCount');
  if (!stars) { $('#guestSky').hidden = true; return; }
  stars.slice(-40).forEach((s) => placeStar(s.first, false));
  count.textContent = stars.length ? `${stars.length} ${stars.length === 1 ? 'star has' : 'stars have'} joined our sky` : 'Be the first star in our sky';
}
function setupRsvp() {
  const f = $('#rsvpForm');
  $('#guestsSel').innerHTML = Array.from({ length: C.rsvp.maxGuests }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
  $('#evChecks').innerHTML = C.events.map((ev) => `<label><input type="checkbox" name="events" value="${esc(ev.id)}" checked><span>${esc(ev.name)}</span></label>`).join('');
  f.addEventListener('change', () => f.classList.toggle('declining', f.attending.value === 'no'));
  const share = `https://wa.me/?text=${encodeURIComponent(`${C.couple.bride} & ${C.couple.groom} — Written in the Stars ✦ ${C.hero.dates}, ${C.venue.city}\n${location.href.split('?')[0]}`)}`;
  $('#rdShare').href = share;
  $('#contacts').innerHTML = C.contacts.map((c) => `<div><p class="c-r">${esc(c.role)}</p><p class="c-n">${esc(c.name)}</p><a href="tel:${esc(c.phone.replace(/\s/g, ''))}">${esc(c.phone)}</a></div>`).join('');

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#rsMsg'); msg.textContent = '';
    const name = f.name.value.trim(), phone = f.phone.value.trim();
    if (!name) { msg.textContent = 'Please tell us your name.'; f.name.focus(); return; }
    if (!/^[+\d][\d\s-]{6,}$/.test(phone)) { msg.textContent = 'Please add a phone number we can reach on WhatsApp.'; f.phone.focus(); return; }
    const attending = f.attending.value;
    const rec = {
      ref: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), at: new Date().toISOString(),
      name, phone, attending, guests: attending === 'yes' ? +f.guests.value : 0,
      events: attending === 'yes' ? $$('input[name="events"]:checked', f).map((i) => i.value) : [], note: f.note.value.trim()
    };
    const btn = $('#rsSubmit'); btn.disabled = true; btn.textContent = 'Sending…';
    try {
      const res = await saveRsvp(rec);
      if (!res.ok) {
        // nothing is stored: say so honestly and offer WhatsApp instead
        const wa = `https://wa.me/${C.rsvp.whatsapp}?text=${encodeURIComponent(`RSVP for ${C.couple.bride} & ${C.couple.groom}\nName: ${name}\nPhone: ${phone}\nAttending: ${attending === 'yes' ? 'Yes, ' + rec.guests + ' guest(s)' : 'No'}${rec.events.length ? '\nEvents: ' + rec.events.join(', ') : ''}${rec.note ? '\nWish: ' + rec.note : ''}`)}`;
        msg.innerHTML = `Your RSVP is not saved yet — the RSVP service isn't connected on this preview. <a href="${wa}" target="_blank" rel="noopener">Send it on WhatsApp instead →</a>`;
        return;
      }
      f.hidden = true;
      const done = $('#rsDone'); done.hidden = false;
      $('#rdTitle').textContent = attending === 'yes' ? `Thank you, ${name.split(/\s+/)[0]}` : 'Thank you';
      $('#rdText').textContent = attending === 'yes' ? C.rsvp.success : C.rsvp.regret;
      done.focus({ preventScroll: true });
      if (attending === 'yes') {
        $('#guestSky').hidden = false; placeStar(name.split(/\s+/)[0], true);
        const n = $$('.gs-star').length; $('#gsCount').textContent = `${n} ${n === 1 ? 'star has' : 'stars have'} joined our sky`;
        SKY.shoot({ fromLeft: true }); setTimeout(() => SKY.shoot({ fromLeft: false }), 500);
      }
    } catch (err) {
      msg.textContent = 'Sorry — your RSVP could not be sent (' + (err.message || 'network error') + '). Please try again.';
    } finally { btn.disabled = false; btn.textContent = 'Send my RSVP ✦'; }
  });
}

/* ------------------------------------------------------------ misc */
/* ------------------------------------------------------------ scratch to reveal the dates */
let paintScratch = () => {};
function setupScratch() {
  const box = $('#scratch'), cv = $('.sc-foil', box);
  const D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  $('#scList').innerHTML = C.events.map((ev) => {
    const d = new Date(ev.date + 'T12:00:00');
    return `<li><b>${esc(ev.name.replace(/^The /, ''))}</b><em>${d.getDate()}</em><span>${D[d.getDay()]} · ${M[d.getMonth()]}</span></li>`;
  }).join('');
  let ctx, done = false, last = null, moves = 0;
  const paint = () => {
    if (done) return;
    const r = box.getBoundingClientRect(), W = r.width, H = r.height;
    if (!W) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // gold foil, brushed, scattered with tiny stars
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#C9A462'); g.addColorStop(.3, '#F1DDAE'); g.addColorStop(.55, '#CFAE6E'); g.addColorStop(.8, '#EBD3A0'); g.addColorStop(1, '#B8914F');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 240; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * .2})`; ctx.fillRect(Math.random() * W, Math.random() * H, Math.random() * 34, 1); }
    for (let i = 0; i < 26; i++) {
      const x = Math.random() * W, y = Math.random() * H, s = 1 + Math.random() * 2.4;
      ctx.fillStyle = 'rgba(255,250,235,.85)'; ctx.beginPath();
      ctx.moveTo(x, y - s * 2); ctx.lineTo(x + s * .45, y - s * .45); ctx.lineTo(x + s * 2, y); ctx.lineTo(x + s * .45, y + s * .45);
      ctx.lineTo(x, y + s * 2); ctx.lineTo(x - s * .45, y + s * .45); ctx.lineTo(x - s * 2, y); ctx.lineTo(x - s * .45, y - s * .45); ctx.fill();
    }
    ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(28,24,40,.82)';
    ctx.font = '500 9.5px Jost, sans-serif';
    ctx.fillText('S C R A T C H   T O   R E V E A L', W / 2, H / 2 - 12);
    ctx.font = 'italic 400 21px "Cormorant Garamond", serif';
    ctx.fillText('the dates written in our stars', W / 2, H / 2 + 15);
  };
  paintScratch = paint;
  paint();
  const cleared = () => {
    const d = ctx.getImageData(0, 0, cv.width, cv.height).data; let c = 0, n = 0;
    for (let i = 3; i < d.length; i += 4 * 24) { n++; if (d[i] < 40) c++; }
    return c / n;
  };
  // stardust that falls from the guest's fingertip while scratching
  let dustN = 0;
  const dust = (p) => {
    if (RM || ++dustN % 2) return;
    const d = document.createElement('i'); d.className = 'sc-dust';
    d.style.left = p[0] + 'px'; d.style.top = p[1] + 'px'; box.appendChild(d);
    gsap.fromTo(d, { scale: .4 + Math.random() * .8, opacity: 1 }, { x: (Math.random() - .5) * 46, y: 26 + Math.random() * 50, rotate: Math.random() * 180, opacity: 0, scale: 0, duration: .9 + Math.random() * .6, ease: 'power1.in', onComplete: () => d.remove() });
  };
  // after the reveal, a constellation strings the five dates together along the card's edge
  const constellation = () => {
    const r = box.getBoundingClientRect(), W = r.width, H = r.height, n = C.events.length, off = [5, 0, 8, 1, 4];
    const pts = C.events.map((_, i) => [W * (i + .5) / n, H + 4 + off[i % off.length]]);
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'sc-con'); svg.setAttribute('viewBox', `0 0 ${W} ${H + 20}`); svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M' + pts.map((p) => p.join(' ')).join(' L')); path.setAttribute('pathLength', '1');
    svg.appendChild(path);
    const stars = pts.map(([x, y]) => { const c = document.createElementNS(ns, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 2.6); svg.appendChild(c); return c; });
    box.appendChild(svg);
    return { path, stars };
  };
  const reveal = () => {
    if (done) return; done = true;
    box.classList.add('done');
    try { navigator.vibrate && navigator.vibrate([10, 50, 10]); } catch (e) { /* not allowed here */ }
    if (!RM) {
      const k = constellation(), gap = .24;
      gsap.fromTo('.sc-list li', { y: 12, autoAlpha: .15, scale: .9 }, { y: 0, autoAlpha: 1, scale: 1, duration: .8, stagger: gap, ease: 'back.out(2.2)' });
      gsap.fromTo(k.stars, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: .7, stagger: gap, ease: 'back.out(3)', delay: .1 });
      gsap.fromTo(k.path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: gap * C.events.length + .4, ease: 'none', delay: .15 });
      chime([16, 19, 21, 24, 28].slice(0, C.events.length), gap);
      const W = SKY.W, H = SKY.H, m = SKY.mobile;
      [0, 350, 750].forEach((t, i) => setTimeout(() => SKY.shoot({ fromLeft: i % 2 === 0, x0: i % 2 ? W * 1.02 : -W * .02, y0: H * (.06 + i * .08), ang: i % 2 ? 2.8 : .3, len: W * .9, dur: 1, tail: .28, w: m ? 2 : 2.6 }), t));
    }
  };
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const scratch = (p) => {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = 32; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(...(last || p)); ctx.lineTo(...p); ctx.stroke();
    ctx.beginPath(); ctx.arc(p[0], p[1], 16, 0, 7); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    last = p;
    dust(p);
    if (++moves % 6 === 0 && cleared() > .55) reveal();
  };
  cv.addEventListener('pointerdown', (e) => { if (done) return; box.classList.add('touched'); cv.setPointerCapture(e.pointerId); last = null; scratch(pos(e)); });
  cv.addEventListener('pointermove', (e) => { if (done || !cv.hasPointerCapture(e.pointerId)) return; scratch(pos(e)); });
  cv.addEventListener('pointerup', () => { last = null; if (!done && cleared() > .48) reveal(); });
  $('#scratchKey').addEventListener('click', reveal);
  addEventListener('resize', paint);
  document.fonts && document.fonts.ready.then(paint);
  if (RM) $('.sc-hand', box).remove();
}

/* ------------------------------------------------------------ blessing sky: a heart of stars guests light */
function setupBlessings() {
  const N = C.blessings.stars, svg = $('#blSvg'), ns = 'http://www.w3.org/2000/svg';
  // points on a heart curve, scaled into the 100 × 82 box
  const heart = (t) => [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
  const dense = Array.from({ length: 1200 }, (_, i) => heart(Math.PI + (i / 1200) * Math.PI * 2));   // from the bottom tip
  const xs = dense.map((p) => p[0]), ys = dense.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const box = dense.map(([x, y]) => [8 + (x - x0) / (x1 - x0) * 84, 6 + (y - y0) / (y1 - y0) * 70]);
  // even spacing along the outline, so no two stars crowd each other
  const cum = [0]; for (let i = 1; i <= box.length; i++) { const p = box[i - 1], q = box[i % box.length]; cum.push(cum[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const per = cum[cum.length - 1];
  const P = Array.from({ length: N }, (_, k) => { const want = k * per / N; let i = 0; while (cum[i + 1] < want) i++; return box[i]; });
  const el = (tag, attrs) => { const e = document.createElementNS(ns, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const lines = el('g', { class: 'bl-lines' }); svg.appendChild(lines);
  const segs = P.map((p, i) => { const q = P[(i + 1) % N]; const l = el('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], pathLength: 1 }); lines.appendChild(l); return l; });
  const slots = P.map(([x, y], i) => {
    const g = el('g', { class: 'bl-s', tabindex: 0, role: 'button', 'data-i': i, transform: `translate(${x} ${y})` });
    g.append(el('circle', { class: 'hit', r: Math.min(4, per / N / 2) }), el('circle', { class: 'ring', r: 2.2 }), el('circle', { class: 'dim', r: .8 }), el('circle', { class: 'lit', r: 1.4 }));
    g.setAttribute('aria-label', `Star ${i + 1}, unlit. Leave a blessing`);
    svg.appendChild(g); return g;
  });
  const got = new Map();          // slot → {name, text, at}
  let store = null, slot = -1, lastFocus = null;
  const status = $('#blStatus'), count = $('#blCount');

  const render = (fresh) => {
    slots.forEach((g, i) => {
      const b = got.get(i), was = g.classList.contains('on');
      g.classList.toggle('on', !!b);
      g.setAttribute('aria-label', b ? `Star ${i + 1}, lit by ${b.name}. Read the blessing` : `Star ${i + 1}, unlit. Leave a blessing`);
      if (b && !was && fresh && !RM) gsap.fromTo($('.lit', g), { scale: 3, transformOrigin: '50% 50%' }, { scale: 1, duration: 1.2, ease: 'elastic.out(1, .4)' });
    });
    segs.forEach((l, i) => l.classList.toggle('on', got.has(i) && got.has((i + 1) % N)));
    const n = got.size;
    count.textContent = n >= N ? 'Our heart is complete' : `${n} of ${N} stars lit`;
    $('#blSky').classList.toggle('full', n >= N);
    const latest = [...got.values()].sort((p, q) => String(q.at || '').localeCompare(String(p.at || ''))).slice(0, 3);
    const box = $('#blLatest'); box.textContent = '';
    latest.forEach((b) => {
      const d = document.createElement('figure'); d.className = 'bl-q';
      const q = document.createElement('blockquote'); q.textContent = '“' + b.text + '”';
      const c = document.createElement('figcaption'); c.textContent = '✦ ' + b.name;
      d.append(q, c); box.appendChild(d);
    });
  };
  const accept = (rows, fresh) => {
    got.clear();
    rows.forEach((r) => { const s = +r.slot; if (Number.isInteger(s) && s >= 0 && s < N && r.name && r.text) got.set(s, { name: String(r.name).slice(0, 40), text: String(r.text).slice(0, 160), at: r.at }); });
    render(fresh);
  };

  // dialog
  const dlg = $('#blDlg'), form = $('#blForm'), read = $('#blRead');
  const open = (i) => {
    slot = i; lastFocus = document.activeElement;
    const b = got.get(i);
    form.hidden = !!b; read.hidden = !b;
    if (b) { $('#blText').textContent = '“' + b.text + '”'; $('#blFrom').textContent = '✦ ' + b.name; }
    else { $('#blNo').textContent = `${i + 1} of ${N}`; $('#blMsg').textContent = ''; $('#blMsg').className = 'rs-msg'; }
    dlg.hidden = false; document.body.style.overflow = 'hidden';
    if (!RM) gsap.fromTo('.bl-card', { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .5, ease: 'power3.out' });
    (b ? $('#blClose') : form.name).focus();
  };
  const close = () => { dlg.hidden = true; document.body.style.overflow = ''; lastFocus && lastFocus.focus && lastFocus.focus(); };
  svg.addEventListener('click', (e) => { const g = e.target.closest('.bl-s'); if (g) open(+g.dataset.i); });
  svg.addEventListener('keydown', (e) => { const g = e.target.closest('.bl-s'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(+g.dataset.i); } });
  $('#blClose').addEventListener('click', close);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dlg.hidden) close(); });
  form.text.addEventListener('input', () => { $('#blLeft').textContent = `${160 - form.text.value.length} characters left`; });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#blMsg'), btn = $('#blSend');
    const name = form.name.value.trim(), text = form.text.value.trim();
    msg.className = 'rs-msg err';
    if (!name) { msg.textContent = 'Please write your name.'; form.name.focus(); return; }
    if (!text) { msg.textContent = 'Please write a few words of blessing.'; form.text.focus(); return; }
    if (!store) {
      msg.className = 'rs-msg';
      msg.innerHTML = `Blessings can't be saved on this copy of the invitation yet. You can <a href="https://wa.me/${esc(C.rsvp.whatsapp)}?text=${encodeURIComponent('A blessing for ' + C.couple.bride + ' & ' + C.couple.groom + ': ' + text + ' — ' + name)}" target="_blank" rel="noopener">send it on WhatsApp</a> instead.`;
      return;
    }
    btn.disabled = true; msg.className = 'rs-msg'; msg.textContent = 'Lighting your star…';
    try {
      const rec = { slot, name: name.slice(0, 40), text: text.slice(0, 160), at: new Date().toISOString() };
      const r = await store.save(rec);
      if (!r.ok) { msg.className = 'rs-msg err'; msg.textContent = 'Someone has just lit this star. Please choose another one.'; return; }
      got.set(slot, rec); render(true);
      close(); form.reset(); $('#blLeft').textContent = '160 characters left';
      toast('Your star is shining ✦');
      if (!RM) {
        const W = SKY.W, H = SKY.H;
        SKY.shoot({ fromLeft: true, x0: -W * .02, y0: H * .1, ang: .34, len: W * 1.1, dur: 1.1, tail: .3, w: SKY.mobile ? 2 : 2.8 });
      }
      chime([16, 21, 28]);
    } catch (err) {
      msg.className = 'rs-msg err'; msg.textContent = 'Your blessing could not be saved just now. Please try again in a moment.';
    } finally { btn.disabled = false; }
  });

  // data: live list, time-limited first load
  render(false);
  status.textContent = 'Loading the blessings…';
  blessingStore().then((s) => {
    store = s;
    if (!s) { status.textContent = ''; return; }
    let first = true;
    const timer = setTimeout(() => { if (first) status.textContent = 'The blessings can\'t be reached right now. Please check back soon.'; }, 10000);
    s.watch((rows) => { clearTimeout(timer); status.textContent = ''; accept(rows, !first); first = false; },
      () => { clearTimeout(timer); status.textContent = 'The blessings can\'t be reached right now. Please check back soon.'; });
  }).catch(() => { status.textContent = ''; });
}

function setupBar() {
  const bar = $('#bar');
  addEventListener('scroll', () => bar.classList.toggle('solid', scrollY > innerHeight * .6), { passive: true });
  $('#calBtn').addEventListener('click', async () => {
    try { await saveFile('tara-reyansh-wedding.ics', 'text/calendar', icsAll()); toast('Calendar file saved — open it to add all 5 celebrations'); }
    catch (e) { toast(e && e.code === 'declined' ? 'Download cancelled' : 'Could not save the calendar file'); }
  });
}
function setupReveal() {
  if (RM) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.sec-head, .fam, .fam-bless, .ck, .v-copy, .v-photo, .v-night, .gal button, .rs, .contacts, .rv').forEach((el) => { el.classList.add('rv'); io.observe(el); });
}

function init() {
  fill();
  SKY = createSky($('#sky'), $('#cons'));
  setupScratch(); setupMusic(); setupStory(); setupEvents(); setupClock(); setupVenue(); setupGallery(); setupRsvp(); setupBlessings(); setupBar(); setupReveal();
  loadGuestSky();
  history.scrollRestoration = 'manual'; scrollTo(0, 0);
  opening();
}
init();
