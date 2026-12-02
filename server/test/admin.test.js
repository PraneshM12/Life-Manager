const test = require('node:test');
const assert = require('node:assert');
const { maskPhone, dayKey, lastDays, escapeRegex } = require('../utils/adminStats');

test('maskPhone hides the middle digits', () => {
  assert.strictEqual(maskPhone('+919876543210'), '+91*******210');
  assert.strictEqual(maskPhone('+919876543210').length, 13);
  assert.strictEqual(maskPhone('12345'), '*****');
  assert.strictEqual(maskPhone(undefined), '');
});

test('dayKey uses the given timezone', () => {
  const d = new Date('2026-10-25T20:00:00Z'); // 01:30 next day in India
  assert.strictEqual(dayKey(d, 'UTC'), '2026-10-25');
  assert.strictEqual(dayKey(d, 'Asia/Kolkata'), '2026-10-26');
});

test('lastDays returns n consecutive days, oldest first', () => {
  const days = lastDays(14, 'Asia/Kolkata', new Date('2026-10-25T10:00:00Z'));
  assert.strictEqual(days.length, 14);
  assert.strictEqual(days[13], '2026-10-25');
  assert.strictEqual(days[0], '2026-10-12');
  assert.strictEqual(new Set(days).size, 14);
});

test('escapeRegex neutralises special characters', () => {
  const rx = new RegExp(escapeRegex('a.b(c)*'), 'i');
  assert.ok(rx.test('xa.b(c)*y'));
  assert.ok(!rx.test('aXb(c)'));
});
