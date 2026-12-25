/* The public demo: one-click login, bookings work, and nothing else a visitor sends is stored. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { start } = require('./helpers');

const PASSWORD = 'only-for-this-test';
const covers = path.join(__dirname, '../../frontend/public/covers');
let app;
let models;

before(async () => {
  app = await start({ DEMO_MODE: 'true', DEMO_ADMIN_PASSWORD: PASSWORD, TRUST_PROXY: 'loopback' });
  models = require('../src/models');
});
after(() => app.stop());

const login = (email, password, address = '203.0.113.1') =>
  app.call('POST', '/api/auth/login', { body: { email, password }, headers: { 'X-Forwarded-For': address } });

test('one click signs in as the sample customer, who can book and cancel', async () => {
  const { body } = await app.call('POST', '/api/demo/login');
  assert.equal(body.user.role, 'user');
  assert.equal(body.user.password, undefined);

  const seat = (await app.call('GET', '/api/screenings/1')).body.Hall.Seats[0];
  const booked = await app.call('POST', '/api/reservations', { token: body.token, body: { screeningId: 1, seatIds: [seat.id] } });
  assert.equal(booked.status, 201);
  assert.equal((await app.call('PATCH', `/api/reservations/${booked.body[0].id}/cancel`, { token: body.token })).status, 200);
});

test('registration, the profile and every admin change are refused', async () => {
  const { body: admin } = await login('admin@example.com', PASSWORD);
  assert.equal(admin.user.role, 'admin');

  const refused = [
    ['POST', '/api/auth/register', { email: 'a@example.com', password: 'x', firstName: 'A', lastName: 'B' }],
    ['PUT', '/api/auth/profile', { firstName: 'Changed' }],
    ['POST', '/api/movies', { title: 'Changed' }],
    ['PUT', '/api/movies/1', { title: 'Changed' }],
    ['DELETE', '/api/movies/1'],
    ['POST', '/api/halls', { name: 'Changed', rows: 1, seatsPerRow: 1 }],
    ['DELETE', '/api/screenings/1'],
    ['PUT', '/api/content/hero_title', { content: 'Changed' }],
    ['PUT', '/api/content/sections', []],
    ['PUT', '/api/admin/users/3/role', { role: 'admin' }],
  ];
  for (const [method, url, body] of refused) {
    assert.equal((await app.call(method, url, { token: admin.token, body })).status, 403, `${method} ${url}`);
  }
  assert.equal(await models.User.count(), 12);
  assert.equal(await models.Movie.count(), 20);
});

test('the administrator password published in the repository does not work', async () => {
  const seeder = fs.readFileSync(path.join(__dirname, '../src/seeders/seed.js'), 'utf8');
  for (const [, email, sample] of seeder.matchAll(/email: '([^']+)', password: adminPassword\('([^']+)'\)/g)) {
    assert.equal((await login(email, sample, '203.0.113.2')).status, 401);
  }
});

test('the sixth try for one account within a minute is stopped, another visitor is not', async () => {
  const tries = [];
  for (let i = 0; i < 6; i++) tries.push((await login('maria.wojcik@example.com', 'wrong', '203.0.113.3')).status);
  assert.deepEqual(tries, [401, 401, 401, 401, 401, 429]);
  assert.equal((await login('maria.wojcik@example.com', 'wrong', '203.0.113.4')).status, 401);
});

test('answers carry the security headers and keep search engines out', async () => {
  const { headers } = await app.call('GET', '/api/health');
  assert.equal(headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.match(headers.get('content-security-policy'), /default-src 'self'/);
  assert.equal(headers.get('x-powered-by'), null);
  assert.equal(headers.get('access-control-allow-origin'), null);
});

test('every film has a cover of this project', async () => {
  for (const movie of (await app.call('GET', '/api/movies')).body) {
    assert.match(movie.posterUrl, /^\/covers\/[a-z0-9-]+\.webp$/);
    assert.ok(fs.existsSync(path.join(covers, path.basename(movie.posterUrl))), movie.posterUrl);
  }
});

test('an e-mail that is not text is refused, and spaces do not open a new counter', async () => {
  const address = '203.0.113.77';
  for (const email of [['admin@example.com'], { eq: 'admin@example.com' }, 7, undefined, 'ádmin@example.com', 'ａdmin@example.com', 'ad\u200bmin@example.com', ' ']) {
    assert.equal((await login(email, PASSWORD, address)).status, 400);
  }
  for (const email of ['maria.wojcik@example.com', ' maria.wojcik@example.com', 'maria.wojcik@example.com ', 'Maria.Wojcik@example.com', '  maria.wojcik@example.com']) {
    assert.equal((await login(email, 'wrong', address)).status, 401);
  }
  assert.equal((await login('maria.wojcik@example.com  ', 'wrong', address)).status, 429);
});
