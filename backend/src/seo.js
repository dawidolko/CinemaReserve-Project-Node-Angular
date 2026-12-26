/*
 * What a search engine and a shared link see: title, description, canonical address, language links, og tags, structured
 * data and a plain version of the page inside <noscript>. The texts come from the dictionaries of the frontend, so both
 * sides say the same. An address that is no page answers with 404.
 * folder: The dictionaries lie beside this folder in the image of the demo and in frontend/ in the
 * repository.
 * BUILD: Each returns what differs from the texts of the dictionary: { title, text, image, data, html }, or
 * null for 404.
 * pageOf: Finds the page of an address: its key in the dictionary, whether it may be indexed, and the slug it
 * carries.
 * output: A still of the film instead of the picture of the site, so its size and description go too.
 */
const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');
const { Movie, Cinema, Event } = require('./models');
const programme = require('./lib/programme');
const { clockOf, dayOf } = require('./lib/time');

const LANGS = ['pl', 'en'];
const PAGES = { '/': 'home', '/programme': 'programme', '/films': 'films', '/coming-soon': 'soon', '/events': 'events', '/offers': 'offers', '/cinemas': 'cinemas', '/credits': 'credits' };
const PRIVATE = [[/^\/login$/, 'login'], [/^\/register$/, 'register'], [/^\/profile$/, 'profile'], [/^\/my-tickets$/, 'tickets'], [/^\/watchlist$/, 'watchlist'],
  [/^\/book\/\d+$/, 'book'], [/^\/ticket\/[A-Z2-9]{17}$/, 'ticket'], [/^\/admin(\/[a-z]+)?$/, 'panel'], [/^\/(movie\/[\w-]+|screening\/\d+\/seats|my-reservations)$/, 'tickets']];

const folder = ['../i18n', '../../frontend/src/i18n'].map((name) => path.join(__dirname, name)).find((name) => fs.existsSync(name));
const words = Object.fromEntries(LANGS.map((lang) => [lang, folder ? JSON.parse(fs.readFileSync(path.join(folder, `${lang}.json`), 'utf8')).meta : {}]));

