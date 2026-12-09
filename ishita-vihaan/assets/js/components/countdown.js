import { $ } from '../core/dom.js';
import { at } from '../core/config.js';
// Live countdown that turns into a celebration message once the moment has passed.
export function mountCountdown(cfg) {
  const root = $('#countdown'); if (!root) return;
  const [d, t] = cfg.countdown.target.split('T'), target = at(d, t || '00:00').getTime();
  const cells = Object.fromEntries([...root.querySelectorAll('[data-u]')].map((b) => [b.dataset.u, b]));
  const pad = (n) => String(n).padStart(2, '0');
  const tick = () => {
    const ms = target - Date.now();
    if (ms <= 0) {
      root.classList.add('done');
      root.querySelector('.cd-title').textContent = cfg.countdown.afterTitle || 'Just married!';
      const p = root.querySelector('.cd-after'); p.textContent = cfg.countdown.afterMessage || ''; p.hidden = false;
      root.querySelector('.cd-grid').hidden = true; return;
    }
    const s = Math.floor(ms / 1000);
    cells.Days.textContent = Math.floor(s / 86400); cells.Hours.textContent = pad(Math.floor(s / 3600) % 24);
    cells.Minutes.textContent = pad(Math.floor(s / 60) % 60); cells.Seconds.textContent = pad(s % 60);
    setTimeout(tick, 1000 - (Date.now() % 1000));
  };
  tick();
}
