const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { normalizePhone } = require('./phone');

// Creates (or updates) the single admin account from ADMIN_PHONE / ADMIN_PASSWORD in server/.env.
// The admin can only be created here, never through the public sign-up form.
async function ensureAdmin(log = console) {
  const rawPhone = process.env.ADMIN_PHONE;
  const password = process.env.ADMIN_PASSWORD;
  if (!rawPhone || !password) {
    log.warn('Admin login is off: set ADMIN_PHONE and ADMIN_PASSWORD in server/.env to create the admin account.');
    return null;
  }
  const phone = normalizePhone(rawPhone);
  if (!phone) {
    log.error('ADMIN_PHONE is not a valid phone number. Admin account was not created.');
    return null;
  }
  if (password.length < 8) {
    log.error('ADMIN_PASSWORD must be at least 8 characters. Admin account was not created.');
    return null;
  }

  let admin = await User.findOne({ phone }).select('+password');
  if (!admin) {
    admin = await User.create({
      name: process.env.ADMIN_NAME || 'Administrator',
      age: 30,
      phone,
      password: await bcrypt.hash(password, 10),
      role: 'admin',
    });
    log.log(`Admin account created for ${phone}`);
    return admin;
  }

  let changed = false;
  if (admin.role !== 'admin') {
    admin.role = 'admin';
    changed = true;
  }
  if (!(await bcrypt.compare(password, admin.password))) {
    admin.password = await bcrypt.hash(password, 10);
    changed = true;
  }
  if (changed) {
    admin.tokenVersion = (admin.tokenVersion || 0) + 1; // old sessions end
    await admin.save();
    log.log(`Admin account updated for ${phone}`);
  }
  return admin;
}

module.exports = { ensureAdmin };
