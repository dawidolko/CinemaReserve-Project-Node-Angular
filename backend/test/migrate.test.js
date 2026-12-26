/* An installation of version 1 is brought to the present tables without losing a film, a hall, an account or a ticket. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { quietly } = require('./helpers');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-old-'));
Object.assign(process.env, { DB_DIALECT: 'sqlite', DB_STORAGE: path.join(dir, 'old.sqlite'), JWT_SECRET: 'only-for-tests', DEMO_MODE: 'false' });

/* The tables as version 1.0.0 made them. */
const OLD = `
CREATE TABLE Users (id INTEGER PRIMARY KEY AUTOINCREMENT, email VARCHAR(255) NOT NULL UNIQUE, password VARCHAR(255) NOT NULL, firstName VARCHAR(255) NOT NULL, lastName VARCHAR(255) NOT NULL, role TEXT DEFAULT 'user', avatarUrl VARCHAR(255), createdAt DATETIME NOT NULL, updatedAt DATETIME NOT NULL);
CREATE TABLE Movies (id INTEGER PRIMARY KEY AUTOINCREMENT, title VARCHAR(255) NOT NULL, description TEXT NOT NULL, posterUrl VARCHAR(255), duration INTEGER NOT NULL, genre VARCHAR(255) NOT NULL, director VARCHAR(255) NOT NULL, releaseDate DATE NOT NULL, trailerUrl VARCHAR(255), createdAt DATETIME NOT NULL, updatedAt DATETIME NOT NULL);
CREATE TABLE Halls (id INTEGER PRIMARY KEY AUTOINCREMENT, name VARCHAR(255) NOT NULL, rows INTEGER NOT NULL, seatsPerRow INTEGER NOT NULL, createdAt DATETIME NOT NULL, updatedAt DATETIME NOT NULL);
CREATE TABLE Seats (id INTEGER PRIMARY KEY AUTOINCREMENT, row INTEGER NOT NULL, number INTEGER NOT NULL, seatType TEXT DEFAULT 'standard', hallId INTEGER REFERENCES Halls (id) ON DELETE CASCADE ON UPDATE CASCADE);
CREATE TABLE Screenings (id INTEGER PRIMARY KEY AUTOINCREMENT, startTime DATETIME NOT NULL, price DECIMAL(10,2) NOT NULL, movieId INTEGER REFERENCES Movies (id) ON DELETE CASCADE ON UPDATE CASCADE, hallId INTEGER REFERENCES Halls (id) ON DELETE CASCADE ON UPDATE CASCADE, createdAt DATETIME NOT NULL, updatedAt DATETIME NOT NULL);
CREATE TABLE Reservations (id INTEGER PRIMARY KEY AUTOINCREMENT, status TEXT DEFAULT 'confirmed', userId INTEGER REFERENCES Users (id) ON DELETE CASCADE ON UPDATE CASCADE, screeningId INTEGER REFERENCES Screenings (id) ON DELETE CASCADE ON UPDATE CASCADE, seatId INTEGER REFERENCES Seats (id) ON DELETE CASCADE ON UPDATE CASCADE, createdAt DATETIME NOT NULL, updatedAt DATETIME NOT NULL);
CREATE TABLE SiteContents (id INTEGER PRIMARY KEY AUTOINCREMENT, sectionKey VARCHAR(255) NOT NULL UNIQUE, content TEXT NOT NULL, type TEXT DEFAULT 'text', createdAt DATETIME NOT NULL, updatedAt DATETIME NOT NULL);
CREATE TABLE SectionOrders (id INTEGER PRIMARY KEY AUTOINCREMENT, sectionKey VARCHAR(255) NOT NULL UNIQUE, title VARCHAR(255) NOT NULL, position INTEGER NOT NULL DEFAULT 0, isVisible TINYINT(1) DEFAULT 1, createdAt DATETIME NOT NULL, updatedAt DATETIME NOT NULL);
`;
const NOW = "'2026-01-05 10:00:00.000 +00:00', '2026-01-05 10:00:00.000 +00:00'";
const ROWS = `
INSERT INTO Users VALUES (1, 'ann@example.com', 'hash', 'Ann', 'Smith', 'user', NULL, ${NOW});
INSERT INTO Movies VALUES (1, 'Łódź', 'A city.', NULL, 90, 'drama', 'Somebody', '2020-01-01', NULL, ${NOW});
INSERT INTO Movies VALUES (2, 'Lodz', 'Another one.', NULL, 95, 'drama', 'Somebody', '2021-01-01', NULL, ${NOW});
INSERT INTO Halls VALUES (1, 'Hall A', 1, 3, ${NOW});
INSERT INTO Seats VALUES (1, 1, 1, 'standard', 1); INSERT INTO Seats VALUES (2, 1, 2, 'vip', 1); INSERT INTO Seats VALUES (3, 1, 3, 'standard', 1);
INSERT INTO Screenings VALUES (1, '2099-01-05 18:00:00.000 +00:00', 25.5, 1, 1, ${NOW});
INSERT INTO Reservations VALUES (1, 'confirmed', 1, 1, 1, ${NOW}); INSERT INTO Reservations VALUES (2, 'cancelled', 1, 1, 2, ${NOW});
INSERT INTO SiteContents VALUES (1, 'hero_title', 'My cinema', 'text', ${NOW});
INSERT INTO SectionOrders VALUES (1, 'hero', 'Hero', 0, 1, ${NOW});
`;

