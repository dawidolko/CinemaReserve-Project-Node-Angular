/*
 * Fills the database with the sample data; it deletes what was there, unless it runs with --if-empty. In the public demo the administrators get
 * DEMO_ADMIN_PASSWORD (or a random one nobody knows). The films, cinemas, offers and programme are the same in every
 * installation; their pictures lie in frontend/public/media.
 */
const crypto = require('crypto');
const demo = require('../config/demo');
const {
  sequelize, User, Cinema, Movie, Hall, Seat, Event, Screening, Booking, BookingItem, Reservation, Offer, BarItem, Watch, SiteContent, SectionOrder,
} = require('../models');
const { addDays, dayOf } = require('../lib/time');
const { CINEMAS, seatsOf } = require('./cinemas');
const defaults = require('./defaults');
const films = require('./films.json');
const { media, list } = require('./media');
const { plan, random } = require('./programme');
const { sell, book, stretches } = require('./sales');
const shop = require('./shop');

const adminPassword = (sample) => (demo.enabled ? demo.adminPassword || crypto.randomBytes(32).toString('hex') : sample);

const USERS = () => [
  { email: 'admin@example.com', password: adminPassword('Admin123!'), firstName: 'Jan', lastName: 'Kowalski', role: 'admin' },
  { email: 'manager@example.com', password: adminPassword('Manager123!'), firstName: 'Anna', lastName: 'Nowak', role: 'admin' },
  ...[
    ['jan.wisniewski', 'Jan', 'Wiśniewski'], ['maria.wojcik', 'Maria', 'Wójcik'], ['piotr.kaminski', 'Piotr', 'Kamiński'],
    ['katarzyna.lewandowska', 'Katarzyna', 'Lewandowska'], ['tomasz.zielinski', 'Tomasz', 'Zieliński'], ['agnieszka.szymanska', 'Agnieszka', 'Szymańska'],
    ['marcin.wozniak', 'Marcin', 'Woźniak'], ['ewa.dabrowski', 'Ewa', 'Dąbrowska'], ['krzysztof.kozlowski', 'Krzysztof', 'Kozłowski'], ['malgorzata.jankowska', 'Małgorzata', 'Jankowska'],
  ].map(([name, firstName, lastName]) => ({ email: `${name}@example.com`, password: 'User123!', firstName, lastName, role: 'user' })),
];

/* Rows go in without models: thousands of them have to be ready in a few seconds in a small container. */
const insert = async (model, rows) => {
  const names = Object.keys(rows[0] ?? {});
  for (let start = 0; start < rows.length; start += 250) {
    await sequelize.getQueryInterface().bulkInsert(model.tableName, rows.slice(start, start + 250).map((row) => Object.fromEntries(names.map((name) => [name, row[name]]))), { logging: false });
  }
};

const seedFilms = async (today) => {
  const stills = (slug) => Object.keys(list).filter((name) => name.startsWith(`films/${slug}/still-`)).sort().map(media);
  /* Clips of silent films have a name of their own, so the player can say that the silence is no fault. */
  const clip = (slug) => media(list[`films/${slug}/clip.mp4`] ? `films/${slug}/clip.mp4` : `films/${slug}/clip-silent.mp4`);
  await Movie.bulkCreate(films.map(({ opensIn, shownWith, ...film }) => ({
    ...film, shownWith: shownWith?.join(',') ?? null, premiereDate: opensIn ? addDays(today, opensIn) : null,
    posterUrl: media(`films/${film.slug}/poster.webp`), stillUrl: media(`films/${film.slug}/still.webp`), stills: stills(film.slug), trailerUrl: clip(film.slug),
  })));
  const ids = new Map((await Movie.findAll({ attributes: ['id', 'slug'], raw: true })).map((film) => [film.slug, film.id]));
  return films.map((film) => ({ ...film, id: ids.get(film.slug), shownWith: film.shownWith?.join(',') ?? '' }));
};

const seedHalls = async () => {
  const halls = [];
  for (const [position, { halls: rooms, ...cinema }] of CINEMAS.entries()) {
    const { id: cinemaId } = await Cinema.create({ ...cinema, position, photoUrl: shop.photo(cinema.slug) });
    for (const [index, { map, ...room }] of rooms.entries()) {
      const seats = seatsOf(map);
      const hall = await Hall.create({ ...room, cinemaId, rows: Math.max(...seats.map((seat) => seat.row)), seatsPerRow: Math.max(...seats.map((seat) => seat.col)) });
      await insert(Seat, seats.map((seat) => ({ ...seat, hallId: hall.id })));
      const saved = await Seat.findAll({ where: { hallId: hall.id }, raw: true, order: ['id'] });
      halls.push({ id: hall.id, ...room, cinema: position, first: index === 0, second: index === 1, small: saved.length < 60, seats: saved, stretches: stretches(saved) });
    }
  }
  return halls;
};

