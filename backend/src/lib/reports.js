/* Numbers of the panel: sold seats, income and occupancy per day, film, cinema and hour, counted from the bookings. */
const { Op, fn, col } = require('sequelize');
const { Screening, Movie, Hall, Cinema, Seat, Booking, Reservation } = require('../models');
const { dayRange } = require('./programme');
const { addDays, clockOf, dayOf } = require('./time');

const MAX_DAYS = 31;


const report = async ({ from, days, cinemaId }) => {
  const range = dayRange(from, Math.min(days, MAX_DAYS));
  const showings = await Screening.findAll({
    attributes: ['id', 'movieId', 'hallId', 'startTime'], where: { startTime: range }, raw: true, limit: 8000,
    ...(cinemaId && { include: [{ model: Hall, attributes: [], where: { cinemaId } }] }),
  });
  const within = { model: Screening, attributes: [], required: true, where: { startTime: range } };
  const [sold, income, halls, sizes, movies] = await Promise.all([
    Reservation.findAll({ attributes: ['screeningId', [fn('COUNT', col('Reservation.id')), 'count']], where: { status: 'confirmed' }, include: [within], group: ['screeningId'], raw: true }),
    Booking.findAll({ attributes: ['screeningId', [fn('SUM', col('total')), 'total'], [fn('SUM', col('barTotal')), 'bar']], where: { status: 'confirmed' }, include: [within], group: ['screeningId'], raw: true }),
    Hall.findAll({ include: [Cinema] }),
    Seat.findAll({ attributes: ['hallId', [fn('COUNT', col('id')), 'count']], group: ['hallId'], raw: true }),
    Movie.findAll({ attributes: ['id', 'slug', 'title', 'titlePl', 'posterUrl'] }),
  ]);
  const soldBy = new Map(sold.map((row) => [row.screeningId, Number(row.count)]));
  const incomeBy = new Map(income.map((row) => [row.screeningId, row]));
  const hallBy = new Map(halls.map((hall) => [hall.id, hall]));
  const sizeBy = new Map(sizes.map((row) => [row.hallId, Number(row.count)]));
  const movieBy = new Map(movies.map((movie) => [movie.id, movie]));

  const groups = { days: new Map(), films: new Map(), cinemas: new Map(), hours: new Map() };
  const add = (map, key, extra, row) => {
    if (!map.has(key)) map.set(key, { ...extra, screenings: 0, seats: 0, sold: 0, income: 0, bar: 0 });
    const entry = map.get(key);
    entry.screenings += 1;
    for (const name of ['seats', 'sold', 'income', 'bar']) entry[name] += row[name];
  };
  for (let index = 0; index < Math.min(days, MAX_DAYS); index += 1) {
    const date = addDays(from, index);
    groups.days.set(date, { date, screenings: 0, seats: 0, sold: 0, income: 0, bar: 0 });
  }
  const total = { screenings: 0, seats: 0, sold: 0, income: 0, bar: 0 };
  for (const showing of showings) {
    const start = new Date(showing.startTime);
    const paid = incomeBy.get(showing.id);
    const row = { seats: sizeBy.get(showing.hallId) || 0, sold: soldBy.get(showing.id) || 0, income: Number(paid?.total || 0), bar: Number(paid?.bar || 0) };
    const movie = movieBy.get(showing.movieId);
    const cinema = hallBy.get(showing.hallId)?.Cinema;
    const hour = Number(clockOf(start).slice(0, 2));
    add(groups.days, dayOf(start), { date: dayOf(start) }, row);
    add(groups.films, showing.movieId, { id: movie.id, title: movie.title, titlePl: movie.titlePl, posterUrl: movie.posterUrl }, row);
    add(groups.cinemas, cinema?.id, { id: cinema?.id, name: cinema?.name, city: cinema?.city }, row);
    add(groups.hours, hour, { hour }, row);
    total.screenings += 1;
    for (const name of ['seats', 'sold', 'income', 'bar']) total[name] += row[name];
  }
  const byIncome = (map) => [...map.values()].sort((a, b) => b.income - a.income);
  return {
    from, days: Math.min(days, MAX_DAYS), total,
    byDay: [...groups.days.values()], byFilm: byIncome(groups.films), byCinema: byIncome(groups.cinemas),
    byHour: [...groups.hours.values()].sort((a, b) => a.hour - b.hour),
  };
};

module.exports = { report, MAX_DAYS };
