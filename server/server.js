require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const connectDB = require('./config/db');

// ---- safety check for the JWT secret ----
const weakSecret = (s) => !s || s.length < 32 || s.startsWith('change-this');
if (process.env.NODE_ENV === 'production' && process.env.JWT_SECRET && weakSecret(process.env.JWT_SECRET)) {
  console.error('JWT_SECRET is too weak for production. Use at least 32 random characters.');
  process.exit(1);
}

if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    console.error('JWT_SECRET is required in production. Set it in server/.env');
    process.exit(1);
  }
  process.env.JWT_SECRET = 'dev-fallback-secret-change-me';
  console.warn('JWT_SECRET not set - using an insecure development default.');
}

const app = express();

if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);


app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/session', require('./routes/session'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/goals', require('./routes/goals'));
app.use('/api/expenses', require('./routes/expenses'));
app.use('/api/calendar', require('./routes/calendar'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/notify', require('./routes/notify'));

app.use('/api', (req, res) => res.status(404).json({ message: 'API route not found' }));

// If you ran `npm run build`, the server also serves the React app (one port, no Vite needed).
const dist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(path.join(dist, 'index.html'))) {
  app.use(express.static(dist));
  app.get(/^\/(?!api).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// ---- error handler ----
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON' });
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid value' });
  if (err.code === 11000) return res.status(409).json({ message: 'This phone number is already registered.' });
  if (err.name === 'ValidationError') {
    const first = Object.values(err.errors)[0];
    return res.status(400).json({ message: first ? first.message : 'Invalid data' });
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
});

const PORT = process.env.PORT || 5001;

connectDB().then(async () => {
  try {
    await require('./utils/seedAdmin').ensureAdmin();
  } catch (err) {
    console.error('Could not set up the admin account:', err.message);
  }
  app.listen(PORT, () => console.log(`Life Manager API running on http://localhost:${PORT}`));

  // Daily SMS (morning + evening). Set SMS_SCHEDULER=off in .env to turn it off.
  if ((process.env.SMS_SCHEDULER || 'on').toLowerCase() !== 'off') {
    require('./utils/notifications').startScheduler(require('./utils/notifier'));
  }
});
