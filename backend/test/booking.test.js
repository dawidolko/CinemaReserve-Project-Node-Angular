/* Booking outside the demo: a seat is sold once, whole bookings only, and the admin routes keep their addresses. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { start } = require('./helpers');

let app;
let models;
const tokenOf = async (email) => {
  const user = await models.User.findOne({ where: { email } });
  return jwt.sign({ id: user.id }, process.env.JWT_SECRET);
};

before(async () => {
  app = await start({ DEMO_MODE: 'false' });
  models = require('../src/models');
});
after(() => app.stop());

const hallOf = async (screeningId) => {
  const screening = await models.Screening.findByPk(screeningId);
  return models.Seat.findAll({ where: { hallId: screening.hallId }, order: ['id'] });
};

test('two visitors who confirm the same seat at once: one gets it', async () => {
  const [seat] = await hallOf(1);
  const tokens = await Promise.all(['jan.wisniewski@example.com', 'maria.wojcik@example.com'].map(tokenOf));
  const answers = await Promise.all([...tokens, ...tokens].map((token) =>
    app.call('POST', '/api/reservations', { token, body: { screeningId: 1, seatIds: [seat.id] } })));

  assert.equal(answers.filter((answer) => answer.status === 201).length, 1);
  assert.equal(await models.Reservation.count({ where: { screeningId: 1, seatId: seat.id, status: 'confirmed' } }), 1);
});

test('a booking with one taken seat books nothing', async () => {
  const seats = await hallOf(2);
  const token = await tokenOf('jan.wisniewski@example.com');
  const book = (seatIds) => app.call('POST', '/api/reservations', { token, body: { screeningId: 2, seatIds } });

  assert.equal((await book([seats[1].id])).status, 201);
  assert.equal((await book([seats[0].id, seats[1].id])).status, 400);
  assert.equal(await models.Reservation.count({ where: { screeningId: 2 } }), 1);
});

test('a seat of another hall is refused, a repeated seat counts once', async () => {
  const screening = await models.Screening.findByPk(3);
  const other = await models.Seat.findOne({ where: { hallId: screening.hallId === 1 ? 2 : 1 } });
  const seats = await hallOf(3);
  const token = await tokenOf('jan.wisniewski@example.com');

  const wrong = await app.call('POST', '/api/reservations', { token, body: { screeningId: 3, seatIds: [other.id] } });
  assert.equal(wrong.status, 400);
  const twice = await app.call('POST', '/api/reservations', { token, body: { screeningId: 3, seatIds: [seats[0].id, seats[0].id] } });
  assert.equal(twice.body.length, 1);
});

test('a cancelled seat can be booked again', async () => {
  const seats = await hallOf(4);
  const token = await tokenOf('jan.wisniewski@example.com');
  const body = { screeningId: 4, seatIds: [seats[0].id] };

  const [first] = (await app.call('POST', '/api/reservations', { token, body })).body;
  assert.equal((await app.call('PATCH', `/api/reservations/${first.id}/cancel`, { token })).status, 200);
  assert.equal((await app.call('POST', '/api/reservations', { token, body })).status, 201);
});

test('the order of the sections can be saved', async () => {
  const token = await tokenOf('admin@example.com');
  const { body: sections } = await app.call('GET', '/api/content/sections');
  const changed = sections.map((section) => ({ ...section, isVisible: section.sectionKey !== 'promo' }));
  const answer = await app.call('PUT', '/api/content/sections', { token, body: changed });

  assert.equal(answer.status, 200);
  assert.equal(answer.body.find((section) => section.sectionKey === 'promo').isVisible, false);
});

test('outside the demo there is no one-click login', async () => {
  assert.deepEqual((await app.call('GET', '/api/demo')).body, { enabled: false });
  assert.equal((await app.call('POST', '/api/demo/login')).status, 404);
});
