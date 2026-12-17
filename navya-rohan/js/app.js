import { rsvpBackend, saveRsvp, listRsvps, saveBlob, saveFile } from './platform.js';
import { startMusic, stopMusic, isOn, chime, clack, jet } from './music.js';

const C = window.WEDDING;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), C);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- fill text + images from the config ---------------- */
$$('[data-k]').forEach((el) => { const v = get(el.dataset.k); if (v != null) el.textContent = v; });
$$('[data-src-k]').forEach((el) => { el.src = get(el.dataset.srcK); });
$('#heroImg').src = C.hero.photo;
$('#tbFlight').textContent = `${C.flight.code} · ${C.flight.to.code}`;

/* ---------------- the guest's name (?to=Sharma Family) ---------------- */
const params = new URLSearchParams(location.search);
const guest = (params.get('to') || '').replace(/[<>]/g, '').trim().slice(0, 40);
$('#paxName').textContent = guest || C.flight.defaultGuest;
if (guest) $('#rsvpForm [name=name]').placeholder = guest;

/* =====================================================================
   OPENING: the plane skywrites the initials, then the pass prints
   ===================================================================== */
const opening = $('#opening'), plane = $('#plane'), sw = $('.skywrite'), kiosk = $('.kiosk');
const writeRect = $('#writeRect'), smokeBlur = $('#smokeBlur');
const bpass = $('#bpass'), feed = $('.feed');
$('#swText').textContent = `${C.couple.initials[0]} & ${C.couple.initials[1]}`;

function setPerf() {
  const perf = $('.bp-perf', bpass);
  bpass.style.setProperty('--perf', perf.offsetTop + 'px');
}

async function runOpening() {
  setPerf();
  const H = bpass.offsetHeight;
  feed.style.height = H + 24 + 'px';
  if (reduced) {
    writeRect.setAttribute('width', 1000);
    kiosk.classList.add('ready', 'printed');
    return;
  }
  bpass.style.transform = `translateY(${-H - 30}px)`;
  await sleep(500);
  await fly();
  // let the smoke drift and soften
  const t0 = performance.now();
  (function diffuse() {
    const k = Math.min(1, (performance.now() - t0) / 7000);
    smokeBlur.setAttribute('stdDeviation', (2.2 + k * 2.2).toFixed(2));
    if (k < 1 && !opening.classList.contains('gone')) requestAnimationFrame(diffuse);
  })();
  kiosk.classList.add('ready');
  await sleep(550);
  await printPass(H);
  kiosk.classList.add('printed');
}

function fly() {
  // A real airliner flying a 3-D path: it starts far away in the haze, comes towards you,
  // banks gently and passes close by. Screen position and size come from a simple perspective projection.
  return new Promise((resolve) => {
    const D = 7600, t0 = performance.now();
    const f1 = $('.cloud.f1'), f2 = $('.cloud.f2');
    let resolved = false;
    plane.style.opacity = 1;
    function frame(now) {
      const u = Math.min(1, (now - t0) / D);
      const W = innerWidth, Hh = innerHeight, F = Math.max(W, Hh * .75) * .62;
      const Z = 1500 - 1240 * u;                       // distance: 1500 → 260
      const X = -330 + 560 * u;                        // left → right
      const Y = 150 - 150 * Math.pow(u, 1.25);         // descends towards eye level
      const sx = W / 2 + X / Z * F, sy = Hh * .40 - Y / Z * F;
      const scale = 340 / Z;
      const pw = plane.offsetWidth, ph = plane.offsetHeight;
      const bank = -7 + 11 * u, yaw = 18 - 26 * u;
      const haze = Math.max(0, 1 - u * 1.6);
      plane.style.transform = `translate(${sx - pw / 2}px, ${sy - ph / 2}px) scale(${scale.toFixed(4)}) rotateY(${yaw.toFixed(2)}deg) rotate(${bank.toFixed(2)}deg)`;
      plane.style.filter = `blur(${(haze * 1.1).toFixed(2)}px) brightness(${(1.06 - haze * .06).toFixed(3)}) saturate(${(1 - haze * .35).toFixed(3)}) drop-shadow(0 18px 26px rgba(70,60,110,.22))`;
      plane.style.opacity = Math.min(1, u * 6);
      // clouds that drift in front of the plane, so it really flies through the sky
      const c1 = (u - .32) / .34, c2 = (u - .6) / .3;
      f1.style.opacity = c1 > 0 && c1 < 1 ? Math.sin(c1 * Math.PI) * .9 : 0;
      f1.style.transform = `translate(${W * (1 - c1 * 1.6)}px, ${Hh * .30}px)`;
      f2.style.opacity = c2 > 0 && c2 < 1 ? Math.sin(c2 * Math.PI) * .8 : 0;
      f2.style.transform = `translate(${W * (1.05 - c2 * 1.8)}px, ${Hh * .52}px)`;
      // the initials appear as smoke behind it
      writeRect.setAttribute('width', Math.max(0, Math.min(1000, (u - .12) / .62 * 1000)));
      if (!resolved && u > .78) { resolved = true; resolve(); }
      if (u < 1) requestAnimationFrame(frame);
      else { plane.style.opacity = 0; }
    }
    requestAnimationFrame(frame);
  });
}

