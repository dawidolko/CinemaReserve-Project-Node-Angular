/*
 * The built frontend served by the API itself, for a server with one container (STATIC_DIR). It adds the security
 * headers, keeps files whose address changes with their content for a year and asks again for all others, and sends
 * index.html with the texts of the page in it (seo.js) for every address of the Angular router.
 * Component styles are inline <style> elements, hence 'unsafe-inline' for styles; scripts come from files only.
 * other: An ordinary installation may link pictures and trailers of other sites. The demo loads nothing from
 * anywhere else.
 * MINUTE: Pages are made from the database, so each one is kept for a minute and the number of kept pages has
 * an end.
 * origin: SITE_URL is the public address. Without it the address of the request is used, which is right for
 * one host only.
 */
const fs = require('fs');
const path = require('path');
const express = require('express');
const demo = require('../config/demo');
const { render, sitemap } = require('../seo');

const other = demo.enabled ? '' : ' https:';
const POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data:${other}`,
  `media-src 'self'${other}`,
  "font-src 'self'",
  "connect-src 'self'",
  `frame-src ${demo.enabled ? "'none'" : 'https://www.youtube-nocookie.com'}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const securityHeaders = (req, res, next) => {
  res.set({
    'Content-Security-Policy': POLICY,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
  });
  if (demo.enabled && !demo.index) res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
};

const MINUTE = 60 * 1000;
const KEPT = 200;
const keep = (make) => {
  const kept = new Map();
  return async (key, ...rest) => {
    const old = kept.get(key);
    if (old && old.until > Date.now()) return old.value;
    const value = await make(key, ...rest);
    kept.delete(key);
    kept.set(key, { value, until: Date.now() + MINUTE });
    if (kept.size > KEPT) kept.delete(kept.keys().next().value);
    return value;
  };
};

const site = (dir) => {
  const root = path.resolve(dir);
  const template = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const router = express.Router();
  const origin = (req) => (process.env.SITE_URL || `${req.protocol}://${/^[\w.:-]+$/.test(req.headers.host || '') ? req.headers.host : 'localhost'}`).replace(/\/$/, '');
  const page = keep((key, url, address) => render(template, url, address));
  const map = keep((address) => sitemap(address));

  router.get('/robots.txt', (req, res) => {
    const open = !demo.enabled || demo.index;
    res.type('text/plain').send(`User-agent: *\nDisallow: /api/\n${open ? `Sitemap: ${origin(req)}/sitemap.xml\n` : ''}`);
  });
  router.get('/sitemap.xml', async (req, res, next) => {
    try { res.type('application/xml').send(await map(origin(req))); } catch (error) { next(error); }
  });

  router.use(express.static(root, {
    index: false,
    setHeaders: (res, file) => {
      const forever = /-[A-Z0-9]{8}\.\w+$/.test(file) || /[?&]v=\w/.test(res.req.url);
      res.set('Cache-Control', forever ? 'public, max-age=31536000, immutable' : 'no-cache');
    },
  }));

  router.get('*', async (req, res, next) => {
    if (path.extname(req.path)) return next();
    try {
      const { status, html } = await page(`${origin(req)}${req.path.slice(0, 300)}`, req.path.slice(0, 300), origin(req));
      res.status(status).set('Cache-Control', 'no-cache').type('html').send(html);
    } catch (error) { next(error); }
  });

  return router;
};

module.exports = { securityHeaders, site };
