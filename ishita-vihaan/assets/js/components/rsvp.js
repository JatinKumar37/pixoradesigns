// RSVP: validated form → store.submitRsvp() (Supabase or local demo storage).
// One reply per mobile number; changing a reply needs the reference number.
import { html, esc, icon, $, $$, toast, copyText } from '../core/dom.js';
import { at, fDate, fTime, eventStart } from '../core/config.js';
import { cleanRsvp, rsvpErrors, submitRsvp, storeMode, normalisePhone, weddingId } from '../core/store.js';
import { downloadIcs } from '../core/calendar.js';
import { head } from './sections.js';

const refKey = (phone) => `wk-myref:${weddingId()}:${normalisePhone(phone)}`;
const lastKey = () => `wk-mylast:${weddingId()}`;

export function rsvpMarkup(cfg, guest) {
  const r = cfg.rsvp; if (!r?.enabled) return '';
  const closed = r.deadline && Date.now() > at(r.deadline, '23:59').getTime();
  return html`
  <section id="rsvp" class="sec rsvp">
    ${head('Will you join us?', r.title || 'RSVP', r.note)}
    <div class="rsvp-card fx">
    ${closed ? html`<p class="closed">RSVPs closed on ${fDate(at(r.deadline))}. Please contact the family on WhatsApp for any changes.</p>` : html`
      <form id="rsvp-form" novalidate>
        <fieldset class="seg"><legend class="sr">Your reply</legend>
          <label><input type="radio" name="attending" value="yes" checked><span>${icon('heart')} Joyfully accept</span></label>
          <label><input type="radio" name="attending" value="no"><span>${icon('petal')} Regretfully decline</span></label>
        </fieldset>
        <div class="f-row">
          <label class="f"><span>Full name *</span><input name="name" autocomplete="name" required maxlength="80" value="${guest && !/family|&|and/i.test(guest) ? guest : ''}" aria-describedby="e-name"><small class="err" id="e-name"></small></label>
          <label class="f"><span>Mobile number *</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="18" placeholder="98765 43210" aria-describedby="e-phone"><small class="err" id="e-phone"></small></label>
        </div>
        ${r.askEmail !== false ? html`<label class="f"><span>Email <em>(optional)</em></span><input name="email" type="email" autocomplete="email" maxlength="120" aria-describedby="e-email"><small class="err" id="e-email"></small></label>` : ''}
        <div class="if-yes">
          <div class="f"><span id="l-guests">Number attending (including you)</span>
            <div class="stepper" role="group" aria-labelledby="l-guests"><button type="button" data-step="-1" aria-label="Fewer guests">−</button>
              <output name="guestsOut" aria-live="polite">1</output><button type="button" data-step="1" aria-label="More guests">+</button></div>
            <input type="hidden" name="guests" value="1"></div>
          <div class="companions"></div>
          <fieldset class="f"><legend>Which celebrations will you attend? *</legend>
            <div class="checks">${cfg.events.map((e) => html`<label class="check" style="--acc:${e.theme?.accent || 'var(--wine)'}"><input type="checkbox" name="events" value="${e.id}" checked><span>${e.name}<small>${fDate(eventStart(e)).replace(/ \d{4}$/, '')}</small></span></label>`)}</div>
            <small class="err" id="e-events"></small></fieldset>
          <fieldset class="f"><legend>Dietary preference</legend>
            <div class="checks pills">${(r.dietaryOptions || []).map((d, k) => html`<label class="check"><input type="radio" name="dietary" value="${d}" ${k === 0 ? 'checked' : ''}><span>${d}</span></label>`)}</div></fieldset>
          <label class="f"><span>Special requirements <em>(travel dates, accessibility, allergies…)</em></span><textarea name="requirements" rows="3" maxlength="500"></textarea></label>
        </div>
        <label class="f"><span>A note for the couple <em>(optional)</em></span><textarea name="message" rows="2" maxlength="500"></textarea></label>
        <div class="dup" hidden>
          <p><b>This mobile number has already replied.</b> To change that reply, enter the reference number you received (for example ${esc(r.refPrefix || 'RSVP')}-AB12CD).</p>
          <label class="f"><span>Reference number</span><input name="ref" autocomplete="off" maxlength="16"></label>
        </div>
        <p class="form-err" role="alert"></p>
        <button class="btn btn-lg" type="submit"><span>Send my reply</span></button>
        ${storeMode() === 'local' ? html`<p class="demo-note">${icon('info')} Demo mode: replies are saved in this browser only, and the admin page on this device can see them. Connect Supabase (see README) to collect real replies.</p>` : html`<p class="demo-note">${icon('lock')} Your details are shared only with the couple's families.</p>`}
      </form>`}
      <div class="rsvp-done" hidden tabindex="-1"></div>
    </div>
  </section>`;
}

