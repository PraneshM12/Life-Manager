// The real notifier: the notifications logic wired to MongoDB and the SMS sender.
const User = require('../models/User');
const Activity = require('../models/Activity');
const Expense = require('../models/Expense');
const { sendSms } = require('./sms');
const { createNotifier } = require('./notifications');

module.exports = createNotifier({ User, Activity, Expense, sendSms });
