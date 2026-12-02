const User = require('../models/User');
const { verifyToken } = require('../utils/tokens');

// Reads "Authorization: Bearer <jwt>", checks the signature and expiry, then loads the user.
// The role and tokenVersion inside the token must still match the database, so a password
// reset or a role change ends older sessions straight away.
async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Please log in to continue' });

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    const expired = err && err.name === 'TokenExpiredError';
    return res.status(401).json({ message: expired ? 'Session expired. Please log in again.' : 'Invalid session. Please log in again.' });
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ message: 'Account not found. Please log in again.' });
    if ((user.tokenVersion || 0) !== payload.tv || user.role !== payload.role) {
      return res.status(401).json({ message: 'Session is no longer valid. Please log in again.' });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

// Use after `auth` on routes only the admin may call.
function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ message: 'Admin access only' });
  next();
}

module.exports = auth;
module.exports.adminOnly = adminOnly;
