// Run with:  cd server && node --test test/
const test = require('node:test');
const assert = require('node:assert/strict');

const { zonedNow, dueMessages, isValidTimezone } = require('../utils/schedule');
const { buildMorning, buildEvening, cleanName, streakFor, money } = require('../utils/smsMessages');
const { createNotifier } = require('../utils/notifications');

// ---------- time helpers ----------
test('zonedNow converts a moment to the date/time in a timezone', () => {
  assert.deepEqual(zonedNow('Asia/Kolkata', new Date('2026-10-16T01:30:00Z')), { date: '2026-10-16', time: '07:00' });
  assert.deepEqual(zonedNow('Asia/Kolkata', new Date('2026-10-15T20:00:00Z')), { date: '2026-10-16', time: '01:30' });
  assert.deepEqual(zonedNow('America/New_York', new Date('2026-10-16T01:30:00Z')), { date: '2026-10-15', time: '21:30' });
});

test('zonedNow shows midnight as 00:xx, never 24:xx', () => {
  assert.deepEqual(zonedNow('Asia/Kolkata', new Date('2026-10-15T18:30:00Z')), { date: '2026-10-16', time: '00:00' });
});

test('isValidTimezone', () => {
  assert.equal(isValidTimezone('Asia/Kolkata'), true);
  assert.equal(isValidTimezone('Asia/Calcutta'), true);
  assert.equal(isValidTimezone('Mars/Base'), false);
  assert.equal(isValidTimezone(''), false);
  assert.equal(isValidTimezone(undefined), false);
});

// ---------- which messages are due ----------
const base = { smsEnabled: true, morningTime: '07:00', dayEndTime: '21:00', lastMorningSmsDate: null, lastEveningSmsDate: null };
const at = (time, date = '2026-10-16') => ({ date, time });

test('dueMessages: nothing before the time, due from the exact minute', () => {
  assert.deepEqual(dueMessages(base, at('06:59')), []);
  assert.deepEqual(dueMessages(base, at('07:00')), ['morning']);
  assert.deepEqual(dueMessages(base, at('21:00')), ['evening']);
});

test('dueMessages: catches up inside the 2 hour window, not after it', () => {
  assert.deepEqual(dueMessages(base, at('08:59')), ['morning']);
  assert.deepEqual(dueMessages(base, at('09:00')), []);
  assert.deepEqual(dueMessages(base, at('12:00')), []);
});

test('dueMessages: once per day', () => {
  assert.deepEqual(dueMessages({ ...base, lastMorningSmsDate: '2026-10-16' }, at('07:10')), []);
  assert.deepEqual(dueMessages({ ...base, lastMorningSmsDate: '2026-10-15' }, at('07:10')), ['morning']);
});

test('dueMessages: off unless smsEnabled is exactly true; falls back to default times', () => {
  assert.deepEqual(dueMessages({ ...base, smsEnabled: false }, at('07:00')), []);
  assert.deepEqual(dueMessages({ ...base, smsEnabled: undefined }, at('07:00')), []);
  assert.deepEqual(dueMessages({ smsEnabled: true }, at('07:00')), ['morning']);
  assert.deepEqual(dueMessages({ smsEnabled: true }, at('21:30')), ['evening']);
});

test('dueMessages: custom times and a bad time value is ignored', () => {
  assert.deepEqual(dueMessages({ ...base, morningTime: '06:15' }, at('06:15')), ['morning']);
  assert.deepEqual(dueMessages({ ...base, morningTime: 'junk' }, at('07:00')), []);
});

// ---------- message text ----------
test('streakFor only counts a streak that is still alive', () => {
  const u = { streak: 4, lastRewardDate: '2026-10-15' };
  assert.equal(streakFor(u, '2026-10-16'), 4); // rewarded yesterday
  assert.equal(streakFor({ ...u, lastRewardDate: '2026-10-16' }, '2026-10-16'), 4); // rewarded today
  assert.equal(streakFor({ ...u, lastRewardDate: '2026-10-13' }, '2026-10-16'), 0); // broken
  assert.equal(streakFor({ streak: 0, lastRewardDate: '2026-10-16' }, '2026-10-16'), 0);
});

test('morning message: empty day asks for goals', () => {
  const m = buildMorning({ name: 'Pranesh M', streak: 0, tasksTotal: 0, goalsTotal: 0 });
  assert.match(m, /^Good morning Pranesh!/);
  assert.match(m, /adding your goals/);
  assert.match(m, /start a streak/);
});

