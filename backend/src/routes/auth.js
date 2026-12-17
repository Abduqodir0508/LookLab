const express = require('express');
const jwt = require('jsonwebtoken');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const expectedUser = process.env.ADMIN_USERNAME || 'admin';
  const expectedPass = process.env.ADMIN_PASSWORD || 'looklab-admin-2026';

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  if (username !== expectedUser || password !== expectedPass) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const secret = process.env.JWT_SECRET || 'looklab-dev-secret';
  const token = jwt.sign({ username, role: 'admin' }, secret, { expiresIn: '7d' });

  return res.json({
    token,
    admin: { username, role: 'admin' },
  });
});

router.get('/me', authenticateAdmin, (req, res) => {
  return res.json({ admin: req.admin });
});

module.exports = router;
