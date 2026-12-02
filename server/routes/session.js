const express = require('express');
const User = require('../models/User');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { signToken, verifyToken, ALGORITHM, ISSUER } = require('../utils/tokens');

const router = express.Router();

// Everything here needs a valid JWT
router.use(auth);

// What is inside the JWT that made this request, and how long is left
router.get('/info', (req, res) => {
  const token = req.headers.authorization.slice(7); // `auth` already checked the header
  const p = verifyToken(token);
  res.json({
    userId: p.sub,
    role: p.role,
    tokenVersion: p.tv,
    issuer: p.iss || ISSUER,
    algorithm: ALGORITHM,
    issuedAt: new Date(p.iat * 1000).toISOString(),
    expiresAt: new Date(p.exp * 1000).toISOString(),
    secondsLeft: Math.max(0, p.exp - Math.floor(Date.now() / 1000)),
  });
});

// "Log out of all devices": raising tokenVersion makes every older JWT invalid.
// A fresh token is returned so the device that asked stays logged in.
router.post(
  '/logout-all',
  asyncHandler(async (req, res) => {
    const user = await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } }, { new: true });
    res.json({ token: signToken(user), message: 'All other devices have been logged out.' });
  })
);

module.exports = router;
