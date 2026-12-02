// Text of the morning and evening SMS (pure functions, no database).
//
// The text is plain ASCII on purpose: no emoji and "Rs" instead of the rupee sign.
// Emoji and the rupee sign force the SMS into a different encoding where one message part
// only holds 70 characters instead of 160, so the same text would cost 2-3x more.

const { addDays } = require('./dates');

const plural = (n, word) => (n === 1 ? word : `${word}s`);

const money = (n) => `Rs ${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

// First name only, letters/numbers, no line breaks or odd characters
function cleanName(name) {
  const first = String(name || '')
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{N} .'-]/gu, '')
    .trim()
    .split(/\s+/)[0];
  return (first || 'there').slice(0, 20);
}

// A streak only counts if the last reward was today or yesterday (in the user's own timezone)
function streakFor(user, localDate) {
  if (!user.streak || user.streak < 1) return 0;
  return user.lastRewardDate === localDate || user.lastRewardDate === addDays(localDate, -1) ? user.streak : 0;
}

// f = { name, streak, tasksTotal, goalsTotal }
function buildMorning(f) {
  const parts = [`Good morning ${cleanName(f.name)}!`];
  const planned = f.tasksTotal + f.goalsTotal;

  if (planned === 0) {
    parts.push('Start your day by adding your goals and tasks in Life Manager.');
  } else {
    const bits = [];
    if (f.tasksTotal) bits.push(`${f.tasksTotal} ${plural(f.tasksTotal, 'task')}`);
    if (f.goalsTotal) bits.push(`${f.goalsTotal} ${plural(f.goalsTotal, 'goal')}`);
    parts.push(`You have ${bits.join(' and ')} planned today. Finish them in time to earn points.`);
  }

  parts.push(
    f.streak > 0
      ? `Your streak: ${f.streak} ${plural(f.streak, 'day')}. Keep it going!`
      : 'Finish something on time today to start a streak.'
  );
  return parts.join(' ');
}

// f = { name, streak, level, rank, points, tasksTotal, tasksDone, goalsTotal, goalsDone, spent }
function buildEvening(f) {
  const parts = [`Good evening ${cleanName(f.name)}!`];

  if (f.tasksTotal + f.goalsTotal === 0) {
    parts.push('You planned nothing today.');
  } else {
    const bits = [];
    if (f.tasksTotal) bits.push(`${f.tasksDone}/${f.tasksTotal} ${plural(f.tasksTotal, 'task')}`);
    if (f.goalsTotal) bits.push(`${f.goalsDone}/${f.goalsTotal} ${plural(f.goalsTotal, 'goal')}`);
    parts.push(`Done today: ${bits.join(', ')}.`);
  }

  parts.push(`Streak: ${f.streak} ${plural(f.streak, 'day')}.`);
  parts.push(`Level ${f.level} (${f.rank}), ${f.points} pts.`);
  parts.push(f.spent > 0 ? `Spent today: ${money(f.spent)}.` : 'No spending logged today.');
  return parts.join(' ');
}

module.exports = { plural, money, cleanName, streakFor, buildMorning, buildEvening };
