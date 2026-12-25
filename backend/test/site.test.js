/* The pages as a search engine and a shared link see them: rendered by the server from the template of the frontend. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { start } = require('./helpers');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-site-'));
fs.copyFileSync(path.join(__dirname, '../../frontend/src/index.html'), path.join(dir, 'index.html'));
fs.writeFileSync(path.join(dir, 'main-ABCDEFGH.js'), '1');
fs.writeFileSync(path.join(dir, 'boot.js'), '1');

let app;
before(async () => { app = await start({ DEMO_MODE: 'true', STATIC_DIR: dir, SITE_URL: 'https://cinema.example.com' }); });
after(async () => {
  await app.stop();
  fs.rmSync(dir, { recursive: true, force: true });
});

const page = async (url) => {
  const { status, body, headers } = await app.call('GET', url);
  const data = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(body)?.[1];
  return { status, body, headers, title: /<title>(.*?)<\/title>/.exec(body)?.[1], data: data ? JSON.parse(data)['@graph'] : [] };
};

test('a film page names the film, its showings and its other language', async () => {
  const { status, body, title, data } = await page('/film/nosferatu');
  assert.equal(status, 200);
  assert.match(title, /^Nosferatu, symfonia grozy \(1922\) \| CinemaReserve$/);
  assert.match(body, /<html lang="pl">/);
  assert.match(body, /<link rel="canonical" href="https:\/\/cinema\.example\.com\/film\/nosferatu">/);
  assert.match(body, /hreflang="en" href="https:\/\/cinema\.example\.com\/en\/film\/nosferatu"/);
  assert.match(body, /<meta property="og:image" content="https:\/\/cinema\.example\.com\/media\/films\/nosferatu\/still\.webp/);
  assert.equal(data[0]['@type'], 'Movie');
  assert.equal(data[0].duration, 'PT94M');
  assert.ok(data.some((entry) => entry['@type'] === 'ScreeningEvent' && entry.location['@type'] === 'MovieTheater' && entry.offers.priceCurrency === 'PLN'));

  const english = await page('/en/film/nosferatu');
  assert.match(english.body, /<html lang="en">/);
  assert.match(english.title, /^Nosferatu \(1922\)/);
});

test('every public page has its own title and description in both languages', async () => {
  const seen = new Set();
  for (const url of ['/', '/programme', '/films', '/coming-soon', '/events', '/events/classics-on-the-big-screen', '/offers', '/cinemas', '/cinemas/krakow', '/credits']) {
    for (const address of [url, `/en${url === '/' ? '' : url}`]) {
      const { status, body, title } = await page(address);
      assert.equal(status, 200, address);
      const text = /<meta name="description" content="([^"]*)"/.exec(body)[1];
      assert.ok(text.length > 40 && text.length <= 170, `${address}: ${text.length}`);
      assert.ok(!seen.has(title + text), address);
      seen.add(title + text);
    }
  }
});

test('private pages stay out of the index, unknown ones answer 404', async () => {
  for (const url of ['/login', '/my-tickets', '/admin/planner', '/book/1', `/ticket/${'A'.repeat(17)}`]) {
    const { status, body } = await page(url);
    assert.equal(status, 200, url);
    assert.match(body, /<meta name="robots" content="noindex">/);
    assert.ok(!body.includes('rel="canonical"'), url);
  }
  for (const url of ['/nope', '/film/nope', '/cinemas/nope', '/en/film/nope', '/film/%3Cscript%3E']) assert.equal((await page(url)).status, 404, url);
});

test('texts of the database cannot leave their place in the page', async () => {
  const film = await app.models.Movie.findOne({ where: { slug: 'charade' } });
  await film.update({ titlePl: '</script><script>alert(1)</script>"><b>$&' });
  const { body, title } = await page('/film/charade');
  assert.ok(!body.includes('<script>alert(1)'));
  assert.match(title, /&#60;b&#62;\$&#38;/);
});

test('the sitemap lists every film, event and cinema in both languages; the demo is closed to robots', async () => {
  const { body } = await app.call('GET', '/sitemap.xml');
  assert.equal(body.match(/<url>/g).length, 2 * (8 + 24 + 3 + 5));
  const robots = (await app.call('GET', '/robots.txt')).body;
  assert.ok(!robots.includes('Sitemap'));
});

test('files with a hash or a version are kept for a year, the others are asked for again', async () => {
  const cache = async (url) => (await app.call('GET', url)).headers.get('cache-control');
  assert.match(await cache('/main-ABCDEFGH.js'), /immutable/);
  assert.match(await cache('/boot.js?v=2'), /immutable/);
  assert.equal(await cache('/boot.js'), 'no-cache');
  assert.equal(await cache('/'), 'no-cache');
});
