/* The films a customer wants to see. A guest keeps the list in the browser and never calls this. */
const express = require('express');
const { Movie, Watch } = require('../models');
const { authenticate } = require('../middleware/auth');
const { bookingLimit } = require('../middleware/limits');
const { ApiError, route } = require('../lib/errors');
const { whole } = require('../lib/input');
const { inTransaction } = require('../lib/transaction');

const router = express.Router();
router.use(authenticate, bookingLimit);

const MAX_FILMS = 100;
const own = async (userId) => (await Watch.findAll({ where: { userId }, attributes: ['movieId'], raw: true })).map((row) => row.movieId);

router.get('/', route(async (req, res) => {
  res.json(await own(req.user.id));
}));

router.put('/:movieId', route(async (req, res) => {
  const movieId = whole(req.params.movieId, 'movieId');
  if (!await Movie.count({ where: { id: movieId } })) throw new ApiError(404, 'no_film', 'Movie not found.');
  await inTransaction(async (transaction) => {
    const rows = await Watch.findAll({ where: { userId: req.user.id }, transaction, raw: true });
    if (rows.length < MAX_FILMS && !rows.some((row) => row.movieId === movieId)) await Watch.create({ userId: req.user.id, movieId }, { transaction });
  });
  res.json(await own(req.user.id));
}));

router.delete('/:movieId', route(async (req, res) => {
  const movieId = whole(req.params.movieId, 'movieId');
  await inTransaction((transaction) => Watch.destroy({ where: { userId: req.user.id, movieId }, transaction }));
  res.json(await own(req.user.id));
}));

module.exports = router;
