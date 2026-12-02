// Creates server/.env from server/.env.example the first time you run `npm run setup`.
// It fills in a random JWT_SECRET and a random admin password. An existing .env is never touched.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const dir = path.join(__dirname, '..', 'server');
const target = path.join(dir, '.env');
const example = path.join(dir, '.env.example');

if (fs.existsSync(target)) {
  console.log('server/.env already exists, leaving it as it is.');
  process.exit(0);
}

const secret = crypto.randomBytes(48).toString('hex');
const adminPassword = crypto.randomBytes(9).toString('base64url'); // 12 characters
const text = fs
  .readFileSync(example, 'utf8')
  .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`)
  .replace(/^ADMIN_PASSWORD=.*$/m, `ADMIN_PASSWORD=${adminPassword}`);

fs.writeFileSync(target, text);
console.log('\nCreated server/.env');
console.log('Admin login phone number : 9000000000   (change ADMIN_PHONE in server/.env to your own number)');
console.log(`Admin password           : ${adminPassword}   (also saved in server/.env)\n`);
