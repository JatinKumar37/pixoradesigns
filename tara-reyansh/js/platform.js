// Small platform layer: file saving and RSVP storage.
// - RSVP: a configured endpoint (live site) → the Claude preview database → none.
//   It only ever reports success when the data was really stored.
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
    const id = rec.ref;
    await db.doc('rsvps/' + id).set(rec);
    // the public "guest sky" only ever reads first names, never phone numbers or notes
    if (rec.attending === 'yes') await db.doc('stars/' + id).set({ first: rec.name.trim().split(/\s+/)[0].slice(0, 24), at: rec.at });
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

export async function listStars() {
  const db = await previewDb();
  if (!db) return null;
  const snap = await db.collection('stars').get();
  return snap.docs.map((d) => d.data()).sort((a, b) => (a.at || '').localeCompare(b.at || ''));
}

/* ---------- blessing stars: one star per blessing, shown to every guest ----------
   live site: C.blessings.endpoint (GET → [{slot,name,text,at}], POST {slot,name,text})
   Claude preview: the artifact database. Otherwise: none (the page says so honestly). */
export async function blessingStore() {
  const ep = C.blessings && C.blessings.endpoint;
  if (ep) {
    return {
      mode: 'endpoint',
      watch(next, fail) {
        let stop = false;
        const pull = () => fetch(ep, { headers: { Accept: 'application/json' } })
          .then((r) => { if (!r.ok) throw new Error('status ' + r.status); return r.json(); })
          .then((rows) => { if (!stop) next(Array.isArray(rows) ? rows : []); })
          .catch((e) => { if (!stop) fail(e); });
        pull(); const iv = setInterval(pull, 30000);
        return () => { stop = true; clearInterval(iv); };
      },
      async save(rec) {
        const r = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(rec) });
        if (r.status === 409) return { ok: false, reason: 'taken' };
        if (!r.ok) throw new Error('The blessings service answered ' + r.status);
        return { ok: true };
      }
    };
  }
  const db = await previewDb();
  if (!db) return null;
  return {
    mode: 'preview',
    watch(next, fail) {
      return db.collection('blessings').onSnapshot((snap) => next(snap.docs.map((d) => d.data())), fail);
    },
    async save(rec) {
      const ref = db.doc('blessings/s' + rec.slot);
      const cur = await ref.get();
      if (cur.exists) return { ok: false, reason: 'taken' };
      await ref.set(rec);
      return { ok: true };
    }
  };
}

export async function saveFile(filename, mime, text) {
  const dl = await downloads();
  if (dl) { await dl.save({ filename, data: new Blob([text], { type: mime }) }); return true; }
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a'); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}
