// "Save the date": Google Calendar links and a downloadable .ics file for every event.
import { eventStart, eventEnd } from './config.js';

const utc = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsEsc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
const fold = (line) => line.match(/.{1,73}/g).join('\r\n ');

export function googleLink(cfg, e) {
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${e.name} · ${cfg.couple.bride.first} & ${cfg.couple.groom.first}`,
    dates: `${utc(eventStart(e))}/${utc(eventEnd(e))}`,
    details: `${e.description || ''}\n\nDress code: ${e.dressCode?.title || ''}\n${cfg.meta.siteUrl || location.href.split('?')[0]}`,
    location: [e.venue, e.address].filter(Boolean).join(', '),
    ctz: cfg.meta.timezone || 'Asia/Kolkata',
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

export function icsText(cfg, events) {
  const now = utc(new Date());
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Kit//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsEsc(cfg.couple.bride.first + ' & ' + cfg.couple.groom.first)}`];
  events.forEach((e) => {
    L.push('BEGIN:VEVENT', `UID:${cfg.meta.id}-${e.id}@wedding-kit`, `DTSTAMP:${now}`,
      `DTSTART:${utc(eventStart(e))}`, `DTEND:${utc(eventEnd(e))}`,
      `SUMMARY:${icsEsc(`${e.name} · ${cfg.couple.bride.first} & ${cfg.couple.groom.first}`)}`,
      `LOCATION:${icsEsc([e.venue, e.address].filter(Boolean).join(', '))}`,
      `DESCRIPTION:${icsEsc(`${e.description || ''}\nDress code: ${e.dressCode?.title || ''}`)}`,
      'BEGIN:VALARM', 'TRIGGER:-PT3H', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(e.name)}`, 'END:VALARM', 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n');
}

export function download(name, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export const downloadIcs = (cfg, events, name) => download(name || `${cfg.meta.id}.ics`, icsText(cfg, events), 'text/calendar;charset=utf-8');
