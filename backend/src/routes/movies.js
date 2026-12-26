/* Films: the list, one film with its showings, and the changes an administrator makes.
   FIELDS: Only known fields are taken from a request, each one checked. A field that is missing keeps its
   value.
   Deleting a film deletes its showings, so sold tickets of the future stand in the way. */
const express = require('express');
const { Op } = require('sequelize');
const { Movie, Event, Reservation, Screening } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { ApiError, route } = require('../lib/errors');
const { link, whole, oneOf, text, slugOf } = require('../lib/input');
const programme = require('../lib/programme');
const { isDay } = require('../lib/time');

const router = express.Router();

const find = async (key, options) => {
  const movie = await Movie.findOne({ where: /^\d+$/.test(key) ? { id: Number(key) } : { slug: String(key).slice(0, 80) }, ...options });
  if (!movie) throw new ApiError(404, 'no_film', 'Movie not found.');
  return movie;
};

const words = (value, name, allowed, fallback) => (value === undefined ? fallback
  : String(value).split(',').map((word) => oneOf(word.trim(), name, allowed)).join(','));
const day = (value, name) => {
  if (!isDay(value)) throw new ApiError(400, 'invalid', `The value of "${name}" is not valid.`);
  return value;
};

const FIELDS = {
  title: (value) => text(value, 'title'),
  titlePl: (value) => text(value, 'titlePl', { optional: true }),
  originalTitle: (value) => text(value, 'originalTitle', { optional: true }),
  description: (value) => text(value, 'description', { max: 5000 }),
  descriptionPl: (value) => text(value, 'descriptionPl', { max: 5000, optional: true }),
  posterUrl: (value) => link(value, 'posterUrl'),
  stillUrl: (value) => link(value, 'stillUrl'),
  shownWith: (value) => (value ? String(value).split(',').map((slug) => slugOf(slug)).slice(0, 5).join(',') : null),
  trailerUrl: (value) => link(value, 'trailerUrl'),
  duration: (value) => whole(value, 'duration', { min: 1, max: 600 }),
  genre: (value) => text(value, 'genre', { max: 40 }),
  director: (value) => text(value, 'director'),
  cast: (value) => text(value, 'cast', { max: 500, optional: true }),
  country: (value) => text(value, 'country', { optional: true }),
  releaseDate: (value) => day(value, 'releaseDate'),
  premiereDate: (value) => (value ? day(value, 'premiereDate') : null),
  ageFrom: (value) => whole(value, 'ageFrom', { min: 0, max: 18 }),
  series: (value) => (value ? oneOf(value, 'series', ['open', 'classic']) : null),
  formats: (value) => words(value, 'formats', ['2D', '3D']),
  versions: (value) => words(value, 'versions', ['subtitles', 'dubbing', 'original', 'silent', 'wordless']),
};
const fieldsOf = (body = {}) => Object.fromEntries(Object.entries(FIELDS)
  .filter(([name]) => body[name] !== undefined).map(([name, read]) => [name, read(body[name])]));

const freeSlug = async (title) => {
  const base = slugOf(title);
  for (let number = 1; ; number += 1) {
    const slug = number === 1 ? base : `${base}-${number}`;
    if (!await Movie.count({ where: { slug } })) return slug;
  }
};

router.get('/', route(async (req, res) => {
  res.json(await Movie.findAll({ order: [['releaseDate', 'DESC'], ['id', 'ASC']], limit: 300 }));
}));

router.get('/:key', route(async (req, res) => {
  const movie = await find(req.params.key, { include: [{ model: Event, through: { attributes: [] } }] });
  const showings = await programme.screenings({ movieId: movie.id, startTime: programme.upcoming() });
  const slugs = (movie.shownWith || '').split(',').filter(Boolean);
  const others = slugs.length ? await Movie.findAll({ where: { slug: slugs }, attributes: programme.FILM_BRIEF, limit: 10 }) : [];
  const companions = slugs.map((slug) => others.find((film) => film.slug === slug)).filter(Boolean);
  res.json({ ...movie.toJSON(), companions, screenings: showings.map(programme.withoutMovie) });
}));

router.post('/', authenticate, requireAdmin, route(async (req, res) => {
  const fields = fieldsOf(req.body);
  for (const name of ['title', 'description', 'duration', 'genre', 'director', 'releaseDate']) {
    if (fields[name] === undefined) throw new ApiError(400, 'invalid', `The value of "${name}" is not valid.`);
  }
  res.status(201).json(await Movie.create({ ...fields, slug: await freeSlug(fields.title) }));
}));

router.put('/:id', authenticate, requireAdmin, route(async (req, res) => {
  res.json(await (await find(req.params.id)).update(fieldsOf(req.body)));
}));

router.delete('/:id', authenticate, requireAdmin, route(async (req, res) => {
  const movie = await find(req.params.id);
  const sold = await Reservation.count({
    where: { lockKey: { [Op.ne]: null } },
    include: [{ model: Screening, required: true, where: { movieId: movie.id, startTime: { [Op.gt]: new Date() } } }],
  });
  if (sold) throw new ApiError(409, 'tickets_sold', `${sold} tickets for this film are sold. Cancel its showings first.`, { sold });
  await movie.destroy();
  res.json({ message: 'Movie deleted.' });
}));

module.exports = router;
