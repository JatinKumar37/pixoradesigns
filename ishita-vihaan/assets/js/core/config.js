// Loads the wedding config and exposes date helpers.
// Order: admin draft preview (?preview=draft) → Supabase `weddings` row (if configured) → config/wedding.json
import { fetchPublishedConfig, storeMode } from './store.js';

export const ENV = Object.assign({ SUPABASE_URL: '', SUPABASE_ANON_KEY: '', WEDDING_ID: '', CONFIG_URL: 'config/wedding.json' }, window.WEDDING_ENV || {});
export const DRAFT_KEY = 'wk-draft-config';

export async function loadConfig() {
  const qs = new URLSearchParams(location.search);
  let cfg = null, source = 'file';
  if (qs.get('preview') === 'draft') {
    try { cfg = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); if (cfg) source = 'draft'; } catch {}
  }
  if (!cfg && storeMode() === 'supabase') {
    try { cfg = await fetchPublishedConfig(); if (cfg && !cfg.meta) cfg = null; if (cfg) source = 'supabase'; } catch (e) { console.warn('Published config unavailable, using file:', e.message); }
  }
  if (!cfg) {
    const res = await fetch(ENV.CONFIG_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`Could not load ${ENV.CONFIG_URL} (${res.status})`);
    cfg = await res.json();
  }
  const problems = validateConfig(cfg);
  if (problems.length) console.warn('Config problems:\n- ' + problems.join('\n- '));
  return { cfg: normalise(cfg), source, problems };
}

export function validateConfig(c) {
  const p = [];
  const req = (cond, msg) => { if (!cond) p.push(msg); };
  req(c && typeof c === 'object', 'Config must be an object');
  if (!c) return p;
  req(c.meta?.id, 'meta.id (unique wedding id) is required');
  req(c.couple?.bride?.first && c.couple?.groom?.first, 'couple.bride.first and couple.groom.first are required');
  req(c.reveal?.photo, 'reveal.photo is required');
  req(/^[+-]\d{2}:\d{2}$/.test(c.meta?.utcOffset || ''), 'meta.utcOffset must look like +05:30');
  (c.events || []).forEach((e, i) => {
    const n = e.name || `events[${i}]`;
    req(e.id, `${n}: id is required`);
    req(/^\d{4}-\d{2}-\d{2}$/.test(e.date || ''), `${n}: date must be YYYY-MM-DD`);
    req(/^\d{2}:\d{2}$/.test(e.start || ''), `${n}: start must be HH:MM`);
    if (e.end) req(/^\d{2}:\d{2}$/.test(e.end), `${n}: end must be HH:MM`);
  });
  const ids = (c.events || []).map((e) => e.id);
  req(new Set(ids).size === ids.length, 'Every event needs a different id');
  if (c.countdown?.target) req(!isNaN(new Date(c.countdown.target + (c.meta?.utcOffset || '')).getTime()), 'countdown.target must be YYYY-MM-DDTHH:MM');
  return p;
}

function normalise(c) {
  c.events = (c.events || []).filter((e) => e.enabled !== false);
  c.gallery = Object.assign({ categories: [], items: [], videos: [], slideshowSeconds: 4 }, c.gallery);
  c.theme = c.theme || { colors: {}, fonts: {} };
  return c;
}

// ---------- time helpers (all in the wedding's own time zone) ----------
let OFF = '+05:30', TZ = 'Asia/Kolkata';
export function setZone(cfg) { OFF = cfg.meta?.utcOffset || OFF; TZ = cfg.meta?.timezone || TZ; }
export const at = (date, time = '00:00') => new Date(`${date}T${time}:00${OFF}`);
export const eventStart = (e) => at(e.date, e.start);
export function eventEnd(e) {
  if (!e.end) return new Date(eventStart(e).getTime() + 3 * 3600e3);
  const d = at(e.date, e.end);
  return d <= eventStart(e) ? new Date(d.getTime() + 864e5) : d; // ends after midnight
}
const fmt = (d, o) => new Intl.DateTimeFormat('en-IN', { timeZone: TZ, ...o }).format(d);
export const fDay = (d) => fmt(d, { weekday: 'long' });
export const fDate = (d) => fmt(d, { day: 'numeric', month: 'long', year: 'numeric' });
export const fDateShort = (d) => fmt(d, { day: 'numeric', month: 'short' });
export const fTime = (d) => fmt(d, { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s?([ap])m/i, (m, x) => ' ' + x.toUpperCase() + 'M');
export const fDayNum = (d) => fmt(d, { day: 'numeric' });
export const fMonth = (d) => fmt(d, { month: 'short' });

export function imgThumb(src, thumb) {
  if (thumb) return thumb;
  return /assets\/img\/[^/]+\.webp$/.test(src || '') && !/-s\.webp$/.test(src) ? src.replace(/\.webp$/, '-s.webp') : src;
}

export function guestName() {
  const qs = new URLSearchParams(location.search);
  const g = (qs.get('guest') || qs.get('g') || qs.get('to') || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
  return g;
}
