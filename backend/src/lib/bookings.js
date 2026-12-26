/*
 * Holding, paying and cancelling seats. Everything that takes a seat happens inside one transaction that first locks the
 * showing (MySQL) or the whole file (SQLite, IMMEDIATE), so two visitors never decide at the same moment; the unique
 * lockKey of a reservation refuses a second row even if that lock were missing.
 *
 * A hold ends by itself after HOLD_MINUTES. The seats come back when the next visitor asks for the showing, or within a
 * minute by the timer of the server.
 * ALPHABET: 80 random bits, written without letters that look alike.
 * drop: A hold that was given up leaves nothing behind; only a cancelled ticket stays in the history of its
 * owner.
 * releaseExpired: Runs in a transaction of its own when it gets none: a hold that is being paid at this
 * moment must not disappear.
 * lastSweep: The same, at most once in ten seconds, for requests that only read.
 * pointsOfUser: One point for every whole zloty of the bookings paid in the last twelve months.
 * allow: A booking of an account opens only for that account; a guest's booking opens for whoever has the
 * code.
 * choose: Saves the ticket types, the bar and the offer of a hold. They are ids and fixed words only.
 */
const crypto = require('crypto');
const { Op } = require('sequelize');
const {
  sequelize, Booking, BookingItem, Reservation, Screening, Seat, Movie, Hall, Cinema, Event, Offer, BarItem,
} = require('../models');
const demo = require('../config/demo');
const { ApiError } = require('./errors');
const { DAY, MINUTE } = require('./time');
const seatRules = require('./seats');
const prices = require('./prices');
const { inTransaction } = require('./transaction');

const HOLD_MINUTES = 8;
const MAX_SEATS = 10;
const CANCEL_MINUTES = 60;
const MAX_BOOKINGS_IN_DEMO = 4000;
const STARTED = new Date();

