/*
 * The built frontend served by the API itself, for a server with one container (STATIC_DIR). It adds the security
 * headers, long caching for files with a hash in the name, and index.html for every address of the Angular router.
 * Component styles are inline <style> elements, hence 'unsafe-inline' for styles; scripts come from files only.
 */
const path = require('path');
const express = require('express');
const demo = require('../config/demo');

const POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  'frame-src https://www.youtube-nocookie.com',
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

const site = (dir) => {
  const root = path.resolve(dir);
  const router = express.Router();

  router.use(express.static(root, {
    index: false,
    setHeaders: (res, file) => {
      const hashed = /-[A-Z0-9]{8}\.\w+$/.test(file);
      res.set('Cache-Control', hashed ? 'public, max-age=31536000, immutable' : 'public, max-age=3600');
    },
  }));

  router.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || path.extname(req.path)) return next();
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(root, 'index.html'));
  });

  return router;
};

module.exports = { securityHeaders, site };
