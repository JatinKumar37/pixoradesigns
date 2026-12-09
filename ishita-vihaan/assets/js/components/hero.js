import { html, safeUrl } from '../core/dom.js';
import { scratchMarkup } from './scratch.js';
export function heroMarkup(cfg, guest) {
  const c = cfg.couple, r = cfg.reveal;
  return html`
  <section id="home" class="hero" aria-label="${c.bride.first} and ${c.groom.first}">
    <div class="hero-photo"><img src="${safeUrl(r.photo)}" alt="${c.bride.first} and ${c.groom.first}" fetchpriority="high"
      style="--lift:${r.photoLift || '0%'};--fm:${r.photoFocus || '50% 20%'};--fd:${r.photoFocusDesktop || r.photoFocus || '50% 20%'}"></div>
    <div class="hero-text">
      <p class="hero-tag">${r.tagline}</p>
      <h1 class="hero-names"><span>${c.bride.first}</span><i>&amp;</i><span>${c.groom.first}</span></h1>
      ${r.heroLine ? html`<p class="hero-line">${r.heroLine}</p>` : ''}
      <p class="hero-invite">${r.inviteLine}</p>
      ${scratchMarkup(cfg) || html`<p class="hero-date">${r.dateLine}</p>`}
      ${guest ? html`<p class="hero-guest">Dear ${guest}, this invitation is for you</p>` : ''}
      <a class="hero-scroll" href="#welcome" aria-label="Scroll to the invitation"><span></span></a>
    </div>
  </section>`;
}