function printPass(H) {
  // the pass feeds out of the slot in small, mechanical steps
  return new Promise((resolve) => {
    const steps = 14, total = H + 30; let i = 0;
    bpass.style.transition = 'transform .11s linear';
    const iv = setInterval(() => {
      i++;
      const k = i / steps;
      bpass.style.transform = `translateY(${(-total * (1 - k)).toFixed(1)}px)`;
      if (i >= steps) { clearInterval(iv); setTimeout(() => { bpass.style.transition = ''; bpass.style.transform = ''; resolve(); }, 200); }
    }, 125);
  });
}


/* =====================================================================
   THE GATE: a split-flap departures board flips to the guest's own name
   ===================================================================== */
const gate = $('#gate'), board = $('#gBoard');
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
let cells = [];
function wrap(text, cols) {
  const out = []; let line = '';
  text.split(/\s+/).filter(Boolean).forEach((w) => {
    w = w.slice(0, cols);
    if (!line) line = w; else if ((line + ' ' + w).length <= cols) line += ' ' + w; else { out.push(line); line = w; }
  });
  if (line) out.push(line);
  return out.slice(0, 3);
}
function buildBoard() {
  const pax = (guest || C.flight.defaultGuest).toUpperCase();
  const top = `${C.flight.code}  ${C.flight.to.code}`;
  const cols = Math.max(13, Math.min(18, Math.max(top.length, ...pax.split(/\s+/).map((w) => w.length))));
  const rows = [
    { t: top, cls: 'hot' },
    { t: C.flight.date, cls: '' },
    { t: 'NOW BOARDING', cls: 'coral', id: 'status' },
    { t: 'PASSENGER', cls: '', lbl: true },
    ...wrap(pax, cols).map((t) => ({ t, cls: 'hot' }))
  ];
  board.style.setProperty('--cols', cols);
  board.innerHTML = ''; cells = [];
  rows.forEach((r, ri) => {
    if (r.lbl) { const l = document.createElement('p'); l.className = 'b-lbl'; l.textContent = r.t; board.appendChild(l); return; }
    const row = document.createElement('div'); row.className = 'b-row';
    if (r.id) row.dataset.id = r.id;
    for (let c = 0; c < cols; c++) {
      const el = document.createElement('span'); el.className = 'fc' + (r.cls ? ' ' + r.cls : '');
      el.innerHTML = '<b></b>';
      row.appendChild(el);
      cells.push({ el, b: el.firstChild, target: r.t[c] || ' ', row: ri, col: c });
    }
    board.appendChild(row);
  });
  $('#gSr').textContent = `Departures. Flight ${C.flight.code} to ${C.flight.to.city}, ${C.flight.date}. Now boarding. Passenger: ${guest || C.flight.defaultGuest}.`;
}
function flipTo(list, { base = 3, perCol = .55, perRow = 2.2, sound = false } = {}) {
  // every cell rattles through a few letters before it lands on its own
  return new Promise((resolve) => {
    list.forEach((c) => { c.left = c.target === ' ' && !c.b.textContent.trim() ? 0 : Math.round(base + c.col * perCol + c.row * perRow + Math.random() * 3); });
    const iv = setInterval(() => {
      let busy = 0, flipped = 0;
      list.forEach((c) => {
        if (c.left <= 0) return;
        c.left--; busy++;
        const ch = c.left === 0 ? c.target : CHARS[(Math.random() * CHARS.length) | 0];
        if (c.b.textContent !== ch) {
          c.b.textContent = ch.trim() ? ch : '';
          { c.el.animate([{ transform: 'rotateX(-80deg)', filter: 'brightness(.55)' }, { transform: 'none', filter: 'none' }], { duration: 85 }); flipped++; }
        }
      });
      if (sound && flipped) clack(Math.min(1, .35 + flipped / 30));
      if (!busy) { clearInterval(iv); resolve(); }
    }, 62);
  });
}
function tickClock() {
  const d = new Date();
  $('#gClock').textContent = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' · Gate ' + C.flight.gate;
}
async function runGate() {
  buildBoard(); tickClock(); setInterval(tickClock, 20000);
  if (reduced) cells.forEach((c) => { c.b.textContent = c.target.trim(); });
  else { await sleep(450); gate.classList.add('lit'); await flipTo(cells); }
  gate.classList.add('ready');
}
$('#checkBtn').addEventListener('click', async () => {
  const btn = $('#checkBtn'); btn.disabled = true;
  chime();                                   // the tap unlocks sound
  if (!reduced) {
    const st = cells.filter((c) => c.row === 2);
    const msg = 'GATE OPEN'; st.forEach((c, i) => { c.target = msg[i] || ' '; });
    await sleep(380);
    await flipTo(st, { base: 2, perCol: .35, perRow: 0, sound: true });
    await sleep(520);
  }
  gate.classList.add('open');
  if (!reduced) jet(8.2, .8);
  await sleep(reduced ? 0 : 450);
  runOpening();
});

