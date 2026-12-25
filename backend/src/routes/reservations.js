const express = require('express');
const { Transaction } = require('sequelize');
const { sequelize, Reservation, Screening, Seat, Movie, Hall } = require('../models');
const { authenticate } = require('../middleware/auth');
const { bookingLimit } = require('../middleware/limits');

class BookingError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const router = express.Router();

/*
 * POST create reservation (auth required). All seats are written in one transaction or none are. The lock on the
 * screening (MySQL) and the IMMEDIATE transaction (SQLite) let only one booking of a screening run at a time, so two
 * visitors who confirm the same seat in the same moment cannot both get it.
 */
router.post('/', authenticate, bookingLimit, async (req, res) => {
  const { screeningId, seatIds } = req.body;
  if (!screeningId || !Array.isArray(seatIds) || !seatIds.length) {
    return res.status(400).json({ error: 'screeningId and seatIds are required.' });
  }

  try {
    const wanted = [...new Set(seatIds.map(Number))];
    const reservations = await sequelize.transaction({ type: Transaction.TYPES.IMMEDIATE }, async (transaction) => {
      const screening = await Screening.findByPk(Number(screeningId), { transaction, lock: transaction.LOCK.UPDATE });
      if (!screening) throw new BookingError(404, 'Screening not found.');

      const seats = await Seat.count({ where: { id: wanted, hallId: screening.hallId }, transaction });
      if (seats !== wanted.length) throw new BookingError(400, 'A chosen seat is not in this hall.');

      const created = [];
      for (const seatId of wanted) {
        created.push(await Reservation.create({ userId: req.user.id, screeningId: screening.id, seatId }, { transaction }));
      }
      return created;
    });
    res.status(201).json(reservations);
  } catch (error) {
    res.status(error.status || 400).json({ error: error.message });
  }
});

// GET my reservations (auth required)
router.get('/my', authenticate, async (req, res) => {
  try {
    const reservations = await Reservation.findAll({
      where: { userId: req.user.id },
      include: [
        {
          model: Screening,
          include: [{ model: Movie }, { model: Hall }],
        },
        { model: Seat },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json(reservations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH cancel reservation (auth required)
router.patch('/:id/cancel', authenticate, async (req, res) => {
  try {
    const reservation = await Reservation.findByPk(req.params.id);
    if (!reservation) {
      return res.status(404).json({ error: 'Reservation not found.' });
    }
    if (reservation.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized.' });
    }
    if (reservation.status === 'cancelled') {
      return res.status(400).json({ error: 'Already cancelled.' });
    }
    await reservation.update({ status: 'cancelled' });
    res.json(reservation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
