/*
 * Sold tickets of the sample data. Groups sit side by side, start near the middle and never leave one seat alone, so
 * the maps look like real ones and keep the rule of lib/seats.js. The prices come from lib/prices.js.
 */
const { newCode } = require('../lib/bookings');
const { lines } = require('../lib/seats');
const prices = require('../lib/prices');
const { MINUTE } = require('../lib/time');

/* What people want to see most; every other film counts as 1. */
const POPULAR = { 'big-buck-bunny': 1.5, sintel: 1.8, 'sprite-fright': 1.5, 'sita-sings-the-blues': 1.3, charade: 1.7, nosferatu: 1.5, 'the-general': 1.3, 'the-little-shop-of-horrors': 0.8 };

/* How full a showing is by the film, the hour, the day of the week and the days left until it. */
const demand = (row, chance) => {
  const hour = row.minute / 60;
  const byHour = hour < 12 ? 0.1 : hour < 16 ? 0.14 : hour < 18 ? 0.22 : hour < 21 ? 0.34 : 0.16;
  const byDay = [1.1, 0.6, 0.62, 0.75, 0.7, 1.15, 1.4][new Date(row.date).getUTCDay()];
  const ahead = row.offset <= 0 ? 1 : 0.8 / row.offset ** 0.7;
  const event = row.eventId ? 1.7 : 1;
  const size = row.hall.small ? 1.4 : 1;
  return Math.min(1, byHour * byDay * ahead * event * size * (POPULAR[row.film.slug] ?? 1) * (0.25 + chance() ** 2 * 1.3));
};

const SIZES = [1, 2, 2, 2, 2, 2, 3, 3, 4, 4, 5];

/* Free stretches of a hall in the order people take them: the middle of the hall first, the front row last. */
const stretches = (seats) => {
  const depth = Math.max(...seats.map((seat) => seat.row)) * 0.66;
  const middle = Math.max(...seats.map((seat) => seat.col)) / 2;
  return lines(seats).map((line) => ({ line, cost: Math.abs(line[0].row - depth) * 1.4 + Math.abs((line[0].col + line.at(-1).col) / 2 - middle) * 0.5 }))
    .sort((a, b) => a.cost - b.cost);
};

const seatGroups = (hall, count, chance) => {
  const groups = [];
  let left = count;
  if (count >= hall.seats.length * 0.97) {
    for (const { line } of hall.stretches) for (let i = 0; i < line.length; i += 2) groups.push(line.slice(i, i + 2));
    return groups;
  }
  const open = hall.stretches.filter(({ line }) => line[0].seatType !== 'wheelchair').map(({ line }) => ({ line, from: chance() < 0.3 ? 2 : 0 }));
  for (let tries = 0; left > 0 && open.length && tries < 400; tries += 1) {
    const index = Math.floor(chance() ** 1.8 * open.length);
    const row = open[index];
    const couple = row.line[row.from]?.seatType === 'couple';
    const size = couple ? 2 : Math.min(left, SIZES[Math.floor(chance() * SIZES.length)]);
    const rest = row.line.length - row.from - size;
    if (rest < 0 || (!couple && rest === 1)) {
      if (row.line.length - row.from < 2 || tries % 3 === 0) open.splice(index, 1);
      continue;
    }
    groups.push(row.line.slice(row.from, row.from + size));
    left -= size;
    /* Now and then a gap of two seats, wide enough for the next pair. */
    row.from += size + (!couple && chance() < 0.3 && rest > 4 ? 2 : 0);
    if (row.from >= row.line.length) open.splice(index, 1);
  }
  return groups;
};

const typesOf = (size, chance, school) => {
  if (school) return Array(size).fill('reduced');
  if (size >= 3 && chance() < 0.55) return Array(size).fill('family');
  return Array.from({ length: size }, () => { const roll = chance(); return roll < 0.66 ? 'normal' : roll < 0.92 ? 'reduced' : 'senior'; });
};

/* Builds the rows of one showing. `users` are the ids of the sample customers; most people buy as guests. */
const sell = ({ row, chance, users, offers, bar, ids, now }) => {
  const out = { bookings: [], reservations: [], items: [] };
  const seats = Math.round(row.hall.seats.length * demand(row, chance));
  for (const group of seatGroups(row.hall, seats, chance)) {
    const types = typesOf(group.length, chance, row.kind === 'school');
    const lines = row.kind !== 'school' && chance() < 0.34 ? [{ item: bar[Math.floor(chance() * bar.length)], quantity: chance() < 0.25 ? 2 : 1 }] : [];
    const booked = book({
      row, seats: group.map((seat, index) => ({ ...seat, ticketType: types[index] })), lines, offers, ids,
      userId: chance() < 0.05 ? users[Math.floor(chance() * users.length)] : null,
      paidAt: new Date(Math.min(now - chance() * 600 * MINUTE, row.startTime - (20 + chance() ** 2 * 4000) * MINUTE)),
    });
    for (const name of Object.keys(out)) out[name].push(...booked[name]);
  }
  return out;
};

const book = ({ row, seats, lines, offers, ids, userId, paidAt, status = 'confirmed' }) => {
  const sum = prices.quote({ screening: row, movie: row.film, seats, bar: lines, offers });
  const id = ids.booking += 1;
  const stamps = { createdAt: paidAt, updatedAt: paidAt };
  return {
    bookings: [{ id, code: newCode(), status, expiresAt: null, paidAt, ticketsTotal: sum.ticketsTotal, barTotal: sum.barTotal, discount: sum.discount, total: sum.total, offerKey: sum.offer?.key ?? null, userId, screeningId: row.id, ...stamps }],
    reservations: sum.tickets.map((ticket) => ({ status, ticketType: ticket.ticketType, price: ticket.price, lockKey: status === 'confirmed' ? `${row.id}:${ticket.id}` : null, userId, bookingId: id, screeningId: row.id, seatId: ticket.id, ...stamps })),
    items: lines.map((line) => ({ quantity: line.quantity, price: line.item.price, bookingId: id, barItemId: line.item.id })),
  };
};

module.exports = { sell, book, stretches };
