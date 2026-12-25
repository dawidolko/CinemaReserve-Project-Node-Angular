/*
 * Every price of the shop, in whole grosze. The frontend shows these numbers and never computes its own.
 *
 * A ticket costs the price of the showing times the share of its type, plus the seat; every share is rounded to 10 grosze. One offer
 * counts at a time: the one the visitor chose, or the best one. The level of the loyalty club takes a share off the bar.
 */
const { clockOf, dayOf, weekdayOf } = require('./time');

const TICKETS = { normal: 100, reduced: 75, senior: 70, family: 72 };
const FAMILY_MIN = 3;
const SEATS = { standard: 0, vip: 800, couple: 600, wheelchair: 0 };
const LEVELS = [
  { key: 'back', from: 0, bar: 0 },
  { key: 'middle', from: 100, bar: 5 },
  { key: 'front', from: 300, bar: 10 },
];

const levelOf = (points) => LEVELS.findLast((level) => points >= level.from);
const pointsOf = (total) => Math.floor(total / 100);
const grosze = (decimal) => Math.round(Number(decimal) * 100);
const share = (amount, percent) => Math.round((amount * percent) / 1000) * 10;

const ticketPrice = (screening, type, seatType) =>
  share(grosze(screening.price), TICKETS[type]) + (SEATS[seatType] ?? 0);

const meets = (offer, { screening, movie, tickets }) => {
  const seats = offer.seatType ? tickets.filter((ticket) => ticket.seatType === offer.seatType) : tickets;
  return offer.active
    && (!offer.weekday || weekdayOf(dayOf(screening.startTime)) === offer.weekday)
    && (!offer.beforeHour || Number(clockOf(screening.startTime).slice(0, 2)) < offer.beforeHour)
    && (!offer.series || movie.series === offer.series)
    && tickets.length >= (offer.minTickets || 1)
    && seats.length > 0;
};

/* What the offer takes off. `bar` is what the bar costs. */
const saving = (offer, tickets, bar) => {
  if (offer.kind === 'barPercent') return share(bar, offer.value);
  const seats = offer.seatType ? tickets.filter((ticket) => ticket.seatType === offer.seatType) : tickets;
  return seats.reduce((sum, ticket) => sum + (offer.kind === 'ticketPrice'
    ? Math.max(0, ticket.price - offer.value)
    : share(ticket.price, offer.value)), 0);
};

/*
 * `seats`: [{ id, seatType, ticketType }], `bar`: [{ item, quantity }], `offers`: every offer, `offerKey`: the chosen
 * one, "none" for no offer at all, or nothing for the best. `problem` names what has to change before the booking can be
 * paid; the choice may pass through such a state while tickets are changed one by one.
 */
const quote = ({ screening, movie, seats, bar, offers, offerKey, points = 0 }) => {
  const family = seats.filter((seat) => seat.ticketType === 'family').length;
  const problem = family && family < FAMILY_MIN ? 'family_min' : null;

  const tickets = seats.map((seat) => ({ ...seat, price: ticketPrice(screening, seat.ticketType, seat.seatType) }));
  const ticketsTotal = tickets.reduce((sum, ticket) => sum + ticket.price, 0);
  const barFull = bar.reduce((sum, line) => sum + line.item.price * line.quantity, 0);
  const level = levelOf(points);
  const club = share(barFull, level.bar);
  const barTotal = barFull - club;

  const possible = offers
    .filter((offer) => meets(offer, { screening, movie, tickets }))
    .map((offer) => ({ key: offer.key, namePl: offer.namePl, nameEn: offer.nameEn, saving: saving(offer, tickets, barTotal) }))
    .filter((offer) => offer.saving > 0)
    .sort((a, b) => b.saving - a.saving);
  const chosen = offerKey === 'none' ? undefined : possible.find((offer) => offer.key === offerKey) || possible[0];

  const discount = chosen?.saving || 0;
  const total = ticketsTotal + barTotal - discount;
  return { tickets, ticketsTotal, barFull, club, barTotal, level: level.key, offers: possible, offer: chosen || null, discount, total, points: pointsOf(total), problem };
};

module.exports = { TICKETS, FAMILY_MIN, SEATS, LEVELS, levelOf, pointsOf, grosze, ticketPrice, quote };