const cabin = $('#cabin');
$('#cabFlight').textContent = C.flight.code;
async function typeLine(el, text, cps = 34) {
  el.innerHTML = '<span></span><i class="cur"></i>';
  const sp = el.firstChild;
  for (let i = 1; i <= text.length; i++) { sp.textContent = text.slice(0, i); await sleep(1000 / cps); }
}
$('#boardBtn').addEventListener('click', async () => {
  chime();
  if (C.music.enabled) setTimeout(() => startMusic(C.music.src).then(() => setMusicBtn(true)).catch(() => {}), 2600);
  bpass.classList.add('torn');
  await sleep(reduced ? 0 : 650);
  opening.classList.add('boarding');
  if (!reduced) {
    // take your seat: a window seat, the shade lifts, the captain speaks
    await sleep(700);
    cabin.classList.add('on');
    opening.classList.add('gone');
    const line = $('#cabLine');
    await sleep(900);
    cabin.classList.add('ding'); chime(); setTimeout(() => cabin.classList.remove('ding'), 900); setTimeout(() => cabin.classList.add('ding'), 1400);
    await typeLine(line, `Welcome aboard ${C.couple.airline}, flight ${C.flight.code} to ${C.flight.to.city.split(',')[0]}.`);
    await sleep(700);
    await typeLine(line, 'Please sit back and relax. Next stop: our wedding.');
    await sleep(1100);
    cabin.classList.add('out');
    await sleep(1500);
  } else {
    opening.classList.add('gone');
  }
  document.body.classList.remove('is-locked');
  document.body.classList.add('boarded');
  $('#site').removeAttribute('aria-hidden');
  window.scrollTo(0, 0);
  layoutRoute(); onScroll();
  setTimeout(() => { cabin.classList.remove('on', 'out'); }, 1300);
});

/* ---------------- music button ---------------- */
const musicBtn = $('#musicBtn');
function setMusicBtn(v) { musicBtn.setAttribute('aria-pressed', String(v)); }
musicBtn.addEventListener('click', async () => {
  if (isOn()) { stopMusic(); setMusicBtn(false); }
  else { try { await startMusic(C.music.src); setMusicBtn(true); } catch (e) { setMusicBtn(false); } }
});

/* =====================================================================
   ITINERARY: a flight path through the five celebrations
   ===================================================================== */
