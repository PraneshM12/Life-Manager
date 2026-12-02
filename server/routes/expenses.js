const express = require('express');
const mongoose = require('mongoose');

const Expense = require('../models/Expense');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { EXPENSE_CATEGORIES } = require('../utils/constants');
const { isDate, today, addDays, eachDay } = require('../utils/dates');

const router = express.Router();
router.use(auth);

const round2 = (n) => Math.round(n * 100) / 100;
const money = (n) => `${process.env.CURRENCY_SYMBOL || '₹'}${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// ---------- aggregation helpers ----------
async function totalsByDay(userId, from, to) {
  const rows = await Expense.aggregate([
    { $match: { user: userId, date: { $gte: from, $lte: to } } },
    { $group: { _id: '$date', total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [r._id, { total: r.total, count: r.count }]));
}

async function totalsByCategory(userId, from, to) {
  const rows = await Expense.aggregate([
    { $match: { user: userId, date: { $gte: from, $lte: to } } },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
  ]);
  const sum = rows.reduce((s, r) => s + r.total, 0);
  return rows.map((r) => ({
    category: r._id,
    total: round2(r.total),
    count: r.count,
    pct: sum ? Math.round((r.total / sum) * 100) : 0,
  }));
}

const pctDiff = (value, ref) => Math.round((Math.abs(value - ref) / ref) * 100);

// ---------- CRUD ----------
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = { user: req.user._id };
    if (isDate(req.query.date)) filter.date = req.query.date;
    else if (isDate(req.query.from) && isDate(req.query.to)) filter.date = { $gte: req.query.from, $lte: req.query.to };
    else filter.date = today();
    const items = await Expense.find(filter).sort({ date: -1, createdAt: -1 });
    const total = round2(items.reduce((s, e) => s + e.amount, 0));
    res.json({ items, total });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const amount = Number(req.body.amount);
    const category = req.body.category;
    const note = String(req.body.note || '').trim().slice(0, 200);
    const date = req.body.date === undefined || req.body.date === '' ? today() : req.body.date;

    if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ message: 'Enter an amount greater than 0' });
    if (amount > 1e9) return res.status(400).json({ message: 'That amount looks too large' });
    if (!EXPENSE_CATEGORIES.includes(category)) return res.status(400).json({ message: 'Please choose a category' });
    if (!isDate(date)) return res.status(400).json({ message: 'Invalid date' });

    const item = await Expense.create({ user: req.user._id, amount: round2(amount), category, note, date });
    res.status(201).json({ item });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Not found' });
    const item = await Expense.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!item) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  })
);

// ---------- Day summary (end-of-day insights) ----------
router.get(
  '/summary/day',
  asyncHandler(async (req, res) => {
    const date = isDate(req.query.date) ? req.query.date : today();
    const uid = req.user._id;
    const budget = req.user.dailyBudget || 0;

    const [items, prevMap, weekMap, byCategory] = await Promise.all([
      Expense.find({ user: uid, date }).sort({ amount: -1 }),
      totalsByDay(uid, addDays(date, -1), addDays(date, -1)),
      totalsByDay(uid, addDays(date, -7), addDays(date, -1)),
      totalsByCategory(uid, date, date),
    ]);

    const total = round2(items.reduce((s, e) => s + e.amount, 0));
    const count = items.length;
    const yesterday = round2(prevMap[addDays(date, -1)]?.total || 0);
    const avg7 = round2(Object.values(weekMap).reduce((s, d) => s + d.total, 0) / 7);
    const biggest = items[0] || null;

    const insights = [];
    if (count === 0) {
      insights.push({ type: 'info', text: 'No spending logged for this day. Add what you spent so your insights stay accurate.' });
    } else {
      insights.push({ type: 'info', text: `You spent ${money(total)} across ${count} ${count === 1 ? 'transaction' : 'transactions'}.` });
      if (byCategory[0]) {
        insights.push({ type: 'info', text: `${byCategory[0].category} took the biggest share: ${money(byCategory[0].total)} (${byCategory[0].pct}%).` });
      }
      if (biggest && count > 1) {
        insights.push({ type: 'info', text: `Your largest single expense was ${money(biggest.amount)} on ${biggest.category}${biggest.note ? ` (${biggest.note})` : ''}.` });
      }
      if (yesterday > 0) {
        const p = pctDiff(total, yesterday);
        if (total > yesterday && p > 0) insights.push({ type: 'warn', text: `That is ${p}% more than yesterday (${money(yesterday)}).` });
        else if (total < yesterday && p > 0) insights.push({ type: 'good', text: `That is ${p}% less than yesterday (${money(yesterday)}). Nice.` });
      }
      if (avg7 > 0) {
        const p = pctDiff(total, avg7);
        if (total > avg7 && p >= 10) insights.push({ type: 'warn', text: `${p}% above your 7-day daily average of ${money(avg7)}.` });
        else if (total < avg7 && p >= 10) insights.push({ type: 'good', text: `${p}% below your 7-day daily average of ${money(avg7)}.` });
      }
      if (budget > 0) {
        if (total <= budget) insights.push({ type: 'good', text: `Within your daily budget. ${money(budget - total)} left of ${money(budget)}.` });
        else insights.push({ type: 'warn', text: `Over your daily budget of ${money(budget)} by ${money(total - budget)}.` });
      }
    }

    res.json({ date, total, count, byCategory, yesterday, avg7, budget, insights });
  })
);

// ---------- Trends: ?range=week|month  (last 7 / last 30 days, ending at ?end) ----------
router.get(
  '/summary/trends',
  asyncHandler(async (req, res) => {
    const days = req.query.range === 'month' ? 30 : 7;
    const end = isDate(req.query.end) ? req.query.end : today();
    const start = addDays(end, -(days - 1));
    const prevEnd = addDays(start, -1);
    const prevStart = addDays(prevEnd, -(days - 1));
    const uid = req.user._id;

    const [dayMap, prevMap, byCategory] = await Promise.all([
      totalsByDay(uid, start, end),
      totalsByDay(uid, prevStart, prevEnd),
      totalsByCategory(uid, start, end),
    ]);

    const series = eachDay(start, end).map((date) => ({
      date,
      total: round2(dayMap[date]?.total || 0),
      count: dayMap[date]?.count || 0,
    }));

    const total = round2(series.reduce((s, d) => s + d.total, 0));
    const prevTotal = round2(Object.values(prevMap).reduce((s, d) => s + d.total, 0));
    const average = round2(total / days);
    const spendingDays = series.filter((d) => d.total > 0);
    const highest = spendingDays.length ? spendingDays.reduce((a, b) => (b.total > a.total ? b : a)) : null;
    const changePct = prevTotal > 0 ? Math.round(((total - prevTotal) / prevTotal) * 100) : null;

    // which weekday do you spend most on?
    const weekdayTotals = Array(7).fill(0);
    series.forEach((d) => {
      weekdayTotals[new Date(`${d.date}T00:00:00Z`).getUTCDay()] += d.total;
    });
    const maxWeekday = Math.max(...weekdayTotals);

    const label = days === 7 ? 'week' : 'month';
    const insights = [];
    if (total === 0) {
      insights.push({ type: 'info', text: `No spending recorded in the last ${days} days.` });
    } else {
      insights.push({ type: 'info', text: `You spent ${money(total)} in the last ${days} days, about ${money(average)} per day.` });
      if (byCategory[0]) insights.push({ type: 'info', text: `${byCategory[0].category} is your top category at ${byCategory[0].pct}% (${money(byCategory[0].total)}).` });
      if (highest) insights.push({ type: 'info', text: `Your highest-spending day was ${highest.date} with ${money(highest.total)}.` });
      if (changePct !== null && changePct !== 0) {
        insights.push({
          type: changePct > 0 ? 'warn' : 'good',
          text: `${Math.abs(changePct)}% ${changePct > 0 ? 'more' : 'less'} than the previous ${label} (${money(prevTotal)}).`,
        });
      }
      if (days === 30 && maxWeekday > 0) {
        insights.push({ type: 'info', text: `${WEEKDAYS[weekdayTotals.indexOf(maxWeekday)]}s are when you spend the most.` });
      }
      const noSpend = days - spendingDays.length;
      if (noSpend > 0) insights.push({ type: 'good', text: `${noSpend} no-spend ${noSpend === 1 ? 'day' : 'days'} in this period.` });
    }

    res.json({ range: label, days, start, end, series, total, average, prevTotal, changePct, highest, byCategory, insights });
  })
);

module.exports = router;
