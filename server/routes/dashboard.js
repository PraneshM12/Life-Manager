const express = require('express');
const Activity = require('../models/Activity');
const Expense = require('../models/Expense');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { isDate, isTime, today, nowTime, addDays } = require('../utils/dates');

const router = express.Router();
router.use(auth);

const sumFor = async (userId, date) => {
  const rows = await Expense.aggregate([
    { $match: { user: userId, date } },
    { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);
  return { total: Math.round((rows[0]?.total || 0) * 100) / 100, count: rows[0]?.count || 0 };
};

// GET /api/dashboard?date=YYYY-MM-DD&time=HH:mm
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const date = isDate(req.query.date) ? req.query.date : today();
    const time = isTime(req.query.time) ? req.query.time : nowTime();

    const [items, spentToday, spentYesterday] = await Promise.all([
      Activity.find({ user: req.user._id, date }).sort({ startTime: 1 }),
      sumFor(req.user._id, date),
      sumFor(req.user._id, addDays(date, -1)),
    ]);

    const summarize = (kind) => {
      const list = items.filter((i) => i.kind === kind);
      const done = list.filter((i) => i.status === 'completed');
      return {
        total: list.length,
        done: done.length,
        onTime: done.filter((i) => i.onTime).length,
        pointsToday: done.reduce((s, i) => s + (i.pointsAwarded || 0), 0),
      };
    };

    const upNext = items.filter((i) => i.status === 'pending' && i.endTime >= time).slice(0, 4);

    res.json({
      date,
      tasks: summarize('task'),
      goals: summarize('goal'),
      expenses: { today: spentToday.total, count: spentToday.count, yesterday: spentYesterday.total },
      upNext,
      user: req.user.toPublic(),
    });
  })
);

module.exports = router;
