/* The panel outside the demo: the planner keeps showings apart, halls keep sold seats, and only an administrator gets in.
   early: Nosferatu takes 94 minutes, with 10 of adverts and 15 of cleaning the hall is free after 119. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start } = require('./helpers');

let app;
let admin;
const ask = (method, url, body) => app.call(method, url, { token: admin, body });
const later = (show, minutes) => new Date(+show.screening.startTime + minutes * 60000).toISOString();

before(async () => {
  app = await start({ DEMO_MODE: 'false' });
  admin = await app.tokenOf('admin@example.com');
});
after(() => app.stop());

const sellIn = async (show) => {
  const { body } = await app.call('POST', '/api/bookings', { body: { screeningId: show.id, seatIds: [show.seat(1, 1)] } });
  await app.call('POST', `/api/bookings/${body.code}/pay`);
  return body.code;
};

test('outside the demo there is no one-click login and no reading token', async () => {
  assert.deepEqual((await app.call('GET', '/api/demo')).body, { enabled: false });
  assert.equal((await app.call('POST', '/api/demo/login')).status, 404);
  assert.equal((await app.call('POST', '/api/demo/panel')).status, 404);
  const forged = require('jsonwebtoken').sign({ id: 3, look: true }, process.env.JWT_SECRET);
  assert.equal((await app.call('GET', '/api/admin/users', { token: forged })).status, 403, 'look works in the demo only');
});

test('a customer and a guest change nothing', async () => {
  const jan = await app.tokenOf('jan.wisniewski@example.com');
  for (const [method, url] of [['GET', '/api/admin/stats'], ['GET', '/api/admin/planner'], ['GET', '/api/halls'], ['POST', '/api/movies'], ['PUT', '/api/screenings/1'], ['DELETE', '/api/screenings/1'], ['POST', '/api/offers'], ['PUT', '/api/bar/1'], ['PUT', '/api/cinemas/1'], ['PUT', '/api/content/sections'], ['PUT', '/api/admin/users/3/role']]) {
    assert.equal((await app.call(method, url, { token: jan, body: method === 'GET' ? undefined : {} })).status, 403, `${method} ${url}`);
    assert.equal((await app.call(method, url, { body: method === 'GET' ? undefined : {} })).status, 401, `${method} ${url}`);
  }
});

test('a showing needs the adverts, the film and the cleaning before it', async () => {
  const show = await app.showing({ film: 'nosferatu', hour: 12 });
  const movie = await app.models.Movie.findOne({ where: { slug: 'spring' } });
  const add = (startTime, more = {}) => ask('POST', '/api/screenings', { movieId: movie.id, hallId: show.hall.id, startTime, price: 20, ...more });

  const early = await add(later(show, 118));
  assert.deepEqual([early.status, early.body.code, early.body.conflicts.length], [409, 'conflict', 1]);
  const { status, body } = await add(later(show, 119));
  assert.equal(status, 201);
  assert.equal((await add(later(show, -31))).status, 409, 'spring takes 7 + 10 + 15 minutes');
  assert.equal((await add(later(show, -32))).status, 201);

  assert.equal((await ask('PUT', `/api/screenings/${body.id}`, { startTime: later(show, 30) })).status, 409);
  assert.equal((await ask('PUT', `/api/screenings/${body.id}`, { startTime: later(show, 130), price: 25 })).body.price, 2500);
  assert.equal((await add(later(show, 600), { format: '3D' })).body.code, 'hall_format');
  assert.equal((await add('no date')).status, 400);
});

test('two showings planned at once for the same time: one gets the hall', async () => {
  const show = await app.showing({ hour: 9 });
  const movie = await app.models.Movie.findOne({ where: { slug: 'spring' } });
  const answers = await Promise.all(Array.from({ length: 6 }, () => ask('POST', '/api/screenings', { movieId: movie.id, hallId: show.hall.id, startTime: later(show, 300), price: 20 })));
  assert.deepEqual(answers.map((answer) => answer.status).sort(), [201, 409, 409, 409, 409, 409]);
});

test('a showing with sold tickets keeps its hour, and only a second word deletes it', async () => {
  const show = await app.showing({ hour: 14 });
  const code = await sellIn(show);
  assert.equal((await ask('PUT', `/api/screenings/${show.id}`, { startTime: later(show, 60) })).body.code, 'tickets_sold');
  assert.equal((await ask('PUT', `/api/screenings/${show.id}`, { price: 30 })).status, 200);
  assert.equal((await app.call('GET', `/api/bookings/${code}`)).body.total, 2000, 'a paid ticket keeps its price');
  assert.equal((await ask('DELETE', `/api/screenings/${show.id}`)).status, 409);
  assert.equal((await ask('DELETE', `/api/screenings/${show.id}?force=true`)).status, 200);
});

test('a new seat map keeps the ids of the seats that stay and refuses to drop a sold one', async () => {
  const show = await app.showing({ map: ['ssss', 'ssss'] });
  await sellIn(show);
  const map = show.seats.map(({ row, col, number, seatType }) => ({ row, col, number, seatType }));
  const changed = [...map.slice(0, 7), { row: 3, col: 1, number: 1, seatType: 'vip' }];
  const { status, body } = await ask('PUT', `/api/halls/${show.hall.id}`, { name: 'New name', seats: changed });
  assert.equal(status, 200);
  assert.deepEqual([body.name, body.rows, body.Seats.length], ['New name', 3, 8]);
  assert.ok(body.Seats.some((seat) => seat.id === show.seat(1, 1)));

  assert.equal((await ask('PUT', `/api/halls/${show.hall.id}`, { seats: map.slice(1) })).body.code, 'tickets_sold');
  assert.equal((await ask('PUT', `/api/halls/${show.hall.id}`, { seats: [map[0], map[0]] })).body.code, 'seat_twice');
  assert.equal((await ask('DELETE', `/api/halls/${show.hall.id}`)).body.code, 'tickets_sold');
});

test('an offer of the panel changes the price at once', async () => {
  const show = await app.showing({ price: 40 });
  const { body } = await app.call('POST', '/api/bookings', { body: { screeningId: show.id, seatIds: [show.seat(1, 1)] } });
  assert.equal(body.total, 4000);
  const offer = (await ask('POST', '/api/offers', { kind: 'ticketPercent', value: 50, namePl: 'Test', nameEn: 'Test', textPl: 'Test', textEn: 'Test' })).body;
  assert.equal((await app.call('GET', `/api/bookings/${body.code}`)).body.total, 2000);
  assert.equal((await ask('DELETE', `/api/offers/${offer.id}`)).status, 200);
  assert.equal((await app.call('GET', `/api/bookings/${body.code}`)).body.total, 4000);
});

test('the report counts what was sold', async () => {
  const today = require('../src/lib/time').dayOf();
  const total = async () => (await ask('GET', `/api/admin/report?from=${today}&days=1`)).body.total;
  const earlier = await total();
  const show = await app.showing({ startTime: new Date(Date.now() + 1000), price: 33 });
  await sellIn(show);
  const now = await total();
  const change = Object.fromEntries(Object.keys(now).map((name) => [name, now[name] - earlier[name]]));
  assert.deepEqual(change, { screenings: 1, seats: 16, sold: 1, income: change.income, bar: 0 });
  assert.ok([3300, 2470, 1400].includes(change.income), String(change.income));
  assert.equal((await ask('GET', '/api/admin/report?days=400')).status, 400);
});

test('the order of the sections and a text can be saved', async () => {
  const { body: sections } = await app.call('GET', '/api/content/sections');
  const changed = sections.map((section) => ({ ...section, isVisible: section.sectionKey !== 'promo' }));
  const answer = await ask('PUT', '/api/content/sections', changed);
  assert.equal(answer.status, 200);
  assert.equal(answer.body.find((section) => section.sectionKey === 'promo').isVisible, false);
  assert.equal((await ask('PUT', '/api/content/hero_title', { content: 'New words' })).status, 200);
  assert.equal((await app.call('GET', '/api/content')).body.hero_title, 'New words');
});

test('an administrator cannot lose the panel by a wrong click', async () => {
  const { id } = await app.models.User.findOne({ where: { email: 'admin@example.com' } });
  assert.equal((await ask('PUT', `/api/admin/users/${id}/role`, { role: 'user' })).body.code, 'own_role');
});
