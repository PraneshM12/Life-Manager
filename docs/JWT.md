# How JWT works in Life Manager

JWT means JSON Web Token. It is the login pass the server gives you after you log in.

## The flow

```
Browser                         Server (Express)                  MongoDB
   |  POST /api/auth/login         |                                  |
   |  phone + password  ---------> |  check password (bcrypt)  -----> |
   |                               |  sign a JWT with JWT_SECRET      |
   | <---------------------------- |  return { token, user }          |
   |  keep token in localStorage   |                                  |
   |                               |                                  |
   |  GET /api/tasks               |                                  |
   |  Authorization: Bearer <jwt> >|  middleware/auth.js:             |
   |                               |   1. verify signature + expiry   |
   |                               |   2. load the user  -----------> |
   |                               |   3. tokenVersion and role match |
   | <---------------------------- |  answer with the user's data     |
```

## What is inside the token

| Claim | Meaning |
|---|---|
| `sub` | User id |
| `role` | `user` or `admin` |
| `tv` | Token version (see "Ending old logins") |
| `iss` | Issuer, always `life-manager` |
| `iat`, `exp` | Issued at, expires at |

The contents are readable by anyone (they are only encoded), so the token never holds a password. What protects it is the signature: without `JWT_SECRET` nobody can change it or make a new one.

## Rules enforced by the server

- Algorithm is fixed to HS256. Tokens that use another algorithm, including `none`, are rejected.
- The issuer must be `life-manager`.
- Users: 7 days (`JWT_EXPIRES_IN`). Admin: 2 hours (`ADMIN_JWT_EXPIRES_IN`).
- Admin routes need the `admin` role as well as a valid token.
- In production the server refuses to start with a weak `JWT_SECRET` (under 32 characters).

## Ending old logins

Every user has a `tokenVersion` number. It is copied into the token as `tv`. On every request the server compares the two. If they differ, the token is refused.

`tokenVersion` goes up when:
- the user resets their password;
- the user presses **Log out of all other devices** on the Session page;
- the admin password is changed in `.env` and the server restarts.

## Where the code is

| File | Job |
|---|---|
| `server/utils/tokens.js` | Create and verify tokens (`signToken`, `verifyToken`) |
| `server/middleware/auth.js` | `auth` checks the token on each request, `adminOnly` checks the role |
| `server/routes/auth.js` | Login and register return a token |
| `server/routes/admin.js` | Admin login returns a short admin token |
| `server/routes/session.js` | `GET /api/session/info` and `POST /api/session/logout-all` |
| `client/src/api.js` | Stores the token and sends it with each request |
| `client/src/context/AuthContext.jsx` | Logs out in the browser when the token expires |
| `client/src/pages/Session.jsx` | Page that shows the token details |
| `server/test/tokens.test.js` | Automated JWT tests (run `npm test` in `server`) |

## Trying it

1. Log in, then open Settings and choose **View session details**. You see when the token was issued, when it expires and how long is left.
2. Log in on a second browser. In the first browser press **Log out of all other devices**. The second browser gets "Session is no longer valid" on its next action and returns to the login page.
