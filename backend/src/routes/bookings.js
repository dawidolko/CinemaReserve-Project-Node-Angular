/*
 * Buying tickets. A guest may do all of it: the code of the booking is the key to it. The steps are: hold seats, choose
 * ticket types and the bar, pay (no money moves, there is no payment provider), and later cancel.
 */
const express = require('express');
const { Op } = require('sequelize');
const { Booking } = require('../models');
const { authenticate, identify } = require('../middleware/auth');
const { bookingLimit, holdLimit } = require('../middleware/limits');
const { route } = require('../lib/errors');
const { whole, list, oneOf } = require('../lib/input');
const { calendar } = require('../lib/calendar');
const bookings = require('../lib/bookings');
const prices = require('../lib/prices');
const programme = require('../lib/programme');

const router = express.Router();

/* What a visitor sees of a booking. A paid one shows the amounts it was paid with, an open one today's prices. */
const view = async (booking) => {
  const { Screening: screening, Reservations: lines } = booking;
  const sum = booking.status === 'held' ? await bookings.price(booking) : null;
  const priced = new Map((sum?.tickets || []).map((ticket) => [ticket.id, ticket.price]));
  return {
    code: booking.code,
    status: booking.status,
    expiresAt: booking.expiresAt,
    secondsLeft: booking.expiresAt ? Math.max(0, Math.round((booking.expiresAt - Date.now()) / 1000)) : null,
    paidAt: booking.paidAt,
    canCancel: bookings.canCancel(booking),
    own: Boolean(booking.userId),
    screening: {
      id: screening.id, startTime: screening.startTime, endTime: programme.endOf(screening, screening.Movie), format: screening.format,
      version: screening.version, price: prices.grosze(screening.price), hall: screening.Hall.name, large: screening.Hall.large,
      cinema: screening.Hall.Cinema, movie: screening.Movie, event: screening.Event,
    },
    seats: [...lines]
      .sort((a, b) => a.Seat.row - b.Seat.row || a.Seat.col - b.Seat.col)
      .map((line) => ({ id: line.seatId, row: line.Seat.row, number: line.Seat.number, seatType: line.Seat.seatType, ticketType: line.ticketType, price: priced.get(line.seatId) ?? line.price })),
    bar: booking.BookingItems.map((line) => ({
      id: line.barItemId, quantity: line.quantity, price: sum ? line.BarItem.price : line.price, namePl: line.BarItem.namePl, nameEn: line.BarItem.nameEn, imageUrl: line.BarItem.imageUrl,
    })),
    ticketsTotal: sum?.ticketsTotal ?? booking.ticketsTotal,
    barTotal: sum?.barTotal ?? booking.barTotal,
    club: sum?.club ?? 0,
    discount: sum?.discount ?? booking.discount,
    total: sum?.total ?? booking.total,
    points: prices.pointsOf(sum?.total ?? booking.total),
    offer: sum ? sum.offer : booking.offerKey && { key: booking.offerKey },
    offers: sum?.offers ?? [],
    problem: sum?.problem ?? null,
    cancelMinutes: bookings.CANCEL_MINUTES,
  };
};

const show = async (req, res, status = 200) => {
  res.set('Cache-Control', 'no-store');
  res.status(status).json(await view(bookings.allow(await bookings.find(req.params.code), req.user)));
};

router.post('/', holdLimit, identify, route(async (req, res) => {
  const { screeningId, seatIds, replace } = req.body || {};
  req.params.code = await bookings.hold({
    screeningId: whole(screeningId, 'screeningId'),
    seatIds: list(seatIds, 'seatIds', { min: 1, max: bookings.MAX_SEATS }).map((id) => whole(id, 'seatIds')),
    replace: typeof replace === 'string' ? replace : undefined,
    user: req.user,
  });
  await show(req, res, 201);
}));

/* The bookings of the signed-in customer, the newest showing first. */
router.get('/my', authenticate, route(async (req, res) => {
  const [rows, points] = await Promise.all([
    Booking.findAll({
      where: { userId: req.user.id, status: { [Op.in]: ['confirmed', 'cancelled'] } }, include: bookings.include, order: [['paidAt', 'DESC'], ['id', 'DESC']], limit: 50,
    }),
    bookings.pointsOfUser(req.user.id),
  ]);
  const level = prices.levelOf(points);
  res.set('Cache-Control', 'no-store');
  res.json({
    bookings: await Promise.all(rows.map(view)),
    club: { points, level: level.key, barDiscount: level.bar, levels: prices.LEVELS },
  });
}));

router.get('/:code', bookingLimit, identify, route((req, res) => show(req, res)));

router.get('/:code/calendar.ics', bookingLimit, identify, route(async (req, res) => {
  const booking = bookings.allow(await bookings.find(req.params.code), req.user);
  res.set({ 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'attachment; filename="cinemareserve.ics"', 'Cache-Control': 'no-store' });
  res.send(calendar(booking, req.query.lang === 'en' ? 'en' : 'pl'));
}));

router.put('/:code', bookingLimit, identify, route(async (req, res) => {
  const { tickets, bar, offer } = req.body || {};
  const types = Object.keys(prices.TICKETS);
  await bookings.choose({
    code: req.params.code,
    user: req.user,
    tickets: tickets && Object.fromEntries(list(tickets, 'tickets', { max: bookings.MAX_SEATS })
      .map((ticket) => [whole(ticket?.seatId, 'seatId'), oneOf(ticket?.type, 'type', types)])),
    bar: bar && list(bar, 'bar', { max: 20 }).map((line) => ({ id: whole(line?.id, 'id'), quantity: whole(line?.quantity, 'quantity', { min: 1, max: 10 }) })),
    offerKey: offer === undefined ? undefined : offerKey(offer),
  });
  await show(req, res);
}));

/* Null means "the best one". Only the shape is checked here; lib/bookings refuses a key that is no offer. */
const offerKey = (value) => {
  if (value === null) return null;
  return oneOf(typeof value === 'string' && /^[a-z0-9-]{1,40}$/.test(value), 'offer', [true]) && value;
};

router.post('/:code/pay', bookingLimit, identify, route(async (req, res) => {
  await bookings.pay({ code: req.params.code, user: req.user });
  await show(req, res);
}));

router.post('/:code/cancel', bookingLimit, identify, route(async (req, res) => {
  await bookings.cancel({ code: req.params.code, user: req.user });
  await show(req, res);
}));

router.delete('/:code', bookingLimit, identify, route(async (req, res) => {
  await bookings.release({ code: req.params.code, user: req.user });
  res.status(204).end();
}));

module.exports = router;
