const express = require('express');
const mongoose = require('mongoose');

const Activity = require('../models/Activity');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { isDate, isTime, today, nowTime } = require('../utils/dates');
const { applyCompletion, revertCompletion } = require('../utils/rewards');

const PRIORITIES = ['low', 'medium', 'high'];

// The browser sends its own local date/time when completing something,
// so "in time" is judged against the user's clock, not the server's.
const clientClock = (body = {}) => ({
  localDate: isDate(body.localDate) ? body.localDate : today(),
  localTime: isTime(body.localTime) ? body.localTime : nowTime(),
});

function validate(body, kind) {
  const title = String(body.title || '').trim();
  const notes = String(body.notes || '').trim();
  const { date, startTime, endTime } = body;
  const reminderMinutes = body.reminderMinutes === undefined ? 5 : Number(body.reminderMinutes);
  const priority = body.priority || 'medium';

  if (!title) return { error: 'Please enter a title' };
  if (title.length > 120) return { error: 'Title is too long (max 120 characters)' };
  if (notes.length > 500) return { error: 'Notes are too long (max 500 characters)' };
  if (!isDate(date)) return { error: 'Please choose a valid date' };
  if (!isTime(startTime) || !isTime(endTime)) return { error: 'Please set a start and end time' };
  if (endTime <= startTime) return { error: 'End time must be after the start time' };
  if (!Number.isInteger(reminderMinutes) || reminderMinutes < 0 || reminderMinutes > 1440) return { error: 'Invalid reminder' };
  if (!PRIORITIES.includes(priority)) return { error: 'Invalid priority' };

  const data = { title, notes, date, startTime, endTime, reminderMinutes, priority };

  if (kind === 'goal') {
    const target = body.target === undefined || body.target === '' ? 1 : Number(body.target);
    if (!Number.isFinite(target) || target < 1) return { error: 'Target must be 1 or more' };
    const unit = String(body.unit || '').trim().slice(0, 20);
    data.target = target;
    data.unit = unit;
  }
  return { data };
}

// Builds the router for either "task" or "goal".
module.exports = function buildActivityRouter(kind) {
  const router = express.Router();
  router.use(auth);

  router.param('id', (req, res, next, id) => {
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Not found' });
    next();
  });

  const findOwn = (req) => Activity.findOne({ _id: req.params.id, user: req.user._id, kind });
  const payload = (req, item, reward = null) => ({ item, user: req.user.toPublic(), reward });

  // List: ?date=YYYY-MM-DD  or  ?from=...&to=...
  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const filter = { user: req.user._id, kind };
      if (isDate(req.query.date)) filter.date = req.query.date;
      else if (isDate(req.query.from) && isDate(req.query.to)) filter.date = { $gte: req.query.from, $lte: req.query.to };
      else filter.date = today();
      const items = await Activity.find(filter).sort({ date: 1, startTime: 1 });
      res.json({ items });
    })
  );

  // Create
  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const { data, error } = validate(req.body, kind);
      if (error) return res.status(400).json({ message: error });
      const item = await Activity.create({ ...data, user: req.user._id, kind });
      res.status(201).json({ item });
    })
  );

  // Edit
  router.put(
    '/:id',
    asyncHandler(async (req, res) => {
      const item = await findOwn(req);
      if (!item) return res.status(404).json({ message: 'Not found' });
      const { data, error } = validate(req.body, kind);
      if (error) return res.status(400).json({ message: error });
      Object.assign(item, data);
      await item.save();
      res.json({ item });
    })
  );

  // Delete
  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      const item = await findOwn(req);
      if (!item) return res.status(404).json({ message: 'Not found' });
      await item.deleteOne();
      res.json({ message: 'Deleted' });
    })
  );

  // Mark complete -> reward if finished inside the time window
  router.patch(
    '/:id/complete',
    asyncHandler(async (req, res) => {
      const item = await findOwn(req);
      if (!item) return res.status(404).json({ message: 'Not found' });
      if (item.status === 'completed') return res.json(payload(req, item));

      const { localDate, localTime } = clientClock(req.body);
      const reward = applyCompletion(req.user, item, localDate, localTime);
      if (kind === 'goal') item.progress = Math.max(item.progress, item.target);
      await Promise.all([item.save(), req.user.save()]);
      res.json(payload(req, item, reward));
    })
  );

  // Un-tick (points are taken back)
  router.patch(
    '/:id/reopen',
    asyncHandler(async (req, res) => {
      const item = await findOwn(req);
      if (!item) return res.status(404).json({ message: 'Not found' });
      if (item.status === 'pending') return res.json(payload(req, item));

      revertCompletion(req.user, item);
      if (kind === 'goal') item.progress = Math.min(item.progress, item.target - 1);
      await Promise.all([item.save(), req.user.save()]);
      res.json(payload(req, item));
    })
  );

  // Goals only: update progress; hitting the target completes the goal
  if (kind === 'goal') {
    router.patch(
      '/:id/progress',
      asyncHandler(async (req, res) => {
        const item = await findOwn(req);
        if (!item) return res.status(404).json({ message: 'Not found' });
        const progress = Number(req.body.progress);
        if (!Number.isFinite(progress) || progress < 0) return res.status(400).json({ message: 'Invalid progress' });

        item.progress = progress;
        let reward = null;
        if (progress >= item.target && item.status === 'pending') {
          const { localDate, localTime } = clientClock(req.body);
          reward = applyCompletion(req.user, item, localDate, localTime);
        } else if (progress < item.target && item.status === 'completed') {
          revertCompletion(req.user, item);
        }
        await Promise.all([item.save(), req.user.save()]);
        res.json(payload(req, item, reward));
      })
    );
  }

  return router;
};
