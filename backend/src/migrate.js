/*
 * Brings a database to the present tables. A new one is simply created. One from version 1 gets the missing columns,
 * a first cinema for its halls and a booking around every old reservation; nothing is deleted. It may run any number of
 * times. The server runs it at every start, `npm run migrate` runs it alone. Make a copy of the database first.
 * addColumns: Adds the columns a table does not have. A unique column cannot be added to a filled table, so
 * its index comes later.
 * openEnums: Version 1 kept these two as ENUM, which refuses the new words. SQLite stores them as text and
 * needs nothing.
 */
const models = require('./models');
const defaults = require('./seeders/defaults');
const { newCode } = require('./lib/bookings');
const { slugOf } = require('./lib/input');

const { sequelize, Cinema, Hall, Seat, Movie, Screening, Reservation, Booking, SiteContent, SectionOrder } = models;
const ORDER = ['User', 'Cinema', 'Movie', 'Hall', 'Seat', 'Event', 'EventMovie', 'Screening', 'Booking', 'BarItem', 'BookingItem', 'Reservation', 'Offer', 'Watch', 'SiteContent', 'SectionOrder'];

const addColumns = async (model, tables) => {
  const queries = sequelize.getQueryInterface();
  if (!tables.has(model.tableName.toLowerCase())) {
    await model.sync();
    return;
  }
  const present = await queries.describeTable(model.tableName);
  for (const [name, attribute] of Object.entries(model.rawAttributes)) {
    if (present[name]) continue;
    const { unique, ...plain } = attribute;
    await queries.addColumn(model.tableName, attribute.field || name, plain);
  }
};

const openEnums = async () => {
  if (sequelize.getDialect() !== 'mysql') return;
  const queries = sequelize.getQueryInterface();
  for (const [model, column, defaultValue] of [[Reservation, 'status', 'confirmed'], [Seat, 'seatType', 'standard']]) {
    const { type } = (await queries.describeTable(model.tableName))[column];
    if (/^enum/i.test(type)) await queries.changeColumn(model.tableName, column, { type: model.rawAttributes[column].type, allowNull: false, defaultValue });
  }
};

const fill = async () => {
  if (await Hall.count({ where: { cinemaId: null } })) {
    const [cinema] = await Cinema.findOrCreate({ where: { slug: 'cinemareserve' }, defaults: { name: 'CinemaReserve', city: 'CinemaReserve' } });
    await Hall.update({ cinemaId: cinema.id }, { where: { cinemaId: null } });
  }
  await Seat.update({ col: sequelize.col('number') }, { where: { col: 0 } });

  const used = new Set((await Movie.findAll({ attributes: ['slug'], raw: true })).map((movie) => movie.slug));
  for (const movie of await Movie.findAll({ where: { slug: null } })) {
    let slug = slugOf(movie.title);
    if (used.has(slug)) slug = `${slug}-${movie.id}`;
    used.add(slug);
    await movie.update({ slug });
  }

  const locked = new Set();
  for (const line of await Reservation.findAll({ where: { bookingId: null }, include: [Screening], order: ['id'] })) {
    const price = Math.round(Number(line.Screening.price) * 100);
    const paid = { ticketsTotal: price, total: price, paidAt: line.createdAt };
    const booking = await Booking.create({ code: newCode(), userId: line.userId, screeningId: line.screeningId, status: line.status, ...paid });
    const key = Reservation.lockOf(line.screeningId, line.seatId);
    const first = line.status === 'confirmed' && !locked.has(key);
    if (line.status === 'confirmed' && !first) console.warn(`Seat ${line.seatId} was sold twice for screening ${line.screeningId}: reservation ${line.id} has no seat lock.`);
    if (first) locked.add(key);
    await line.update({ bookingId: booking.id, price, lockKey: first ? key : null });
  }
};

const addDefaults = async () => {
  for (const item of defaults.content) await SiteContent.findOrCreate({ where: { sectionKey: item.sectionKey }, defaults: item });
  for (const item of defaults.sections) await SectionOrder.findOrCreate({ where: { sectionKey: item.sectionKey }, defaults: item });
};

const migrate = async () => {
  const names = await sequelize.getQueryInterface().showAllTables();
  const tables = new Set(names.map((table) => String(table.tableName || table).toLowerCase()));
  if (!tables.has(Movie.tableName.toLowerCase())) {
    await sequelize.sync();
    return addDefaults();
  }
  for (const name of ORDER) await addColumns(models[name], tables);
  await openEnums();
  await fill();
  const indexes = await sequelize.getQueryInterface().showIndex(Movie.tableName);
  if (!indexes.some((index) => index.unique && index.fields.some((field) => field.attribute === 'slug'))) {
    await sequelize.getQueryInterface().addIndex(Movie.tableName, ['slug'], { unique: true, name: 'movies_slug' });
  }
  await sequelize.sync();
  await addDefaults();
};

module.exports = migrate;
if (require.main === module) {
  migrate().then(() => process.exit(0), (error) => {
    console.error(error);
    process.exit(1);
  });
}