export function mountRsvp(cfg, guest) {
  const f = $('#rsvp-form'); if (!f) return;
  const r = cfg.rsvp, max = Math.max(1, r.maxGuests || 6), done = $('.rsvp-done');
  const comp = $('.companions', f), out = f.guestsOut, hidden = f.guests;
  const setGuests = (n) => {
    n = Math.min(max, Math.max(1, n)); hidden.value = n; out.value = n;
    const have = $$('input', comp).map((i) => i.value);
    comp.innerHTML = n > 1 ? `<p class="f-lbl">Names of those joining you</p>` + Array.from({ length: n - 1 }, (_, k) => `<label class="f"><span class="sr">Guest ${k + 2} name</span><input name="companion" maxlength="80" placeholder="Guest ${k + 2} name" value="${esc(have[k] || '')}"></label>`).join('') : '';
  };
  $$('[data-step]', f).forEach((b) => b.addEventListener('click', () => setGuests(+hidden.value + +b.dataset.step)));
  const sync = () => f.classList.toggle('no', f.attending.value === 'no');
  $$('[name=attending]', f).forEach((x) => x.addEventListener('change', sync));
  f.phone.addEventListener('input', () => { $('.dup', f).hidden = true; });
  const showErr = (errs) => {
    ['name', 'phone', 'email', 'events'].forEach((k) => {
      const e = $('#e-' + k); if (e) e.textContent = errs[k] || '';
      const inp = f.elements[k]; if (inp && inp.setAttribute) inp.setAttribute('aria-invalid', errs[k] ? 'true' : 'false');
    });
    const first = Object.keys(errs)[0]; if (first) (f.elements[first]?.focus ? f.elements[first] : $('#e-' + first))?.focus?.();
  };
  // restore a previous reply from this device so the guest can edit it
  try { const prev = JSON.parse(localStorage.getItem(lastKey()) || 'null'); if (prev) showDone(cfg, prev.rec, prev.ref, prev.status, true); } catch {}

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    const rec = cleanRsvp({
      name: fd.get('name'), phone: fd.get('phone'), email: fd.get('email'), attending: fd.get('attending'), guests: fd.get('guests'),
      companions: fd.getAll('companion'), events: fd.getAll('events'), dietary: fd.get('dietary'), requirements: fd.get('requirements'),
      message: fd.get('message'), guest_param: guest,
    }, max);
    const errs = rsvpErrors(rec); showErr(errs); if (Object.keys(errs).length) return;
    const btn = $('button[type=submit]', f), ferr = $('.form-err', f);
    btn.disabled = true; btn.classList.add('busy'); ferr.textContent = '';
    try {
      const ref = (fd.get('ref') || '').trim() || localStorage.getItem(refKey(rec.phone)) || '';
      const res = await submitRsvp(rec, { prefix: r.refPrefix, updateRef: ref || undefined });
      if (res.status === 'duplicate') {
        const d = $('.dup', f); d.hidden = false; f.ref.focus();
        ferr.textContent = ref ? 'That reference number does not match this mobile number.' : 'Please add your reference number to update your earlier reply.';
        return;
      }
      localStorage.setItem(refKey(rec.phone), res.ref);
      localStorage.setItem(lastKey(), JSON.stringify({ rec, ref: res.ref, status: res.status }));
      showDone(cfg, rec, res.ref, res.status);
    } catch (err) {
      ferr.textContent = `Sorry, your reply could not be saved: ${err.message}. Please try again, or message the family on WhatsApp.`;
    } finally { btn.disabled = false; btn.classList.remove('busy'); }
  });

  function showDone(cfg, rec, ref, status, restored = false) {
    const first = rec.name.split(' ')[0], yes = rec.attending;
    const evs = cfg.events.filter((e) => rec.events.includes(e.id));
    done.innerHTML = html`
      <div class="done-ico" aria-hidden="true">${icon(yes ? 'heart' : 'petal')}</div>
      <p class="kicker">${restored ? 'Your reply' : status === 'updated' ? 'Reply updated' : 'Reply received'}</p>
      <h3 class="script">Thank you, ${first}</h3>
      <p class="done-t">${yes ? r.acceptTitle : r.regretTitle}</p>
      <p>${yes ? r.acceptMessage : r.regretMessage}</p>
      ${yes ? html`<ul class="done-sum"><li><b>${rec.guests}</b> ${rec.guests > 1 ? 'guests' : 'guest'}${rec.companions.length ? html` — you, ${rec.companions.join(', ')}` : ''}</li>
        ${evs.map((e) => html`<li style="--acc:${e.theme?.accent || 'var(--wine)'}">${e.name}<small>${fDate(eventStart(e))} · ${fTime(eventStart(e))}</small></li>`)}</ul>` : ''}
      <div class="ref"><span>Reference number</span><b>${ref}</b><button class="btn btn-sm btn-ghost" data-copyref>${icon('copy')} Copy</button></div>
      <div class="btns">${yes && evs.length ? html`<button class="btn" data-myics>${icon('cal')} Add my events to calendar</button>` : ''}
        <button class="btn btn-ghost" data-edit>${icon('edit')} Change my reply</button></div>`.toString();
    f.hidden = true; done.hidden = false; if (!restored) { done.focus(); done.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    $('[data-copyref]', done).onclick = async () => toast((await copyText(ref)) ? 'Reference number copied' : ref);
    const mi = $('[data-myics]', done); if (mi) mi.onclick = () => downloadIcs(cfg, evs, `${cfg.meta.id}-my-events.ics`);
    $('[data-edit]', done).onclick = () => {
      f.hidden = false; done.hidden = true;
      f.name.value = rec.name; f.phone.value = rec.phone; if (f.email) f.email.value = rec.email || '';
      $$(`[name=attending]`, f).forEach((x) => { x.checked = x.value === (yes ? 'yes' : 'no'); }); sync();
      setGuests(rec.guests || 1); $$('input[name=companion]', f).forEach((x, k) => { x.value = rec.companions[k] || ''; });
      $$('input[name=events]', f).forEach((x) => { x.checked = rec.events.includes(x.value) || !yes; });
      $$('input[name=dietary]', f).forEach((x) => { x.checked = x.value === rec.dietary; });
      f.requirements.value = rec.requirements || ''; f.message.value = rec.message || ''; f.ref.value = ref;
      f.name.focus();
    };
  }
}