/* The sample customer: two tickets to come, a few of the past, one returned, a list of films. */
const seedCustomer = async ({ user, rows, offers, bar, ids, now, taken }) => {
  const parts = { bookings: [], reservations: [], items: [] };
  const take = (row, count, options = {}) => {
    const line = row.hall.stretches.map(({ line: seats }) => seats).find((seats) => seats[0].seatType === 'vip' && seats.length > count + 1 && seats.every((seat) => !taken.has(`${row.id}:${seat.id}`)))
      ?? row.hall.stretches.map(({ line: seats }) => seats).find((seats) => seats.length > count + 1 && seats[0].seatType === 'standard' && seats.every((seat) => !taken.has(`${row.id}:${seat.id}`)));
    if (!line) return;
    const booked = book({
      row, seats: line.slice(0, count).map((seat) => ({ ...seat, ticketType: 'normal' })), lines: [], offers, ids, userId: user.id,
      paidAt: new Date(Math.min(now - 3600000, row.startTime - 26 * 3600000)), ...options,
    });
    for (const name of Object.keys(parts)) parts[name].push(...booked[name]);
  };
  const find = (offset, slug) => rows.find((row) => row.offset === offset && row.hall.cinema === 0 && row.film.slug === slug && row.minute >= 14 * 60)
    ?? rows.find((row) => row.offset === offset && row.hall.cinema === 0 && row.minute >= 17 * 60);
  take(find(1, 'sintel'), 2, { lines: [{ item: bar.at(-1), quantity: 1 }] });
  take(find(5, 'charade'), 2);
  take(find(-2, 'nosferatu'), 2);
  take(find(-4, 'sita-sings-the-blues'), 3);
  take(find(-7, 'the-general'), 1);
  take(find(3, 'spring'), 2, { status: 'cancelled' });
  return parts;
};

async function seed() {
  const started = Date.now();
  await sequelize.sync({ force: true, logging: false });
  const today = dayOf();
  const users = await User.bulkCreate(USERS(), { individualHooks: true });
  const movies = await seedFilms(today);
  const halls = await seedHalls();
  await Offer.bulkCreate(shop.offers.map((offer, position) => ({ ...offer, position })));
  await BarItem.bulkCreate(shop.bar.map((item, position) => ({ ...item, position })));
  const [offers, bar] = await Promise.all([Offer.findAll({ raw: true, order: ['position'] }), BarItem.findAll({ raw: true, order: ['position'] })]);

  const events = [];
  for (const [position, { films: belongs, ...event }] of shop.events.entries()) {
    const saved = await Event.create({ ...event, position });
    const own = movies.filter(belongs);
    await saved.setMovies(own.map((film) => film.id));
    events.push({ id: saved.id, kind: saved.kind, list: own });
  }
  await SiteContent.bulkCreate(defaults.content);
  await SectionOrder.bulkCreate(defaults.sections);

  const kinds = new Map(events.map((event) => [event.id, event.kind]));
  const rows = plan({ halls, films: movies, events, today }).map((row, index) => ({ ...row, id: index + 1, kind: kinds.get(row.eventId) }));
  const now = Date.now();
  const stamp = new Date(now);
  await insert(Screening, rows.map(({ id, startTime, minutes, price, format, version, movieId, hallId, eventId }) => ({
    id, startTime, minutes, price, format, version, movieId, hallId, eventId, createdAt: stamp, updatedAt: stamp,
  })));

  const ids = { booking: 0 };
  const customer = users.find((user) => user.email === demo.account) ?? users[2];
  const others = users.filter((user) => user.role === 'user' && user !== customer).map((user) => user.id);
  const chance = random(Math.round(Date.parse(today) / 86400000));
  let waiting = { bookings: [], reservations: [], items: [] };
  let tickets = 0;
  const flush = async () => {
    await insert(Booking, waiting.bookings);
    await insert(Reservation, waiting.reservations);
    await insert(BookingItem, waiting.items);
    tickets += waiting.reservations.length;
    waiting = { bookings: [], reservations: [], items: [] };
  };
  const taken = new Set();
  for (const row of rows) {
    const part = sell({ row, chance, users: others, offers, bar, ids, now });
    for (const name of Object.keys(waiting)) waiting[name].push(...part[name]);
    if (row.hall.cinema === 0) for (const line of part.reservations) taken.add(line.lockKey);
    if (waiting.reservations.length > 1000) await flush();
  }
  await flush();
  waiting = await seedCustomer({ user: customer, rows, offers, bar, ids, now, taken });
  await flush();
  for (const slug of ['cosmos-laundromat', 'the-phantom-of-the-opera', 'tears-of-steel', 'safety-last']) {
    await Watch.create({ userId: customer.id, movieId: movies.find((film) => film.slug === slug).id });
  }

  console.log(`Sample data: ${movies.length} films, ${halls.length} halls, ${rows.length} showings, ${tickets} tickets in ${((Date.now() - started) / 1000).toFixed(1)} s.`);
  if (demo.enabled) return;
  console.log('Admin: admin@example.com / Admin123!');
  console.log('User:  jan.wisniewski@example.com / User123!');
}

/* A database with accounts in it belongs to somebody. */
const isEmpty = async () => {
  const tables = (await sequelize.getQueryInterface().showAllTables()).map((table) => String(table.tableName ?? table).toLowerCase());
  return !tables.includes(User.tableName.toLowerCase()) || (await User.count()) === 0;
};

module.exports = seed;
if (require.main === module) {
  const start = async () => {
    if (process.argv.includes('--if-empty') && !(await isEmpty())) console.log('The database holds data already, so the sample data stays out.');
    else await seed();
  };
  start().then(() => process.exit(0), (error) => {
    console.error('Seeder error:', error);
    process.exit(1);
  });
}
