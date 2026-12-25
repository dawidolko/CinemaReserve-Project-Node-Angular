/* Booking outside the demo, over HTTP: holds, prices, payment, and that a seat is sold once whatever arrives together. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start } = require('./helpers');

let app;
let jan;
let maria;

before(async () => {
  app = await start({ DEMO_MODE: 'false' });
  jan = await app.tokenOf('jan.wisniewski@example.com');
  maria = await app.tokenOf('maria.wojcik@example.com');
});
after(() => app.stop());

const hold = (show, seatIds, more = {}) => app.call('POST', '/api/bookings', { token: more.token, body: { screeningId: show.id, seatIds, replace: more.replace } });
const pay = (code, token) => app.call('POST', `/api/bookings/${code}/pay`, { token });
const locks = (show) => app.models.Reservation.count({ where: { screeningId: show.id, lockKey: { [require('sequelize').Op.ne]: null } } });

test('twelve visitors who take the same seat at once: one gets it', async () => {
  const show = await app.showing();
  const wanted = [show.seat(1, 1), show.seat(1, 2)];
  const answers = await Promise.all(Array.from({ length: 12 }, (_, i) => hold(show, i % 2 ? wanted : [wanted[0]], { token: [undefined, jan, maria][i % 3] })));

  assert.equal(answers.filter((answer) => answer.status === 201).length, 1);
  assert.ok(answers.filter((answer) => answer.status !== 201).every((answer) => answer.status === 409 && answer.body.code === 'seat_taken'));
  const winner = answers.find((answer) => answer.status === 201).body;
  assert.equal(await locks(show), winner.seats.length);

  const paid = await Promise.all([1, 2, 3].map(() => pay(winner.code, winner.own ? undefined : jan)));
  assert.equal(paid.filter((answer) => answer.status === 200).length, winner.own ? 0 : 1, 'a second payment of one booking is refused');
});

test('the database itself refuses a second lock on a seat', async () => {
  const show = await app.showing();
  const { body } = await hold(show, [show.seat(1, 1)]);
  const booking = await app.models.Booking.findOne({ where: { code: body.code } });
  const row = { bookingId: booking.id, screeningId: show.id, seatId: show.seat(1, 1), status: 'held', lockKey: app.models.Reservation.lockOf(show.id, show.seat(1, 1)) };
  await assert.rejects(app.models.Reservation.create(row), { name: 'SequelizeUniqueConstraintError' });
});

test('a hold with a taken seat takes nothing', async () => {
  const show = await app.showing();
  assert.equal((await hold(show, [show.seat(1, 1)])).status, 201);
  const second = await hold(show, [show.seat(1, 1), show.seat(1, 2)]);
  assert.equal(second.status, 409);
  assert.deepEqual(second.body.seatIds, [show.seat(1, 1)]);
  assert.equal(await locks(show), 1);
});

test('seats of another hall, half a couch, a lonely seat and too many seats are refused', async () => {
  const show = await app.showing({ map: ['ssssssssssss', 'cccc'] });
  const other = await app.showing();
  const code = async (seatIds) => {
    const { status, body } = await hold(show, seatIds);
    return [status, body.code];
  };
  assert.deepEqual(await code([other.seat(1, 1)]), [400, 'wrong_hall']);
  assert.deepEqual(await code([show.seat(2, 1)]), [409, 'couple_half']);
  assert.deepEqual(await code([show.seat(1, 2)]), [409, 'lonely_seat']);
  assert.deepEqual(await code(show.seats.slice(0, 11).map((seat) => seat.id)), [400, 'invalid']);
  assert.deepEqual(await code([]), [400, 'invalid']);
  assert.deepEqual(await code(['1 OR 1=1']), [400, 'invalid']);
  assert.deepEqual((await hold({ id: 999999 }, [1])).body.code, 'no_screening');
  assert.equal(await locks(show), 0);
});

test('a repeated seat counts once', async () => {
  const show = await app.showing();
  const { body } = await hold(show, [show.seat(1, 1), show.seat(1, 1)]);
  assert.equal(body.seats.length, 1);
});

test('a hold ends after its time: the seats are free, the booking is gone', async () => {
  const show = await app.showing();
  const { body } = await hold(show, [show.seat(1, 1)]);
  assert.ok(body.secondsLeft > 7 * 60 && body.secondsLeft <= 8 * 60);
  await app.models.Booking.update({ expiresAt: new Date(Date.now() - 1000) }, { where: { code: body.code } });

  assert.equal((await pay(body.code)).status, 410);
  assert.equal((await hold(show, [show.seat(1, 1)])).status, 201);
  assert.equal((await app.call('GET', `/api/bookings/${body.code}`)).status, 404);
});

test('choosing other seats replaces the own hold', async () => {
  const show = await app.showing();
  const first = (await hold(show, [show.seat(1, 1)])).body;
  const second = await hold(show, [show.seat(1, 1), show.seat(1, 2)], { replace: first.code });
  assert.equal(second.status, 201);
  assert.equal(await locks(show), 2);
  assert.equal((await app.call('DELETE', `/api/bookings/${second.body.code}`)).status, 204);
  assert.equal(await locks(show), 0);
});

test('the server makes the price; numbers from the visitor are ignored', async () => {
  const show = await app.showing({ days: 3, price: 20, hour: 11, map: ['ssssvvvv'] });
  const [bar] = (await app.call('GET', '/api/bar')).body;
  const { body } = await app.call('POST', '/api/bookings', { body: { screeningId: show.id, seatIds: [show.seat(1, 1), show.seat(1, 2)], total: 1, price: 1 } });
  assert.equal(body.offer.key, 'early-hour');

  const { body: changed } = await app.call('PUT', `/api/bookings/${body.code}`, {
    body: { tickets: [{ seatId: show.seat(1, 1), type: 'reduced', price: 1 }], bar: [{ id: bar.id, quantity: 2, price: 1 }], offer: 'none', total: 1 },
  });
  assert.equal(changed.total, 1500 + 2000 + 2 * bar.price);
  assert.equal((await pay(body.code)).body.total, changed.total);
});

test('unknown words, offers and bar items are refused', async () => {
  const show = await app.showing();
  const { body } = await hold(show, [show.seat(1, 1)]);
  const change = async (value) => (await app.call('PUT', `/api/bookings/${body.code}`, { body: value })).status;
  assert.equal(await change({ tickets: [{ seatId: show.seat(1, 1), type: 'free' }] }), 400);
  assert.equal(await change({ offer: 'my-own-offer' }), 400);
  assert.equal(await change({ offer: '<b>text</b>' }), 400);
  assert.equal(await change({ bar: [{ id: 999, quantity: 1 }] }), 400);
  assert.equal(await change({ bar: [{ id: 1, quantity: 1000 }] }), 400);
  assert.equal(await change({ tickets: 'x' }), 400);
});

test('two family tickets cannot be paid, three can', async () => {
  const show = await app.showing();
  const two = (await hold(show, [show.seat(1, 1), show.seat(1, 2)])).body;
  const family = (booking) => app.call('PUT', `/api/bookings/${booking.code}`, { body: { tickets: booking.seats.map((seat) => ({ seatId: seat.id, type: 'family' })) } });
  assert.equal((await family(two)).body.problem, 'family_min');
  assert.equal((await pay(two.code)).body.code, 'family_min');
  const three = (await hold(show, [show.seat(2, 1), show.seat(2, 2), show.seat(2, 3)])).body;
  await family(three);
  assert.equal((await pay(three.code)).status, 200);
});

test('a returned ticket frees its seat, but not in the last hour', async () => {
  const show = await app.showing();
  const { body } = await hold(show, [show.seat(1, 1)]);
  await pay(body.code);
  assert.equal((await app.call('POST', `/api/bookings/${body.code}/cancel`)).body.status, 'cancelled');
  assert.equal((await app.call('POST', `/api/bookings/${body.code}/cancel`)).status, 409);
  assert.equal((await hold(show, [show.seat(1, 1)])).status, 201);

  const soon = await app.showing({ startTime: new Date(Date.now() + 30 * 60000) });
  const late = (await hold(soon, [soon.seat(1, 1)])).body;
  assert.equal((await pay(late.code)).body.canCancel, false);
  assert.equal((await app.call('POST', `/api/bookings/${late.code}/cancel`)).body.code, 'too_late');
});

test('a showing that has started sells nothing', async () => {
  const show = await app.showing({ startTime: new Date(Date.now() - 60000) });
  assert.deepEqual([(await hold(show, [show.seat(1, 1)])).status], [410]);
});

test('a ticket of an account opens for its owner only; points follow the payments', async () => {
  const show = await app.showing({ price: 27 });
  const before = (await app.call('GET', '/api/bookings/my', { token: jan })).body.club.points;
  const { body } = await hold(show, [show.seat(1, 1)], { token: jan });
  for (const token of [undefined, maria]) {
    for (const [method, path] of [['GET', ''], ['GET', '/calendar.ics'], ['POST', '/pay'], ['POST', '/cancel'], ['PUT', ''], ['DELETE', '']]) {
      assert.equal((await app.call(method, `/api/bookings/${body.code}${path}`, { token, body: method === 'PUT' ? {} : undefined })).status, 404, `${method} ${path}`);
    }
  }
  await pay(body.code, jan);
  const mine = (await app.call('GET', '/api/bookings/my', { token: jan })).body;
  assert.equal(mine.club.points, before + 27);
  assert.ok(mine.bookings.some((booking) => booking.code === body.code));

  const { body: file, headers } = await app.call('GET', `/api/bookings/${body.code}/calendar.ics`, { token: jan });
  assert.match(headers.get('content-type'), /text\/calendar/);
  assert.match(file, /BEGIN:VEVENT[\s\S]*DTSTART:\d{8}T\d{6}Z[\s\S]*END:VCALENDAR/);
});
