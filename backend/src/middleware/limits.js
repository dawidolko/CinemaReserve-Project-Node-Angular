/*
 * Request limits. Signing in: five tries a minute for one account from one address and twenty for the address.
 * Bookings: thirty a minute for one address. Behind a proxy TRUST_PROXY has to name it, or every visitor counts as one.
 * loginInput runs first: it refuses an e-mail or a password that is not text, because a list of addresses would count
 * under another key and still find the account, and it cuts the spaces, so the counter and the query see one value.
 * Letters outside ASCII are refused too: MySQL finds "admin" for "ádmin", which would open a counter of its own.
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

const loginInput = (req, res, next) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  req.body.email = email.trim();
  if (!/^[\x21-\x7e]+$/.test(req.body.email)) {
    return res.status(400).json({ error: 'The email may hold only letters without accents, digits and signs.' });
  }
  next();
};

const loginLimit = [
  loginInput,
  perMinute(20, SLOW_DOWN),
  perMinute(5, SLOW_DOWN, (req) => `${req.body.email.toLowerCase()}|${ipKeyGenerator(req.ip)}`),
];
const demoLoginLimit = perMinute(20, SLOW_DOWN);
const bookingLimit = perMinute(30, 'Too many bookings. Wait a minute and try again.');

module.exports = { loginLimit, demoLoginLimit, bookingLimit };