const fmt12 = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`; };
const istToday = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
function status(ev) {
  const t = istToday();
  if (t < ev.date) return { cls: '', txt: 'On time' };
  if (t === ev.date) return { cls: 'today', txt: 'Boarding today' };
  return { cls: 'done', txt: 'Landed' };
}
const mapsUrl = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
$('#mapsBtn').href = mapsUrl(C.venue.mapsQuery);

const stops = $('#stops');
stops.innerHTML = C.events.map((ev, i) => {
  const st = status(ev);
  return `<li class="stop rv-o${ev.main ? ' main' : ''}" data-i="${i}">
    <span class="stop-pin" aria-hidden="true"></span>
    <article class="ticket">
      <div class="t-side"><span class="lbl">Gate</span><span class="t-gate">${esc(ev.gate)}</span><span class="lbl">Boards</span><span class="t-time">${fmt12(ev.start)}</span><span class="t-code">${esc(ev.code)}</span></div>
      <div class="t-body">
        <div class="t-top"><span class="t-day">${esc(ev.day)}</span><span class="status ${st.cls}">${st.txt}</span></div>
        <h3 class="t-name">${esc(ev.name)}</h3>
        <p class="t-venue">${esc(ev.venue)}</p>
        <p class="t-note">${esc(ev.note)}</p>
        ${ev.schedule ? `<ul class="t-sched">${ev.schedule.map(([t, w]) => `<li><b>${esc(t)}</b><span>${esc(w)}</span></li>`).join('')}</ul>` : ''}
        <div class="t-meta">
          <div><span class="lbl">Baggage policy · dress code</span><b>${esc(ev.dress)}</b><div class="sw">${ev.swatches.map((c) => `<i style="background:${c}"></i>`).join('')}</div></div>
          <div><span class="lbl">Weather at destination</span><b>${esc(ev.weather)}</b></div>
        </div>
        <div class="t-acts">
          <button type="button" class="btn" data-ics="${i}">Add to calendar</button>
          <a class="btn ghost" href="${mapsUrl(C.venue.mapsQuery)}" target="_blank" rel="noopener">Directions</a>
        </div>
      </div>
    </article>
  </li>`;
}).join('');

function icsFor(evs) {
  const p = (n) => String(n).padStart(2, '0');
  const stamp = (d, t) => { const [y, m, dd] = d.split('-'); const [h, mi] = t.split(':'); return `${y}${m}${dd}T${h}${mi}00`; };
  const now = new Date(); const ds = `${now.getUTCFullYear()}${p(now.getUTCMonth() + 1)}${p(now.getUTCDate())}T${p(now.getUTCHours())}${p(now.getUTCMinutes())}00Z`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pixora Designs//Boarding Pass//EN', 'CALSCALE:GREGORIAN',
    'BEGIN:VTIMEZONE', 'TZID:Asia/Kolkata', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0530', 'TZOFFSETTO:+0530', 'TZNAME:IST', 'END:STANDARD', 'END:VTIMEZONE'];
  evs.forEach((ev) => {
    const end = ev.end === '23:59' ? '23:59' : ev.end;
    lines.push('BEGIN:VEVENT', `UID:${ev.id}-${C.flight.code.replace(/\s/g, '')}@pixoradesigns.com`, `DTSTAMP:${ds}`,
      `DTSTART;TZID=Asia/Kolkata:${stamp(ev.date, ev.start)}`, `DTEND;TZID=Asia/Kolkata:${stamp(ev.date, end)}`,
      `SUMMARY:${ev.name} · ${C.couple.bride} & ${C.couple.groom}`, `LOCATION:${ev.venue}\\, ${C.venue.name}\\, ${C.venue.city}`,
      `DESCRIPTION:Dress code: ${ev.dress}`, 'END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
stops.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ics]'); if (!b) return;
  const ev = C.events[+b.dataset.ics];
  saveFile(`${ev.id}-${C.couple.bride}-${C.couple.groom}.ics`.toLowerCase(), 'text/calendar', icsFor([ev]));
});

/* the dotted route + the little plane that flies it as you scroll */
const route = $('.route'), routePath = $('#routePath'), routeDone = $('#routeDone'), routePlane = $('#routePlane');
let routeLen = 0, pinYs = [];
function layoutRoute() {
  const rr = route.getBoundingClientRect();
  if (!rr.height) return;
  const pins = $$('.stop-pin', route).map((p) => { const b = p.getBoundingClientRect(); return [b.left - rr.left + b.width / 2, b.top - rr.top + b.height / 2]; });
  const startX = pins[0][0], endX = pins[pins.length - 1][0];
  const pts = [[startX, -40], ...pins, [endX, rr.height + 20]];
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], my = (y1 - y0) * .5;
    d += ` C${x0} ${y0 + my} ${x1} ${y1 - my} ${x1} ${y1}`;
  }
  routePath.setAttribute('d', d); routeDone.setAttribute('d', d);
  routeLen = routeDone.getTotalLength();
  routeDone.style.strokeDasharray = `${routeLen} ${routeLen}`;
  pinYs = pins.map((p) => p[1]);
}
function lengthAtY(y) {
  // binary search along the path for the point at height y
  let lo = 0, hi = routeLen;
  for (let k = 0; k < 22; k++) { const mid = (lo + hi) / 2; if (routeDone.getPointAtLength(mid).y < y) lo = mid; else hi = mid; }
  return lo;
}
function updateRoute() {
  if (!routeLen) return;
  const rr = route.getBoundingClientRect();
  const y = Math.max(-40, Math.min(rr.height + 20, innerHeight * .55 - rr.top));
  const L = lengthAtY(y);
  const p = routeDone.getPointAtLength(L), q = routeDone.getPointAtLength(Math.min(routeLen, L + 6));
  const ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI + 90;
  routePlane.style.transform = `translate(${p.x - 17}px, ${p.y - 17}px) rotate(${ang}deg)`;
  routeDone.style.strokeDashoffset = routeLen - L;
  $$('.stop', route).forEach((s, i) => s.classList.toggle('reached', y >= pinYs[i] - 2));
}

/* =====================================================================
   DEPARTURES BOARD: split-flap countdown + live statuses
   ===================================================================== */
const flapsEl = $('#flaps');
const groups = [['Days', 3], ['Hours', 2], ['Minutes', 2], ['Seconds', 2]];
flapsEl.innerHTML = groups.map(([n, k]) => `<div class="fcol"><div class="fgroup">${'<div class="flap"><span>0</span></div>'.repeat(k)}</div><span class="funit">${n}</span></div>`).join('');
$('.flap-units').remove();
const flaps = $$('.flap', flapsEl);
const target = new Date(C.countdown.target).getTime();
function setFlap(f, ch) {
  const span = f.firstElementChild;
  if (span.textContent === ch) return;
  if (reduced) { span.textContent = ch; return; }
  const old = span.textContent;
  const top = document.createElement('div'); top.className = 'fl'; top.innerHTML = `<b>${old}</b>`;
  f.classList.remove('flip'); f.querySelectorAll('.fl').forEach((x) => x.remove());
  f.appendChild(top); span.textContent = ch;
  void f.offsetWidth; f.classList.add('flip');
  setTimeout(() => top.remove(), 420);
}
function tick() {
  let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  const str = String(Math.min(d, 999)).padStart(3, '0') + String(h).padStart(2, '0') + String(m).padStart(2, '0') + String(s).padStart(2, '0');
  [...str].forEach((c, i) => setFlap(flaps[i], c));
}
tick(); setInterval(tick, 1000);

const depRows = $('#depRows');
const rowData = C.events.map((ev, i) => {
  const st = status(ev);
  const dd = new Date(ev.date + 'T00:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).toUpperCase();
  return { cells: [`${dd} ${fmt12(ev.start).replace(' ', '')}`, `NR ${240 + i}`, ev.name, ev.gate, st.txt], st: st.cls };
});
depRows.innerHTML = rowData.map((r) => `<tr>${r.cells.map((c, j) => `<td class="${j === 4 ? 'st ' + r.st : ''}" data-v="${esc(c)}">${esc(c)}</td>`).join('')}</tr>`).join('');
let scrambled = false;
function scrambleBoard() {
  if (scrambled || reduced) return; scrambled = true;
  const pool = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  $$('td', depRows).forEach((td, k) => {
    const v = td.dataset.v.toUpperCase(); let n = 0; const stop = 10 + (k % 5) * 3;
    const iv = setInterval(() => {
      n++;
      td.textContent = [...v].map((c, i) => (c === ' ' || n > stop - (v.length - i) * .2 ? c : pool[(Math.random() * pool.length) | 0])).join('');
      if (n > stop) { clearInterval(iv); td.textContent = td.dataset.v; }
    }, 55);
  });
}

/* =====================================================================
   STORY: windows with shades that lift
   ===================================================================== */
$('#windows').innerHTML = C.story.map((s, i) => `
  <div class="win-row rv">
    <button type="button" class="win" aria-label="Lift the window shade: ${esc(s.title)}">
      <img src="${esc(s.photo)}" alt="${esc(s.title)}" loading="lazy" style="object-position:${esc(s.pos || '50% 40%')}">
      <span class="shade" aria-hidden="true"><em>Tap to open</em></span>
    </button>
    <div class="win-text"><span class="tag">${esc(s.tag)} · ${esc(s.year)}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>
  </div>`).join('');
$$('.win').forEach((w) => w.addEventListener('click', () => w.classList.toggle('open')));

/* ---------------- destination notes, gallery, crew ---------------- */
$('#notes').innerHTML = C.venue.notes.map(([t, p]) => `<div class="note rv"><b>${esc(t)}</b><p>${esc(p)}</p></div>`).join('');
$('#strip').innerHTML = C.gallery.map((g, i) => `<figure class="${g.wide ? 'wide' : ''}"><img src="${esc(g.src)}" alt="Navya and Rohan, photo ${i + 1}" loading="lazy" style="object-position:${esc(g.pos)}"></figure>`).join('');
$('#crewList').innerHTML = C.contacts.map((c) => {
  const num = c.phone.replace(/\D/g, '');
  return `<div class="crew-card"><b>${esc(c.name)}</b><small>${esc(c.role)}</small><div class="acts"><a class="btn" href="tel:+${num}">Call</a><a class="btn ghost" href="https://wa.me/${num}" target="_blank" rel="noopener">WhatsApp</a></div></div>`;
}).join('');

/* =====================================================================
   CHECK-IN (RSVP) → a confirmed pass with a QR code
   ===================================================================== */
const form = $('#rsvpForm'), statusEl = $('#rsvpStatus'), btn = $('#rsvpBtn');
$('#evChips').insertAdjacentHTML('beforeend', C.events.map((ev) => `<label><input type="checkbox" name="events" value="${esc(ev.id)}" checked><span>${esc(ev.name)}</span></label>`).join(''));
let pax = 1;
form.addEventListener('click', (e) => {
  const b = e.target.closest('[data-step]'); if (!b) return;
  pax = Math.max(1, Math.min(C.rsvp.maxGuests, pax + +b.dataset.step)); $('#paxOut').textContent = pax;
});
form.addEventListener('change', () => form.classList.toggle('no', form.attending.value === 'no'));

let backend = null;
rsvpBackend().then((b) => {
  backend = b;
  if (!b) setStatus(`Check-in isn't connected on this copy of the invitation yet. When you press the button you can send your check-in on WhatsApp instead.`, false);
});
function setStatus(html, err) { statusEl.innerHTML = html; statusEl.classList.toggle('err', !!err); }
const newRef = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += a[(Math.random() * a.length) | 0]; return s; };
function waLink(rec) {
  const t = `Check-in for ${C.couple.bride} & ${C.couple.groom}'s wedding\nName: ${rec.name}\nPhone: ${rec.phone}\n` +
    (rec.attending === 'yes' ? `Boarding: Yes, ${rec.pax} passenger(s)\nArriving: ${rec.arrival}\nJoining: ${rec.events.join(', ')}\nMeal: ${rec.meal}\nTravelling by: ${rec.travel}` : 'Boarding: Sadly can\'t make it') +
    (rec.note ? `\nNote: ${rec.note}` : '');
  return `https://wa.me/${C.rsvp.whatsapp}?text=${encodeURIComponent(t)}`;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = form.name.value.trim(), phone = form.phone.value.trim();
  form.name.classList.toggle('bad', !name); form.phone.classList.toggle('bad', phone.replace(/\D/g, '').length < 8);
  if (!name || phone.replace(/\D/g, '').length < 8) { setStatus('Please add your name and a phone number we can reach you on.', true); return; }
  const yes = form.attending.value === 'yes';
  const rec = {
    ref: newRef(), at: new Date().toISOString(), name, phone, attending: yes ? 'yes' : 'no',
    pax: yes ? pax : 0, arrival: yes ? form.arrival.value : '',
    events: yes ? $$('input[name=events]:checked', form).map((i) => C.events.find((ev) => ev.id === i.value).name) : [],
    meal: yes ? form.meal.value : '', travel: yes ? form.travel.value : '', note: form.note.value.trim().slice(0, 400),
    invitedAs: guest || ''
  };
  btn.disabled = true; setStatus('Checking you in…');
  try {
    const r = await saveRsvp(rec);
    if (!r.ok) {
      setStatus(`Check-in isn't connected on this copy of the invitation, so nothing was saved. <a href="${waLink(rec)}" target="_blank" rel="noopener">Send your check-in on WhatsApp</a> instead.`, true);
      btn.disabled = false; return;
    }
    showConfirmed(rec);
  } catch (err) {
    setStatus(`Sorry, your check-in didn't go through (${esc(err.message || 'network error')}). Please try again, or <a href="${waLink(rec)}" target="_blank" rel="noopener">send it on WhatsApp</a>.`, true);
    btn.disabled = false;
  }
});