const ALPHABET = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
const newCode = () => Array.from({ length: 17 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');

const drop = async (bookingIds, transaction) => {
  if (!bookingIds.length) return;
  await Reservation.destroy({ where: { bookingId: bookingIds }, transaction });
  await BookingItem.destroy({ where: { bookingId: bookingIds }, transaction });
  await Booking.destroy({ where: { id: bookingIds }, transaction });
};

const releaseExpired = async (transaction) => {
  if (!transaction) return inTransaction(releaseExpired);
  const old = await Booking.findAll({
    attributes: ['id'], where: { status: 'held', expiresAt: { [Op.lt]: new Date() } }, limit: 500, raw: true, transaction, lock: transaction.LOCK.UPDATE,
  });
  await drop(old.map((booking) => booking.id), transaction);
};

let lastSweep = 0;
const sweep = async () => {
  if (Date.now() - lastSweep < 10000) return;
  lastSweep = Date.now();
  await releaseExpired();
};

const pointsOfUser = async (userId, transaction) => {
  if (!userId) return 0;
  const [row] = await Booking.findAll({
    attributes: [[sequelize.literal('SUM(total - total % 100) / 100'), 'points']],
    where: { userId, status: 'confirmed', paidAt: { [Op.gt]: new Date(Date.now() - 365 * DAY) } }, raw: true, transaction,
  });
  return Number(row.points) || 0;
};

const include = [
  { model: Screening, include: [{ model: Movie }, { model: Hall, include: [Cinema] }, { model: Event }] },
  { model: Reservation, include: [Seat] },
  { model: BookingItem, include: [BarItem] },
];

const find = async (code, transaction, lock) => {
  if (typeof code !== 'string' || !/^[A-Z2-9]{17}$/.test(code)) throw new ApiError(404, 'no_booking', 'There is no such booking.');
  if (lock) await Booking.findOne({ where: { code }, transaction, lock: transaction.LOCK.UPDATE });
  const booking = await Booking.findOne({ where: { code }, include, transaction });
  if (!booking) throw new ApiError(404, 'no_booking', 'There is no such booking.');
  return booking;
};

const allow = (booking, user) => {
  if (booking.userId && booking.userId !== user?.id) throw new ApiError(404, 'no_booking', 'There is no such booking.');
  return booking;
};

const price = async (booking, transaction, offerKey) => prices.quote({
  screening: booking.Screening,
  movie: booking.Screening.Movie,
  seats: [...booking.Reservations]
    .sort((a, b) => a.Seat.row - b.Seat.row || a.Seat.col - b.Seat.col)
    .map((line) => ({ id: line.seatId, row: line.Seat.row, number: line.Seat.number, seatType: line.Seat.seatType, ticketType: line.ticketType })),
  bar: booking.BookingItems.map((line) => ({ item: line.BarItem, quantity: line.quantity })),
  offers: await Offer.findAll({ where: { active: true }, order: ['position'], limit: 50, transaction }),
  offerKey: offerKey === undefined ? booking.offerKey : offerKey,
  points: await pointsOfUser(booking.userId, transaction),
});

const hold = ({ screeningId, seatIds, replace, user }) => inTransaction(async (transaction) => {
  const screening = await Screening.findByPk(screeningId, { transaction, lock: transaction.LOCK.UPDATE });
  if (!screening) throw new ApiError(404, 'no_screening', 'There is no such showing.');
  if (screening.startTime <= new Date()) throw new ApiError(410, 'started', 'This showing has already started.');

  await releaseExpired(transaction);
  if (replace) {
    const before = await Booking.findOne({ where: { code: replace, status: 'held' }, transaction });
    if (before) await drop([before.id], transaction);
  }
  if (demo.enabled && await Booking.count({ where: { createdAt: { [Op.gt]: STARTED } }, transaction }) >= MAX_BOOKINGS_IN_DEMO) {
    throw new ApiError(503, 'demo_full', 'The demo has taken all the bookings it can today. It starts again tonight.');
  }

  const chosen = new Set(seatIds);
  const seats = await Seat.findAll({ where: { hallId: screening.hallId }, transaction, raw: true });
  const locks = await Reservation.findAll({
    attributes: ['seatId'], where: { screeningId, lockKey: { [Op.ne]: null } }, transaction, raw: true,
  });
  seatRules.check(seats, new Set(locks.map((lock) => lock.seatId)), chosen);

  const booking = await Booking.create({
    code: newCode(), screeningId, userId: user?.id ?? null, status: 'held', expiresAt: new Date(Date.now() + HOLD_MINUTES * MINUTE),
  }, { transaction });
  await Reservation.bulkCreate([...chosen].map((seatId) => ({
    bookingId: booking.id, screeningId, seatId, userId: user?.id ?? null, status: 'held', lockKey: Reservation.lockOf(screeningId, seatId),
  })), { transaction });
  return booking.code;
}).catch((error) => {
  if (error.name === 'SequelizeUniqueConstraintError') {
    throw new ApiError(409, 'seat_taken', 'Somebody was faster: a chosen seat is no longer free.', { seatIds: [] });
  }
  throw error;
});

const openHold = async (code, user, transaction) => {
  const booking = allow(await find(code, transaction, true), user);
  if (booking.status === 'confirmed') throw new ApiError(409, 'paid', 'This booking is already paid.');
  if (booking.status !== 'held' || booking.expiresAt <= new Date()) {
    throw new ApiError(410, 'hold_over', 'The time to finish has passed and the seats are free again.');
  }
  return booking;
};

const choose = ({ code, user, tickets, bar, offerKey }) => inTransaction(async (transaction) => {
  const booking = await openHold(code, user, transaction);

  if (tickets) {
    for (const line of booking.Reservations) {
      const type = tickets[line.seatId];
      if (type && type !== line.ticketType) await line.update({ ticketType: type }, { transaction });
    }
  }
  if (bar) {
    const items = await BarItem.findAll({ where: { id: bar.map((line) => line.id), active: true }, transaction });
    if (items.length !== bar.length) throw new ApiError(400, 'invalid', 'The bar does not sell this.');
    await BookingItem.destroy({ where: { bookingId: booking.id }, transaction });
    await BookingItem.bulkCreate(bar.map((line) => ({
      bookingId: booking.id, barItemId: line.id, quantity: line.quantity, price: items.find((item) => item.id === line.id).price,
    })), { transaction });
  }
  if (offerKey && offerKey !== 'none' && !await Offer.count({ where: { key: offerKey, active: true }, transaction })) {
    throw new ApiError(400, 'invalid', 'There is no such offer.');
  }
  if (offerKey !== undefined) await booking.update({ offerKey }, { transaction });
});

const pay = ({ code, user }) => inTransaction(async (transaction) => {
  const booking = await openHold(code, user, transaction);
  if (booking.Screening.startTime <= new Date()) throw new ApiError(410, 'started', 'This showing has already started.');

  const sum = await price(booking, transaction);
  if (sum.problem) throw new ApiError(409, sum.problem, `Family tickets start with ${prices.FAMILY_MIN} people.`, { min: prices.FAMILY_MIN });
  for (const ticket of sum.tickets) {
    await Reservation.update({ status: 'confirmed', price: ticket.price }, { where: { bookingId: booking.id, seatId: ticket.id }, transaction });
  }
  for (const line of booking.BookingItems) await line.update({ price: line.BarItem.price }, { transaction });
  await booking.update({
    status: 'confirmed', expiresAt: null, paidAt: new Date(), offerKey: sum.offer?.key ?? null,
    ticketsTotal: sum.ticketsTotal, barTotal: sum.barTotal, discount: sum.discount, total: sum.total,
  }, { transaction });
});

const release = ({ code, user }) => inTransaction(async (transaction) => {
  const booking = allow(await find(code, transaction, true), user);
  if (booking.status === 'held') await drop([booking.id], transaction);
});

const canCancel = (booking) => booking.status === 'confirmed'
  && new Date(booking.Screening.startTime).getTime() - Date.now() >= CANCEL_MINUTES * MINUTE;

const cancel = ({ code, user }) => inTransaction(async (transaction) => {
  const booking = allow(await find(code, transaction, true), user);
  if (booking.status !== 'confirmed') throw new ApiError(409, 'not_paid', 'Only a paid booking can be cancelled.');
  if (!canCancel(booking)) throw new ApiError(409, 'too_late', `Tickets can be returned up to ${CANCEL_MINUTES} minutes before the start.`);
  await Reservation.update({ status: 'cancelled', lockKey: null }, { where: { bookingId: booking.id }, transaction });
  await booking.update({ status: 'cancelled' }, { transaction });
});

module.exports = {
  HOLD_MINUTES, MAX_SEATS, CANCEL_MINUTES, include, newCode, find, allow, price, hold, choose, pay, release, cancel, canCancel,
  releaseExpired, sweep, pointsOfUser,
};
