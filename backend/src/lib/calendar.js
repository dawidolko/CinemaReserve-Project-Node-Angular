/* A calendar file of one booking (RFC 5545): the film, the hall and the seats, with a reminder two hours before. */
const { endOf } = require('./programme');

const stamp = (date) => new Date(date).toISOString().replace(/[-:]|\.\d{3}/g, '');
const escape = (text) => String(text).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

/* Lines longer than 75 bytes continue on the next one after a space. */
const fold = (line) => {
  const out = [];
  let part = '';
  for (const letter of line) {
    if (Buffer.byteLength(part + letter) > 73) {
      out.push(part);
      part = ' ';
    }
    part += letter;
  }
  return [...out, part].join('\r\n');
};

const WORDS = {
  pl: { row: 'rząd', seat: 'miejsce', code: 'Kod biletu' },
  en: { row: 'row', seat: 'seat', code: 'Ticket code' },
};

const calendar = (booking, lang) => {
  const { Screening: screening } = booking;
  const { Movie: movie, Hall: hall, Event: event } = screening;
  const words = WORDS[lang];
  const film = (lang === 'pl' && movie.titlePl) || movie.title;
  const title = event?.kind === 'marathon' ? event[lang === 'pl' ? 'titlePl' : 'titleEn'] : film;
  const seats = booking.Reservations.map(({ Seat: seat }) => `${words.row} ${seat.row}, ${words.seat} ${seat.number}`).join('; ');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CinemaReserve//Tickets//EN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${booking.code}@cinemareserve`, `DTSTAMP:${stamp(booking.paidAt || Date.now())}`,
    `DTSTART:${stamp(screening.startTime)}`, `DTEND:${stamp(endOf(screening, movie))}`,
    `SUMMARY:${escape(title)}`, `LOCATION:${escape(`${hall.Cinema?.name || ''}, ${hall.name}, ${hall.Cinema?.address || ''}`)}`,
    `DESCRIPTION:${escape(`${seats}\n${words.code}: ${booking.code}`)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT2H', `DESCRIPTION:${escape(title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
};

module.exports = { calendar };
