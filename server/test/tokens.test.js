const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-hs256-0123456789';
delete process.env.JWT_EXPIRES_IN;
delete process.env.ADMIN_JWT_EXPIRES_IN;

const { signToken, verifyToken } = require('../utils/tokens');

// A fake User model so the middleware can be tested without a database
const users = {};
const userPath = require.resolve('../models/User');
require.cache[userPath] = { id: userPath, filename: userPath, loaded: true, exports: { findById: async (id) => users[id] || null } };
const auth = require('../middleware/auth');

const person = { _id: 'u1', role: 'user', tokenVersion: 0 };
const boss = { _id: 'a1', role: 'admin', tokenVersion: 2 };

const run = (token) =>
  new Promise((resolve) => {
    const req = { headers: { authorization: token === undefined ? '' : `Bearer ${token}` } };
    const res = { status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); } };
    auth(req, res, (err) => resolve({ next: true, req, err }));
  });

test('token carries subject, role, token version and issuer', () => {
  const p = verifyToken(signToken(person));
  assert.strictEqual(p.sub, 'u1');
  assert.strictEqual(p.role, 'user');
  assert.strictEqual(p.tv, 0);
  assert.strictEqual(p.iss, 'life-manager');
});

test('users get 7 days and admins get 2 hours by default', () => {
  const u = verifyToken(signToken(person));
  const a = verifyToken(signToken(boss));
  assert.strictEqual(u.exp - u.iat, 7 * 86400);
  assert.strictEqual(a.exp - a.iat, 2 * 3600);
});

test('expiry can be set from the environment', () => {
  process.env.JWT_EXPIRES_IN = '30m';
  const p = verifyToken(signToken(person));
  delete process.env.JWT_EXPIRES_IN;
  assert.strictEqual(p.exp - p.iat, 1800);
});

test('a changed token is rejected', () => {
  const [h, body, sig] = signToken(person).split('.');
  const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, 'base64url')), role: 'admin' })).toString('base64url');
  assert.throws(() => verifyToken(`${h}.${forged}.${sig}`));
});

test('a token signed with another secret is rejected', () => {
  const other = jwt.sign({ role: 'user', tv: 0 }, 'some-other-secret', { algorithm: 'HS256', issuer: 'life-manager', subject: 'u1' });
  assert.throws(() => verifyToken(other));
});

test('an unsigned (alg none) token is rejected', () => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const none = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: 'u1', role: 'admin', tv: 0, iss: 'life-manager' })}.`;
  assert.throws(() => verifyToken(none));
});

test('a token from another issuer is rejected', () => {
  const t = jwt.sign({ role: 'user', tv: 0 }, process.env.JWT_SECRET, { algorithm: 'HS256', issuer: 'someone-else', subject: 'u1' });
  assert.throws(() => verifyToken(t));
});

test('middleware lets a valid token through and attaches the user', async () => {
  users.u1 = { ...person };
  const r = await run(signToken(person));
  assert.ok(r.next);
  assert.strictEqual(r.req.user._id, 'u1');
});

test('middleware answers 401 with no token, a bad token, or an expired token', async () => {
  users.u1 = { ...person };
  assert.strictEqual((await run(undefined)).code, 401);
  assert.strictEqual((await run('not.a.token')).code, 401);
  const expired = jwt.sign({ role: 'user', tv: 0 }, process.env.JWT_SECRET, { algorithm: 'HS256', issuer: 'life-manager', subject: 'u1', expiresIn: -10 });
  const r = await run(expired);
  assert.strictEqual(r.code, 401);
  assert.match(r.body.message, /expired/i);
});

test('raising tokenVersion ends older sessions', async () => {
  users.u1 = { ...person };
  const old = signToken(person);
  assert.ok((await run(old)).next);
  users.u1.tokenVersion = 1; // what logout-all and password reset do
  assert.strictEqual((await run(old)).code, 401);
  assert.ok((await run(signToken(users.u1))).next); // a fresh token works
});

test('a token whose role no longer matches the database is rejected', async () => {
  users.u1 = { ...person };
  const t = signToken(person);
  users.u1.role = 'admin';
  assert.strictEqual((await run(t)).code, 401);
});

test('a token for a deleted user is rejected', async () => {
  delete users.u1;
  assert.strictEqual((await run(signToken(person))).code, 401);
});

test('adminOnly allows admins and blocks everyone else', () => {
  const check = (role) => {
    let out;
    auth.adminOnly({ user: { role } }, { status(c) { return { json() { out = c; } }; } }, () => { out = 'ok'; });
    return out;
  };
  assert.strictEqual(check('admin'), 'ok');
  assert.strictEqual(check('user'), 403);
});
