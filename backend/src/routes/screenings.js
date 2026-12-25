/*
 * Showings: the seat map a visitor chooses from, and the changes of the planner. The server refuses a showing that does
 * not fit between its neighbours in the hall or that the hall cannot project.
 */
const express = require('express');
const { Op } = require('sequelize');
const { Screening, Movie, Hall, Cinema, Event, Seat, Reservation } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { ApiError, route } = require('../lib/errors');
const { whole, oneOf } = require('../lib/input');
const { isDay } = require('../lib/time');
const { sweep } = require('../lib/bookings');
const { partners } = require('../lib/seats');
const prices = require('../lib/prices');
const programme = require('../lib/programme');
const { inTransaction } = require('../lib/transaction');

const router = express.Router();
const FORMATS = ['2D', '3D'];
const VERSIONS = ['subtitles', 'dubbing', 'original', 'silent', 'wordless'];

router.get('/', route(async (req, res) => {
  const { movieId, date } = req.query;
  if (date !== undefined && !isDay(date)) throw new ApiError(400, 'invalid', 'The value of "date" is not valid.');
  res.json(await programme.screenings({
    startTime: date ? programme.dayRange(date) : programme.upcoming(),
    ...(movieId && { movieId: whole(movieId, 'movieId') }),
  }, { limit: 500 }));
}));

router.get('/:id', route(async (req, res) => {
  await sweep();
  const screening = await Screening.findByPk(whole(req.params.id, 'id'), {
    include: [{ model: Movie }, { model: Event }, { model: Hall, include: [{ model: Seat }, { model: Cinema }] }],
  });
  if (!screening) throw new ApiError(404, 'no_screening', 'Screening not found.');
  const taken = await Reservation.findAll({ attributes: ['seatId'], where: { screeningId: screening.id, lockKey: { [Op.ne]: null } }, raw: true });
  const { Seats: seats, Cinema: cinema, ...hall } = screening.Hall.toJSON();
  const pair = partners(seats);
  res.set('Cache-Control', 'no-store');
  res.json({
    id: screening.id, startTime: screening.startTime, endTime: programme.endOf(screening, screening.Movie), format: screening.format,
    version: screening.version, movie: screening.Movie, event: screening.Event, hall, cinema,
    prices: {
      tickets: Object.fromEntries(Object.keys(prices.TICKETS).map((type) => [type, prices.ticketPrice(screening, type, 'standard')])),
      seats: prices.SEATS,
      familyMin: prices.FAMILY_MIN,
    },
    seats: seats.sort((a, b) => a.row - b.row || a.col - b.col)
      .map(({ id, row, number, col, seatType }) => ({ id, row, number, col, seatType, partnerId: pair.get(id) ?? null })),
    takenSeatIds: taken.map((line) => line.seatId),
  });
}));

const read = async (body = {}, before) => {
  const value = (name) => (body[name] === undefined ? before?.[name] : body[name]);
  const start = new Date(value('startTime'));
  if (Number.isNaN(start.getTime())) throw new ApiError(400, 'invalid', 'The value of "startTime" is not valid.');
  const price = Number(value('price'));
  if (!(price >= 1 && price <= 500)) throw new ApiError(400, 'invalid', 'The value of "price" is not valid.');
  const [movie, hall] = await Promise.all([
    Movie.findByPk(whole(value('movieId'), 'movieId')), Hall.findByPk(whole(value('hallId'), 'hallId')),
  ]);
  if (!movie) throw new ApiError(404, 'no_film', 'Movie not found.');
  if (!hall) throw new ApiError(404, 'no_hall', 'Hall not found.');
  const format = oneOf(value('format') ?? '2D', 'format', FORMATS);
  if (!hall.formats.split(',').includes(format)) throw new ApiError(400, 'hall_format', `This hall cannot show ${format}.`);
  const keepsFilm = before && before.movieId === movie.id;
  return {
    movieId: movie.id, hallId: hall.id, startTime: start, price, format, version: oneOf(value('version') ?? movie.versions.split(',')[0], 'version', VERSIONS),
    minutes: keepsFilm && before.minutes ? before.minutes : movie.duration,
  };
};

const save = async (fields, screening) => {
  const id = await inTransaction(async (transaction) => {
    await Hall.findByPk(fields.hallId, { transaction, lock: transaction.LOCK.UPDATE });
    const inTheWay = await programme.conflicts({ ...fields, ignoreId: screening?.id }, transaction);
    if (inTheWay.length) {
      throw new ApiError(409, 'conflict', `The hall is busy: ${inTheWay.map((row) => row.title).join(', ')}.`, { conflicts: inTheWay });
    }
    return (screening ? await screening.update(fields, { transaction }) : await Screening.create(fields, { transaction })).id;
  });
  return (await programme.screenings({ id }))[0];
};

const sold = (screeningId) => Reservation.count({ where: { screeningId, lockKey: { [Op.ne]: null } } });

const find = async (id) => {
  const screening = await Screening.findByPk(whole(id, 'id'));
  if (!screening) throw new ApiError(404, 'no_screening', 'Screening not found.');
  return screening;
};

router.post('/', authenticate, requireAdmin, route(async (req, res) => {
  res.status(201).json(await save(await read(req.body)));
}));

/* Whoever has a ticket came for this film, hour and hall, so only the price may change once a seat is sold. */
router.put('/:id', authenticate, requireAdmin, route(async (req, res) => {
  const screening = await find(req.params.id);
  const fields = await read(req.body, screening);
  const moved = fields.hallId !== screening.hallId || fields.movieId !== screening.movieId || +fields.startTime !== +screening.startTime;
  const tickets = moved ? await sold(screening.id) : 0;
  if (tickets) throw new ApiError(409, 'tickets_sold', `${tickets} tickets are sold for this showing.`, { sold: tickets });
  res.json(await save(fields, screening));
}));

router.delete('/:id', authenticate, requireAdmin, route(async (req, res) => {
  const screening = await find(req.params.id);
  const tickets = await sold(screening.id);
  if (tickets && req.query.force !== 'true') throw new ApiError(409, 'tickets_sold', `${tickets} tickets are sold for this showing.`, { sold: tickets });
  await screening.destroy();
  res.json({ message: 'Screening deleted.' });
}));

module.exports = router;
