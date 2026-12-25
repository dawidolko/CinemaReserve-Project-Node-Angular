/* What the panel reads: the overview, the planner of a day, bookings and users. Roles are the only change made here. */
const express = require('express');
const { Op, fn, col } = require('sequelize');
const { User, Movie, Screening, Booking, Reservation, Seat, Hall, Cinema } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { ApiError, route } = require('../lib/errors');
const { whole, oneOf } = require('../lib/input');
const { addDays, dayOf, isDay } = require('../lib/time');
const programme = require('../lib/programme');
const { report } = require('../lib/reports');

const router = express.Router();
router.use(authenticate, requireAdmin);

const dayFrom = (value, fallback) => {
  if (value === undefined) return fallback;
  if (!isDay(value)) throw new ApiError(400, 'invalid', 'The value of the day is not valid.');
  return value;
};

router.get('/stats', route(async (req, res) => {
  const today = programme.dayRange(dayOf());
  const [totalMovies, totalUsers, todayScreenings, todayReservations, totalReservations, revenue] = await Promise.all([
    Movie.count(),
    User.count(),
    Screening.count({ where: { startTime: today } }),
    Reservation.count({ where: { createdAt: today, status: 'confirmed' } }),
    Reservation.count({ where: { status: 'confirmed' } }),
    Booking.sum('total', { where: { status: 'confirmed' } }),
  ]);
  res.json({ totalMovies, totalUsers, todayScreenings, todayReservations, totalReservations, totalRevenue: revenue || 0 });
}));

/* The last days up to today, or any range that starts at `from`. */
router.get('/report', route(async (req, res) => {
  const days = req.query.days ? whole(req.query.days, 'days', { max: 31 }) : 7;
  const from = dayFrom(req.query.from, addDays(dayOf(), 1 - days));
  res.json(await report({ from, days, cinemaId: req.query.cinemaId && whole(req.query.cinemaId, 'cinemaId') }));
}));

/* One day of one cinema, hall by hall, for the timeline of the planner. */
router.get('/planner', route(async (req, res) => {
  const cinemaId = whole(req.query.cinemaId, 'cinemaId');
  const date = dayFrom(req.query.date, dayOf());
  const [halls, showings] = await Promise.all([
    Hall.findAll({ where: { cinemaId }, order: ['id'] }),
    programme.screenings({ startTime: programme.dayRange(date) }, { cinemaId }),
  ]);
  res.json({
    date, ads: programme.ADS, cleaning: programme.CLEANING,
    halls: halls.map((hall) => ({
      id: hall.id, name: hall.name, formats: hall.formats, large: hall.large,
      screenings: showings.filter((showing) => showing.hall.id === hall.id).map(({ movie, ...rest }) => ({
        ...rest, freeFrom: new Date(+rest.endTime + programme.CLEANING * 60000),
        movie: { id: movie.id, title: movie.title, titlePl: movie.titlePl, stillUrl: movie.stillUrl, duration: movie.duration },
      })),
    })),
  });
}));

/* Bookings, the newest first, 50 on a page. The code stays hidden: it opens and cancels the ticket of a guest. */
router.get('/reservations', route(async (req, res) => {
  const page = req.query.page ? whole(req.query.page, 'page', { max: 10000 }) : 1;
  const where = { status: req.query.status ? oneOf(req.query.status, 'status', ['confirmed', 'cancelled', 'held']) : { [Op.ne]: 'held' } };
  const date = dayFrom(req.query.date, null);
  const showing = {
    model: Screening, required: true,
    where: { ...(date && { startTime: programme.dayRange(date) }), ...(req.query.movieId && { movieId: whole(req.query.movieId, 'movieId') }) },
    include: [{ model: Movie, attributes: ['id', 'title', 'titlePl', 'posterUrl'] }, { model: Hall, attributes: ['id', 'name'], include: [{ model: Cinema, attributes: ['id', 'name', 'city'] }] }],
  };
  const [count, rows] = await Promise.all([
    Booking.count({ where, include: [{ ...showing, include: [] }] }),
    Booking.findAll({
      where, attributes: { exclude: ['code'] }, order: [['id', 'DESC']], limit: 50, offset: (page - 1) * 50,
      include: [showing, { model: User, attributes: ['id', 'email', 'firstName', 'lastName'] }, { model: Reservation, attributes: ['id', 'ticketType', 'price'], include: [Seat] }],
    }),
  ]);
  res.json({ count, page, pages: Math.max(1, Math.ceil(count / 50)), rows });
}));

router.get('/users', route(async (req, res) => {
  const [users, bookings] = await Promise.all([
    User.findAll({ attributes: { exclude: ['password'] }, order: [['createdAt', 'DESC'], ['id', 'ASC']], limit: 500 }),
    Booking.findAll({ attributes: ['userId', [fn('COUNT', col('id')), 'count']], where: { status: 'confirmed', userId: { [Op.ne]: null } }, group: ['userId'], raw: true }),
  ]);
  const count = new Map(bookings.map((row) => [row.userId, Number(row.count)]));
  res.json(users.map((user) => ({ ...user.toJSON(), bookings: count.get(user.id) || 0 })));
}));

router.put('/users/:id/role', route(async (req, res) => {
  const user = await User.findByPk(whole(req.params.id, 'id'));
  if (!user) throw new ApiError(404, 'not_found', 'User not found.');
  const role = oneOf(req.body?.role, 'role', ['user', 'admin']);
  if (user.id === req.user.id && role !== 'admin') throw new ApiError(409, 'own_role', 'You cannot take the panel away from yourself.');
  await user.update({ role });
  res.json(user);
}));

module.exports = router;
