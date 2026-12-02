const jwt = require('jsonwebtoken');

// JWT settings in one place.
//  - HS256, signed with JWT_SECRET (server only, never sent to the browser)
//  - subject (sub) = user id, issuer (iss) = "life-manager"
//  - role  = "user" or "admin", tv = the user's tokenVersion (see models/User.js)
//  - users get JWT_EXPIRES_IN (default 7d), admins get ADMIN_JWT_EXPIRES_IN (default 2h)
const ISSUER = 'life-manager';
const ALGORITHM = 'HS256';

function signToken(user) {
  const isAdmin = user.role === 'admin';
  const expiresIn = isAdmin ? process.env.ADMIN_JWT_EXPIRES_IN || '2h' : process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ role: user.role || 'user', tv: user.tokenVersion || 0 }, process.env.JWT_SECRET, {
    algorithm: ALGORITHM,
    issuer: ISSUER,
    subject: String(user._id),
    expiresIn,
  });
}

// Throws if the token is missing, tampered with, expired, or signed with another algorithm.
function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET, { algorithms: [ALGORITHM], issuer: ISSUER });
}

module.exports = { signToken, verifyToken, ISSUER, ALGORITHM };
