const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { rateLimit } = require('express-rate-limit');

const User = require('../models/User');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/tokens');
const { normalizePhone } = require('../utils/phone');
const { sendSms } = require('../utils/sms');
const { isTime } = require('../utils/dates');
const { isValidTimezone } = require('../utils/schedule');

const router = express.Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});

const RESET_TTL_MS = 10 * 60 * 1000; // code valid for 10 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // one code per minute
const MAX_RESET_ATTEMPTS = 5;

const session = (user) => ({ token: signToken(user), user: user.toPublic() });

// ---------- Register ----------
router.post(
  '/register',
  limiter,
  asyncHandler(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const age = Number(req.body.age);
    const phone = normalizePhone(req.body.phone);
    const password = String(req.body.password || '');

    if (name.length < 2) return res.status(400).json({ message: 'Please enter your name' });
    if (!Number.isInteger(age) || age < 5 || age > 120) return res.status(400).json({ message: 'Please enter a valid age' });
    if (!phone) return res.status(400).json({ message: 'Please enter a valid phone number' });
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    if (await User.exists({ phone })) {
      return res.status(409).json({ message: 'This phone number is already registered. Try logging in.' });
    }

    // SMS is opt-in: only when the sign-up checkbox was ticked
    const smsEnabled = req.body.smsEnabled === true;
    const timezone = isValidTimezone(req.body.timezone) ? req.body.timezone : undefined;

    const user = await User.create({
      name,
      age,
      phone,
      password: await bcrypt.hash(password, 10),
      smsEnabled,
      lastLoginAt: new Date(),
      ...(timezone ? { timezone } : {}),
    });
    res.status(201).json(session(user));
  })
);

// ---------- Login ----------
router.post(
  '/login',
  limiter,
  asyncHandler(async (req, res) => {
    const phone = normalizePhone(req.body.phone);
    const password = String(req.body.password || '');
    if (!phone || !password) return res.status(400).json({ message: 'Enter your phone number and password' });

    const user = await User.findOne({ phone }).select('+password');
    const ok = user && (await bcrypt.compare(password, user.password));
    if (!ok || user.role === 'admin') return res.status(401).json({ message: 'Incorrect phone number or password' });

    await User.updateOne({ _id: user._id }, { lastLoginAt: new Date() });
    res.json(session(user));
  })
);

// ---------- Current user / settings ----------
router.get('/me', auth, (req, res) => res.json({ user: req.user.toPublic() }));

router.put(
  '/me',
  auth,
  asyncHandler(async (req, res) => {
    const { name, age, dailyBudget, dayEndTime, smsEnabled, morningTime, timezone } = req.body;
    if (name !== undefined) {
      const n = String(name).trim();
      if (n.length < 2) return res.status(400).json({ message: 'Please enter your name' });
      req.user.name = n;
    }
    if (age !== undefined) {
      const a = Number(age);
      if (!Number.isInteger(a) || a < 5 || a > 120) return res.status(400).json({ message: 'Please enter a valid age' });
      req.user.age = a;
    }
    if (dailyBudget !== undefined) {
      const b = Number(dailyBudget);
      if (!Number.isFinite(b) || b < 0) return res.status(400).json({ message: 'Budget must be 0 or more' });
      req.user.dailyBudget = b;
    }
    if (dayEndTime !== undefined) {
      if (!isTime(dayEndTime)) return res.status(400).json({ message: 'Invalid time' });
      req.user.dayEndTime = dayEndTime;
    }
    if (smsEnabled !== undefined) {
      if (typeof smsEnabled !== 'boolean') return res.status(400).json({ message: 'Invalid SMS setting' });
      req.user.smsEnabled = smsEnabled;
    }
    if (morningTime !== undefined) {
      if (!isTime(morningTime)) return res.status(400).json({ message: 'Invalid morning time' });
      req.user.morningTime = morningTime;
    }
    if (timezone !== undefined) {
      if (!isValidTimezone(timezone)) return res.status(400).json({ message: 'Invalid timezone' });
      req.user.timezone = timezone;
    }
    await req.user.save();
    res.json({ user: req.user.toPublic() });
  })
);

// ---------- Forgot password: send a 6-digit code by SMS ----------
router.post(
  '/forgot',
  limiter,
  asyncHandler(async (req, res) => {
    const phone = normalizePhone(req.body.phone);
    if (!phone) return res.status(400).json({ message: 'Please enter a valid phone number' });

    // Same answer whether or not the number exists, so nobody can probe for accounts.
    const response = { message: 'If this number is registered, a reset code has been sent by SMS.' };

    const user = await User.findOne({ phone });
    if (!user) return res.json(response);

    if (user.resetLastSentAt && Date.now() - user.resetLastSentAt.getTime() < RESEND_COOLDOWN_MS) {
      return res.json(response);
    }

    const code = String(crypto.randomInt(100000, 1000000));
    user.resetCodeHash = await bcrypt.hash(code, 8);
    user.resetExpiresAt = new Date(Date.now() + RESET_TTL_MS);
    user.resetAttempts = 0;
    user.resetLastSentAt = new Date();
    await user.save();

    try {
      await sendSms(user.phone, `Life Manager: your password reset code is ${code}. It expires in 10 minutes. Do not share it.`);
    } catch (err) {
      console.error('SMS sending failed:', err.message);
    }

    // Development convenience only: with the console provider, hand the code back so
    // you can test without a real SMS. Never happens in production or with Twilio.
    const devMode = (process.env.SMS_PROVIDER || 'console') === 'console' && process.env.NODE_ENV !== 'production';
    if (devMode) response.devCode = code;

    res.json(response);
  })
);

// ---------- Reset password with the code ----------
router.post(
  '/reset',
  limiter,
  asyncHandler(async (req, res) => {
    const phone = normalizePhone(req.body.phone);
    const code = String(req.body.code || '').trim();
    const newPassword = String(req.body.newPassword || '');
    const invalid = { message: 'Invalid or expired code. Request a new one.' };

    if (!phone || !/^\d{6}$/.test(code)) return res.status(400).json(invalid);
    if (newPassword.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const user = await User.findOne({ phone }).select('+resetCodeHash');
    if (!user || !user.resetCodeHash || !user.resetExpiresAt || user.resetExpiresAt.getTime() < Date.now()) {
      return res.status(400).json(invalid);
    }

    if (user.resetAttempts >= MAX_RESET_ATTEMPTS) {
      user.resetCodeHash = undefined;
      user.resetExpiresAt = undefined;
      await user.save();
      return res.status(400).json({ message: 'Too many wrong attempts. Request a new code.' });
    }

    if (!(await bcrypt.compare(code, user.resetCodeHash))) {
      user.resetAttempts += 1;
      await user.save();
      return res.status(400).json({ message: 'That code is not correct' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.tokenVersion = (user.tokenVersion || 0) + 1; // ends every older login
    user.resetCodeHash = undefined;
    user.resetExpiresAt = undefined;
    user.resetAttempts = 0;
    await user.save();

    res.json({ message: 'Password updated. You can log in now.' });
  })
);

module.exports = router;
