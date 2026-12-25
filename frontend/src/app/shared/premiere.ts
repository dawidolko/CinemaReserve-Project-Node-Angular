/* A calendar file with the first day of a film, made in the browser. */
import { I18n } from '../core/i18n/i18n';
import { Film } from '../core/types';

export const downloadPremiere = (film: Film, i18n: I18n) => {
  const day = film.premiereDate!.replaceAll('-', '');
  const next = new Date(Date.parse(film.premiereDate!) + 86400000).toISOString().slice(0, 10).replaceAll('-', '');
  const title = i18n.t('soon.event', { film: i18n.pick(film, 'title') }).replace(/[\\;,]/g, '\\$&');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CinemaReserve//Premieres//EN', 'BEGIN:VEVENT', `UID:${film.slug}-${day}@cinemareserve`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`, `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${next}`, `SUMMARY:${title}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P1D', `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '',
  ];
  const address = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
  Object.assign(document.createElement('a'), { href: address, download: `${film.slug}.ics` }).click();
  setTimeout(() => URL.revokeObjectURL(address), 1000);
};
