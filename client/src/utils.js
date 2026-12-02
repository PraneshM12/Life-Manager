// Dates are "YYYY-MM-DD" strings and times are "HH:mm" strings in the user's local time.

export const pad = (n) => String(n).padStart(2, '0');

export const toDateStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const nowTime = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const parseDate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (s, n) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
};

export const toMinutes = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

export const fromMinutes = (mins) => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;

export const fmtTime = (t) => {
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`;
};

export const fmtDateLong = (s) =>
  parseDate(s).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

export const fmtDateShort = (s) => parseDate(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export const weekdayShort = (s) => parseDate(s).toLocaleDateString('en-IN', { weekday: 'short' });

export const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

// Keep this list in sync with EXPENSE_CATEGORIES in server/utils/constants.js
export const CATEGORIES = [
  { name: 'Food', color: '#C2703D' },
  { name: 'Groceries', color: '#5E9E73' },
  { name: 'Transport', color: '#5C7FA3' },
  { name: 'Shopping', color: '#B5586A' },
  { name: 'Bills', color: '#B59A3B' },
  { name: 'Rent', color: '#8C8F5A' },
  { name: 'Health', color: '#C0392B' },
  { name: 'Education', color: '#3F8F8A' },
  { name: 'Entertainment', color: '#C98A5B' },
  { name: 'Other', color: '#7A857F' },
];

export const categoryMeta = (name) => CATEGORIES.find((c) => c.name === name) || CATEGORIES[CATEGORIES.length - 1];

export const REMINDER_OPTIONS = [
  { value: 0, label: 'At start time' },
  { value: 5, label: '5 minutes before' },
  { value: 10, label: '10 minutes before' },
  { value: 15, label: '15 minutes before' },
  { value: 30, label: '30 minutes before' },
  { value: 60, label: '1 hour before' },
];
