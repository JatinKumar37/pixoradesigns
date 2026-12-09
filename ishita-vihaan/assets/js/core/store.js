// Data layer. Two adapters with the same interface:
//  • "supabase" — real database (used automatically when SUPABASE_URL + SUPABASE_ANON_KEY are set in assets/js/env.js)
//  • "local"    — demo mode: responses are saved in this browser's localStorage only, and the site says so.
const E = () => Object.assign({ SUPABASE_URL: '', SUPABASE_ANON_KEY: '', WEDDING_ID: '' }, window.WEDDING_ENV || {});
export const storeMode = () => (E().SUPABASE_URL && E().SUPABASE_ANON_KEY ? 'supabase' : 'local');
let WID = '';
export const setWeddingId = (id) => { WID = E().WEDDING_ID || id; };
export const weddingId = () => WID || E().WEDDING_ID;

// ---------- shared helpers ----------
export function normalisePhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (d.length === 10) d = '91' + d; // default country: India
  return d;
}
export const validPhone = (p) => /^\d{11,15}$/.test(normalisePhone(p));
export const validEmail = (e) => !e || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
function refCode(prefix) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(6));
  return `${(prefix || 'RSVP').toUpperCase()}-${[...b].map((x) => A[x % A.length]).join('')}`;
}
export function cleanRsvp(r, maxGuests = 10) {
  const t = (s, n) => String(s ?? '').trim().slice(0, n);
  const attending = r.attending === true || r.attending === 'yes';
  const guests = attending ? Math.min(Math.max(parseInt(r.guests, 10) || 1, 1), maxGuests) : 0;
  return {
    name: t(r.name, 80), phone: normalisePhone(r.phone), email: t(r.email, 120).toLowerCase(),
    attending, guests,
    companions: attending ? (r.companions || []).map((c) => t(c, 80)).filter(Boolean).slice(0, guests - 1) : [],
    events: attending ? (r.events || []).map((x) => t(x, 40)).slice(0, 20) : [],
    dietary: attending ? t(r.dietary, 60) : '', requirements: attending ? t(r.requirements, 500) : '',
    message: t(r.message, 500), guest_param: t(r.guest_param, 60),
  };
}
export function rsvpErrors(r) {
  const e = {};
  if (r.name.length < 2) e.name = 'Please enter your full name.';
  if (!validPhone(r.phone)) e.phone = 'Please enter a valid mobile number (10 digits, or with country code).';
  if (!validEmail(r.email)) e.email = 'That email address does not look right.';
  if (r.attending && !r.events.length) e.events = 'Please choose at least one celebration.';
  return e;
}

// ---------- Supabase REST ----------
async function sb(path, { method = 'GET', body, token, headers = {} } = {}) {
  const { SUPABASE_URL, SUPABASE_ANON_KEY } = E();
  const res = await fetch(SUPABASE_URL.replace(/\/$/, '') + path, {
    method,
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token || SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : (body instanceof Blob ? body : JSON.stringify(body)),
  });
  const text = await res.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) throw new Error((data && (data.message || data.error_description || data.msg || data.error)) || `Request failed (${res.status})`);
  return data;
}

export async function fetchPublishedConfig() {
  const rows = await sb(`/rest/v1/weddings?id=eq.${encodeURIComponent(weddingId())}&select=config`);
  return rows?.[0]?.config || null;
}

// ---------- local (demo) storage ----------
const LK = () => `wk-rsvps:${weddingId()}`;
const WK = () => `wk-wishes:${weddingId()}`;
const lget = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
const lset = (k, v) => localStorage.setItem(k, JSON.stringify(v));

// ---------- public API (guest site) ----------
/**
 * Saves an RSVP. One response per phone number per wedding.
 * If the number has already replied: returns {status:'duplicate'} unless the matching
 * reference code is supplied, in which case the response is updated.
 */
