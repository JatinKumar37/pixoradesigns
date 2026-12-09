// Printable invitation: drawn on a canvas (A4 at 150 dpi), then wrapped into a
// one-page PDF by hand (JPEG + DCTDecode), so no PDF library is needed.
import { eventStart, fDate, fTime, fDay } from './config.js';

const loadImg = (src) => new Promise((ok) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

function wrap(ctx, text, x, y, maxW, lh) {
  const words = String(text).split(/\s+/); let line = '', yy = y;
  for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
  if (line) ctx.fillText(line, x, yy); return yy + lh;
}

export async function invitationCanvas(cfg) {
  const W = 1240, H = 1754, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), C = cfg.theme.colors, F = cfg.theme.fonts;
  await document.fonts.ready;
  x.fillStyle = C.ivory || '#FBF7F0'; x.fillRect(0, 0, W, H);
  // photo band (top) — kept clear of text so faces are never covered
  const img = await loadImg(cfg.pdf?.photo || cfg.reveal.photo);
  const PH = 700;
  if (img) {
    const r = Math.max(W / img.width, PH / img.height), w = img.width * r, h = img.height * r;
    const [fx, fy] = String(cfg.pdf?.photoFocus || cfg.reveal.photoFocus || '50% 30%').split(' ').map((v) => parseFloat(v) / 100);
    x.drawImage(img, Math.min(0, Math.max(W - w, W / 2 - w * fx)), Math.min(0, Math.max(PH - h, PH / 2 - h * fy)), w, h);
  }
  const g = x.createLinearGradient(0, PH - 120, 0, PH); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, C.ivory || '#FBF7F0');
  x.fillStyle = g; x.fillRect(0, PH - 120, W, 120);
  x.textAlign = 'center';
  x.fillStyle = C.wine; x.font = `500 30px "${F.sans}"`; x.letterSpacing = '6px';
  x.fillText((cfg.reveal.tagline || '').toUpperCase(), W / 2, PH + 70);
  x.letterSpacing = '0px';
  x.fillStyle = C.wine; x.font = `120px "${F.script}"`;
  x.fillText(`${cfg.couple.bride.first} & ${cfg.couple.groom.first}`, W / 2, PH + 220);
  x.fillStyle = C.gold; x.fillRect(W / 2 - 90, PH + 262, 180, 2);
  x.fillStyle = C.ink; x.font = `italic 40px "${F.serif}"`;
  x.fillText(cfg.reveal.dateLine || '', W / 2, PH + 330);
  // events in two columns
  const ev = cfg.events.slice(0, 8), col = 2, cw = 470, top = PH + 410, rh = 150;
  ev.forEach((e, i) => {
    const cx = W / 2 + (i % col ? cw / 2 + 20 : -cw / 2 - 20), cy = top + Math.floor(i / col) * rh, d = eventStart(e);
    x.fillStyle = e.theme?.accent || C.wine; x.font = `600 34px "${F.serif}"`; x.fillText(e.name, cx, cy);
    x.fillStyle = C.ink; x.font = `26px "${F.sans}"`;
    x.fillText(`${fDay(d)}, ${fDate(d)} · ${fTime(d)}`, cx, cy + 42);
    x.fillStyle = '#6b5a55'; x.font = `italic 26px "${F.serif}"`; x.fillText(e.venue || '', cx, cy + 80);
  });
  x.fillStyle = C.wine; x.font = `500 24px "${F.sans}"`;
  const url = (cfg.meta.siteUrl || location.href.split('?')[0]).replace(/^https?:\/\//, '');
  x.fillText(`RSVP & details · ${url}`, W / 2, H - 90);
  x.fillStyle = C.gold; x.font = `28px "${F.serif}"`; x.fillText(cfg.share?.hashtag || '', W / 2, H - 46);
  return c;
}

export async function invitationPdf(cfg) {
  const c = await invitationCanvas(cfg);
  const b64 = c.toDataURL('image/jpeg', 0.9).split(',')[1];
  const jpg = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
  const PW = 595.28, PHt = 841.89, enc = new TextEncoder(), parts = [], offs = [];
  let len = 0; const push = (p) => { const u = typeof p === 'string' ? enc.encode(p) : p; parts.push(u); len += u.length; };
  const obj = (n, body, stream) => { offs[n] = len; push(`${n} 0 obj\n${body}\n`); if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); } push('endobj\n'); };
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const content = `q ${PW} 0 0 ${PHt} 0 0 cm /Im0 Do Q`;
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PHt}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  obj(4, `<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
  obj(5, `<< /Length ${content.length} >>`, content);
  const xref = len;
  push(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map((n) => String(offs[n]).padStart(10, '0') + ' 00000 n \n').join('')}`);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
