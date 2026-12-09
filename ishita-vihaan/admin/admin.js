// Wedding admin: config editor with live preview, RSVP dashboard, guest links, publishing.
// Works in two modes (see assets/js/core/store.js):
//   demo     — no login, data lives in this browser (for trying the kit / showing clients)
//   supabase — email + password login; only users in wedding_admins can read RSVPs or publish
import { esc } from '../assets/js/core/dom.js';
import { DRAFT_KEY, validateConfig } from '../assets/js/core/config.js';
import {
  storeMode, setWeddingId, weddingId, session, signIn, signOut, fetchPublishedConfig,
  adminListRsvps, adminDeleteRsvp, adminPublishConfig, adminUpload,
} from '../assets/js/core/store.js';

const ENV = Object.assign({ CONFIG_URL: 'config/wedding.json' }, window.WEDDING_ENV || {});
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const view = $('#view');
let cfg = null, published = null, section = 'couple', tab = 'content', rsvpCache = [];

function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600); }
const live = () => storeMode() === 'supabase';
const authed = () => !live() || !!session();

// ------------------------------------------------------------------ boot
async function boot() {
  try {
    if (live()) { setWeddingId(ENV.WEDDING_ID || ''); try { published = await fetchPublishedConfig(); if (published && !published.meta) published = null; } catch (e) { console.warn(e); } }
    if (!published) published = await (await fetch('../' + ENV.CONFIG_URL, { cache: 'no-cache' })).json();
  } catch (e) { view.innerHTML = `<div class="wrap"><h2>Could not load the configuration</h2><p>${esc(e.message)}</p></div>`; return; }
  try { cfg = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch {}
  if (!cfg || cfg.meta?.id !== published.meta?.id) cfg = structuredClone(published);
  setWeddingId(cfg.meta.id);
  $('#mode').innerHTML = live() ? `<span class="pill live">Live database</span> ${esc(weddingId())}` : `<span class="pill">Demo mode</span> ${esc(cfg.meta.id)}`;
  $('#banner').innerHTML = live() ? '' : 'Demo mode: no database is connected, so RSVPs shown here are only the ones made in <b>this browser</b>, and there is no login. Add your Supabase URL and anon key (README → “Connect the database”) before sharing the site with guests.';
  $('#signout').hidden = !(live() && session());
  $('#signout').onclick = () => { signOut(); location.reload(); };
  $$('.tabs button').forEach((b) => b.onclick = () => go(b.dataset.tab));
  go(new URLSearchParams(location.search).get('tab') || 'content');
}
function go(t) {
  tab = t; $$('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  if (live() && !session() && t !== 'share') return loginView();
  ({ content: contentView, rsvps: rsvpView, share: shareView, publish: publishView })[t]();
}

function loginView() {
  view.innerHTML = `<form class="login"><h2>Sign in</h2><p class="muted">Use the email and password the family admin was given in Supabase.</p>
    <div class="fld"><label for="em">Email</label><input id="em" type="text" autocomplete="username" required></div>
    <div class="fld"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" required style="width:100%;padding:10px;border:1px solid #ddd2c6;border-radius:9px"></div>
    <p class="err" style="color:var(--bad)"></p><button class="btn" type="submit">Sign in</button></form>`;
  $('form', view).onsubmit = async (e) => {
    e.preventDefault(); const err = $('.err', view);
    try { await signIn($('#em').value.trim(), $('#pw').value); location.reload(); } catch (x) { err.textContent = x.message; }
  };
}

// ------------------------------------------------------------------ content editor
const SECTIONS = ['meta', 'theme', 'couple', 'reveal', 'welcome', 'scratch', 'story', 'gallery', 'events', 'countdown', 'rsvp', 'family', 'venue', 'music', 'share', 'contacts', 'faq', 'wishes', 'pdf', 'footer', 'nav'];
const HELP = {
  meta: 'Page title, link-preview text and image (used by WhatsApp/Facebook), time zone. “id” must be unique per wedding — it keys RSVPs in the database.',
  theme: 'Colours and Google Fonts for the whole site. Any font from fonts.google.com works — type its exact name.',
  scratch: 'The small gold “scratch to reveal the grand date” strip under the couple’s names on the opening photo. Event = the id of the event whose date is revealed (e.g. wedding); the day and date come from that event automatically. City and note appear with the date. Guests get a rose-petal shower when they reveal it. Turn it off to show the date line instead.',
  reveal: 'The opening experience. Style “palace” = 3D royal palace doors (falls back to the envelope automatically on devices without WebGL); “envelope” = the classic envelope. Photo = the couple portrait shown inside the palace and on the full-screen page (never stretched). palace → sound turns the door sounds on or off by default (they only ever play after a tap). Focus = which part of the photo stays in view (x% y%) — keep faces clear of text.',
  events: 'Add, remove, reorder (↑ ↓) or hide events. Each event has its own colours (accent/tint), icon, dress-code swatches and instructions.',
  gallery: 'Photos are grouped by category. Videos accept an .mp4 URL (src) or a YouTube link (youtube).',
  rsvp: 'RSVP form settings. refPrefix starts every reference number (e.g. IV-7KQ2MX).',
  music: 'Leave src empty to use the built-in original instrumental, or upload/paste an mp3 you have the rights to. Music never autoplays.',
  nav: 'Which sections appear in the menu, in order.',
  countdown: 'target = the moment to count down to (local wedding time). After it passes, the “after” message is shown.',
};
const EVENT_PRESETS = {
  roka: ['Roka & Engagement', '#A94763', '#FBEFF1', 'ring'], cocktail: ['Cocktail Night', '#2C3A5E', '#EEF0F6', 'glass'],
  mehendi: ['Mehendi', '#4D7337', '#F0F6EA', 'leaf'], haldi: ['Haldi', '#B9810E', '#FFF7E0', 'sun'], sangeet: ['Sangeet', '#7B2D6E', '#F7EEF6', 'music'],
  wedding: ['Wedding Ceremony', '#8E1B2C', '#FBF0EC', 'flame'], reception: ['Reception', '#1F5A50', '#EDF5F2', 'star'], vidaai: ['Vidaai', '#9C4A5C', '#F9EEF0', 'petal'],
  other: ['Celebration', '#5C1A2B', '#F4EADB', 'heart'],
};
const MOTIFS = ['ring', 'glass', 'leaf', 'sun', 'music', 'flame', 'star', 'petal', 'heart'];
const FONTS = ['Pinyon Script', 'Great Vibes', 'Alex Brush', 'Parisienne', 'Allura', 'Italianno', 'Cormorant Garamond', 'Playfair Display', 'EB Garamond', 'Bodoni Moda', 'Marcellus', 'Cinzel', 'Jost', 'Montserrat', 'Lato', 'Poppins', 'Raleway'];
const TEMPLATES = {
  'story.chapters': { photo: '', focus: '50% 30%', year: '', title: 'New chapter', text: '' },
  'gallery.items': { src: '', category: 'prewedding', caption: '', focus: '50% 30%', w: 4, h: 5 },
  'gallery.videos': { title: 'Our film', src: '', youtube: '', poster: '' },
  'gallery.categories': { id: 'new', label: 'New category' },
  'family.sides': { title: "Family", surname: '', members: [] },
  'family.sides.members': { name: '', relation: '', photo: '' },
  'venue.directions': { mode: 'car', title: '', text: '' },
  'venue.stays': { name: '', note: '', photo: '', url: '' },
  contacts: { name: '', role: '', phone: '+91 ' },
  faq: { q: 'New question', a: '' },
  'wishes.seed': { name: '', message: '' },
};
const labelOf = (o) => o && typeof o === 'object' ? (o.name || o.title || o.label || o.q || o.caption || o.id || '') : '';
const human = (k) => String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
const pathKey = (p) => p.filter((x) => typeof x === 'string').join('.');
const getAt = (p) => p.reduce((o, k) => o?.[k], cfg);
function setAt(p, v) { const last = p.at(-1), o = p.slice(0, -1).reduce((a, k) => a[k], cfg); o[last] = v; }

let saveT, frameT;
function changed(rerender = false) {
  clearTimeout(saveT); saveT = setTimeout(() => { localStorage.setItem(DRAFT_KEY, JSON.stringify(cfg)); renderProblems(); }, 200);
  clearTimeout(frameT); frameT = setTimeout(reloadPreview, 900);
  if (rerender) renderForm();
}
function renderProblems() { const p = validateConfig(cfg), box = $('.problems'); if (box) box.innerHTML = p.map((x) => `<li>${esc(x)}</li>`).join(''); }
function reloadPreview() { const f = $('#pv'); if (f) f.src = `../index.html?preview=draft&noreveal=1&t=${Date.now()}${f.dataset.hash || ''}`; }

function contentView() {
  view.innerHTML = `<div class="editor">
    <aside class="side">${SECTIONS.filter((s) => s in cfg || ['pdf', 'nav'].includes(s)).map((s) => `<button data-s="${s}" class="${s === section ? 'on' : ''}">${human(s)}</button>`).join('')}
      <div class="tools">
        <button class="btn ghost sm" id="dl">Download wedding.json</button>
        <label class="btn ghost sm" style="cursor:pointer">Import JSON<input type="file" id="imp" accept="application/json" hidden></label>
        <button class="btn ghost sm" id="reset">Discard draft</button>
        <a class="btn ghost sm" href="../index.html?preview=draft" target="_blank" rel="noopener">Open preview ↗</a>
      </div></aside>
    <section class="form"></section>
    <aside class="preview"><div class="pv-bar"><button class="btn sm ghost" data-dev="m">Phone</button><button class="btn sm ghost" data-dev="d">Desktop</button>
      <span class="muted" style="margin-left:auto;font-size:12px">Live preview of your draft</span></div>
      <div class="frame"><iframe id="pv" title="Preview"></iframe></div></aside></div>`;
  $$('.side [data-s]').forEach((b) => b.onclick = () => { section = b.dataset.s; $$('.side [data-s]').forEach((x) => x.classList.toggle('on', x === b)); renderForm(); scrollTo(0, 0);
    const pv = $('#pv'); const map = { events: '#events', gallery: '#gallery', story: '#welcome', couple: '#welcome', welcome: '#welcome', scratch: '#home', countdown: '#countdown', rsvp: '#rsvp', family: '#family', venue: '#venue', faq: '#faq', contacts: '#share', share: '#share', wishes: '#wishes' };
    pv.dataset.hash = map[section] || ''; reloadPreview(); });
  $$('[data-dev]').forEach((b) => b.onclick = () => $('.preview').classList.toggle('desk', b.dataset.dev === 'd'));
  $('#dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(cfg, null, 1)], { type: 'application/json' })); a.download = 'wedding.json'; a.click(); };
  $('#imp').onchange = async (e) => { try { const j = JSON.parse(await e.target.files[0].text()); const p = validateConfig(j); if (!j.meta) throw new Error('Not a wedding config'); cfg = j; changed(true); toast(p.length ? `Imported with ${p.length} issue(s)` : 'Imported'); } catch (x) { toast('Import failed: ' + x.message); } };
  $('#reset').onclick = () => { if (!confirm('Discard all unpublished changes in this browser?')) return; localStorage.removeItem(DRAFT_KEY); cfg = structuredClone(published); changed(true); };
  if (!cfg.pdf) cfg.pdf = { photo: '', photoFocus: '50% 25%' };
  if (!cfg.scratch) cfg.scratch = { enabled: true, title: 'Scratch to reveal the grand date', foilText: 'Scratch to reveal', foilScript: 'the grand date', event: 'wedding', city: '', note: '' };
  localStorage.setItem(DRAFT_KEY, JSON.stringify(cfg));
  renderForm(); reloadPreview();
}

function renderForm() {
  const f = $('.form'); if (!f) return;
  const val = cfg[section];
  f.innerHTML = `<h2 style="text-transform:capitalize">${human(section)}</h2>${HELP[section] ? `<p class="hint">${HELP[section]}</p>` : ''}<ul class="problems"></ul><div class="fields"></div>`;
  const box = $('.fields', f);
  if (Array.isArray(val)) box.append(listEditor([section], section));
  else if (val && typeof val === 'object') Object.keys(val).forEach((k) => box.append(field([section, k], k, val[k])));
  else box.append(field([section], section, val));
  renderProblems();
}

function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
let uid = 0;

function field(path, key, v) {
  const pk = pathKey(path), id = 'f' + (++uid);
  if (Array.isArray(v)) { const prim = v.every((x) => typeof x !== 'object') && (v.length || !TEMPLATES[pk]); return prim ? stringList(path, key) : listEditor(path, key); }
  if (v && typeof v === 'object') { const fs = el(`<fieldset class="obj"><legend>${esc(human(key))}</legend></fieldset>`); Object.keys(v).forEach((k) => fs.append(field([...path, k], k, v[k]))); return fs; }
  if (typeof v === 'boolean') { const w = el(`<label class="chk"><input type="checkbox" ${v ? 'checked' : ''}> ${esc(human(key))}</label>`); $('input', w).onchange = (e) => { setAt(path, e.target.checked); changed(key === 'enabled'); }; return w; }
  const w = el(`<div class="fld"><label for="${id}">${esc(human(key))}</label></div>`);
  let input;
  const isMedia = /(^|\.)(photo|src|thumb|poster|ogImage)$/.test(pk) || /photo$/i.test(key) || (pk === 'venue.gallery');
  const isColor = typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v) || ['accent', 'tint'].includes(key) || path[0] === 'theme' && path[1] === 'colors';
  const long = ['description', 'message', 'text', 'bio', 'introText', 'a', 'blessing', 'intro', 'note', 'parking', 'acceptMessage', 'regretMessage', 'afterMessage', 'whatsappText'].includes(key) || String(v).length > 90;
  if (isMedia) {
    const kind = path[0] === 'music' ? 'audio/*' : key === 'src' && path.includes('videos') ? 'video/*' : 'image/*';
    input = el(`<input id="${id}" type="text" value="${esc(v)}" placeholder="URL or upload">`);
    const m = el(`<div class="media"><div class="thumb"></div><div><div class="row"></div><small></small></div></div>`);
    const th = $('.thumb', m), up = el(`<label class="btn ghost sm" style="cursor:pointer">Upload<input type="file" accept="${kind}" hidden></label>`);
    const paint = () => { th.style.backgroundImage = kind === 'image/*' && input.value ? `url("${resolve(input.value)}")` : ''; th.textContent = kind !== 'image/*' && input.value ? '♪' : ''; };
    $('.row', m).append(input, up); paint();
    $('input', up).onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return; $('small', m).textContent = 'Uploading…';
      try { const url = await adminUpload(file); input.value = url; setAt(path, url); paint(); changed(); $('small', m).textContent = live() ? 'Uploaded to Supabase Storage.' : 'Stored inside the draft (demo mode).'; }
      catch (x) { $('small', m).textContent = x.message; }
    };
    input.addEventListener('input', paint);
    w.append(m);
  } else if (isColor) {
    input = el(`<input id="${id}" type="text" value="${esc(v)}" style="width:110px">`);
    const c = el(`<div class="color"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(v) ? v : '#000000'}" aria-label="Pick ${esc(key)}"></div>`);
    c.append(input); $('input[type=color]', c).oninput = (e) => { input.value = e.target.value; setAt(path, e.target.value); changed(); };
    w.append(c);
  } else if (key === 'motif') { input = el(`<select id="${id}">${MOTIFS.map((m) => `<option ${m === v ? 'selected' : ''}>${m}</option>`).join('')}</select>`); w.append(input); }
  else if (key === 'style' && path[0] === 'reveal' && path.length === 2) { input = el(`<select id="${id}">${[['palace', 'palace — 3D royal palace doors'], ['envelope', 'envelope — classic animated envelope']].map(([m, l]) => `<option value="${m}" ${m === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`); w.append(input); }
  else if (key === 'mode' && path.includes('directions')) { input = el(`<select id="${id}">${['plane', 'train', 'car', 'parking'].map((m) => `<option ${m === v ? 'selected' : ''}>${m}</option>`).join('')}</select>`); w.append(input); }
  else if (key === 'type' && path[0] === 'events') { input = el(`<select id="${id}">${Object.keys(EVENT_PRESETS).map((m) => `<option ${m === v ? 'selected' : ''}>${m}</option>`).join('')}</select>`); w.append(input); }
  else if (key === 'category' && path.includes('items')) { input = el(`<select id="${id}">${cfg.gallery.categories.map((c) => `<option value="${esc(c.id)}" ${c.id === v ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select>`); w.append(input); }
  else if (path[0] === 'theme' && path[1] === 'fonts') { input = el(`<input id="${id}" type="text" list="fontlist" value="${esc(v)}">`); w.append(input, el(`<datalist id="fontlist">${FONTS.map((x) => `<option>${x}</option>`).join('')}</datalist>`)); }
  else if (key === 'date' || key === 'deadline') { input = el(`<input id="${id}" type="date" value="${esc(v)}">`); w.append(input); }
  else if (key === 'start' || key === 'end') { input = el(`<input id="${id}" type="time" value="${esc(v)}">`); w.append(input); }
  else if (key === 'target') { input = el(`<input id="${id}" type="datetime-local" value="${esc(v)}">`); w.append(input); }
  else if (typeof v === 'number') { input = el(`<input id="${id}" type="number" value="${v}">`); w.append(input); }
  else if (long) { input = el(`<textarea id="${id}" rows="${Math.min(6, Math.ceil(String(v).length / 70) + 1)}">${esc(v)}</textarea>`); w.append(input); }
  else { input = el(`<input id="${id}" type="text" value="${esc(v)}">`); w.append(input); }
  const write = () => {
    let x = input.value; if (typeof v === 'number') x = Number(x);
    setAt(path, x); const sw = $('.color input[type=color]', w); if (sw && /^#[0-9a-f]{6}$/i.test(x)) sw.value = x;
    if (key === 'type' && path[0] === 'events') applyPreset(path.slice(0, -1), x);
    if (['name', 'title', 'label', 'q', 'caption'].includes(key)) { const t = w.closest('details')?.querySelector(':scope > summary .t'); if (t && t.firstChild) t.firstChild.textContent = x || '…'; }
    changed(input.tagName === 'SELECT' && key === 'type');
  };
  input.addEventListener(input.tagName === 'SELECT' ? 'change' : 'input', write);
  if (key === 'id' && path[0] === 'meta') w.append(el(`<small>Lowercase letters, numbers and dashes. Changing it after RSVPs arrive starts a new RSVP list.</small>`));
  if (key === 'focus' || /Focus/.test(key)) w.append(el(`<small>x% y% — e.g. “50% 20%” keeps the top of the photo (faces) in view.</small>`));
  return w;
}
const resolve = (u) => (/^(https?:|data:|blob:)/.test(u) ? u : '../' + u);

function applyPreset(path, type) {
  const e = getAt(path), p = EVENT_PRESETS[type]; if (!p) return;
  e.theme = { ...(e.theme || {}), accent: p[1], tint: p[2], motif: p[3] };
}

function stringList(path, key) {
  const arr = getAt(path), w = el(`<div class="list strs"><div class="lh"><label>${esc(human(key))}</label><button class="mini" title="Add">＋</button></div><div class="rows"></div></div>`);
  const rows = $('.rows', w);
  const paint = () => {
    rows.innerHTML = '';
    arr.forEach((v, i) => {
      const color = /^#[0-9a-f]{6}$/i.test(v);
      const r = el(`<div class="srow">${color ? `<input type="color" value="${v}" aria-label="Colour">` : ''}<input type="text" value="${esc(v)}">
        <button class="mini" data-a="up" title="Move up">↑</button><button class="mini" data-a="down" title="Move down">↓</button><button class="mini" data-a="del" title="Remove">✕</button></div>`);
      const t = $('input[type=text]', r), c = $('input[type=color]', r);
      t.oninput = () => { arr[i] = t.value; if (c && /^#[0-9a-f]{6}$/i.test(t.value)) c.value = t.value; changed(); };
      if (c) c.oninput = () => { arr[i] = c.value; t.value = c.value; changed(); };
      r.onclick = (e) => { const a = e.target.dataset.a; if (!a) return; if (a === 'del') arr.splice(i, 1); if (a === 'up' && i) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; if (a === 'down' && i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; paint(); changed(); };
      rows.append(r);
    });
  };
  $('.lh .mini', w).onclick = () => { arr.push(key === 'swatches' ? '#C9A45C' : ''); paint(); changed(); };
  paint(); return w;
}

function listEditor(path, key) {
  const arr = getAt(path), pk = pathKey(path), isEv = pk === 'events';
  const w = el(`<div class="list"><div class="lh"><label>${esc(human(key))} (${arr.length})</label>${isEv ? `<select class="preset"><option value="">＋ Add event…</option>${Object.entries(EVENT_PRESETS).map(([k, p]) => `<option value="${k}">${p[0]}</option>`).join('')}</select>` : `<button class="btn ghost sm add">＋ Add</button>`}</div><div class="items"></div></div>`);
  const items = $('.items', w);
  arr.forEach((o, i) => {
    const sw = isEv ? `<span class="sw" style="background:${esc(o.theme?.accent || '#999')}"></span>` : '';
    const d = el(`<details class="item ${o.enabled === false ? 'off' : ''}"><summary>${sw}<span class="t">${esc(labelOf(o) || `#${i + 1}`)}${isEv ? ` <span class="muted">· ${esc(o.date || '')} ${esc(o.start || '')}</span>` : ''}</span>
      <button class="mini" data-a="up" title="Move up">↑</button><button class="mini" data-a="down" title="Move down">↓</button><button class="mini" data-a="dup" title="Duplicate">⎘</button><button class="mini" data-a="del" title="Remove">✕</button></summary><div class="body"></div></details>`);
    $('summary', d).addEventListener('click', (e) => {
      const a = e.target.dataset?.a; if (!a) return; e.preventDefault();
      if (a === 'del') { if (!confirm(`Remove “${labelOf(o) || 'this item'}”?`)) return; arr.splice(i, 1); }
      if (a === 'up' && i) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
      if (a === 'down' && i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
      if (a === 'dup') { const c = structuredClone(o); if (c.id) c.id += '-copy'; arr.splice(i + 1, 0, c); }
      changed(true);
    });
    let built = false;
    d.addEventListener('toggle', () => { if (d.open && !built) { built = true; const b = $('.body', d); Object.keys(o).forEach((k) => b.append(field([...path, i, k], k, o[k]))); } });
    items.append(d);
  });
  const add = (obj) => { arr.push(obj); changed(true); };
  if (isEv) $('.preset', w).onchange = (e) => {
    const t = e.target.value; if (!t) return; const p = EVENT_PRESETS[t], last = arr.at(-1);
    let id = t, n = 2; while (arr.some((x) => x.id === id)) id = `${t}-${n++}`;
    add({ id, type: t, name: p[0], enabled: true, date: last?.date || new Date().toISOString().slice(0, 10), start: '18:00', end: '22:00', venue: '', address: '', mapUrl: '', description: '', photo: '', focus: '50% 40%',
      dressCode: { title: '', note: '', swatches: [p[1]] }, instructions: [], theme: { accent: p[1], tint: p[2], motif: p[3] } });
  };
  else $('.add', w).onclick = () => add(structuredClone(TEMPLATES[pk] || TEMPLATES[pk.replace(/\.\d+/g, '')] || (arr[0] ? blank(arr[0]) : '')));
  return w;
}
const blank = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? v : typeof v === 'boolean' ? v : Array.isArray(v) ? [] : v && typeof v === 'object' ? blank(v) : '']));

// ------------------------------------------------------------------ RSVP dashboard
async function rsvpView() {
  view.innerHTML = `<div class="wrap"><div class="row"><h2>RSVP responses</h2><span style="flex:1"></span>
    <button class="btn ghost" id="refresh">Refresh</button><button class="btn" id="csv">Export CSV</button></div><div id="dash"><p class="muted">Loading…</p></div></div>`;
  $('#refresh').onclick = rsvpView;
  try { rsvpCache = await adminListRsvps(); } catch (e) { $('#dash').innerHTML = `<p class="empty">Could not load RSVPs: ${esc(e.message)}</p>`; return; }
  $('#csv').onclick = () => exportCsv(rsvpCache);
  const R = rsvpCache, yes = R.filter((r) => r.attending), no = R.filter((r) => !r.attending);
  const guests = yes.reduce((s, r) => s + (r.guests || 0), 0);
  const evs = cfg.events.map((e) => ({ e, n: yes.filter((r) => (r.events || []).includes(e.id)).reduce((s, r) => s + (r.guests || 0), 0), replies: yes.filter((r) => (r.events || []).includes(e.id)).length }));
  const maxN = Math.max(1, ...evs.map((x) => x.n));
  const diet = {}; yes.forEach((r) => { const k = r.dietary || 'Not specified'; diet[k] = (diet[k] || 0) + (r.guests || 0); });
  const maxD = Math.max(1, ...Object.values(diet));
  $('#dash').innerHTML = `
    <div class="stats">
      <div class="stat"><b>${R.length}</b><span>Total responses</span></div>
      <div class="stat"><b>${yes.length}</b><span>Confirmed (replies)</span></div>
      <div class="stat"><b>${guests}</b><span>Guests attending</span></div>
      <div class="stat"><b>${no.length}</b><span>Declined</span></div>
      <div class="stat"><b>${yes.filter((r) => r.requirements).length}</b><span>Special requirements</span></div>
    </div>
    <div class="cards2">
      <div class="card"><h3>Guests per event</h3><div class="bars">${evs.map(({ e, n, replies }) => `<div class="b"><span>${esc(e.name)}</span><span class="track"><i style="width:${(n / maxN) * 100}%;background:${esc(e.theme?.accent || '#5C1A2B')}"></i></span><span><b>${n}</b> <span class="muted">(${replies})</span></span></div>`).join('')}</div></div>
      <div class="card"><h3>Dietary preferences (guests)</h3><div class="bars">${Object.entries(diet).map(([k, n]) => `<div class="b"><span>${esc(k)}</span><span class="track"><i style="width:${(n / maxD) * 100}%;background:#A98245"></i></span><span><b>${n}</b></span></div>`).join('') || '<p class="muted">No confirmed guests yet.</p>'}</div></div>
    </div>
    <div class="filters"><input id="q" type="search" placeholder="Search name, phone, reference, notes…" aria-label="Search">
      <select id="fa" aria-label="Filter by reply"><option value="">All replies</option><option value="y">Confirmed</option><option value="n">Declined</option></select>
      <select id="fe" aria-label="Filter by event"><option value="">All events</option>${cfg.events.map((e) => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</select></div>
    <div class="tablebox"><table><thead><tr><th>Received</th><th>Name</th><th>Mobile</th><th>Reply</th><th>Guests</th><th>Companions</th><th>Events</th><th>Dietary</th><th>Requirements / note</th><th>Ref</th><th></th></tr></thead><tbody></tbody></table></div>`;
  const tb = $('tbody', view);
  const paint = () => {
    const q = $('#q').value.toLowerCase(), fa = $('#fa').value, fe = $('#fe').value;
    const rows = R.filter((r) => (!fa || (fa === 'y') === !!r.attending) && (!fe || (r.events || []).includes(fe)) && (!q || JSON.stringify(r).toLowerCase().includes(q)));
    tb.innerHTML = rows.map((r) => `<tr><td>${esc(new Date(r.updated_at || r.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }))}${r.updated_at ? '<br><small class="muted">updated</small>' : ''}</td>
      <td><b>${esc(r.name)}</b>${r.email ? `<br><small>${esc(r.email)}</small>` : ''}${r.guest_param ? `<br><small class="muted">link: ${esc(r.guest_param)}</small>` : ''}</td>
      <td><a href="https://wa.me/${esc(r.phone)}" target="_blank" rel="noopener">+${esc(r.phone)}</a></td>
      <td><span class="tag ${r.attending ? 'y' : 'n'}">${r.attending ? 'Confirmed' : 'Declined'}</span></td><td>${r.guests || 0}</td>
      <td>${esc((r.companions || []).join(', '))}</td>
      <td>${esc((r.events || []).map((id) => cfg.events.find((e) => e.id === id)?.name || id).join(', '))}</td>
      <td>${esc(r.dietary || '')}</td><td>${esc(r.requirements || '')}${r.message ? `<br><i class="muted">“${esc(r.message)}”</i>` : ''}</td>
      <td><code>${esc(r.ref_code)}</code></td><td><button class="btn sm danger" data-del="${esc(r.id)}">Delete</button></td></tr>`).join('')
      || `<tr><td colspan="11" class="empty">${R.length ? 'No responses match the filters.' : 'No RSVPs yet. Share the invitation link to start collecting replies.'}</td></tr>`;
  };
  ['q', 'fa', 'fe'].forEach((id) => $('#' + id).addEventListener('input', paint)); paint();
  tb.addEventListener('click', async (e) => {
    const id = e.target.dataset.del; if (!id) return;
    const r = R.find((x) => x.id === id); if (!confirm(`Delete the reply from ${r.name}? This cannot be undone.`)) return;
    try { await adminDeleteRsvp(id); toast('Deleted'); rsvpView(); } catch (x) { toast(x.message); }
  });
}

function exportCsv(rows) {
  const ev = cfg.events;
  const head = ['Received', 'Updated', 'Reference', 'Name', 'Mobile', 'Email', 'Reply', 'Guests', 'Companions', ...ev.map((e) => e.name), 'Dietary', 'Special requirements', 'Note to couple', 'Invite link name'];
  const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const lines = [head, ...rows.map((r) => [r.created_at, r.updated_at || '', r.ref_code, r.name, r.phone, r.email || '', r.attending ? 'Confirmed' : 'Declined', r.guests || 0,
    (r.companions || []).join('; '), ...ev.map((e) => ((r.events || []).includes(e.id) ? 'Yes' : '')), r.dietary || '', r.requirements || '', r.message || '', r.guest_param || ''])].map((l) => l.map(cell).join(','));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = `${cfg.meta.id}-rsvps-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  toast(`Exported ${rows.length} responses`);
}

// ------------------------------------------------------------------ guest links
function shareView() {
  const base = cfg.meta.siteUrl || new URL('../', location.href).href;
  view.innerHTML = `<div class="wrap" style="max-width:820px"><h2>Personal guest links</h2>
    <p class="muted">Each guest sees “An invitation for <i>their name</i>” on the envelope, and the RSVP name is filled in. Put one name per line.</p>
    <div class="fld"><label for="names">Guest names</label><textarea id="names" rows="6" placeholder="Sharma Family&#10;Priya & Rohan&#10;Dr. Mehta"></textarea></div>
    <div class="fld"><label for="msg">WhatsApp message</label><textarea id="msg" rows="2">${esc(cfg.share?.whatsappText || 'You are invited!')}</textarea></div>
    <p class="muted" style="font-size:12.5px">Base address: <code>${esc(base)}</code>${cfg.meta.siteUrl ? '' : ' — set meta → siteUrl to your real domain before sending.'}</p>
    <div class="tablebox"><table><thead><tr><th>Guest</th><th>Link</th><th></th></tr></thead><tbody id="links"></tbody></table></div></div>`;
  const paint = () => {
    const names = $('#names').value.split('\n').map((s) => s.trim()).filter(Boolean);
    $('#links').innerHTML = names.map((n) => { const u = `${base}${base.includes('?') ? '&' : '?'}guest=${encodeURIComponent(n)}`;
      return `<tr><td>${esc(n)}</td><td style="word-break:break-all"><a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a></td>
        <td class="row"><button class="btn sm ghost" data-copy="${esc(u)}">Copy</button><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`Dear ${n}, ${$('#msg').value} ${u}`)}">WhatsApp</a></td></tr>`; }).join('')
      || '<tr><td colspan="3" class="empty">Type some names above.</td></tr>';
  };
  $('#names').oninput = paint; $('#msg').oninput = paint; paint();
  $('#links').onclick = async (e) => { const u = e.target.dataset.copy; if (u) { await navigator.clipboard.writeText(u).catch(() => {}); toast('Link copied'); } };
}

// ------------------------------------------------------------------ publish
function publishView() {
  const p = validateConfig(cfg);
  view.innerHTML = `<div class="wrap" style="max-width:860px"><h2>Publish</h2>
    ${p.length ? `<ul class="problems">${p.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p style="color:var(--ok)">✓ The draft passes all checks.</p>'}
    ${live() ? `<p>Publishing saves the draft to the <code>weddings</code> table. Guests see the change the next time they open the link.</p>
      <div class="row"><button class="btn" id="pub" ${p.length ? 'disabled' : ''}>Publish to the live site</button><a class="btn ghost" href="../index.html" target="_blank" rel="noopener">Open live site ↗</a></div>`
    : `<p><b>Demo mode.</b> There is no database, so changes cannot be published from here. To make the draft the site's content:</p>
      <ol class="steps"><li>Click <b>Download wedding.json</b> (Content tab).</li><li>Replace <code>config/wedding.json</code> in the site folder with it.</li><li>Re-deploy (or run <code>node tools/build.mjs</code> first to refresh the link-preview tags).</li></ol>
      <p>Or connect Supabase (README → “Connect the database”) to publish with one click and collect real RSVPs.</p>
      <div class="row"><button class="btn" id="dl2">Download wedding.json</button></div>`}
    <h3 style="margin-top:28px">Draft JSON</h3><pre class="code" style="max-height:420px">${esc(JSON.stringify(cfg, null, 1))}</pre></div>`;
  $('#pub')?.addEventListener('click', async (e) => {
    e.target.disabled = true;
    try { await adminPublishConfig(cfg); published = structuredClone(cfg); toast('Published ✓'); } catch (x) { toast('Publish failed: ' + x.message); } finally { e.target.disabled = false; }
  });
  $('#dl2')?.addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(cfg, null, 1)], { type: 'application/json' })); a.download = 'wedding.json'; a.click(); });
}

boot();
