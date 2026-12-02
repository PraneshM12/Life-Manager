const { addDays } = require('./dates');

// Reward rules
//  - finish a task inside its time window  -> +10 points
//  - finish a goal inside its time window  -> +25 points
//  - first reward of a day when you are on a 3+ day streak -> +5 bonus
//  - finishing after the window            -> completed, but no reward
const POINTS = { task: 10, goal: 25 };
const STREAK_BONUS = 5;
const POINTS_PER_LEVEL = 100;

const levelOf = (points) => Math.floor(points / POINTS_PER_LEVEL) + 1;

// "In time" = completed on or before the end time of the item's day
// (completing it on an earlier day counts as in time too).
function isOnTime(item, localDate, localTime) {
  if (localDate < item.date) return true;
  if (localDate > item.date) return false;
  return localTime <= item.endTime;
}

function applyCompletion(user, item, localDate, localTime) {
  const onTime = isOnTime(item, localDate, localTime);
  const levelBefore = levelOf(user.points);
  let points = 0;
  let streakBonus = 0;

  item.status = 'completed';
  item.completedAt = new Date();
  item.onTime = onTime;

  if (onTime) {
    points = POINTS[item.kind];
    if (user.lastRewardDate !== localDate) {
      user.streak = user.lastRewardDate === addDays(localDate, -1) ? user.streak + 1 : 1;
      user.lastRewardDate = localDate;
      if (user.streak >= 3) streakBonus = STREAK_BONUS;
    }
    user.points += points + streakBonus;
    user.onTimeCount += 1;
  }

  item.pointsAwarded = points + streakBonus;
  const level = levelOf(user.points);
  return { onTime, points, streakBonus, total: points + streakBonus, level, levelUp: level > levelBefore };
}

// Undo a completion (user un-ticks an item): take the points back so they can't be farmed.
function revertCompletion(user, item) {
  if (item.status === 'completed' && item.pointsAwarded > 0) {
    user.points = Math.max(0, user.points - item.pointsAwarded);
    user.onTimeCount = Math.max(0, user.onTimeCount - 1);
  }
  item.status = 'pending';
  item.completedAt = null;
  item.onTime = null;
  item.pointsAwarded = 0;
}

module.exports = { POINTS, STREAK_BONUS, POINTS_PER_LEVEL, levelOf, applyCompletion, revertCompletion };
