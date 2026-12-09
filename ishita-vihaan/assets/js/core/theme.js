// Applies colours and fonts from config.theme as CSS variables and loads the Google Fonts.
export function applyTheme(theme = {}) {
  const C = theme.colors || {}, F = theme.fonts || {}, r = document.documentElement.style;
  Object.entries(C).forEach(([k, v]) => { if (/^#[0-9a-f]{3,8}$/i.test(v)) r.setProperty(`--${k}`, v); });
  const fam = (n, fb) => `"${String(n).replace(/["\\]/g, '')}", ${fb}`;
  if (F.script) r.setProperty('--f-script', fam(F.script, 'cursive'));
  if (F.serif) r.setProperty('--f-serif', fam(F.serif, 'Georgia, serif'));
  if (F.sans) r.setProperty('--f-sans', fam(F.sans, 'system-ui, sans-serif'));
  const want = [F.script, F.serif, F.sans].filter(Boolean);
  const id = 'wk-fonts', href = 'https://fonts.googleapis.com/css2?' + want.map((f) => {
    const n = encodeURIComponent(f).replace(/%20/g, '+');
    return f === F.serif ? `family=${n}:ital,wght@0,400;0,500;0,600;1,400;1,500` : f === F.sans ? `family=${n}:wght@300;400;500;600` : `family=${n}`;
  }).join('&') + '&display=swap';
  let l = document.getElementById(id);
  if (l && l.href === href) return;
  if (!l) { l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; document.head.append(l); }
  l.href = href;
}