const escape = (text) => String(text ?? '').replace(/[&<>"']/g, (mark) => `&#${mark.charCodeAt(0)};`);
const pick = (row, field, lang) => (lang === 'pl' ? row[`${field}Pl`] || row[field] || row[`${field}En`] : row[`${field}En`] || row[field] || row[`${field}Pl`]) || '';
const inLang = (lang, address) => (lang === 'pl' ? address : `/en${address === '/' ? '' : address}`);
const short = (text) => (text.length > 155 ? `${text.slice(0, 152).replace(/\s+\S*$/, '')}...` : text);

const movieData = (film, lang, site) => ({
  '@type': 'Movie', name: pick(film, 'title', lang), url: site + inLang(lang, `/film/${film.slug}`),
  ...(film.posterUrl && { image: new URL(film.posterUrl, site).href }),
  ...(film.description && { description: pick(film, 'description', lang) }),
  datePublished: film.releaseDate, duration: `PT${film.duration}M`,
  director: film.director.split(', ').map((name) => ({ '@type': 'Person', name })),
  ...(film.cast && { actor: film.cast.split(', ').map((name) => ({ '@type': 'Person', name })) }),
});
const theaterData = (cinema, lang, site) => ({
  '@type': 'MovieTheater', name: cinema.name, url: site + inLang(lang, `/cinemas/${cinema.slug}`),
  address: { '@type': 'PostalAddress', ...(cinema.address && { streetAddress: cinema.address.split(',')[0] }), addressLocality: cinema.city, addressCountry: 'PL' },
});
const showingData = (show, film, lang, site) => ({
  '@type': 'ScreeningEvent', name: pick(film, 'title', lang), startDate: new Date(show.startTime).toISOString(), endDate: new Date(show.endTime).toISOString(),
  eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', videoFormat: show.format,
  location: theaterData({ ...show.cinema }, lang, site),
  workPresented: { '@type': 'Movie', name: pick(film, 'title', lang), url: site + inLang(lang, `/film/${film.slug}`) },
  offers: { '@type': 'Offer', price: (show.price / 100).toFixed(2), priceCurrency: 'PLN', url: `${site}${inLang(lang, `/book/${show.id}`)}`, availability: `https://schema.org/${show.free ? 'InStock' : 'SoldOut'}` },
});

const list = (lang, rows) => `<ul>${rows.map(([address, text]) => `<li><a href="${escape(inLang(lang, address))}">${escape(text)}</a></li>`).join('')}</ul>`;
const filmLink = (lang) => (film) => [`/film/${film.slug}`, `${pick(film, 'title', lang)} (${film.releaseDate.slice(0, 4)})`];
const films = (where) => Movie.findAll({ attributes: [...programme.FILM_BRIEF, 'description', 'descriptionPl', 'cast'], where, order: [['releaseDate', 'DESC']], limit: 100 });
const opening = (later) => ({ premiereDate: later ? { [Op.gt]: dayOf() } : { [Op.or]: [null, { [Op.lte]: dayOf() }] } });
const by = (model, slug, options) => (/^[a-z0-9-]{1,80}$/.test(slug) ? model.findOne({ where: { slug }, ...options }) : null);

const BUILD = {
  async home(lang, site) {
    const [now, cinemas] = await Promise.all([films(opening(false)), Cinema.findAll({ order: ['position'], limit: 50 })]);
    return {
      data: [{ '@type': 'WebSite', name: 'CinemaReserve', url: site + inLang(lang, '/'), inLanguage: lang }, ...cinemas.map((cinema) => theaterData(cinema, lang, site))],
      html: list(lang, now.map(filmLink(lang))) + list(lang, cinemas.map((cinema) => [`/cinemas/${cinema.slug}`, cinema.name])),
    };
  },
  async programme(lang, site) {
    const shows = await programme.screenings({ startTime: programme.upcoming(1) }, { limit: 60 });
    return {
      data: shows.slice(0, 20).map((show) => showingData(show, show.movie, lang, site)),
      html: list(lang, shows.map((show) => [`/film/${show.movie.slug}`, `${clockOf(show.startTime)} ${pick(show.movie, 'title', lang)}, ${show.cinema.city}`])),
    };
  },
  async films(lang) { return { html: list(lang, (await films(opening(false))).map(filmLink(lang))) }; },
  async soon(lang) { return { html: list(lang, (await films(opening(true))).map(filmLink(lang))) }; },
  async events(lang) {
    const events = await Event.findAll({ order: ['position'], limit: 30 });
    return { html: list(lang, events.map((event) => [`/events/${event.slug}`, pick(event, 'title', lang)])) };
  },
  async cinemas(lang, site) {
    const cinemas = await Cinema.findAll({ order: ['position'], limit: 50 });
    return { data: cinemas.map((cinema) => theaterData(cinema, lang, site)), html: list(lang, cinemas.map((cinema) => [`/cinemas/${cinema.slug}`, `${cinema.name}, ${cinema.address}`])) };
  },
  async film(lang, site, slug) {
    const film = await by(Movie, slug);
    if (!film) return null;
    const shows = await programme.screenings({ movieId: film.id, startTime: programme.upcoming() }, { limit: 10 });
    return {
      title: `${pick(film, 'title', lang)} (${film.releaseDate.slice(0, 4)})`, text: short(pick(film, 'description', lang)), image: film.stillUrl,
      data: [movieData(film, lang, site), ...shows.map((show) => showingData(show, film, lang, site))],
      html: `<p>${escape(pick(film, 'description', lang))}</p><p>${escape(film.director)}</p>`,
    };
  },
  async event(lang, site, slug) {
    const event = await by(Event, slug, { include: [{ model: Movie, attributes: programme.FILM_BRIEF, through: { attributes: [] } }] });
    if (!event) return null;
    return { title: pick(event, 'title', lang), text: short(pick(event, 'text', lang)), image: event.imageUrl, html: list(lang, event.Movies.map(filmLink(lang))) };
  },
  async cinema(lang, site, slug) {
    const cinema = await by(Cinema, slug);
    if (!cinema) return null;
    const today = await programme.day(cinema, dayOf());
    return {
      title: cinema.name, text: short(`${pick(cinema, 'about', lang)} ${cinema.address}.`), image: cinema.photoUrl,
      data: [theaterData(cinema, lang, site)], html: `<p>${escape(cinema.address)}</p>${list(lang, today.map(({ movie }) => filmLink(lang)(movie)))}`,
    };
  },
};

const pageOf = (address) => {
  if (PAGES[address]) return { key: PAGES[address], open: true };
  const [, kind, slug] = /^\/(film|events|cinemas)\/([^/]+)$/.exec(address) || [];
  if (kind) return { key: { film: 'film', events: 'event', cinemas: 'cinema' }[kind], open: true, slug };
  const hidden = PRIVATE.find(([pattern]) => pattern.test(address));
  return hidden ? { key: hidden[1], open: false } : null;
};

const render = async (template, url, site) => {
  const lang = /^\/en(\/|$)/.test(url) ? 'en' : 'pl';
  const address = (lang === 'en' ? url.slice(3) : url).replace(/\/+$/, '') || '/';
  const page = pageOf(address);
  const built = page?.open && BUILD[page.key] ? await BUILD[page.key](lang, site, page.slug) : {};
  const found = page && built;
  const meta = words[lang][found ? page.key : 'missing'] || { title: 'CinemaReserve', text: '' };
  const { title = meta.title, text = meta.text, image, data = [], html = '' } = built || {};
  const full = `${title} | CinemaReserve`;
  const own = site + inLang(lang, address);

  const head = [
    ...(found && page.open ? [
      `<link rel="canonical" href="${escape(own)}">`,
      ...LANGS.map((name) => `<link rel="alternate" hreflang="${name}" href="${escape(site + inLang(name, address))}">`),
      `<link rel="alternate" hreflang="x-default" href="${escape(site + address)}">`,
    ] : ['<meta name="robots" content="noindex">']),
    ...(data.length ? [`<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': data }).replace(/</g, '\\u003c')}</script>`] : []),
  ].join('');
  const tag = (page_, pattern, value) => page_.replace(pattern, (all, before) => `${before}${escape(value)}">`);
  let output = template
    .replace(/<html lang="\w+">/, `<html lang="${lang}">`)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(full)}</title>`)
    .replace('</head>', () => `${head}</head>`)
    .replace('</body>', () => `<noscript><h1>${escape(title)}</h1><p>${escape(text)}</p>${html}</noscript></body>`);
  output = tag(output, /(<meta name="description" content=")[^"]*">/, text);
  output = tag(output, /(<meta property="og:title" content=")[^"]*">/, full);
  output = tag(output, /(<meta property="og:description" content=")[^"]*">/, text);
  output = tag(output, /(<meta property="og:url" content=")[^"]*">/, own);
  output = tag(output, /(<meta property="og:locale" content=")[^"]*">/, lang === 'pl' ? 'pl_PL' : 'en_GB');
  if (image) {
    output = output.replace(/\s*<meta property="og:image:(type|width|height|alt)"[^>]*>/g, '');
    output = tag(output, /(<meta property="og:image" content=")[^"]*">/, new URL(image, site).href);
  } else {
    output = tag(output, /(<meta property="og:image" content=")[^"]*">/, `${site}/og-image.jpg?v=3`);
  }
  return { status: found ? 200 : 404, html: output };
};

const sitemap = async (site) => {
  const [movies, events, cinemas] = await Promise.all([Movie, Event, Cinema].map((model) => model.findAll({ attributes: ['slug'], raw: true, limit: 1000 })));
  const addresses = [...Object.keys(PAGES), ...movies.map((row) => `/film/${row.slug}`), ...events.map((row) => `/events/${row.slug}`), ...cinemas.map((row) => `/cinemas/${row.slug}`)];
  const links = (address) => LANGS.map((lang) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${escape(site + inLang(lang, address))}"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${
    addresses.flatMap((address) => LANGS.map((lang) => `<url><loc>${escape(site + inLang(lang, address))}</loc>${links(address)}</url>`)).join('\n')}\n</urlset>\n`;
};

module.exports = { render, sitemap };