function qrSvg(text) {
  window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8'];
  const q = window.qrcode(0, 'M'); q.addData(text); q.make();
  return { svg: q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }), url: q.createDataURL(8, 2) };
}
const qrText = (rec) => `${C.couple.airline} ${C.flight.code} · CHECKED IN · ${rec.name} · ${rec.pax} PAX · REF ${rec.ref}`;

function showConfirmed(rec) {
  form.hidden = true;
  const box = $('#confirmed'); box.hidden = false;
  if (rec.attending !== 'yes') {
    box.classList.add('regret');
    box.innerHTML = `<p class="msg">${esc(C.rsvp.regret)}</p><p class="muted">Reference ${esc(rec.ref)}</p>`;
    box.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    return;
  }
  const q = qrSvg(qrText(rec));
  box.innerHTML = `<p class="msg">${esc(C.rsvp.success)}</p>
    <div class="cpass-wrap"><article class="bpass cpass" id="cpass">
      <div class="bp-main">
        <header class="bp-head"><span class="bp-air"><svg viewBox="0 0 40 40" aria-hidden="true"><use href="#topPlane"/></svg>${esc(C.couple.airline)}</span><span class="bp-type">Confirmed</span></header>
        <div class="bp-pax"><span class="lbl">Passenger</span><span class="bp-name">${esc(rec.name)}</span></div>
        <div class="bp-route"><div><b>${esc(C.flight.from.code)}</b><small>${esc(C.flight.from.city)}</small></div><span class="bp-arc" aria-hidden="true"><svg viewBox="0 0 120 40"><path d="M6 34 Q60 -6 114 34" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 4"/></svg><svg class="bp-arc-pl" viewBox="0 0 40 40"><use href="#topPlane"/></svg></span><div class="r"><b>${esc(C.flight.to.code)}</b><small>${esc(C.flight.to.city)}</small></div></div>
        <dl class="bp-grid"><div><dt>Flight</dt><dd>${esc(C.flight.code)}</dd></div><div><dt>Passengers</dt><dd>${rec.pax}</dd></div><div><dt>Arriving</dt><dd>${esc(rec.arrival.split(',')[1] || rec.arrival)}</dd></div></dl>
      </div>
      <div class="bp-perf" aria-hidden="true"></div>
      <div class="bp-stub"><div class="qr" role="img" aria-label="QR code of your check-in">${q.svg}</div><div><div class="ok">CHECKED IN ✓</div><div class="ref">REF ${esc(rec.ref)}</div><div class="ref">${esc(C.flight.date)} · GATE ${esc(C.flight.gate)}</div></div></div>
    </article></div>
    <div class="acts"><button type="button" class="btn" id="savePass">Save my pass</button><button type="button" class="btn ghost" id="saveCal">Add all events to calendar</button></div>`;
  const cp = $('#cpass'); requestAnimationFrame(() => cp.style.setProperty('--perf', $('.bp-perf', cp).offsetTop + 'px'));
  $('#savePass').addEventListener('click', () => drawPass(rec, q.url));
  $('#saveCal').addEventListener('click', () => saveFile(`${C.couple.bride}-${C.couple.groom}-wedding.ics`.toLowerCase(), 'text/calendar', icsFor(C.events)));
  box.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
}

