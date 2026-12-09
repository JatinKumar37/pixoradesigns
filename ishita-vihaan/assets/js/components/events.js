import { html, safeUrl, icon, $, $$ } from '../core/dom.js';
import { eventStart, eventEnd, fDay, fDate, fTime, fDayNum, fMonth, fDateShort } from '../core/config.js';
import { googleLink, downloadIcs } from '../core/calendar.js';
import { head } from './sections.js';

const okColor = (c) => (/^#[0-9a-f]{3,8}$/i.test(c || '') ? c : '');

export function eventsMarkup(cfg) {
  if (!cfg.events.length) return '';
  const days = [...new Set(cfg.events.map((e) => e.date))];
  return html`
  <section id="events" class="sec events">
    ${head('The celebrations', 'Wedding Events', `${cfg.events.length} celebrations over ${days.length} days`)}
    ${days.length > 1 ? html`<div class="chips fx" role="tablist" aria-label="Filter events by day">
      <button class="chip on" role="tab" aria-selected="true" data-day="all">All days</button>
      ${days.map((d) => { const s = eventStart({ date: d, start: '12:00' }); return html`<button class="chip" role="tab" aria-selected="false" data-day="${d}">${fDay(s).slice(0, 3)} ${fDateShort(s)}</button>`; })}
    </div>` : ''}
    <div class="ev-list">
      ${cfg.events.map((e) => {
        const s = eventStart(e), en = eventEnd(e), acc = okColor(e.theme?.accent) || 'var(--wine)', tint = okColor(e.theme?.tint) || 'var(--cream)';
        return html`
        <article class="ev fx" id="ev-${e.id}" data-date="${e.date}" style="--acc:${acc};--tint:${tint}">
          ${e.photo ? html`<figure class="ev-photo"><img loading="lazy" src="${safeUrl(e.photo)}" alt="${e.name}" style="object-position:${e.focus || '50% 40%'}">
            <span class="ev-date"><b>${fDayNum(s)}</b>${fMonth(s)}</span></figure>` : ''}
          <div class="ev-body">
            <p class="ev-kicker">${icon(e.theme?.motif || 'star')} ${fDay(s)}, ${fDate(s)}</p>
            <h3>${e.name}</h3>
            <p class="ev-time">${icon('clock')} ${fTime(s)}${e.end ? html` – ${fTime(en)}` : ''}</p>
            <p class="ev-venue">${icon('pin')} <span><b>${e.venue}</b><br>${e.address}</span></p>
            ${e.description ? html`<p class="ev-desc">${e.description}</p>` : ''}
            ${e.dressCode?.title ? html`<div class="dress"><p class="dress-t"><span>Dress code</span> ${e.dressCode.title}</p>
              <div class="sw">${(e.dressCode.swatches || []).filter(okColor).map((c) => html`<i style="background:${c}" title="${c}"></i>`)}</div>
              ${e.dressCode.note ? html`<p class="dress-n">${e.dressCode.note}</p>` : ''}</div>` : ''}
            ${(e.instructions || []).length ? html`<ul class="ev-notes">${e.instructions.map((i) => html`<li>${i}</li>`)}</ul>` : ''}
            <div class="ev-actions">
              ${e.mapUrl || e.address ? html`<a class="btn btn-sm" href="${safeUrl(e.mapUrl) || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e.address)}" target="_blank" rel="noopener">${icon('pin')} Map</a>` : ''}
              <a class="btn btn-sm btn-ghost" href="${googleLink(cfg, e)}" target="_blank" rel="noopener">${icon('cal')} Google</a>
              <button class="btn btn-sm btn-ghost" data-ics-one="${e.id}">${icon('down')} .ics</button>
            </div>
          </div>
        </article>`;
      })}
    </div>
  </section>`;
}

export function mountEvents(cfg) {
  const root = $('#events'); if (!root) return;
  $$('.chip', root).forEach((b) => b.addEventListener('click', () => {
    $$('.chip', root).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
    $$('.ev', root).forEach((ev) => { ev.hidden = !(b.dataset.day === 'all' || ev.dataset.date === b.dataset.day); });
  }));
  $$('[data-ics-one]', root).forEach((b) => b.addEventListener('click', () => {
    const e = cfg.events.find((x) => x.id === b.dataset.icsOne); downloadIcs(cfg, [e], `${cfg.meta.id}-${e.id}.ics`);
  }));
}
