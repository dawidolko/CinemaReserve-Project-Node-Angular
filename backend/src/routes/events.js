/* Special showings: a series, a marathon, a school morning. Each one with its films and the times to come. */
const express = require('express');
const { Op } = require('sequelize');
const { Event, Movie } = require('../models');
const { ApiError, route } = require('../lib/errors');
const programme = require('../lib/programme');

const router = express.Router();
const films = { model: Movie, attributes: programme.FILM_BRIEF, through: { attributes: [] } };

router.get('/', route(async (req, res) => {
  const [events, showings] = await Promise.all([
    Event.findAll({ include: [films], order: ['position', 'id'], limit: 30 }),
    programme.screenings({ eventId: { [Op.ne]: null }, startTime: programme.upcoming() }),
  ]);
  res.json(events.map((event) => {
    const own = showings.filter((showing) => showing.event.slug === event.slug);
    return { ...event.toJSON(), count: own.length, cities: [...new Set(own.map((showing) => showing.cinema.city))], next: own[0] ? programme.withoutMovie(own[0]) : null };
  }));
}));

router.get('/:slug', route(async (req, res) => {
  const event = await Event.findOne({ where: { slug: String(req.params.slug).slice(0, 80) }, include: [films] });
  if (!event) throw new ApiError(404, 'no_event', 'There is no such event.');
  const showings = await programme.screenings({ eventId: event.id, startTime: programme.upcoming() });
  res.json({ ...event.toJSON(), screenings: showings.map(({ movie, ...rest }) => ({ ...rest, movie: { id: movie.id, slug: movie.slug, title: movie.title, titlePl: movie.titlePl } })) });
}));

module.exports = router;