export async function submitRsvp(rec, { prefix, updateRef } = {}) {
  if (storeMode() === 'supabase') {
    const r = await sb('/rest/v1/rpc/submit_rsvp', { method: 'POST', body: { p_wedding_id: weddingId(), p_payload: rec, p_ref_prefix: prefix || 'RSVP', p_update_ref: updateRef || null } });
    return { status: r.status, ref: r.ref_code };
  }
  const all = lget(LK());
  const i = all.findIndex((x) => x.phone === rec.phone);
  if (i >= 0) {
    if (!updateRef || updateRef.trim().toUpperCase() !== all[i].ref_code) return { status: 'duplicate' };
    all[i] = { ...all[i], ...rec, updated_at: new Date().toISOString() };
    lset(LK(), all); return { status: 'updated', ref: all[i].ref_code };
  }
  const row = { id: crypto.randomUUID?.() || String(Date.now()), ...rec, ref_code: refCode(prefix), created_at: new Date().toISOString(), updated_at: null };
  all.push(row); lset(LK(), all);
  return { status: 'created', ref: row.ref_code };
}

export async function listWishes(seed = []) {
  if (storeMode() === 'supabase') {
    const rows = await sb(`/rest/v1/wishes?wedding_id=eq.${encodeURIComponent(weddingId())}&approved=is.true&select=name,message,created_at&order=created_at.desc&limit=60`);
    return [...rows, ...seed];
  }
  return [...lget(WK()).reverse(), ...seed];
}
export async function addWish(name, message) {
  name = String(name || '').trim().slice(0, 60); message = String(message || '').trim().slice(0, 400);
  if (name.length < 2 || message.length < 2) throw new Error('Please add your name and a few words.');
  if (storeMode() === 'supabase') return sb('/rest/v1/rpc/add_wish', { method: 'POST', body: { p_wedding_id: weddingId(), p_name: name, p_message: message } });
  const all = lget(WK()); all.push({ name, message, created_at: new Date().toISOString() }); lset(WK(), all.slice(-200));
}

// ---------- admin API ----------
const SK = 'wk-admin-session';
export const session = () => { try { return JSON.parse(sessionStorage.getItem(SK) || 'null'); } catch { return null; } };
export async function signIn(email, password) {
  const s = await sb('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } });
  sessionStorage.setItem(SK, JSON.stringify({ token: s.access_token, email: s.user?.email, exp: Date.now() + s.expires_in * 1000 }));
  return session();
}
export const signOut = () => sessionStorage.removeItem(SK);
const tok = () => { const s = session(); if (!s || s.exp < Date.now()) throw new Error('Please sign in again.'); return s.token; };

export async function adminListRsvps() {
  if (storeMode() === 'supabase') return sb(`/rest/v1/rsvps?wedding_id=eq.${encodeURIComponent(weddingId())}&select=*&order=created_at.desc`, { token: tok() });
  return lget(LK()).slice().reverse();
}
export async function adminDeleteRsvp(id) {
  if (storeMode() === 'supabase') return sb(`/rest/v1/rsvps?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', token: tok() });
  lset(LK(), lget(LK()).filter((r) => r.id !== id));
}
export async function adminListWishes() {
  if (storeMode() === 'supabase') return sb(`/rest/v1/wishes?wedding_id=eq.${encodeURIComponent(weddingId())}&select=*&order=created_at.desc`, { token: tok() });
  return lget(WK()).slice().reverse().map((w, i) => ({ ...w, id: 'l' + i, approved: true }));
}
export async function adminPublishConfig(cfg) {
  if (storeMode() !== 'supabase') throw new Error('Publishing needs Supabase. In demo mode, use “Download wedding.json” and replace config/wedding.json.');
  return sb('/rest/v1/weddings?on_conflict=id', { method: 'POST', token: tok(), headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: { id: weddingId(), config: cfg, updated_at: new Date().toISOString() } });
}
export async function adminUpload(file) {
  if (!/^image\/|^audio\/|^video\//.test(file.type)) throw new Error('Only image, audio or video files can be uploaded.');
  if (storeMode() !== 'supabase') {
    if (file.size > 1.5e6) throw new Error('In demo mode files are kept inside the draft, so keep them under 1.5 MB (or paste a URL).');
    return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
  }
  if (file.size > 25e6) throw new Error('Files must be under 25 MB.');
  const path = `${weddingId()}/${Date.now()}-${file.name.replace(/[^\w.-]+/g, '-')}`;
  await sb(`/storage/v1/object/wedding-media/${path}`, { method: 'POST', token: tok(), headers: { 'Content-Type': file.type, 'x-upsert': 'true' }, body: file });
  return `${E().SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/public/wedding-media/${path}`;
}
