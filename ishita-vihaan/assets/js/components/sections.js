// Static content sections rendered from config.
import { html, raw, safeUrl, icon } from '../core/dom.js';
import { imgThumb } from '../core/config.js';

const head = (kicker, title, sub) => html`<header class="sec-head fx"><p class="kicker">${kicker}</p><h2>${title}</h2>${sub ? html`<p class="sub">${sub}</p>` : ''}<span class="rule" aria-hidden="true"></span></header>`;
export { head };

const initials = (n) => String(n).replace(/^(Mrs?|Ms|Dr|Late|Smt|Shri)\.?\s+/i, '').split(/\s+/).map((w) => w[0]).slice(0, 2).join('');

export function welcomeMarkup(cfg, guest) {
  const w = cfg.welcome, c = cfg.couple;
  return html`
  <section id="welcome" class="sec welcome">
    ${head(guest ? `Dear ${guest}` : (w.title || 'Welcome'), 'You are invited', '')}
    <p class="lead fx">${w.message}</p>
    <div class="couple fx">
      <figure class="couple-photo"><img loading="lazy" src="${safeUrl(c.photo)}" alt="${c.bride.first} and ${c.groom.first}" style="object-position:${c.photoFocus || '50% 30%'}"></figure>
      <div class="couple-text">
        <h3 class="script">${c.introTitle}</h3>
        <p>${c.introText}</p>
        ${c.quote ? html`<blockquote>“${c.quote}”</blockquote>` : ''}
        <button class="btn btn-ghost" data-story>${icon('play')} ${cfg.story?.title || 'Our Story in Pictures'}</button>
      </div>
    </div>
    <div class="pair">
      ${[['The Bride', c.bride], ['The Groom', c.groom]].map(([role, p]) => html`
      <article class="person fx">
        ${p.photo ? html`<img class="avatar" loading="lazy" src="${safeUrl(p.photo)}" alt="${p.full}">` : html`<span class="avatar mono" aria-hidden="true">${p.first[0]}</span>`}
        <p class="kicker">${role}</p><h3>${p.full}</h3><p class="parents">${p.parents}</p><p>${p.bio}</p>
        ${p.instagram ? html`<a class="link" href="https://instagram.com/${String(p.instagram).replace(/^@/, '')}" target="_blank" rel="noopener">@${String(p.instagram).replace(/^@/, '')}</a>` : ''}
      </article>`)}
    </div>
  </section>`;
}

export function countdownMarkup(cfg) {
  const k = cfg.countdown; if (!k?.target) return '';
  return html`
  <section id="countdown" class="countdown" aria-label="Countdown">
    <img class="cd-bg" loading="lazy" src="${safeUrl(k.photo)}" alt="" style="object-position:${k.focus || '50% 50%'}">
    <div class="cd-in fx">
      <p class="kicker light">${k.subtitle}</p>
      <h2 class="cd-title">${k.title}</h2>
      <div class="cd-grid" role="timer" aria-live="off">
        ${['Days', 'Hours', 'Minutes', 'Seconds'].map((u) => html`<div class="cd-cell"><b data-u="${u}">--</b><span>${u}</span></div>`)}
      </div>
      <p class="cd-after" hidden></p>
    </div>
  </section>`;
}

export function familyMarkup(cfg) {
  const f = cfg.family; if (!f) return '';
  return html`
  <section id="family" class="sec family">
    ${head(f.subtitle || 'Our families', f.title || 'With the blessings of', '')}
    ${f.photo ? html`<figure class="family-photo fx"><img loading="lazy" src="${safeUrl(f.photo)}" alt="Our families" style="object-position:${f.photoFocus || '50% 40%'}"></figure>` : ''}
    <div class="sides">
      ${(f.sides || []).map((s) => html`
      <article class="side fx">
        <h3>${s.title}</h3>${s.surname ? html`<p class="script surname">${s.surname}</p>` : ''}
        <ul>${(s.members || []).map((m) => html`<li>
          ${m.photo ? html`<img loading="lazy" src="${safeUrl(m.photo)}" alt="">` : html`<span class="mono-sm" aria-hidden="true">${initials(m.name)}</span>`}
          <span><b>${m.name}</b><small>${m.relation}</small></span></li>`)}</ul>
      </article>`)}
    </div>
    ${f.blessing ? html`<p class="blessing fx">${f.blessing}</p>` : ''}
  </section>`;
}