test('morning message: planned day and streak', () => {
  const m = buildMorning({ name: 'Pranesh', streak: 5, tasksTotal: 3, goalsTotal: 1 });
  assert.match(m, /3 tasks and 1 goal planned today/);
  assert.match(m, /Your streak: 5 days/);
  assert.match(buildMorning({ name: 'A', streak: 1, tasksTotal: 1, goalsTotal: 0 }), /1 task planned.*1 day\./);
});

test('evening message carries streak, level and total spent', () => {
  const m = buildEvening({
    name: 'Pranesh', streak: 5, level: 2, rank: 'Planner', points: 140,
    tasksTotal: 4, tasksDone: 3, goalsTotal: 1, goalsDone: 1, spent: 1234.5,
  });
  assert.match(m, /Good evening Pranesh!/);
  assert.match(m, /3\/4 tasks, 1\/1 goal\./);
  assert.match(m, /Streak: 5 days\./);
  assert.match(m, /Level 2 \(Planner\), 140 pts\./);
  assert.match(m, /Spent today: Rs 1,234\.5\./);
});

test('evening message: nothing planned, nothing spent', () => {
  const m = buildEvening({ name: 'P', streak: 0, level: 1, rank: 'Beginner', points: 0, tasksTotal: 0, tasksDone: 0, goalsTotal: 0, goalsDone: 0, spent: 0 });
  assert.match(m, /You planned nothing today\./);
  assert.match(m, /Streak: 0 days\./);
  assert.match(m, /No spending logged today\./);
});

test('messages are plain ASCII and short enough for 1-2 SMS parts', () => {
  const morning = buildMorning({ name: 'Pranesh', streak: 12, tasksTotal: 6, goalsTotal: 2 });
  const evening = buildEvening({
    name: 'Pranesh', streak: 12, level: 5, rank: 'Master', points: 480,
    tasksTotal: 6, tasksDone: 6, goalsTotal: 2, goalsDone: 2, spent: 12345.67,
  });
  for (const m of [morning, evening]) {
    assert.match(m, /^[\x20-\x7e]+$/, `non-ASCII or control character in: ${m}`);
    assert.ok(m.length <= 306, `too long (${m.length}): ${m}`);
  }
});

test('cleanName keeps the first name and strips junk', () => {
  assert.equal(cleanName('Pranesh M'), 'Pranesh');
  assert.equal(cleanName('Ravi\nKumar'), 'Ravi'); // a line break is a word break, not glued text
  assert.equal(cleanName('  Priya   Sharma '), 'Priya');
  assert.equal(cleanName('<<>>'), 'there'); // nothing usable left
  assert.equal(cleanName(''), 'there');
  assert.equal(cleanName(undefined), 'there');
  assert.equal(cleanName('A'.repeat(50)).length, 20);
  assert.ok(!/[\n\r<>]/.test(cleanName('  <b>Ravi</b>\nKumar ')));
});

test('money uses Indian digit grouping', () => {
  assert.equal(money(0), 'Rs 0');
  assert.equal(money(450), 'Rs 450');
  assert.equal(money(123456), 'Rs 1,23,456');
});

// ---------- the notifier, with fake database + fake SMS ----------
function makeUser(over = {}) {
  return {
    _id: 'u1', name: 'Pranesh M', phone: '+919876543210', smsEnabled: true,
    morningTime: '07:00', dayEndTime: '21:00', timezone: 'Asia/Kolkata',
    streak: 4, lastRewardDate: '2026-10-15', points: 140,
    lastMorningSmsDate: null, lastEveningSmsDate: null,
    toPublic() { return { level: 2, rank: 'Planner', points: this.points }; },
    ...over,
  };
}

function setup({ users, acts = [], expenses = [], failWith = null } = {}) {
  const sent = [];
  const logs = { log: [], error: [] };
  const User = {
    async find(q) { return users.filter((u) => u.smsEnabled === q.smsEnabled); },
    async findOneAndUpdate(filter, update) {
      const u = users.find((x) => x._id === filter._id);
      const field = Object.keys(filter).find((k) => k !== '_id');
      if (!u || u[field] === filter[field].$ne) return null;
      Object.assign(u, update.$set);
      return u;
    },
  };
  const Activity = { find: () => ({ select: async () => acts }) };
  const Expense = { aggregate: async () => (expenses.length ? [{ _id: null, total: expenses.reduce((s, x) => s + x, 0) }] : []) };
  const sendSms = async (to, text) => {
    if (failWith) throw new Error(failWith);
    sent.push({ to, text });
  };
  const log = { log: (m) => logs.log.push(m), error: (m) => logs.error.push(m) };
  return { notifier: createNotifier({ User, Activity, Expense, sendSms, log }), sent, logs };
}

const IST = (hhmm, day = '2026-10-16') => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.parse(`${day}T00:00:00Z`) + (h * 60 + m) * 60000 - 330 * 60000);
};

