const express = require('express');
const { rateLimit } = require('express-rate-limit');

const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const notifier = require('../utils/notifier');

const router = express.Router();
router.use(auth);

// Stops the test button from being used to spam a phone (and your SMS bill)
const testLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 6,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  message: { message: 'Too many test messages. Please wait a few minutes.' },
});

// +919876543210 -> +91*******210 (shown in the app, never the full number)
const mask = (p) => `${p.slice(0, 3)}${'*'.repeat(Math.max(0, p.length - 6))}${p.slice(-3)}`;

// POST /api/notify/test   { kind: "morning" | "evening" }
router.post(
  '/test',
  testLimiter,
  asyncHandler(async (req, res) => {
    const kind = req.body.kind;
    if (kind !== 'morning' && kind !== 'evening') return res.status(400).json({ message: 'Choose morning or evening' });

    let message;
    try {
      message = await notifier.sendTest(req.user, kind);
    } catch (err) {
      return res.status(502).json({ message: `The SMS could not be sent: ${String(err.message).slice(0, 200)}` });
    }

    const provider = (process.env.SMS_PROVIDER || 'console').toLowerCase();
    res.json({ message, to: mask(req.user.phone), provider, delivered: provider !== 'console' });
  })
);

module.exports = router;
