const express = require('express');
const bcrypt = require('bcryptjs');
const { rateLimit } = require('express-rate-limit');

const User = require('../models/User');
const auth = require('../middleware/auth');
const { adminOnly } = auth;
const asyncHandler = require('../utils/asyncHandler');
const { normalizePhone } = require('../utils/phone');
const { signToken } = require('../utils/tokens');
const { maskPhone, lastDays, escapeRegex } = require('../utils/adminStats');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});

const DAY = 86400000;
const timeZone = () => process.env.DEFAULT_TIMEZONE || 'Asia/Kolkata';
// Admin accounts are never counted as users. `$ne` (not `role: 'user'`) so accounts created before
// the role field existed, which have no role stored, are still counted.
const MEMBERS = { role: { $ne: 'admin' } };

// ---------- Admin login ----------
router.post(
  '/login',
  loginLimiter,
  asyncHandler(async (req, res) => {
    const phone = normalizePhone(req.body.phone);
    const password = String(req.body.password || '');
    const fail = { message: 'Incorrect phone number or password' };
    if (!phone || !password) return res.status(400).json({ message: 'Enter your phone number and password' });

    const user = await User.findOne({ phone }).select('+password');
    const ok = user && user.role === 'admin' && (await bcrypt.compare(password, user.password));
    if (!ok) return res.status(401).json(fail);

    await User.updateOne({ _id: user._id }, { lastLoginAt: new Date() });
    res.json({ token: signToken(user), user: user.toPublic() });
  })
);

// Everything below needs a valid admin token
router.use(auth, adminOnly);

// ---------- Numbers for the dashboard ----------
router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const now = Date.now();
    const since = (days) => new Date(now - days * DAY);
    const tz = timeZone();
    const days = lastDays(14, tz);

    const [total, last24h, last7d, last30d, activeLast7d, smsOn, perDay] = await Promise.all([
      User.countDocuments(MEMBERS),
      User.countDocuments({ ...MEMBERS, createdAt: { $gte: since(1) } }),
      User.countDocuments({ ...MEMBERS, createdAt: { $gte: since(7) } }),
      User.countDocuments({ ...MEMBERS, createdAt: { $gte: since(30) } }),
      User.countDocuments({ ...MEMBERS, lastLoginAt: { $gte: since(7) } }),
      User.countDocuments({ ...MEMBERS, smsEnabled: true }),
      User.aggregate([
        { $match: { ...MEMBERS, createdAt: { $gte: since(15) } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: tz } }, count: { $sum: 1 } } },
      ]),
    ]);

    const counts = Object.fromEntries(perDay.map((d) => [d._id, d.count]));
    res.json({
      totalUsers: total,
      newLast24h: last24h,
      newLast7d: last7d,
      newLast30d: last30d,
      activeLast7d,
      smsEnabled: smsOn,
      signupsByDay: days.map((date) => ({ date, count: counts[date] || 0 })),
      timezone: tz,
    });
  })
);

// ---------- User list (phone numbers are masked) ----------
router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const q = String(req.query.q || '').trim().slice(0, 40);

    const filter = { ...MEMBERS };
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: rx }, { phone: rx }];
    }

    const [total, rows] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);

    res.json({
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
      users: rows.map((u) => {
        const p = u.toPublic();
        return {
          id: u._id,
          name: u.name,
          age: u.age,
          phone: maskPhone(u.phone),
          level: p.level,
          rank: p.rank,
          points: p.points,
          streak: p.streak,
          smsEnabled: p.smsEnabled,
          joinedAt: u.createdAt,
          lastLoginAt: u.lastLoginAt || null,
        };
      }),
    });
  })
);

module.exports = router;
