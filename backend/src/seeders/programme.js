/*
 * The programme of the sample data: seven days back, for the panel, and fourteen ahead. Each hall gets films one after
 * another with adverts and cleaning between them, so the rule of the planner holds here too. The same numbers come out
 * for the same day, because chance is a generator with a fixed start.
 */
const { ADS, CLEANING, DAYS } = require('../lib/programme');
const { addDays, at, weekdayOf } = require('../lib/time');

const DAYS_BACK = 7;

/* mulberry32: small, quick and always the same. */
const random = (seed) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

const minutesOf = (film, bySlug) => film.duration + (film.shownWith || '').split(',').filter(Boolean).reduce((sum, slug) => sum + bySlug.get(slug).duration, 0);

/* A showing with adverts in front starts on a five. */
const next = (minute) => Math.ceil(minute / 5) * 5;

const plan = ({ halls, films, events, today }) => {
  const bySlug = new Map(films.map((film) => [film.slug, film]));
  const showing = films.filter((film) => !film.opensIn);
  const open = showing.filter((film) => film.series === 'open');
  const classic = showing.filter((film) => film.series === 'classic');
  const event = Object.fromEntries(events.map((one) => [one.kind, one]));
  const marathon = open.filter((film) => film.shownWith);
  const rows = [];

  for (let offset = -DAYS_BACK; offset < DAYS; offset += 1) {
    const date = addDays(today, offset);
    const weekday = weekdayOf(date);
    const weekend = weekday >= 6;
    const dayNumber = Math.round(Date.parse(date) / 86400000);

    halls.forEach((hall, index) => {
      const chance = random(dayNumber * 1000 + index);
      const add = (film, minute, extra = {}) => {
        const minutes = extra.minutes ?? minutesOf(film, bySlug);
        const dubbed = film.versions.includes('dubbing') && minute < 17 * 60;
        const three = !extra.eventId && film.formats.includes('3D') && hall.formats.includes('3D') && minute < 18 * 60;
        const base = minutes < 60 ? 16 : 24;
        const price = base + (hall.large ? 4 : 0) + (three ? 4 : 0) + (weekend || weekday === 5 ? 3 : 0);
        rows.push({
          movieId: film.id, hallId: hall.id, startTime: at(date, minute), minutes, price, format: three ? '3D' : '2D',
          version: dubbed ? 'dubbing' : film.versions.split(',')[0], eventId: null, film, hall, date, minute, offset, ...extra,
        });
        return next(minute + ADS + minutes + CLEANING);
      };

      const first = hall.first;
      let minute = (weekend ? 10 * 60 : 12 * 60) + index % 4 * 15;
      if (first && weekday >= 2 && weekday <= 4) {
        const school = event.school.list[(dayNumber + hall.cinema) % event.school.list.length];
        minute = Math.max(minute, add(school, 9 * 60, { eventId: event.school.id, price: 14 }));
      }
      /* The evening of the large halls: the classic of the day, on Saturday all short films in one go. */
      const evening = hall.second ? 19 * 60 + 15 : null;
      const long = first && weekday === 6 ? 19 * 60 : null;
      const pool = hall.small ? [...classic, ...classic, ...open] : [...open, ...open, ...classic];
      let at0 = Math.floor(chance() * pool.length);
      const used = new Set();
      while (minute <= 21 * 60 + 45) {
        const late = minute >= 20 * 60 + 30;
        const stop = [evening, long].find((time) => time && minute <= time);
        const fits = (film) => !used.has(film.slug) && !(late && film.ageFrom < 7)
          && (!stop || next(minute + ADS + minutesOf(film, bySlug) + CLEANING) <= stop);
        let film;
        for (let tries = 0; tries < pool.length && !film; tries += 1) {
          at0 = (at0 + 1 + Math.floor(chance() * 3)) % pool.length;
          if (fits(pool[at0])) film = pool[at0];
        }
        if (film) {
          minute = add(film, minute);
          used.add(film.slug);
        } else if (!stop) break;
        if (!film || (stop && minute + 45 > stop)) {
          if (stop === evening) minute = add(classic[dayNumber % classic.length], evening, { eventId: event.series.id });
          else if (stop === long) minute = add(marathon[0], long, { eventId: event.marathon.id, minutes: marathon.reduce((sum, one) => sum + one.duration, 15), price: 32 });
        }
        if (used.size > 6) used.clear();
      }
    });
  }
  return rows;
};

module.exports = { plan, random, minutesOf, DAYS_BACK };
