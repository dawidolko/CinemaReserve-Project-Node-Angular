/*
 * Starts the API. The public demo rebuilds its sample data at every start and ends itself at 02:00 UTC; Docker starts it
 * again, so each day begins with the same data and one process is enough.
 */
const app = require('./app');
const demo = require('./config/demo');
const { sequelize } = require('./models');
const migrate = require('./migrate');
const { releaseExpired } = require('./lib/bookings');

const PORT = process.env.PORT || 3000;
const DAY = 24 * 60 * 60 * 1000;
const RESET_AT = 2 * 60 * 60 * 1000;

const untilReset = () => DAY - ((Date.now() - RESET_AT) % DAY);

async function start() {
  try {
    if (demo.enabled && !process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set.');
    await sequelize.authenticate();
    console.log('Database connected successfully.');

    if (demo.enabled) {
      await require('./seeders/seed')();
    } else {
      await migrate();
    }
    console.log('Database synced.');

    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

    const sweeper = setInterval(() => releaseExpired().catch(() => {}), 60 * 1000);
    sweeper.unref();

    const stop = () => {
      server.close(() => process.exit(0));
      server.closeIdleConnections();
      setTimeout(() => process.exit(0), 5000).unref();
    };
    process.on('SIGTERM', stop);
    process.on('SIGINT', stop);
    if (demo.enabled) setTimeout(stop, untilReset());
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
