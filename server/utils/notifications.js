// Sends the daily SMS messages.
//
// createNotifier() takes its dependencies as arguments (the database models and the SMS
// sender) so the logic can be tested with fakes. The real wiring is in ./notifier.js.

const { zonedNow, dueMessages, isValidTimezone } = require('./schedule');
const { buildMorning, buildEvening, streakFor } = require('./smsMessages');

const defaultTimezone = () => {
  const tz = process.env.DEFAULT_TIMEZONE;
  return isValidTimezone(tz) ? tz : 'Asia/Kolkata';
};

const userTimezone = (user) => (isValidTimezone(user.timezone) ? user.timezone : defaultTimezone());

function createNotifier({ User, Activity, Expense, sendSms, log = console }) {
  // Everything the messages need to know about one user on one day
  async function gatherFacts(user, date) {
    const [acts, spendRows] = await Promise.all([
      Activity.find({ user: user._id, date }).select('kind status'),
      Expense.aggregate([
        { $match: { user: user._id, date } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ]);

    const count = (kind, status) => acts.filter((a) => a.kind === kind && (!status || a.status === status)).length;
    const pub = user.toPublic();

    return {
      name: user.name,
      streak: streakFor(user, date),
      level: pub.level,
      rank: pub.rank,
      points: pub.points,
      tasksTotal: count('task'),
      tasksDone: count('task', 'completed'),
      goalsTotal: count('goal'),
      goalsDone: count('goal', 'completed'),
      spent: Math.round((spendRows[0]?.total || 0) * 100) / 100,
    };
  }

  async function compose(kind, user, date) {
    const facts = await gatherFacts(user, date);
    return kind === 'morning' ? buildMorning(facts) : buildEvening(facts);
  }

  // Runs once a minute. Looks at every user who switched SMS on and sends what is due.
  async function tick(now = new Date()) {
    const users = await User.find({ smsEnabled: true });
    const result = { checked: users.length, sent: 0, failed: 0 };

    for (const user of users) {
      const zoned = zonedNow(userTimezone(user), now);

      for (const kind of dueMessages(user, zoned)) {
        const field = kind === 'morning' ? 'lastMorningSmsDate' : 'lastEveningSmsDate';

        // Claim today's slot first. If two ticks overlap or the server restarts, only one
        // of them wins, so nobody gets the same SMS twice.
        const claimed = await User.findOneAndUpdate(
          { _id: user._id, [field]: { $ne: zoned.date } },
          { $set: { [field]: zoned.date } }
        );
        if (!claimed) continue;

        // One attempt per message per day. A failing provider is not retried every minute.
        try {
          const text = await compose(kind, user, zoned.date);
          await sendSms(user.phone, text);
          result.sent += 1;
          log.log(`SMS (${kind}) sent to ${user.phone}`);
        } catch (err) {
          result.failed += 1;
          log.error(`SMS (${kind}) to ${user.phone} failed: ${err.message}`);
        }
      }
    }
    return result;
  }

  // "Send me a test" button in Settings: sends today's real message right now
  async function sendTest(user, kind, now = new Date()) {
    const { date } = zonedNow(userTimezone(user), now);
    const text = await compose(kind, user, date);
    await sendSms(user.phone, text);
    return text;
  }

  return { gatherFacts, compose, tick, sendTest };
}

// Checks every minute (and once shortly after start-up). Overlapping runs are skipped.
function startScheduler(notifier, { intervalMs = 60 * 1000, log = console } = {}) {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await notifier.tick();
    } catch (err) {
      log.error('SMS scheduler error:', err.message);
    } finally {
      running = false;
    }
  };
  setTimeout(run, 5000);
  log.log(`SMS scheduler started (morning + evening messages, checks every ${Math.round(intervalMs / 1000)}s)`);
  return setInterval(run, intervalMs);
}

module.exports = { createNotifier, startScheduler, defaultTimezone };
