// Small pure helpers for the admin panel (no database access, so they are easy to test).

// "+919876543210" -> "+91*******210"
function maskPhone(phone) {
  const p = String(phone || '');
  if (p.length <= 6) return p.replace(/\d/g, '*');
  return p.slice(0, 3) + '*'.repeat(p.length - 6) + p.slice(-3);
}

// YYYY-MM-DD for a Date, as seen in the given timezone
function dayKey(date, timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

// The last `n` calendar days (oldest first) as YYYY-MM-DD in the given timezone
function lastDays(n, timeZone, now = new Date()) {
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) out.push(dayKey(new Date(now.getTime() - i * 86400000), timeZone));
  return out;
}

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { maskPhone, dayKey, lastDays, escapeRegex };