async function drawPass(rec, qrUrl) {
  const W = 720, H = 1080, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  await document.fonts.ready;
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  g.fillStyle = '#F3B58B'; g.fillRect(0, 0, W, H);
  const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#9DB6DD'); grd.addColorStop(.6, '#F2C6C2'); grd.addColorStop(1, '#F6A877'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
  const x = 60, y = 70, w = W - 120, h = H - 140;
  const px = g.getImageData(8, y + 600, 1, 1).data, notchCol = `rgb(${px[0]},${px[1]},${px[2]})`;
  g.save(); rr(x, y, w, h, 28); g.clip();
  g.fillStyle = '#FFFDF8'; g.fillRect(x, y, w, h);
  g.fillStyle = '#15213B'; g.fillRect(x, y, w, 96);
  g.fillStyle = '#D9B877'; g.font = '600 26px "IBM Plex Mono"'; g.fillText(C.couple.airline.toUpperCase(), x + 34, y + 58);
  g.fillStyle = 'rgba(247,241,230,.8)'; g.font = '500 18px "IBM Plex Mono"'; g.textAlign = 'right'; g.fillText('CONFIRMED', x + w - 34, y + 58); g.textAlign = 'left';
  const lab = (t, xx, yy) => { g.fillStyle = '#7A7F8F'; g.font = '500 16px "IBM Plex Mono"'; g.fillText(t.toUpperCase(), xx, yy); };
  lab('Passenger', x + 34, y + 150);
  g.fillStyle = '#15213B'; g.font = 'italic 500 48px "Cormorant Garamond"'; g.fillText(rec.name.slice(0, 26), x + 34, y + 200);
  g.font = '600 64px "IBM Plex Mono"'; g.fillText(C.flight.from.code, x + 34, y + 300);
  g.textAlign = 'right'; g.fillText(C.flight.to.code, x + w - 34, y + 300); g.textAlign = 'left';
  g.fillStyle = '#7A7F8F'; g.font = '400 16px "IBM Plex Mono"'; g.fillText(C.flight.from.city, x + 34, y + 332);
  g.textAlign = 'right'; g.fillText(C.flight.to.city, x + w - 34, y + 332); g.textAlign = 'left';
  const cells = [['Flight', C.flight.code], ['Date', C.flight.date], ['Gate', C.flight.gate], ['Passengers', String(rec.pax)], ['Arriving', rec.arrival.split(',')[1]?.trim() || rec.arrival], ['Meal', rec.meal]];
  cells.forEach(([k, v], i) => { const cx = x + 34 + (i % 3) * 196, cy = y + 400 + Math.floor(i / 3) * 84; lab(k, cx, cy); g.fillStyle = '#15213B'; g.font = '600 24px "IBM Plex Mono"'; g.fillText(v, cx, cy + 34); });
  g.setLineDash([10, 10]); g.strokeStyle = 'rgba(21,33,59,.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 24, y + 600); g.lineTo(x + w - 24, y + 600); g.stroke(); g.setLineDash([]);
  g.restore();
  g.fillStyle = notchCol; [[x, y + 600], [x + w, y + 600]].forEach(([cx, cy]) => { g.beginPath(); g.arc(cx, cy, 20, 0, Math.PI * 2); g.fill(); });
  const img = new Image(); img.src = qrUrl; await img.decode();
  g.imageSmoothingEnabled = false; g.drawImage(img, x + 34, y + 640, 230, 230);
  g.fillStyle = '#2E6F7E'; g.font = '600 32px "IBM Plex Mono"'; g.fillText('CHECKED IN ✓', x + 300, y + 720);
  g.fillStyle = '#7A7F8F'; g.font = '500 20px "IBM Plex Mono"'; g.fillText('REF ' + rec.ref, x + 300, y + 760);
  g.fillText(C.flight.date + ' · ' + C.flight.boarding, x + 300, y + 796);
  g.fillStyle = '#B58B47'; g.font = '400 44px "Great Vibes"'; g.fillText(`${C.couple.bride} & ${C.couple.groom}`, x + 300, y + 860);
  const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
  saveBlob(`boarding-pass-${rec.ref}.png`, blob);
}

