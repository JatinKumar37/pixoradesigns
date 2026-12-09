import { html, esc, icon, $, toast } from '../core/dom.js';
import { listWishes, addWish, storeMode } from '../core/store.js';
import { head } from './sections.js';

export function wishesMarkup(cfg) {
  const w = cfg.wishes; if (!w?.enabled) return '';
  return html`<section id="wishes" class="sec wishes">${head('Blessings', w.title || 'Wishes', '')}
    <form id="wish-form" class="wish-form fx" novalidate>
      <label class="f"><span>Your name</span><input name="name" maxlength="60" required autocomplete="name"></label>
      <label class="f"><span>Your wish</span><textarea name="message" rows="3" maxlength="400" required></textarea></label>
      <p class="form-err" role="alert"></p>
      <button class="btn" type="submit">${icon('heart')} Send wishes</button>
      ${storeMode() === 'local' ? html`<p class="demo-note">${icon('info')} Demo mode: wishes are saved in this browser only.</p>` : ''}
    </form>
    <div class="wish-wall" aria-live="polite"></div></section>`;
}

export async function mountWishes(cfg) {
  const f = $('#wish-form'); if (!f) return;
  const wall = $('.wish-wall');
  const render = async () => {
    try {
      const list = await listWishes(cfg.wishes.seed || []);
      wall.innerHTML = list.slice(0, 30).map((w) => `<figure class="wish"><blockquote>“${esc(w.message)}”</blockquote><figcaption>— ${esc(w.name)}</figcaption></figure>`).join('');
    } catch (e) { wall.innerHTML = `<p class="muted">Wishes could not be loaded right now.</p>`; }
  };
  render();
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const err = $('.form-err', f), b = $('button', f);
    b.disabled = true; err.textContent = '';
    try { await addWish(f.name.value, f.message.value); f.reset(); toast('Thank you! Your wishes have been sent 💛'); render(); }
    catch (x) { err.textContent = x.message; } finally { b.disabled = false; }
  });
}
