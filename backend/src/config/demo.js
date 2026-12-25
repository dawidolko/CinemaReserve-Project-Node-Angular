/*
 * The public demo (DEMO_MODE=true). Only the requests in `writes` may change anything, everything else is refused, so
 * no text of a visitor is ever stored and a new route is closed until somebody opens it here. `account` is the sample
 * customer behind the one-click login. DEMO_INDEX=true lets search engines in.
 *
 * Why each write is open:
 *   auth/login, demo/login   signing in, changes no data
 *   demo/panel               a token that reads the panel (see middleware/auth.js), changes no data
 *   bookings                 holds seats: a showing and a list of seat numbers
 *   bookings/<code>          PUT: ticket types, bar items and an offer, all of them ids or words from a fixed list;
 *                            DELETE: gives the held seats back
 *   bookings/<code>/pay      the marked demo payment; the body is not read
 *   bookings/<code>/cancel   returns a ticket; the body is not read
 *   watchlist/<film>         PUT and DELETE: one film on the list of the sample customer; the body is not read
 */
const CODE = '[A-Z2-9]{17}';

module.exports = {
  enabled: process.env.DEMO_MODE === 'true',
  index: process.env.DEMO_INDEX === 'true',
  adminPassword: process.env.DEMO_ADMIN_PASSWORD || '',
  account: 'jan.wisniewski@example.com',
  writes: [
    ['POST', /^\/api\/auth\/login\/?$/],
    ['POST', /^\/api\/demo\/(login|panel)\/?$/],
    ['POST', /^\/api\/bookings\/?$/],
    ['PUT', new RegExp(`^/api/bookings/${CODE}/?$`)],
    ['DELETE', new RegExp(`^/api/bookings/${CODE}/?$`)],
    ['POST', new RegExp(`^/api/bookings/${CODE}/(pay|cancel)/?$`)],
    ['PUT', /^\/api\/watchlist\/\d+\/?$/],
    ['DELETE', /^\/api\/watchlist\/\d+\/?$/],
  ],
};
