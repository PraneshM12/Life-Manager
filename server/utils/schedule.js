// Pure time helpers for the SMS scheduler (no database, easy to test).

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// If the server was off at the exact minute, still send the message when it comes back,
// but only inside this window. Otherwise "good morning" would arrive at 5 pm.
const CATCH_UP_MINUTES = 120;

const toMin = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

function isValidTimezone(tz) {
  if (typeof tz !== 'string' || !tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

// What is the date and time ("YYYY-MM-DD", "HH:mm") for someone living in `tz` right now?
function zonedNow(tz, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type) => parts.find((p) => p.type === type).value;
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` };
}

// Which messages should go out right now for this user?
//   morning -> at user.morningTime            (default 07:00)
//   evening -> at user.dayEndTime             (default 21:00)
// Each is sent at most once per local day (tracked by lastMorningSmsDate / lastEveningSmsDate).
function dueMessages(user, zoned, catchUp = CATCH_UP_MINUTES) {
  if (!user || user.smsEnabled !== true) return [];
  const now = toMin(zoned.time);
  const due = [];

  const check = (kind, at, lastSentDate) => {
    if (!TIME_RE.test(at)) return;
    const start = toMin(at);
    if (lastSentDate !== zoned.date && now >= start && now < start + catchUp) due.push(kind);
  };

  check('morning', user.morningTime || '07:00', user.lastMorningSmsDate);
  check('evening', user.dayEndTime || '21:00', user.lastEveningSmsDate);
  return due;
}

module.exports = { TIME_RE, CATCH_UP_MINUTES, isValidTimezone, zonedNow, dueMessages };
