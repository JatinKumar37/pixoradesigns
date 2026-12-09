// Navigation: desktop top bar, mobile bottom bar + full menu sheet, active-section highlighting.
import { html, icon, $, $$ } from '../core/dom.js';

const LABELS = { home: ['Home', 'home'], welcome: ['Invitation', 'heart'], events: ['Events', 'cal'], gallery: ['Gallery', 'image'], family: ['Family', 'users'], venue: ['Venue', 'pin'], rsvp: ['RSVP', 'mail'], wishes: ['Wishes', 'petal'], faq: ['FAQ', 'info'], share: ['Save the date', 'share'] };

export function navMarkup(cfg) {
  const want = ['home', ...(cfg.nav?.sections || Object.keys(LABELS)), 'share'].filter((s, i, a) => LABELS[s] && a.indexOf(s) === i);
  const c = cfg.couple;
  return html`
  <header class="topbar" id="topbar">
    <a class="brand" href="#home" aria-label="Back to top">${c.bride.first[0]}<i>&amp;</i>${c.groom.first[0]}</a>
    <nav class="toplinks" aria-label="Sections">${want.filter((s) => s !== 'home').map((s) => html`<a href="#${s}" data-nav="${s}">${LABELS[s][0]}</a>`)}</nav>
    <button class="music-btn" id="music-btn" aria-pressed="false" aria-label="Play music" hidden><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="mlabel">Music</span></button>
  </header>
  <nav class="bottombar" aria-label="Quick navigation">
    ${['home', 'events', 'gallery', 'rsvp'].filter((s) => want.includes(s)).map((s) => html`<a href="#${s}" data-nav="${s}">${icon(LABELS[s][1])}<span>${LABELS[s][0]}</span></a>`)}
    <button id="menu-btn" aria-expanded="false" aria-controls="menu-sheet">${icon('menu')}<span>More</span></button>
  </nav>
  <div class="sheet" id="menu-sheet" hidden>
    <div class="sheet-in" role="dialog" aria-modal="true" aria-label="All sections">
      <p class="script">${c.bride.first} &amp; ${c.groom.first}</p>
      <div class="sheet-grid">${want.map((s) => html`<a href="#${s}">${icon(LABELS[s][1])}<span>${LABELS[s][0]}</span></a>`)}</div>
      <button class="btn btn-ghost" data-close-sheet>Close</button>
    </div>
  </div>`;
}

export function mountNav() {
  const sheet = $('#menu-sheet'), mb = $('#menu-btn');
  const toggle = (on) => { sheet.hidden = !on; mb.setAttribute('aria-expanded', on); document.documentElement.classList.toggle('locked', on); if (on) $('a', sheet).focus(); };
  mb.onclick = () => toggle(sheet.hidden);
  sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('a,[data-close-sheet]')) toggle(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) toggle(false); });
  const top = $('#topbar');
  const onScroll = () => top.classList.toggle('solid', scrollY > innerHeight * 0.6);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const links = $$('[data-nav]');
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((l) => l.classList.toggle('on', l.dataset.nav === e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach((s) => io.observe(s));
}
