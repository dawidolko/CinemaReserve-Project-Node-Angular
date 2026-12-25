/* Halls and their seat maps, for the panel. A map is a list of seats: row, column in the grid, printed number and type. */
const express = require('express');
const { Op } = require('sequelize');
const { Cinema, Hall, Seat, Screening, Reservation } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { ApiError, route } = require('../lib/errors');
const { whole, list, oneOf, text } = require('../lib/input');
const { TYPES } = require('../lib/seats');
const { inTransaction } = require('../lib/transaction');

const router = express.Router();
router.use(authenticate, requireAdmin);

const MAX_ROWS = 26;
const MAX_COLS = 32;

const find = async (id) => {
  const hall = await Hall.findByPk(whole(id, 'id'), { include: [{ model: Seat }, { model: Cinema }] });
  if (!hall) throw new ApiError(404, 'no_hall', 'Hall not found.');
  return hall;
};

const formats = (value = '2D') => String(value).split(',').map((name) => oneOf(name.trim(), 'formats', ['2D', '3D'])).join(',');

const readSeats = (value) => {
  const places = new Set();
  const numbers = new Set();
  return list(value, 'seats', { min: 1, max: MAX_ROWS * MAX_COLS }).map((seat) => {
    const row = whole(seat?.row, 'row', { max: MAX_ROWS });
    const col = whole(seat?.col, 'col', { max: MAX_COLS });
    const number = whole(seat?.number, 'number', { max: MAX_COLS });
    if (places.has(`${row}:${col}`) || numbers.has(`${row}:${number}`)) throw new ApiError(400, 'seat_twice', `Row ${row} has the same seat twice.`);
    places.add(`${row}:${col}`);
    numbers.add(`${row}:${number}`);
    return { row, col, number, seatType: oneOf(seat.seatType, 'seatType', TYPES) };
  });
};
const sizeOf = (seats) => ({ rows: Math.max(...seats.map((seat) => seat.row)), seatsPerRow: Math.max(...seats.map((seat) => seat.col)) });

router.get('/', route(async (req, res) => {
  res.json(await Hall.findAll({ include: [{ model: Seat }, { model: Cinema }], order: [['cinemaId', 'ASC'], ['id', 'ASC']], limit: 60 }));
}));

router.get('/:id', route(async (req, res) => {
  res.json(await find(req.params.id));
}));

/* A new hall is a plain block of seats with one aisle at most; the editor shapes it afterwards. */
router.post('/', route(async (req, res) => {
  const { name, rows, seatsPerRow, vipRows = [], aisleAfter, cinemaId, large } = req.body || {};
  const height = whole(rows, 'rows', { max: MAX_ROWS });
  const width = whole(seatsPerRow, 'seatsPerRow', { max: MAX_COLS - 1 });
  const vip = list(vipRows, 'vipRows', { max: MAX_ROWS }).map((row) => whole(row, 'vipRows', { max: MAX_ROWS }));
  const aisle = aisleAfter ? whole(aisleAfter, 'aisleAfter', { max: width }) : width;
  const cinema = cinemaId ? await Cinema.findByPk(whole(cinemaId, 'cinemaId')) : await Cinema.findOne({ order: ['position', 'id'] });
  if (!cinema) throw new ApiError(404, 'no_cinema', 'There is no such cinema.');

  const id = await inTransaction(async (transaction) => {
    const hall = await Hall.create({
      name: text(name, 'name', { max: 100 }), rows: height, seatsPerRow: width, cinemaId: cinema.id, formats: formats(req.body.formats), large: large === true,
    }, { transaction });
    await Seat.bulkCreate(Array.from({ length: height * width }, (_, index) => {
      const row = Math.floor(index / width) + 1;
      const number = (index % width) + 1;
      return { hallId: hall.id, row, number, col: number > aisle ? number + 1 : number, seatType: vip.includes(row) ? 'vip' : 'standard' };
    }), { transaction });
    return hall.id;
  });
  res.status(201).json(await find(id));
}));

/*
 * Name, formats and the whole map. Seats that stay keep their id, so tickets of the past still point at them. A seat
 * with a ticket for a showing to come cannot be taken away.
 */
router.put('/:id', route(async (req, res) => {
  const hall = await find(req.params.id);
  const { name, large } = req.body || {};
  const seats = req.body?.seats === undefined ? null : readSeats(req.body.seats);
  await inTransaction(async (transaction) => {
    await hall.update({
      ...(name !== undefined && { name: text(name, 'name', { max: 100 }) }),
      ...(req.body?.formats !== undefined && { formats: formats(req.body.formats) }),
      ...(large !== undefined && { large: large === true }),
      ...(seats && sizeOf(seats)),
    }, { transaction });
    if (!seats) return;

    const before = new Map(hall.Seats.map((seat) => [`${seat.row}:${seat.col}`, seat]));
    for (const seat of seats) {
      const old = before.get(`${seat.row}:${seat.col}`);
      before.delete(`${seat.row}:${seat.col}`);
      if (!old) await Seat.create({ ...seat, hallId: hall.id }, { transaction });
      else if (old.number !== seat.number || old.seatType !== seat.seatType) await old.update(seat, { transaction });
    }
    const gone = [...before.values()].map((seat) => seat.id);
    if (!gone.length) return;
    const sold = await Reservation.count({
      where: { seatId: gone, lockKey: { [Op.ne]: null } }, transaction,
      include: [{ model: Screening, required: true, where: { startTime: { [Op.gt]: new Date() } } }],
    });
    if (sold) throw new ApiError(409, 'tickets_sold', `${sold} tickets are sold for seats you removed.`, { sold });
    await Seat.destroy({ where: { id: gone }, transaction });
  });
  res.json(await find(hall.id));
}));

router.delete('/:id', route(async (req, res) => {
  const hall = await find(req.params.id);
  const sold = await Reservation.count({
    where: { lockKey: { [Op.ne]: null } },
    include: [{ model: Screening, required: true, where: { hallId: hall.id, startTime: { [Op.gt]: new Date() } } }],
  });
  if (sold) throw new ApiError(409, 'tickets_sold', `${sold} tickets are sold for this hall.`, { sold });
  await hall.destroy();
  res.json({ message: 'Hall deleted.' });
}));

module.exports = router;