/* =====================================================================
   HOSTS: personal pass links + the passenger manifest
   ===================================================================== */
const dlg = $('#hostDlg');
const shareBase = C.shareUrl || (typeof window.claude === 'object' ? 'https://pixoradesigns.com/navya-rohan/' : location.origin + location.pathname);
$('#hostBtn').addEventListener('click', () => { dlg.showModal(); loadManifest(); });
$('#hostMake').addEventListener('click', () => {
  const n = $('#hostName').value.trim().slice(0, 40); if (!n) return;
  const link = `${shareBase}?to=${encodeURIComponent(n)}`;
  $('#hostLink').value = link; $('#hostOut').hidden = false;
  $('#hostWa').href = 'https://wa.me/?text=' + encodeURIComponent(`Dear ${n}, your boarding pass to ${C.couple.bride} & ${C.couple.groom}'s wedding is ready ✈️ ${link}`);
});
$('#hostCopy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#hostLink').value); $('#hostCopy').textContent = 'Copied ✓'; }
  catch (e) { $('#hostLink').select(); $('#hostCopy').textContent = 'Press Ctrl/⌘ + C'; }
  setTimeout(() => { $('#hostCopy').textContent = 'Copy link'; }, 2200);
});
async function loadManifest() {
  const box = $('#manifest');
  let rows;
  try { rows = await listRsvps(); } catch (e) { box.innerHTML = `<p class="muted">Couldn't load the guest list: ${esc(e.message)}</p>`; return; }
  if (rows == null) { box.innerHTML = `<p class="muted">The guest list appears here once check-in is connected to your RSVP database.</p>`; return; }
  if (!rows.length) { box.innerHTML = `<p class="muted">No one has checked in yet.</p>`; return; }
  const yes = rows.filter((r) => r.attending === 'yes'), paxN = yes.reduce((a, r) => a + (+r.pax || 0), 0);
  box.innerHTML = `<p class="mani-sum"><span>${yes.length} boarding · ${paxN} passengers</span><span>${rows.length - yes.length} can't make it</span></p>
    <div style="overflow:auto;max-height:320px"><table class="mani"><thead><tr><th>Name</th><th>Pax</th><th>Arriving</th><th>Meal</th><th>Phone</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${esc(r.name)}${r.attending === 'no' ? ' <span class="muted">(regrets)</span>' : ''}</td><td>${r.pax}</td><td>${esc(r.arrival)}</td><td>${esc(r.meal)}</td><td>${esc(r.phone)}</td></tr>`).join('')}
    </tbody></table></div><button type="button" class="btn ghost" id="csvBtn" style="margin-top:12px">Download as CSV</button>`;
  $('#csvBtn').addEventListener('click', () => {
    const cols = ['ref', 'at', 'name', 'phone', 'attending', 'pax', 'arrival', 'events', 'meal', 'travel', 'note', 'invitedAs'];
    const q = (v) => `"${String(Array.isArray(v) ? v.join('; ') : v ?? '').replace(/"/g, '""')}"`;
    saveFile('passenger-manifest.csv', 'text/csv', [cols.join(','), ...rows.map((r) => cols.map((c) => q(r[c])).join(','))].join('\n'));
  });
}

/* =====================================================================
   reveals + scroll
   ===================================================================== */
const io = new IntersectionObserver((ents) => ents.forEach((en) => {
  if (!en.isIntersecting) return;
  en.target.classList.add('in');
  if (en.target.classList.contains('board-in')) scrambleBoard();
  if (en.target.classList.contains('win-row')) setTimeout(() => $('.win', en.target).classList.add('open'), 700);
  if (en.target.id === 'landing') en.target.classList.add('in');
  io.unobserve(en.target);
}), { threshold: .22, rootMargin: '0px 0px -8% 0px' });
$$('.rv, .rv-o, #landing').forEach((el) => io.observe(el));

let ticking = false;
function onScroll() { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; updateRoute(); }); }
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { layoutRoute(); onScroll(); setPerf(); });
document.fonts.ready.then(() => { setPerf(); layoutRoute(); });
addEventListener('load', () => { layoutRoute(); onScroll(); });

/* start */
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => runGate());
