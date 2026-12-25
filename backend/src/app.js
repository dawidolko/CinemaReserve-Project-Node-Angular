/*
 * The Express application: the API under /api and, when STATIC_DIR is set, the built frontend beside it.
 */
const express = require('express');
const cors = require('cors');

const { readLimit } = require('./middleware/limits');
const shop = require('./routes/shop');
const demo = require('./config/demo');
const { demoGuard } = require('./middleware/demo');
const { securityHeaders, site } = require('./middleware/site');

const app = express();

app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY);

app.use(securityHeaders);
if (!demo.enabled) app.use(cors());
app.use(express.json({ limit: '100kb' }));
app.use(demoGuard);

app.use('/api', readLimit);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/movies', require('./routes/movies'));
app.use('/api/screenings', require('./routes/screenings'));
app.use('/api/halls', require('./routes/halls'));
app.use('/api/cinemas', require('./routes/cinemas'));
app.use('/api/events', require('./routes/events'));
app.use('/api/bar', shop.bar);
app.use('/api/offers', shop.offers);
app.use('/api/rules', shop.rules);
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/watchlist', require('./routes/watchlist'));
app.use('/api/content', require('./routes/content'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/demo', require('./routes/demo'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found.', code: 'not_found' });
});

if (process.env.STATIC_DIR) app.use(site(process.env.STATIC_DIR));

/* A body that is no JSON, an address that cannot be decoded, a page that failed: a short answer without a stack. */
app.use((req, res) => {
  res.status(404).type('text/plain').send('Not found.');
});
/* Express recognises an error handler by its four arguments. */
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  if (status === 500) console.error(error);
  res.status(status).json({ error: status === 500 ? 'Something went wrong on the server.' : 'This request cannot be read.', code: status === 500 ? 'server' : 'invalid' });
});

module.exports = app;
