/* The public demo: one-click login, a whole purchase works, the panel can be read, and nothing a visitor types is stored.
   routes: Every route of the application as [method, path], read from the router itself, so a new one cannot
   be forgotten.
   Behind the demo guard the token still opens GET only. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { start } = require('./helpers');

const PASSWORD = 'only-for-this-test';
const publicFiles = path.join(__dirname, '../../frontend/public');
let app;
let models;

before(async () => {
  app = await start({ DEMO_MODE: 'true', DEMO_ADMIN_PASSWORD: PASSWORD });
  models = app.models;
});
after(() => app.stop());

const login = (email, password, address = '203.0.113.1') =>
  app.call('POST', '/api/auth/login', { body: { email, password }, headers: { 'X-Forwarded-For': address } });

const routes = () => {
  const found = [];
  const walk = (stack, prefix) => stack.forEach((layer) => {
    if (layer.route) Object.keys(layer.route.methods).forEach((method) => found.push([method.toUpperCase(), prefix + layer.route.path]));
    else if (layer.handle.stack) walk(layer.handle.stack, prefix + layer.regexp.source.replace(/^\^/, '').replace('\\/?(?=\\/|$)', '').replace(/\\\//g, '/'));
  });
  walk(require('../src/app')._router.stack, '');
  return found;
};
const WRITES = ['POST', 'PUT', 'PATCH', 'DELETE'];
const filled = (url) => url.replace(/:code/, 'A'.repeat(17)).replace(/:(movieId|id|key)/, '1').replace(/:\w+/g, 'hero_title');

test('one click signs in as the sample customer, who has tickets, points and a history', async () => {
  const { body } = await app.call('POST', '/api/demo/login');
  assert.equal(body.user.role, 'user');
  assert.equal(body.user.password, undefined);
  const mine = (await app.call('GET', '/api/bookings/my', { token: body.token })).body;
  assert.ok(mine.club.points > 0);
  assert.ok(mine.bookings.some((booking) => booking.canCancel));
  assert.ok(mine.bookings.some((booking) => booking.status === 'cancelled'));
});

test('a guest holds seats, chooses, pays and returns the ticket', async () => {
  const show = await app.showing();
  const { status, body } = await app.call('POST', '/api/bookings', { body: { screeningId: show.id, seatIds: [show.seat(1, 1), show.seat(1, 2)] } });
  assert.equal(status, 201);
  assert.equal((await app.call('PUT', `/api/bookings/${body.code}`, { body: { bar: [{ id: 1, quantity: 1 }] } })).status, 200);
  assert.equal((await app.call('POST', `/api/bookings/${body.code}/pay`, { body: { card: '4111 1111 1111 1111' } })).body.status, 'confirmed');
  assert.equal((await app.call('POST', `/api/bookings/${body.code}/cancel`)).body.status, 'cancelled');
});

test('only the listed changes are open; every other route that writes is refused even for the administrator', async () => {
  const admin = (await login('admin@example.com', PASSWORD)).body.token;
  assert.ok(admin);
  const before = await Promise.all(['User', 'Movie', 'Hall', 'Screening', 'Offer', 'BarItem', 'Cinema', 'SiteContent'].map((name) => models[name].count()));
  const { writes } = require('../src/config/demo');
  const open = [];
  for (const [method, url] of routes().filter(([name]) => WRITES.includes(name))) {
    const address = filled(url);
    if (writes.some(([name, pattern]) => name === method && pattern.test(address))) { open.push(`${method} ${url.replace(/\/$/, '')}`); continue; }
    const { status, body } = await app.call(method, address, { token: admin, body: { title: 'Changed', name: 'Changed', content: 'Changed' } });
    assert.deepEqual([status, body.code], [403, 'demo_off'], `${method} ${address}`);
  }
  assert.deepEqual(open.sort(), [
    'DELETE /api/bookings/:code', 'DELETE /api/watchlist/:movieId', 'POST /api/auth/login', 'POST /api/bookings', 'POST /api/bookings/:code/cancel',
    'POST /api/bookings/:code/pay', 'POST /api/demo/login', 'POST /api/demo/panel', 'PUT /api/bookings/:code', 'PUT /api/watchlist/:movieId',
  ]);
  assert.deepEqual(await Promise.all(['User', 'Movie', 'Hall', 'Screening', 'Offer', 'BarItem', 'Cinema', 'SiteContent'].map((name) => models[name].count())), before);
});

test('text sent with the open changes reaches no table', async () => {
  const mark = 'zzvisitortextzz';
  const show = await app.showing();
  const { token } = (await app.call('POST', '/api/demo/login')).body;
  const { body } = await app.call('POST', '/api/bookings', { token, body: { screeningId: show.id, seatIds: [show.seat(1, 1)], name: mark, replace: mark, code: mark } });
  await app.call('PUT', `/api/bookings/${body.code}`, { token, body: { note: mark, tickets: [{ seatId: show.seat(1, 1), type: 'normal', name: mark }], bar: [{ id: 1, quantity: 1, name: mark }] } });
  assert.equal((await app.call('PUT', `/api/bookings/${body.code}`, { token, body: { offer: mark } })).status, 400);
  assert.equal((await app.call('PUT', `/api/bookings/${body.code}`, { token, body: { tickets: [{ seatId: show.seat(1, 1), type: mark }] } })).status, 400);
  await app.call('PUT', '/api/watchlist/1', { token, body: { name: mark } });
  await app.call('POST', `/api/bookings/${body.code}/pay`, { token, body: { card: mark } });
  await login(`${mark}@example.com`, mark);
  for (const model of Object.values(models.sequelize.models)) {
    assert.ok(!JSON.stringify(await model.findAll({ raw: true })).includes(mark), model.name);
  }
});

test('the panel token reads everything of the panel and changes nothing', async () => {
  const { token, user } = (await app.call('POST', '/api/demo/panel')).body;
  assert.deepEqual([user.role, user.look], ['user', true]);
  for (const url of ['/api/admin/stats', '/api/admin/report', '/api/admin/planner?cinemaId=1', '/api/admin/reservations', '/api/admin/users', '/api/halls', '/api/bar/all', '/api/offers/all']) {
    const { status, body } = await app.call('GET', url, { token });
    assert.equal(status, 200, url);
    assert.ok(!/"password"|\$2[aby]\$/.test(JSON.stringify(body)), url);
  }
  const { body } = await app.call('GET', '/api/admin/reservations', { token });
  assert.ok(body.rows.length === 50 && body.rows.every((row) => !('code' in row)), 'the code would open and cancel the ticket of a guest');

  const { requireAdmin } = require('../src/middleware/auth');
  for (const method of WRITES) {
    let answer;
    requireAdmin({ user: { role: 'user' }, look: true, method }, { status: (code) => ({ json: () => { answer = code; } }) }, () => { answer = 'open'; });
    assert.equal(answer, 403, method);
  }
  const { token: plain } = (await app.call('POST', '/api/demo/login')).body;
  assert.equal((await app.call('GET', '/api/admin/users', { token: plain })).status, 403);
});

test('the administrator password published in the repository does not work', async () => {
  const seeder = fs.readFileSync(path.join(__dirname, '../src/seeders/seed.js'), 'utf8');
  const found = [...seeder.matchAll(/email: '([^']+)', password: adminPassword\('([^']+)'\)/g)];
  assert.equal(found.length, 2);
  for (const [, email, sample] of found) assert.equal((await login(email, sample, '203.0.113.2')).status, 401);
});

test('the sixth try for one account within a minute is stopped, another visitor is not', async () => {
  const tries = [];
  for (let i = 0; i < 6; i++) tries.push((await login('maria.wojcik@example.com', 'wrong', '203.0.113.3')).status);
  assert.deepEqual(tries, [401, 401, 401, 401, 401, 429]);
  assert.equal((await login('maria.wojcik@example.com', 'wrong', '203.0.113.4')).status, 401);
});

test('one address may take twenty holds a minute', async () => {
  const headers = { 'X-Forwarded-For': '203.0.113.9' };
  const answers = [];
  for (let i = 0; i < 21; i++) answers.push((await app.call('POST', '/api/bookings', { headers, body: {} })).status);
  assert.deepEqual([...new Set(answers.slice(0, 20)), answers[20]], [400, 429]);
});

test('answers carry the security headers, name no third party and keep search engines out', async () => {
  const { headers } = await app.call('GET', '/api/health');
  assert.equal(headers.get('x-robots-tag'), 'noindex, nofollow');
  const policy = headers.get('content-security-policy');
  assert.match(policy, /default-src 'self'/);
  assert.match(policy, /frame-src 'none'/);
  assert.ok(!policy.includes('http'), policy);
  assert.equal(headers.get('x-powered-by'), null);
  assert.equal(headers.get('access-control-allow-origin'), null);
});

test('every film has a poster, a still, three more stills and a clip of this project', async () => {
  const films = (await app.call('GET', '/api/movies')).body;
  assert.equal(films.length, 24);
  for (const film of films) {
    assert.ok(film.stills.length >= 3, film.title);
    for (const address of [film.posterUrl, film.stillUrl, film.trailerUrl, ...film.stills]) {
      assert.match(address, /^\/media\/films\/[a-z0-9-]+\/[a-z0-9-]+\.(webp|mp4)\?v=[0-9a-f]{8}$/, film.title);
      assert.ok(fs.existsSync(path.join(publicFiles, address.split('?')[0])), address);
    }
  }
  const pictures = await Promise.all(['cinemas', 'events', 'offers', 'bar'].map(async (name) => (await app.call('GET', `/api/${name}`)).body.map((row) => row.photoUrl || row.imageUrl)));
  for (const address of pictures.flat()) assert.ok(fs.existsSync(path.join(publicFiles, address.split('?')[0])), address);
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

test('bodies that are no JSON and strange addresses get a short answer', async () => {
  assert.equal((await app.call('POST', '/api/bookings', { body: '{"broken' })).status, 400);
  assert.equal((await app.call('GET', '/api/movies/%E0%A4%A')).status, 400);
  assert.equal((await app.call('GET', '/api/nothing')).status, 404);
});
