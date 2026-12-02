const express = require('express');
const Activity = require('../models/Activity');
const Expense = require('../models/Expense');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { monthRange, today } = require('../utils/dates');

const router = express.Router();
router.use(auth);

// GET /api/calendar?month=YYYY-MM
// Everything the month view needs in one call: tasks + goals, and spending per day.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const ym = /^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.month || '') ? req.query.month : today().slice(0, 7);
    const { from, to } = monthRange(ym);

    const [activities, spend] = await Promise.all([
      Activity.find({ user: req.user._id, date: { $gte: from, $lte: to } }).sort({ date: 1, startTime: 1 }),
      Expense.aggregate([
        { $match: { user: req.user._id, date: { $gte: from, $lte: to } } },
        { $group: { _id: '$date', total: { $sum: '$amount' } } },
      ]),
    ]);

    const expenseTotals = Object.fromEntries(spend.map((s) => [s._id, Math.round(s.total * 100) / 100]));
    res.json({ month: ym, from, to, activities, expenseTotals });
  })
);

module.exports = router;
