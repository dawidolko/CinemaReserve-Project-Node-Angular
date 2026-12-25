/* Starts the real application on a free port with a fresh SQLite file, so a test speaks HTTP like the frontend does. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const jwt = require('jsonwebtoken');

const quietly = async (work) => {
  const { log } = console;
  console.log = () => {};
  try { return await work(); } finally { console.log = log; }
};

const start = async (env = {}) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-'));
  Object.assign(process.env, {
    DB_DIALECT: 'sqlite',
    DB_STORAGE: path.join(dir, 'test.sqlite'),
    JWT_SECRET: 'only-for-tests',
    TRUST_PROXY: 'loopback',
    ...env,
  });
  await quietly(require('../src/seeders/seed'));

  const models = require('../src/models');
  const server = require('../src/app').listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));

  /* Every call comes from another address unless a test names one, so the limits stay out of the way. */
  let calls = 0;
  const call = async (method, url, { token, body, headers } = {}) => {
    calls += 1;
    const response = await fetch(`http://127.0.0.1:${server.address().port}${url}`, {
      method,
      redirect: 'manual',
      headers: {
        'X-Forwarded-For': `198.51.${calls >> 8}.${calls & 255}`,
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...headers,
      },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    });
    const text = await response.text();
    const json = response.headers.get('content-type')?.includes('json');
    return { status: response.status, headers: response.headers, body: json ? JSON.parse(text) : text };
  };

  const tokenOf = async (email) => jwt.sign({ id: (await models.User.findOne({ where: { email } })).id }, process.env.JWT_SECRET);

  /*
   * A showing with an empty hall `days` from now, made for one test, so the sold seats of the sample data do not matter.
   * `map` draws the hall as in seeders/cinemas.js. The hour is local time of the cinema.
   */
  let halls = 0;
  const showing = async ({ map = ['ssssssss', 'ssssssss'], days = 3, price = 20, film = 'nosferatu', hour = 18, startTime } = {}) => {
    const { seatsOf } = require('../src/seeders/cinemas');
    const { at, addDays, dayOf } = require('../src/lib/time');
    halls += 1;
    const cinema = await models.Cinema.findOne();
    const hall = await models.Hall.create({ name: `Test ${halls}`, rows: map.length, seatsPerRow: 20, cinemaId: cinema.id });
    await models.Seat.bulkCreate(seatsOf(map).map((seat) => ({ ...seat, hallId: hall.id })));
    const movie = await models.Movie.findOne({ where: { slug: film } });
    const screening = await models.Screening.create({
      movieId: movie.id, hallId: hall.id, price, format: '2D', version: 'silent', startTime: startTime ?? at(addDays(dayOf(), days), hour * 60),
    });
    const seats = await models.Seat.findAll({ where: { hallId: hall.id }, order: ['row', 'col'], raw: true });
    return { id: screening.id, screening, hall, seats, seat: (row, col) => seats.find((seat) => seat.row === row && seat.col === col).id };
  };

  const stop = async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await models.sequelize.close();
    fs.rmSync(dir, { recursive: true, force: true });
  };

  return { call, stop, models, tokenOf, showing };
};

module.exports = { start, quietly };
