/*
 * Days and hours of the cinemas. All of them are in Poland, so a day starts at midnight in Warsaw whatever the clock of
 * the server says. A day travels as "2026-12-25"; a time of day is counted in minutes from midnight.
 * at: The offset of Warsaw is read at the guessed moment, which is right except in the one hour of a clock
 * change at night.
 */
const ZONE = 'Europe/Warsaw';
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

const parts = new Intl.DateTimeFormat('sv-SE', {
  timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

const dayOf = (date = new Date()) => parts.format(date).slice(0, 10);
const clockOf = (date) => parts.format(date).slice(11, 16);
const minutesOf = (date) => {
  const [hours, minutes] = clockOf(date).split(':').map(Number);
  return hours * 60 + minutes;
};

const isDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);

const addDays = (day, count) => new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);

const at = (day, minutes = 0) => {
  const guess = Date.parse(day) + minutes * MINUTE;
  const shown = Date.parse(`${parts.format(guess).replace(' ', 'T')}:00Z`);
  return new Date(guess - (shown - guess));
};

const weekdayOf = (day) => new Date(day).getUTCDay() || 7;

module.exports = { ZONE, MINUTE, DAY, dayOf, clockOf, minutesOf, isDay, addDays, at, weekdayOf };
