/* Tells the frontend whether this is the public demo and signs a visitor in as the sample customer with one click. */
const express = require('express');
const jwt = require('jsonwebtoken');
const demo = require('../config/demo');
const { User } = require('../models');
const { demoLoginLimit } = require('../middleware/limits');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({ enabled: demo.enabled });
});

router.post('/login', demoLoginLimit, async (req, res) => {
  if (!demo.enabled) return res.status(404).json({ error: 'Not found.' });
  try {
    const user = await User.findOne({ where: { email: demo.account } });
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user });
  } catch {
    res.status(500).json({ error: 'The demo account is not ready. Try again in a moment.' });
  }
});

module.exports = router;