let models;
before(async () => {
  models = require('../src/models');
  for (const sql of (OLD + ROWS).split(';').map((line) => line.trim()).filter(Boolean)) await models.sequelize.query(sql);
  await quietly(require('../src/migrate'));
});
after(async () => {
  await models.sequelize.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('films get an address of their own and keep everything else', async () => {
  const films = await models.Movie.findAll({ order: ['id'] });
  assert.deepEqual(films.map((film) => [film.title, film.slug, film.formats]), [['Łódź', 'lodz', '2D'], ['Lodz', 'lodz-2', '2D']]);
  await assert.rejects(models.Movie.create({ ...films[0].toJSON(), id: undefined }), { name: 'SequelizeUniqueConstraintError' });
});

test('halls belong to a first cinema and seats have a column', async () => {
  const hall = await models.Hall.findByPk(1, { include: [models.Cinema, models.Seat] });
  assert.equal(hall.Cinema.slug, 'cinemareserve');
  assert.deepEqual(hall.Seats.map((seat) => [seat.id, seat.number, seat.col, seat.seatType]), [[1, 1, 1, 'standard'], [2, 2, 2, 'vip'], [3, 3, 3, 'standard']]);
});

test('an old reservation becomes a paid booking that still holds its seat', async () => {
  const lines = await models.Reservation.findAll({ include: [models.Booking], order: ['id'] });
  assert.deepEqual(lines.map((line) => [line.status, line.price, Boolean(line.lockKey), line.Booking.status, line.Booking.total, line.Booking.userId]), [
    ['confirmed', 2550, true, 'confirmed', 2550, 1], ['cancelled', 2550, false, 'cancelled', 2550, 1],
  ]);
  const { hold } = require('../src/lib/bookings');
  await assert.rejects(hold({ screeningId: 1, seatIds: [1] }), { code: 'seat_taken' });
  assert.match(await hold({ screeningId: 1, seatIds: [2] }), /^[A-Z2-9]{17}$/);
});

test('texts of the owner stay, new ones are added, and a second run changes nothing', async () => {
  const count = async () => Object.fromEntries(await Promise.all(Object.values(models.sequelize.models).map(async (model) => [model.name, await model.count()])));
  const earlier = await count();
  assert.equal((await models.SiteContent.findOne({ where: { sectionKey: 'hero_title' } })).content, 'My cinema');
  assert.ok(await models.SiteContent.findOne({ where: { sectionKey: 'hero_title_pl' } }));
  await quietly(require('../src/migrate'));
  assert.deepEqual(await count(), earlier);
});

test('the sample data stays out of a database that holds accounts', () => {
  const { stdout } = spawnSync(process.execPath, [path.join(__dirname, '../src/seeders/seed.js'), '--if-empty'], { env: process.env, encoding: 'utf8' });
  assert.match(stdout, /holds data already/);
});
