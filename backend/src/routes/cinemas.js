/* The network: its cinemas with their halls, opening hours and the programme of a day.
   The programme of one day. The answer names the days on sale, so the strip of days needs no request of its
   own. */
const express = require('express');
const { fn, col } = require('sequelize');
const { Cinema, Hall, Seat } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { ApiError, route } = require('../lib/errors');
const { link, oneOf, text, slugOf } = require('../lib/input');
const { sweep } = require('../lib/bookings');
const programme = require('../lib/programme');
const { addDays, dayOf, isDay } = require('../lib/time');

const router = express.Router();
const PAPERS = ['pink', 'yellow', 'blue', 'green', 'orange'];

const find = async (key) => {
  const cinema = await Cinema.findOne({ where: /^\d+$/.test(key) ? { id: Number(key) } : { slug: String(key).slice(0, 80) } });
  if (!cinema) throw new ApiError(404, 'no_cinema', 'There is no such cinema.');
  return cinema;
};

const withHalls = async (cinemas) => {
  const [halls, sizes] = await Promise.all([
    Hall.findAll({ where: { cinemaId: cinemas.map((cinema) => cinema.id) }, order: ['id'] }),
    Seat.findAll({ attributes: ['hallId', 'seatType', [fn('COUNT', col('id')), 'count']], group: ['hallId', 'seatType'], raw: true }),
  ]);
  return cinemas.map((cinema) => ({
    ...cinema.toJSON(),
    halls: halls.filter((hall) => hall.cinemaId === cinema.id).map((hall) => {
      const own = sizes.filter((row) => row.hallId === hall.id);
      return {
        id: hall.id, name: hall.name, rows: hall.rows, formats: hall.formats, large: hall.large,
        seats: own.reduce((sum, row) => sum + Number(row.count), 0),
        types: Object.fromEntries(own.map((row) => [row.seatType, Number(row.count)])),
      };
    }),
  }));
};

router.get('/', route(async (req, res) => {
  res.json(await withHalls(await Cinema.findAll({ order: ['position', 'id'], limit: 50 })));
}));

router.get('/:key', route(async (req, res) => {
  const cinema = await find(req.params.key);
  const [[full], hours] = await Promise.all([withHalls([cinema]), programme.hours(cinema.id)]);
  res.json({ ...full, hours });
}));

router.get('/:key/programme', route(async (req, res) => {
  await sweep();
  const cinema = await find(req.params.key);
  const today = dayOf();
  const date = req.query.date ?? today;
  if (!isDay(date)) throw new ApiError(400, 'invalid', 'The value of "date" is not valid.');
  res.json({
    date, today, days: Array.from({ length: programme.DAYS }, (_, index) => addDays(today, index)),
    films: await programme.day(cinema, date),
  });
}));

const fieldsOf = (body = {}) => ({
  name: text(body.name, 'name', { max: 100 }),
  city: text(body.city, 'city', { max: 100 }),
  address: text(body.address, 'address', { optional: true }) || '',
  paper: oneOf(body.paper ?? 'pink', 'paper', PAPERS),
  photoUrl: link(body.photoUrl, 'photoUrl'),
  aboutPl: text(body.aboutPl, 'aboutPl', { max: 2000, optional: true }),
  aboutEn: text(body.aboutEn, 'aboutEn', { max: 2000, optional: true }),
});

router.post('/', authenticate, requireAdmin, route(async (req, res) => {
  const fields = fieldsOf(req.body);
  res.status(201).json(await Cinema.create({ ...fields, slug: slugOf(fields.name), position: await Cinema.count() }));
}));

router.put('/:key', authenticate, requireAdmin, route(async (req, res) => {
  res.json(await (await find(req.params.key)).update(fieldsOf(req.body)));
}));

module.exports = router;
