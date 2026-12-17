// Small platform layer: file saving and RSVP storage.
// RSVP goes to a configured endpoint (live site), else the Claude preview database, else nowhere.
// It only ever reports success when the data was really stored.
const C = window.WEDDING;
const hasClaude = () => typeof window.claude === 'object' && typeof window.claude.use === 'function';
let dbP = null, dlP = null;
const withTimeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);

export function previewDb() {
  if (!hasClaude()) return Promise.resolve(null);
  if (!dbP) dbP = withTimeout(window.claude.use('db').catch(() => null), 8000);
  return dbP;
}
function downloads() {
  if (!hasClaude()) return Promise.resolve(null);
  if (!dlP) dlP = withTimeout(window.claude.use('downloads').catch(() => null), 6000);
  return dlP;
}

export function rsvpBackend() {
  if (C.rsvp.endpoint) return Promise.resolve('endpoint');
  return previewDb().then((db) => (db ? 'preview' : null));
}

export async function saveRsvp(rec) {
  if (C.rsvp.endpoint) {
    const res = await fetch(C.rsvp.endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(rec)
    });
    if (!res.ok) throw new Error('The RSVP service answered ' + res.status);
    return { ok: true, where: 'endpoint' };
  }
  const db = await previewDb();
  if (db) {
    await db.doc('rsvps/' + rec.ref).set(rec);
    return { ok: true, where: 'preview' };
  }
  return { ok: false, reason: 'no-backend' };
}

export async function listRsvps() {
  const db = await previewDb();
  if (!db) return null;
  const snap = await db.collection('rsvps').get();
  return snap.docs.map((d) => d.data()).sort((a, b) => (b.at || '').localeCompare(a.at || ''));
}

export async function saveBlob(filename, blob) {
  const dl = await downloads();
  if (dl) { await dl.save({ filename, data: blob }); return true; }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}
export const saveFile = (filename, mime, text) => saveBlob(filename, new Blob([text], { type: mime }));
