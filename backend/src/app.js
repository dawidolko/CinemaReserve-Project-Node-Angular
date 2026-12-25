/*
 * The Express application: the API under /api and, when STATIC_DIR is set, the built frontend beside it.
 */
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const movieRoutes = require('./routes/movies');
const screeningRoutes = require('./routes/screenings');
const hallRoutes = require('./routes/halls');
const reservationRoutes = require('./routes/reservations');
const contentRoutes = require('./routes/content');
const adminRoutes = require('./routes/admin');
const demoRoutes = require('./routes/demo');
const demo = require('./config/demo');
const { demoGuard } = require('./middleware/demo');
const { securityHeaders, site } = require('./middleware/site');

const app = express();

app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY);

app.use(securityHeaders);
if (!demo.enabled) app.use(cors());
app.use(express.json());
app.use(demoGuard);

app.use('/api/auth', authRoutes);
app.use('/api/movies', movieRoutes);
app.use('/api/screenings', screeningRoutes);
app.use('/api/halls', hallRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/demo', demoRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

if (process.env.STATIC_DIR) app.use(site(process.env.STATIC_DIR));

module.exports = app;