test('notifier: morning SMS goes out at 07:00 IST, exactly once', async () => {
  const user = makeUser();
  const { notifier, sent } = setup({ users: [user], acts: [{ kind: 'task', status: 'pending' }, { kind: 'goal', status: 'pending' }] });

  let r = await notifier.tick(IST('06:59'));
  assert.equal(r.sent, 0);

  r = await notifier.tick(IST('07:00'));
  assert.equal(r.sent, 1);
  assert.equal(sent[0].to, '+919876543210');
  assert.match(sent[0].text, /Good morning Pranesh!.*1 task and 1 goal planned today.*streak: 4 days/);

  await notifier.tick(IST('07:01'));
  await notifier.tick(IST('08:30'));
  assert.equal(sent.length, 1, 'must not send the same morning SMS twice');
  assert.equal(user.lastMorningSmsDate, '2026-10-16');
});

test('notifier: evening SMS has streak, level and total expense from the data', async () => {
  const user = makeUser();
  const acts = [
    { kind: 'task', status: 'completed' }, { kind: 'task', status: 'completed' }, { kind: 'task', status: 'pending' },
    { kind: 'goal', status: 'completed' },
  ];
  const { notifier, sent } = setup({ users: [user], acts, expenses: [120, 330.5] });

  await notifier.tick(IST('21:00'));
  assert.equal(sent.length, 1);
  assert.match(sent[0].text, /Good evening Pranesh!/);
  assert.match(sent[0].text, /2\/3 tasks, 1\/1 goal\./);
  assert.match(sent[0].text, /Streak: 4 days\./);
  assert.match(sent[0].text, /Level 2 \(Planner\), 140 pts\./);
  assert.match(sent[0].text, /Spent today: Rs 450\.5\./);
  assert.equal(user.lastEveningSmsDate, '2026-10-16');
});

test('notifier: next day sends again; a restart at 07:30 still catches up', async () => {
  const user = makeUser();
  const { notifier, sent } = setup({ users: [user] });
  await notifier.tick(IST('07:00', '2026-10-16'));
  await notifier.tick(IST('07:30', '2026-10-17'));
  assert.equal(sent.length, 2);
  assert.equal(user.lastMorningSmsDate, '2026-10-17');
});

test('notifier: skips users who have SMS off', async () => {
  const { notifier, sent } = setup({ users: [makeUser({ smsEnabled: false })] });
  const r = await notifier.tick(IST('07:00'));
  assert.equal(r.checked, 0);
  assert.equal(sent.length, 0);
});

test('notifier: uses each user\'s own timezone', async () => {
  const ny = makeUser({ _id: 'u2', phone: '+12025550123', timezone: 'America/New_York' });
  const { notifier, sent } = setup({ users: [ny] });
  await notifier.tick(IST('07:00')); // 21:30 the evening before in New York -> morning not due
  assert.equal(sent.filter((s) => /Good morning/.test(s.text)).length, 0);
  await notifier.tick(new Date('2026-10-16T11:00:00Z')); // 07:00 in New York
  assert.equal(sent.filter((s) => /Good morning/.test(s.text)).length, 1);
});

test('notifier: a bad saved timezone falls back to the default instead of crashing', async () => {
  const { notifier, sent } = setup({ users: [makeUser({ timezone: 'Not/AZone' })] });
  const r = await notifier.tick(IST('07:00'));
  assert.equal(r.sent, 1);
  assert.equal(sent.length, 1);
});

test('notifier: a failing SMS provider is tried once, logged, and not retried every minute', async () => {
  const user = makeUser();
  const { notifier, sent, logs } = setup({ users: [user], failWith: 'provider down' });
  let r = await notifier.tick(IST('07:00'));
  assert.deepEqual([r.sent, r.failed], [0, 1]);
  assert.match(logs.error[0], /provider down/);
  r = await notifier.tick(IST('07:01'));
  assert.deepEqual([r.sent, r.failed], [0, 0]);
  assert.equal(sent.length, 0);
});

test('notifier: two overlapping ticks only send once', async () => {
  const user = makeUser();
  const { notifier, sent } = setup({ users: [user] });
  await Promise.all([notifier.tick(IST('07:00')), notifier.tick(IST('07:00'))]);
  assert.equal(sent.length, 1);
});

test('notifier.sendTest sends today\'s real message immediately', async () => {
  const user = makeUser({ smsEnabled: false });
  const { notifier, sent } = setup({ users: [user], expenses: [99] });
  const text = await notifier.sendTest(user, 'evening', IST('15:00'));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].text, text);
  assert.match(text, /Spent today: Rs 99\./);
});
