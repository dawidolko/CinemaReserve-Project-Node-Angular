/*
 * Request limits. Signing in: five tries a minute for one account from one address and twenty for the address.
 * Bookings: thirty a minute for one address. Behind a proxy TRUST_PROXY has to name it, or every visitor counts as one.
 */
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const perMinute = (limit, error, keyGenerator) => rateLimit({
  windowMs: 60 * 1000,
  limit,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error },
  ...(keyGenerator && { keyGenerator }),
});

const SLOW_DOWN = 'Too many sign-in attempts. Wait a minute and try again.';

const loginLimit = [
  perMinute(20, SLOW_DOWN),
  perMinute(5, SLOW_DOWN, (req) => `${String(req.body?.email).toLowerCase()}|${ipKeyGenerator(req.ip)}`),
];
const demoLoginLimit = perMinute(20, SLOW_DOWN);
const bookingLimit = perMinute(30, 'Too many bookings. Wait a minute and try again.');

module.exports = { loginLimit, demoLoginLimit, bookingLimit };
