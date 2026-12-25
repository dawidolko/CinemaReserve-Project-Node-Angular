/*
 * Tells the frontend whether this is the public demo, signs a visitor in as the sample customer with one click, and
 * gives a token that opens the panel for reading (see middleware/auth.js).
 */
const express = require('express');
const jwt = require('jsonwebtoken');
const demo = require('../config/demo');
const { User } = require('../models');
const { demoLoginLimit } = require('../middleware/limits');
const { ApiError, route } = require('../lib/errors');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({ enabled: demo.enabled });
});

const signIn = (look) => route(async (req, res) => {
  if (!demo.enabled) throw new ApiError(404, 'not_found', 'Not found.');
  const user = await User.findOne({ where: { email: demo.account } });
  if (!user) throw new ApiError(503, 'not_ready', 'The demo account is not ready. Try again in a moment.');
  const token = jwt.sign({ id: user.id, ...(look && { look: true }) }, process.env.JWT_SECRET, { expiresIn: '24h' });
  res.json({ token, user: { ...user.toJSON(), look } });
});

router.post('/login', demoLoginLimit, signIn(false));
router.post('/panel', demoLoginLimit, signIn(true));

module.exports = router;
