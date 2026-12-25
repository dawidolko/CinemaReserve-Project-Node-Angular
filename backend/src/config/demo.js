/*
 * The public demo (DEMO_MODE=true). Only the requests in `writes` may change anything, everything else is refused, so
 * no text of a visitor is ever stored and a new route is closed until somebody opens it here. `account` is the sample
 * customer behind the one-click login. DEMO_INDEX=true lets search engines in.
 */
module.exports = {
  enabled: process.env.DEMO_MODE === 'true',
  index: process.env.DEMO_INDEX === 'true',
  adminPassword: process.env.DEMO_ADMIN_PASSWORD || '',
  account: 'jan.wisniewski@example.com',
  writes: [
    ['POST', /^\/api\/auth\/login\/?$/],
    ['POST', /^\/api\/demo\/login\/?$/],
    ['POST', /^\/api\/reservations\/?$/],
    ['PATCH', /^\/api\/reservations\/\d+\/cancel\/?$/],
  ],
};
