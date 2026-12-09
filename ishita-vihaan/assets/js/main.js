// Entry point: load config → theme → render sections → wire up interactions.
import { $, $$, toast, copyText, observeReveal, html } from './core/dom.js';
import { loadConfig, setZone, guestName } from './core/config.js';
import { applyTheme } from './core/theme.js';
import { setWeddingId } from './core/store.js';
import { startMusic, stopMusic, isPlaying } from './core/music.js';
import { googleLink, downloadIcs, download } from './core/calendar.js';
import { invitationPdf } from './core/pdf.js';
import { revealMarkup, mountReveal } from './components/reveal.js';
import { heroMarkup } from './components/hero.js';
import { palaceMarkup, usePalace } from './components/palace-ui.js';
import { welcomeMarkup, countdownMarkup, familyMarkup, venueMarkup, faqMarkup, contactShareMarkup, footerMarkup } from './components/sections.js';
import { eventsMarkup, mountEvents } from './components/events.js';
import { galleryMarkup, mountGallery } from './components/gallery.js';
import { openStory } from './components/story.js';
import { rsvpMarkup, mountRsvp } from './components/rsvp.js';
import { wishesMarkup, mountWishes } from './components/wishes.js';
import { mountCountdown } from './components/countdown.js';
import { mountScratch } from './components/scratch.js';
import { navMarkup, mountNav } from './components/nav.js';

async function boot() {
  let loaded;
  try { loaded = await loadConfig(); }
  catch (e) { return fail(e); }
  const { cfg, source, problems } = loaded;
  setZone(cfg); setWeddingId(cfg.meta.id); applyTheme(cfg.theme);
  document.documentElement.lang = cfg.meta.lang || 'en';
  const guest = guestName();
  document.title = guest ? `${guest} — ${cfg.meta.title}` : cfg.meta.title;

  const palace = usePalace(cfg) && !new URLSearchParams(location.search).has('noreveal');
  $('#app').innerHTML = html`
    ${palace ? palaceMarkup(cfg, guest) : revealMarkup(cfg, guest)}
    ${navMarkup(cfg)}
    <main id="main">
      ${heroMarkup(cfg, guest)}
      ${welcomeMarkup(cfg, guest)}
      ${countdownMarkup(cfg)}
      ${eventsMarkup(cfg)}
      ${galleryMarkup(cfg)}
      ${familyMarkup(cfg)}
      ${venueMarkup(cfg)}
      ${rsvpMarkup(cfg, guest)}
      ${wishesMarkup(cfg)}
      ${faqMarkup(cfg)}
      ${contactShareMarkup(cfg)}
    </main>
    ${footerMarkup(cfg)}
    ${source === 'draft' ? html`<div class="draft-flag">Preview of the admin draft${problems.length ? ` · ${problems.length} config issue(s)` : ''}</div>` : ''}`.toString();

  mountNav(); mountEvents(cfg); mountGallery(cfg); mountRsvp(cfg, guest); mountWishes(cfg); mountCountdown(cfg); mountScratch(cfg);
  wireActions(cfg);
  observeReveal();
  // Wait for the couple photo before removing the loader (at most 4 s).
  const img = $('.hero-photo img');
  await Promise.race([img?.decode ? img.decode().catch(() => {}) : Promise.resolve(), new Promise((r) => setTimeout(r, 4000))]);
  const hideLoader = () => { $('#loader')?.classList.add('gone'); setTimeout(() => $('#loader')?.remove(), 900); };
  if (new URLSearchParams(location.search).has('noreveal')) { hideLoader(); $('#reveal')?.remove(); document.body.classList.add('revealed'); afterOpen(cfg); return; }
  if (palace) {
    document.documentElement.classList.add('locked');
    const revealed = () => { document.documentElement.classList.remove('locked'); document.body.classList.add('revealed'); afterOpen(cfg); };
    let ok = false;
    try { const m = await import('./palace/palace.js'); ok = await m.mountPalace($('#palace'), cfg, revealed); }
    catch (e) { console.warn('3D entrance unavailable, using the envelope instead:', e); }
    if (!ok) { // graceful fallback: the envelope reveal
      $('#palace')?.remove(); document.documentElement.classList.remove('locked');
      $('#app').insertAdjacentHTML('afterbegin', revealMarkup(cfg, guest).toString());
      hideLoader(); mountReveal(() => afterOpen(cfg)); return;
    }
    hideLoader(); return;
  }
  hideLoader(); mountReveal(() => afterOpen(cfg));
}

function afterOpen(cfg) {
  const mb = $('#music-btn');
  if (cfg.music?.enabled !== false) { mb.hidden = false; mb.classList.add('hint'); setTimeout(() => mb.classList.remove('hint'), 6000); }
  if (location.hash && location.hash.length > 1 && location.hash !== '#home') setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView(), 60);
}

function wireActions(cfg) {
  // Music only ever starts from a tap on this button.
  const mb = $('#music-btn');
  const set = (on) => { mb.classList.toggle('on', on); mb.setAttribute('aria-pressed', on); mb.setAttribute('aria-label', on ? 'Pause music' : 'Play music'); };
  mb.onclick = async () => {
    mb.classList.remove('hint');
    if (isPlaying()) { stopMusic(); set(false); return; }
    try { await startMusic(cfg.music?.src || ''); set(true); }
    catch { toast('Music could not start on this device.'); set(false); }
  };
  document.addEventListener('music:paused', () => set(false));

  $$('[data-story]').forEach((b) => b.addEventListener('click', () => openStory(cfg)));
  const main = cfg.events.find((e) => e.type === 'wedding') || cfg.events[0];
  const gc = $('[data-gcal]'); if (gc && main) gc.href = googleLink(cfg, main); else gc?.remove();
  $('[data-ics]')?.addEventListener('click', () => downloadIcs(cfg, cfg.events));
  $('[data-pdf]')?.addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true; toast('Preparing your invitation…');
    try { download(`${cfg.meta.id}-invitation.pdf`, await invitationPdf(cfg)); }
    catch (err) { toast('Sorry, the PDF could not be created: ' + err.message); }
    finally { b.disabled = false; }
  });
  const url = cfg.meta.siteUrl || location.origin + location.pathname;
  $('[data-share]')?.addEventListener('click', async () => {
    const text = cfg.share?.whatsappText || 'You are invited!';
    if (navigator.share) { try { await navigator.share({ title: cfg.meta.title, text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`, '_blank', 'noopener');
  });
  $('[data-hashtag]')?.addEventListener('click', async () => toast((await copyText(cfg.share.hashtag)) ? `${cfg.share.hashtag} copied` : cfg.share.hashtag));
  // The map loads only when asked (privacy + speed).
  $('[data-loadmap]')?.addEventListener('click', (e) => {
    const box = e.currentTarget.parentElement;
    box.innerHTML = `<iframe title="Map of the venue" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${box.dataset.map}&output=embed"></iframe>`;
  });
}

function fail(e) {
  console.error(e);
  $('#loader')?.remove();
  $('#app').innerHTML = `<div class="fatal"><h1>We couldn't open this invitation</h1><p>${String(e.message).replace(/[<>&]/g, '')}</p><p>If you opened index.html straight from your computer, serve the folder with a web server instead (see README).</p></div>`;
}

boot();