export function venueMarkup(cfg) {
  const v = cfg.venue; if (!v) return '';
  const mq = encodeURIComponent(v.mapQuery || v.address || v.name);
  return html`
  <section id="venue" class="sec venue">
    ${head('Getting there', v.title || 'The Venue', v.intro)}
    <div class="venue-card fx">
      <figure><img loading="lazy" src="${safeUrl(v.photo)}" alt="${v.name}" style="object-position:${v.photoFocus || '50% 50%'}"></figure>
      <div class="venue-info">
        <h3>${v.name}</h3><p>${v.address}</p>
        <div class="btns"><a class="btn" href="${safeUrl(v.mapUrl) || `https://www.google.com/maps/search/?api=1&query=${mq}`}" target="_blank" rel="noopener">${icon('pin')} Open in Google Maps</a>
        <a class="btn btn-ghost" href="https://www.google.com/maps/dir/?api=1&destination=${mq}" target="_blank" rel="noopener">${icon('route')} Directions</a></div>
      </div>
    </div>
    <div class="map fx" data-map="${mq}"><button class="btn btn-ghost" data-loadmap>${icon('pin')} Show the map</button></div>
    <div class="dir-grid">
      ${(v.directions || []).map((d) => html`<article class="dir fx">${icon(d.mode || 'car')}<h4>${d.title}</h4><p>${d.text}</p></article>`)}
      ${v.parking ? html`<article class="dir fx">${icon('parking')}<h4>Parking & shuttles</h4><p>${v.parking}</p></article>` : ''}
    </div>
    ${(v.stays || []).length ? html`<h3 class="h3c fx">Where you'll stay</h3>
    <div class="stays">${v.stays.map((s) => html`<article class="stay fx">
      ${s.photo ? html`<img loading="lazy" src="${safeUrl(imgThumb(s.photo))}" alt="${s.name}">` : ''}
      <div><h4>${s.name}</h4><p>${s.note}</p>${s.url ? html`<a class="link" href="${safeUrl(s.url)}" target="_blank" rel="noopener">View stay</a>` : ''}</div></article>`)}</div>` : ''}
  </section>`;
}

export function faqMarkup(cfg) {
  if (!cfg.faq?.length) return '';
  return html`<section id="faq" class="sec faq">${head('Good to know', 'Questions & answers', '')}
    <div class="faq-list">${cfg.faq.map((f) => html`<details class="fx"><summary>${f.q}${icon('plus')}</summary><p>${f.a}</p></details>`)}</div></section>`;
}

export function contactShareMarkup(cfg) {
  const msg = encodeURIComponent(`Hello! I have a question about ${cfg.couple.bride.first} & ${cfg.couple.groom.first}'s wedding.`);
  return html`
  <section id="share" class="sec share">
    ${head('Keep in touch', 'Save the date & share', '')}
    <div class="share-grid">
      <button class="tile fx" data-ics>${icon('cal')}<b>Save the date</b><small>All events · Apple, Outlook, Google</small></button>
      <a class="tile fx" data-gcal href="#" target="_blank" rel="noopener">${icon('cal')}<b>Google Calendar</b><small>Add the wedding day</small></a>
      <button class="tile fx" data-pdf>${icon('doc')}<b>Invitation PDF</b><small>Print or forward</small></button>
      <button class="tile fx" data-share>${icon('share')}<b>Share the invite</b><small>WhatsApp & more</small></button>
      <button class="tile fx" data-hashtag>${icon('hash')}<b>${cfg.share?.hashtag}</b><small>Tap to copy the hashtag</small></button>
    </div>
    ${(cfg.contacts || []).length ? html`<h3 class="h3c fx">Contact the family</h3>
    <div class="contacts">${cfg.contacts.map((p) => html`<article class="contact fx"><div><b>${p.name}</b><small>${p.role}</small></div>
      <a class="btn btn-wa" href="https://wa.me/${String(p.phone).replace(/\D/g, '')}?text=${msg}" target="_blank" rel="noopener" aria-label="WhatsApp ${p.name}">${icon('wa')} WhatsApp</a>
      <a class="btn btn-ghost btn-icon" href="tel:${String(p.phone).replace(/[^\d+]/g, '')}" aria-label="Call ${p.name}">${icon('phone')}</a></article>`)}</div>` : ''}
  </section>`;
}

export function footerMarkup(cfg) {
  const c = cfg.couple;
  return html`<footer class="foot"><p class="script">${c.bride.first} &amp; ${c.groom.first}</p><p>${cfg.footer?.note}</p>
    <p class="hashtag">${cfg.share?.hashtag}</p><p class="credit">${cfg.footer?.credit}</p></footer>`;
}
