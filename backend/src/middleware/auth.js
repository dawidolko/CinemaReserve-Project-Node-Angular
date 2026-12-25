/*
 * Who is asking. `authenticate` needs a valid token, `identify` takes one when it is there and lets a guest through.
 *
 * A token with `look: true` exists only in the public demo (POST /api/demo/panel). It belongs to the sample customer,
 * opens the panel for reading and nothing else: requireAdmin lets it pass for GET only, on top of the demo guard that
 * refuses every change anyway.
 */
const jwt = require('jsonwebtoken');
const demo = require('../config/demo');
const { User } = require('../models');

const userOf = async (header) => {
  const decoded = jwt.verify(header.slice('Bearer '.length), process.env.JWT_SECRET);
  const user = await User.findByPk(decoded.id);
  if (!user) throw new Error('Unknown user.');
  return { user, look: demo.enabled && decoded.look === true };
};

const refuse = (res, error) => res.status(401).json({ error, code: 'signed_out' });

const authenticate = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return refuse(res, 'Access denied. No token provided.');
  try {
    Object.assign(req, await userOf(header));
  } catch {
    return refuse(res, 'Invalid token.');
  }
  next();
};

const identify = (req, res, next) => (req.headers.authorization ? authenticate(req, res, next) : next());

const requireAdmin = (req, res, next) => {
  if (req.user.role === 'admin' || (req.look && req.method === 'GET')) return next();
  res.status(403).json({ error: 'Admin access required.', code: 'admin_only' });
};

module.exports = { authenticate, identify, requireAdmin };
