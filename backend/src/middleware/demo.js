/* Refuses every change that the public demo does not allow (see config/demo.js). */
const demo = require('../config/demo');

const READS = ['GET', 'HEAD', 'OPTIONS'];

const demoGuard = (req, res, next) => {
  const allowed = !demo.enabled
    || READS.includes(req.method)
    || demo.writes.some(([method, path]) => method === req.method && path.test(req.path));
  if (allowed) return next();
  res.status(403).json({ error: 'This action is switched off in the demo.', code: 'demo_off' });
};

module.exports = { demoGuard };
