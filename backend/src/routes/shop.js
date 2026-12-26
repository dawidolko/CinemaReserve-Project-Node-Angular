/* The bar, the offers and the prices around them. Everybody reads, an administrator changes.
   rules: The rules a visitor reads on the page of offers, taken from the code that applies them. */
const express = require('express');
const { BarItem, BookingItem, Offer } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { ApiError, route } = require('../lib/errors');
const { link, whole, oneOf, text, slugOf } = require('../lib/input');
const { TYPES } = require('../lib/seats');
const { CANCEL_MINUTES, HOLD_MINUTES, MAX_SEATS } = require('../lib/bookings');
const prices = require('../lib/prices');

const optional = (value, read) => (value === undefined || value === null || value === '' ? null : read(value));

const barFields = (body = {}) => ({
  namePl: text(body.namePl, 'namePl', { max: 100 }),
  nameEn: text(body.nameEn, 'nameEn', { max: 100 }),
  textPl: text(body.textPl, 'textPl', { optional: true }),
  textEn: text(body.textEn, 'textEn', { optional: true }),
  category: oneOf(body.category ?? 'snack', 'category', ['snack', 'drink', 'set']),
  price: whole(body.price, 'price', { min: 100, max: 50000 }),
  imageUrl: link(body.imageUrl, 'imageUrl'),
  active: body.active !== false,
});

const offerFields = (body = {}) => {
  const kind = oneOf(body.kind, 'kind', ['ticketPercent', 'ticketPrice', 'barPercent']);
  return {
    kind,
    namePl: text(body.namePl, 'namePl', { max: 100 }),
    nameEn: text(body.nameEn, 'nameEn', { max: 100 }),
    textPl: text(body.textPl, 'textPl', { max: 1000 }),
    textEn: text(body.textEn, 'textEn', { max: 1000 }),
    imageUrl: link(body.imageUrl, 'imageUrl'),
    value: whole(body.value, 'value', kind === 'ticketPrice' ? { min: 100, max: 50000 } : { min: 1, max: 100 }),
    weekday: optional(body.weekday, (value) => whole(value, 'weekday', { min: 1, max: 7 })),
    beforeHour: optional(body.beforeHour, (value) => whole(value, 'beforeHour', { min: 1, max: 24 })),
    minTickets: optional(body.minTickets, (value) => whole(value, 'minTickets', { min: 1, max: MAX_SEATS })),
    series: optional(body.series, (value) => oneOf(value, 'series', ['open', 'classic'])),
    seatType: optional(body.seatType, (value) => oneOf(value, 'seatType', TYPES)),
    active: body.active !== false,
  };
};

const crud = (model, fields, { extra = () => ({}), inUse } = {}) => {
  const router = express.Router();
  const find = async (id) => {
    const row = await model.findByPk(whole(id, 'id'));
    if (!row) throw new ApiError(404, 'not_found', 'Not found.');
    return row;
  };
  router.get('/', route(async (req, res) => {
    res.json(await model.findAll({ where: { active: true }, order: ['position', 'id'], limit: 60 }));
  }));
  router.get('/all', authenticate, requireAdmin, route(async (req, res) => {
    res.json(await model.findAll({ order: ['position', 'id'], limit: 200 }));
  }));
  router.post('/', authenticate, requireAdmin, route(async (req, res) => {
    const values = fields(req.body);
    res.status(201).json(await model.create({ ...values, ...extra(values), position: await model.count() }));
  }));
  router.put('/:id', authenticate, requireAdmin, route(async (req, res) => {
    res.json(await (await find(req.params.id)).update(fields(req.body)));
  }));
  router.delete('/:id', authenticate, requireAdmin, route(async (req, res) => {
    const row = await find(req.params.id);
    if (await inUse?.(row)) throw new ApiError(409, 'in_use', 'It is part of bookings. Switch it off instead.');
    await row.destroy();
    res.json({ message: 'Deleted.' });
  }));
  return router;
};

const bar = crud(BarItem, barFields, { inUse: (row) => BookingItem.count({ where: { barItemId: row.id } }) });
const offers = crud(Offer, offerFields, { extra: (values) => ({ key: slugOf(values.nameEn).slice(0, 34) + '-' + Date.now().toString(36).slice(-5) }) });

const rules = express.Router();
rules.get('/', (req, res) => {
  res.json({
    tickets: prices.TICKETS, seats: prices.SEATS, familyMin: prices.FAMILY_MIN, levels: prices.LEVELS,
    holdMinutes: HOLD_MINUTES, cancelMinutes: CANCEL_MINUTES, maxSeats: MAX_SEATS,
  });
});

module.exports = { bar, offers, rules };
