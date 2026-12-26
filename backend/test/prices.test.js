/* The price of a booking and the rules of a hall map, without a server.
   at: 4 January 2027 is a Monday, 6 January a Wednesday. Hours are UTC, one less than in the cinema. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { quote, ticketPrice, levelOf, pointsOf } = require('../src/lib/prices');
const { lonely, partners, check } = require('../src/lib/seats');
const { seatsOf } = require('../src/seeders/cinemas');
const { offers } = require('../src/seeders/shop');

const every = offers.map((offer) => ({ active: true, ...offer }));
const at = (day, hour) => ({ price: '27.00', startTime: new Date(Date.UTC(2027, 0, day, hour)) });
const seats = (...types) => types.map(([seatType, ticketType = 'normal'], index) => ({ id: index + 1, seatType, ticketType }));
const priceOf = (screening, chosen, more = {}) => quote({ screening, movie: { series: 'open' }, seats: chosen, bar: [], offers: every, ...more });

test('a ticket is a share of the price of the showing plus the seat, in whole ten grosze', () => {
  const screening = at(5, 18);
  assert.equal(ticketPrice(screening, 'normal', 'standard'), 2700);
  assert.equal(ticketPrice(screening, 'reduced', 'standard'), 2030);
  assert.equal(ticketPrice(screening, 'senior', 'vip'), 1890 + 800);
  assert.equal(ticketPrice(screening, 'family', 'couple'), 1940 + 600);
});

test('no offer counts on an ordinary evening', () => {
  const sum = priceOf(at(5, 18), seats(['standard'], ['vip', 'reduced']));
  assert.deepEqual([sum.offers, sum.discount, sum.total], [[], 0, 2700 + 2030 + 800]);
});

test('each offer of the sample data changes the price only when its conditions are met', () => {
  const classic = { movie: { series: 'classic' } };
  assert.equal(priceOf(at(4, 18), seats(['vip'], ['standard']), classic).total, 2800);
  assert.equal(priceOf(at(4, 18), seats(['vip']), {}).discount, 0);
  assert.equal(priceOf(at(5, 18), seats(['vip']), classic).discount, 0);

  assert.equal(priceOf(at(6, 18), seats(['vip'], ['standard'])).discount, 700);
  assert.equal(priceOf(at(5, 11), seats(['standard'])).offer.key, 'early-hour');
  assert.equal(priceOf(at(5, 12), seats(['standard'])).offer, null);
  assert.equal(priceOf(at(5, 18), seats(['couple'], ['couple'])).discount, 2 * 500);

  const bar = [{ item: { price: 2100 }, quantity: 2 }];
  assert.equal(priceOf(at(5, 18), seats(['standard'], ['standard'], ['standard'], ['standard']), { bar }).discount, 840);
  assert.equal(priceOf(at(5, 18), seats(['standard'], ['standard'], ['standard']), { bar }).discount, 0);
});

test('one offer counts: the best one, the chosen one or none', () => {
  const chosen = seats(['vip'], ['standard']);
  const best = priceOf(at(6, 10), chosen);
  assert.deepEqual(best.offers.map((offer) => offer.key), ['early-hour', 'vip-wednesday']);
  assert.equal(best.offer.key, 'early-hour');
  assert.equal(priceOf(at(6, 10), chosen, { offerKey: 'vip-wednesday' }).offer.key, 'vip-wednesday');
  assert.equal(priceOf(at(6, 10), chosen, { offerKey: 'none' }).discount, 0);
  assert.equal(priceOf(at(5, 18), chosen, { offerKey: 'early-hour' }).discount, 0, 'an offer that does not fit takes nothing off');
});

test('family tickets need three people', () => {
  assert.equal(priceOf(at(5, 18), seats(['standard', 'family'], ['standard', 'family'])).problem, 'family_min');
  assert.equal(priceOf(at(5, 18), seats(['standard', 'family'], ['standard', 'family'], ['standard', 'family'])).problem, null);
});

test('the club takes its share off the bar before the offer does, and a point is a whole zloty', () => {
  const sum = priceOf(at(5, 18), seats(['standard']), { bar: [{ item: { price: 2000 }, quantity: 1 }], points: 300 });
  assert.deepEqual([sum.barFull, sum.club, sum.barTotal, sum.total], [2000, 200, 1800, 4500]);
  assert.deepEqual([0, 99, 100, 299, 300].map((points) => levelOf(points).key), ['back', 'back', 'middle', 'middle', 'front']);
  assert.equal(pointsOf(4599), 45);
});

const hall = (...lines) => seatsOf(lines).map((seat) => ({ ...seat, id: seat.row * 100 + seat.col }));
const ids = (...list) => new Set(list);

test('a single seat may not stay alone, unless nothing better is possible', () => {
  const row = hall('ssssss');
  assert.deepEqual(lonely(row, ids(), ids(102, 103)), [101]);
  assert.deepEqual(lonely(row, ids(), ids(101, 102)), []);
  assert.deepEqual(lonely(row, ids(101), ids(103)), [102]);
  assert.deepEqual(lonely(hall('sss'), ids(), ids(101, 102)), [], 'one of three has to stay');
  assert.deepEqual(lonely(row, ids(102), ids(105, 106)), [], 'seat 1 was alone before');
  assert.deepEqual(lonely(hall('ss ssss'), ids(), ids(104, 105)), [], 'an aisle ends the line');
});

test('a couch is sold whole and never pairs across an aisle', () => {
  const row = hall('cccc cc');
  const pair = partners(row);
  assert.deepEqual([pair.get(101), pair.get(103), pair.get(106)], [102, 104, 107]);
  assert.throws(() => check(row, ids(), ids(102, 103)), (error) => error.code === 'couple_half');
  assert.doesNotThrow(() => check(row, ids(), ids(103, 104)));
});
