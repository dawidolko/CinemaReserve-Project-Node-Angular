/*
 * What is on: showings of a day with the number of free seats, the days that have showings and the opening hours, which
 * follow from the programme. Read by the routes, by the pages the server renders and by the planner of the panel.
 * freeFrom: When the hall is free again: the film, the adverts before it and the cleaning after it.
 * screenings: Showings with everything a time button needs. `where` always names a range of time, so the list
 * stays short.
 * day: Films of one day in one cinema, each with its showings; the film whose next showing comes first stands
 * first.
 * hours: First start and last end of every day of the next two weeks, for one cinema.
 * conflicts: Showings of the same hall that would meet a new one of this length at this time.
 */
const { Op, fn, col } = require('sequelize');
const { Screening, Movie, Hall, Cinema, Event, Reservation, Seat } = require('../models');
const { MINUTE, addDays, at, clockOf, dayOf } = require('./time');

const DAYS = 14;
const ADS = 10;
const CLEANING = 15;
const FILM_BRIEF = [
  'id', 'slug', 'title', 'titlePl', 'originalTitle', 'posterUrl', 'stillUrl', 'duration', 'genre', 'director', 'country',
  'releaseDate', 'premiereDate', 'ageFrom', 'series', 'formats', 'versions', 'trailerUrl',
];

const dayRange = (day, days = 1) => ({ [Op.gte]: at(day), [Op.lt]: at(addDays(day, days)) });
const endOf = (screening, movie) => new Date(new Date(screening.startTime).getTime()
  + ((screening.minutes || movie?.duration || 0) + ADS) * MINUTE);
const freeFrom = (screening, movie) => new Date(endOf(screening, movie).getTime() + CLEANING * MINUTE);

const countBy = async (model, field, where) => {
  const rows = await model.findAll({ attributes: [field, [fn('COUNT', col('id')), 'count']], where, group: [field], raw: true });
  return new Map(rows.map((row) => [row[field], Number(row.count)]));
};

const screenings = async (where, { cinemaId, order = [['startTime', 'ASC'], ['id', 'ASC']], limit = 600 } = {}) => {
  const rows = await Screening.findAll({
    where, order, limit,
    include: [
      { model: Hall, required: true, where: cinemaId ? { cinemaId } : undefined, include: [{ model: Cinema }] },
      { model: Movie, required: true, attributes: FILM_BRIEF },
      { model: Event },
    ],
  });
  const [taken, size] = await Promise.all([
    countBy(Reservation, 'screeningId', { screeningId: rows.map((row) => row.id), lockKey: { [Op.ne]: null } }),
    countBy(Seat, 'hallId', { hallId: [...new Set(rows.map((row) => row.hallId))] }),
  ]);
  return rows.map((row) => ({
    id: row.id,
    movieId: row.movieId,
    startTime: row.startTime,
    endTime: endOf(row, row.Movie),
    minutes: row.minutes || row.Movie.duration,
    price: Math.round(Number(row.price) * 100),
    format: row.format,
    version: row.version,
    large: row.Hall.large,
    hall: { id: row.Hall.id, name: row.Hall.name },
    cinema: { id: row.Hall.Cinema?.id, slug: row.Hall.Cinema?.slug, name: row.Hall.Cinema?.name, city: row.Hall.Cinema?.city, paper: row.Hall.Cinema?.paper },
    event: row.Event && { slug: row.Event.slug, kind: row.Event.kind, titlePl: row.Event.titlePl, titleEn: row.Event.titleEn },
    seats: size.get(row.hallId) || 0,
    free: (size.get(row.hallId) || 0) - (taken.get(row.id) || 0),
    movie: row.Movie,
  }));
};

const withoutMovie = ({ movie, ...rest }) => rest;

const day = async (cinema, date) => {
  const films = new Map();
  for (const showing of await screenings({ startTime: dayRange(date) }, { cinemaId: cinema.id })) {
    if (!films.has(showing.movieId)) films.set(showing.movieId, { movie: showing.movie, screenings: [] });
    films.get(showing.movieId).screenings.push(withoutMovie(showing));
  }
  return [...films.values()];
};

const hours = async (cinemaId, days = 7) => {
  const today = dayOf();
  const rows = await Screening.findAll({
    attributes: ['startTime', 'minutes'], where: { startTime: dayRange(today, days) }, order: [['startTime', 'ASC']], limit: 2000,
    include: [{ model: Hall, attributes: [], where: { cinemaId } }, { model: Movie, attributes: ['duration'] }],
  });
  return Array.from({ length: days }, (_, index) => {
    const date = addDays(today, index);
    const own = rows.filter((row) => dayOf(row.startTime) === date);
    if (!own.length) return { date, open: null, close: null };
    const first = new Date(own[0].startTime.getTime() - 30 * MINUTE);
    const end = own.reduce((latest, row) => Math.max(latest, endOf(row, row.Movie).getTime()), 0);
    const last = Math.ceil(end / (5 * MINUTE)) * 5 * MINUTE;
    return { date, open: clockOf(first), close: clockOf(new Date(last)) };
  });
};

const upcoming = (days = DAYS) => ({ [Op.gt]: new Date(), [Op.lt]: at(addDays(dayOf(), days)) });

const conflicts = async ({ hallId, startTime, minutes, ignoreId }, transaction) => {
  const start = new Date(startTime);
  const near = await Screening.findAll({
    where: { hallId, startTime: { [Op.gt]: new Date(start - 12 * 60 * MINUTE), [Op.lt]: new Date(+start + 12 * 60 * MINUTE) }, ...(ignoreId && { id: { [Op.ne]: ignoreId } }) },
    include: [{ model: Movie, attributes: ['title', 'titlePl', 'duration'] }], order: [['startTime', 'ASC']], transaction,
  });
  const end = freeFrom({ startTime, minutes });
  return near.filter((row) => row.startTime < end && freeFrom(row, row.Movie) > start)
    .map((row) => ({ id: row.id, title: row.Movie.title, titlePl: row.Movie.titlePl, startTime: row.startTime, freeFrom: freeFrom(row, row.Movie) }));
};

module.exports = { DAYS, ADS, CLEANING, FILM_BRIEF, dayRange, endOf, freeFrom, screenings, withoutMovie, day, hours, upcoming, conflicts };
