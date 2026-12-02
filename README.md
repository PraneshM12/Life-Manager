# Life Manager

Tasks, goals, expenses and a calendar in one MERN web app, with JWT login and an admin panel that shows how many people use it.

| Section | What it does |
|---|---|
| **Login** | Register with name, age, phone number and password. "Forgot password" texts a 6-digit code. Sessions use JWT. |
| **Admin panel** | Separate admin login at `/admin/login`. Shows total users, new users (24 hours, 7 days, 30 days), users who logged in this week, a 14-day sign-up chart and a searchable user list with masked phone numbers. |
| **Task manager** | Plan the day: each task has a date, start time, end time and reminder. |
| **Goal manager** | Fix a target for the day (for example "Read 20 pages"), set the time window, track progress with + and -. |
| **Rewards** | Finish before the end time and earn points, levels and streaks. Finish late and it is completed but earns nothing. |
| **Reminders** | In-app pop-up, sound and browser notification when something starts and when its time is up. |
| **SMS messages** | Optional. A morning text and an evening text (streak, level, total spent). |
| **Expense manager** | Add expenses any time. Day insights, 7-day and 30-day trends. |
| **Calendar** | Month view of tasks, goals and spending. |
| **Privacy and Terms** | Public pages at `/privacy` and `/terms`, linked from every screen. |

---

## 1. Project structure

```
life-manager/
├── package.json                  root scripts: setup, dev, build, start
├── README.md
├── scripts/
│   └── init-env.js               creates server/.env with a random JWT secret and admin password
├── server/                       Node + Express + MongoDB API
│   ├── server.js                 entry point, routes, error handler, admin seeding
│   ├── .env.example              all settings, documented
│   ├── config/db.js              MongoDB connection
│   ├── middleware/auth.js        JWT check (auth) and admin check (adminOnly)
│   ├── models/
│   │   ├── User.js               profile, role, tokenVersion, points, streak, SMS settings
│   │   ├── Activity.js           tasks AND goals (kind = "task" | "goal")
│   │   └── Expense.js
│   ├── routes/
│   │   ├── auth.js               register, login, me, forgot, reset
│   │   ├── admin.js              admin login, stats, user list
│   │   ├── session.js            JWT details of the current login, log out of all devices
│   │   ├── activities.js · tasks.js · goals.js
│   │   ├── expenses.js · calendar.js · dashboard.js · notify.js
│   ├── utils/
│   │   ├── tokens.js             signs and verifies JWTs
│   │   ├── seedAdmin.js          creates the admin account from .env
│   │   ├── adminStats.js         phone masking and date helpers for the admin panel
│   │   ├── rewards.js · sms.js · smsMessages.js · schedule.js
│   │   ├── notifications.js · notifier.js
│   │   └── phone.js · dates.js · constants.js · asyncHandler.js
│   └── test/                     tokens.test.js (JWT), admin.test.js, notifications.test.js
└── client/                       React (Vite) website
    ├── index.html                favicon and meta tags
    ├── .env.example              VITE_CONTACT_EMAIL for the legal pages
    ├── vite.config.js            dev proxy: /api -> :5001
    ├── public/
    │   ├── favicon.svg · favicon.ico · favicon-32.png · apple-touch-icon.png
    │   └── images/               original line illustrations (SVG)
    └── src/
        ├── main.jsx · App.jsx    providers and routes
        ├── api.js · utils.js
        ├── index.css             all styling (charcoal, forest green, crimson)
        ├── context/              AuthContext (JWT session), ToastContext
        ├── hooks/                useReminders, useCompletion
        ├── components/           Layout, AuthShell, PublicPage, ActivityCard,
        │                         ActivityForm, BrandMark, Icons
        └── pages/                Login, Register, ForgotPassword, Dashboard,
                                  ActivityPage, Expenses, CalendarPage, Settings,
                                  AdminLogin, AdminDashboard, Privacy, Terms,
                                  Session (JWT details)
```

## 2. What you need

- **Node.js 18 or newer** (https://nodejs.org)
- **MongoDB**: a free MongoDB Atlas cluster (paste its connection string into `server/.env`) or MongoDB Community running locally.

## 3. How to run it

```bash
cd life-manager
npm run setup      # installs everything and creates server/.env (first time only)
```

`npm run setup` prints the admin phone number and the admin password it generated. They are also saved in `server/.env`.

Open `server/.env` and set `MONGO_URI` if you use Atlas, and change `ADMIN_PHONE` to your own number if you like. Then:

```bash
npm run dev        # API on http://localhost:5001, website on http://localhost:5173
```

Open **http://localhost:5173**.

- Users: create an account on the main page.
- Admin: open **http://localhost:5173/admin/login** and use the admin phone number and password from `server/.env`.

Run the backend alone: `cd server && npm run dev`. Run the tests: `cd server && npm test`.

### One-port mode (optional)

```bash
npm run build      # builds the React app into client/dist
npm start          # Express serves the API and the website on http://localhost:5001
```

### Already running the previous version?

Keep your own `server/.env` and add these lines to it:

```
ADMIN_JWT_EXPIRES_IN=2h
ADMIN_PHONE=9000000000
ADMIN_PASSWORD=choose-a-password-of-8-or-more-characters
ADMIN_NAME=Administrator
```

Everyone is logged out once, because the login tokens now carry a role. Existing user data is untouched.

## 4. How JWT is used

1. **Login or register** returns a JWT. The server signs it with `JWT_SECRET` (HS256). The token holds the user id (`sub`), the role (`user` or `admin`), a `tv` (token version) number, an issuer and an expiry time.
2. **Every API call** sends `Authorization: Bearer <token>`. `middleware/auth.js` verifies the signature, issuer, algorithm and expiry, then loads the user from the database.
3. **Expiry:** users stay logged in for `JWT_EXPIRES_IN` (default 7 days). Admin tokens last `ADMIN_JWT_EXPIRES_IN` (default 2 hours). The browser also reads the expiry and logs out when it passes.
4. **Roles:** `adminOnly` protects every `/api/admin/*` route except the admin login. The role cannot be set from the sign-up form.
5. **Revoking:** changing a password raises the user's `tokenVersion`, so every older token stops working at once. A token whose role no longer matches the database is also rejected.
6. **Where it lives:** the browser keeps the token in `localStorage`. The secret never leaves the server.
7. **See it and control it:** open **Settings, then View session details** (`/session`) to see the claims, the expiry and the time left, and to log out of all other devices. Full explanation in `docs/JWT.md`.

## 5. Admin panel

- The admin account is created from `ADMIN_PHONE` and `ADMIN_PASSWORD` each time the server starts. Change the password in `.env` and restart to rotate it (old admin sessions end).
- Admin login is rate limited (10 tries per 15 minutes) and returns the same error for a wrong password and for a non-admin number.
- The panel is read-only. It never shows passwords, tasks, goals or expenses. Phone numbers are masked (`+91*******210`).
- Admin accounts are not counted as users.

## 6. Design rules used in this build

- Colors: forest green `#06110C` (page), charcoal `#171717` (cards, sidebar), crimson `#A31C1B` (buttons, active states, charts). Text is a warm off-white.
- Square-cornered buttons and badges (4 to 6px radius), no gradients, no pill shapes, no shadows.
- Icons are inline SVG line icons. There are no emoji and no em dashes anywhere in the app.
- No scroll animations and no cursor effects. The only motion is the loading spinner.
- No made-up numbers: every figure comes from the database. The illustrations contain no text or figures.
- Images are original vector line drawings in `client/public/images`. No stock photos and no generated photos are used. When you have real photos or screenshots of your own, add them there and reference them in `AuthShell.jsx`.

## 7. Before you launch

| Item | Status |
|---|---|
| Favicon (SVG, ICO, PNG, Apple touch icon) | Done |
| Privacy policy page `/privacy` | Done |
| Terms and conditions page `/terms` | Done |
| No "made with" or AI tag anywhere | Done |
| Contact address on the legal pages | **You:** set `VITE_CONTACT_EMAIL` in `client/.env` before `npm run build` |
| Custom domain | **You:** see below |
| Legal review of the two pages | **You:** the texts describe what this app does, but have them checked for your situation |

**Custom domain (outline):**
1. Buy the domain, deploy the site (for example the API on Render or Railway, the built `client/dist` on any static host, or both from Express using one-port mode).
2. In the host's dashboard add your domain and create the DNS records it shows (an `A` or `CNAME` record).
3. Wait for the HTTPS certificate to be issued, then set `CLIENT_URL=https://yourdomain.com` in the server environment.
4. In production set `NODE_ENV=production`, a `JWT_SECRET` of 32+ random characters, a strong `ADMIN_PASSWORD`, and your Atlas connection string.

## 8. Rules for rewards

- Task finished **before its end time**: **+10 points**
- Goal target reached **before its end time**: **+25 points**
- First reward of a day while on a **3+ day streak**: **+5 bonus**
- Finished **after** the end time: completed, **no points**
- Un-ticking an item takes its points back
- Every **100 points** is a new level

Change the numbers in `server/utils/rewards.js`.

## 9. Password reset and SMS

**Development mode (default, `SMS_PROVIDER=console`)**: nothing is sent. Codes and daily texts are printed in the server terminal, and the reset code is shown on screen for testing.

**Real SMS with Twilio:** set `SMS_PROVIDER=twilio` and the three `TWILIO_*` values in `server/.env`. A Twilio trial account can only text numbers you have verified in its console. For Indian numbers the international route needs no DLT registration but shows a random sender; the domestic route needs DLT registration first.

**Daily texts:** two a day at most (morning, default 07:00, and evening, default 21:00), only for users who switched them on. The server must be running at that time. Each text is sent once a day. `SMS_SCHEDULER=off` turns the scheduler off.

## 10. API quick reference

```
POST /api/auth/register        { name, age, phone, password, smsEnabled, timezone }
POST /api/auth/login           { phone, password }
POST /api/auth/forgot          { phone }
POST /api/auth/reset           { phone, code, newPassword }
GET  /api/auth/me      PUT /api/auth/me   { name, age, dailyBudget, dayEndTime, smsEnabled, morningTime, timezone }
POST /api/notify/test          { kind: "morning" | "evening" }

POST /api/admin/login          { phone, password }          admin only account
GET  /api/admin/stats                                        admin token
GET  /api/admin/users?page=1&limit=15&q=name                 admin token

GET|POST /api/tasks            GET ?date=YYYY-MM-DD
PUT|DELETE /api/tasks/:id
PATCH /api/tasks/:id/complete  { localDate, localTime }
PATCH /api/tasks/:id/reopen
(same for /api/goals, plus PATCH /api/goals/:id/progress { progress })

GET|POST /api/expenses         GET ?date=  or  ?from=&to=
DELETE   /api/expenses/:id
GET /api/expenses/summary/day?date=
GET /api/expenses/summary/trends?range=week|month

GET /api/calendar?month=YYYY-MM
GET /api/dashboard?date=&time=
```

All routes except register, login, forgot, reset and admin login need `Authorization: Bearer <token>`.

## 11. Troubleshooting

| Problem | Fix |
|---|---|
| `Could not connect to MongoDB` | Start MongoDB, or put an Atlas URI in `server/.env`. For Atlas, allow your IP in Network Access. |
| `Cannot reach the server` in the browser | The API is not running. Use `npm run dev` from the root folder. |
| `EADDRINUSE` | Another program uses the port. Change `PORT` in `server/.env` and the proxy target in `client/vite.config.js`. |
| Admin login says "Incorrect phone number or password" | Check `ADMIN_PHONE` and `ADMIN_PASSWORD` in `server/.env`, then restart the server. The terminal prints "Admin account created" or "updated" at start. |
| Terminal says "Admin login is off" | `ADMIN_PHONE` or `ADMIN_PASSWORD` is missing, or the password is shorter than 8 characters. |
| "Session expired" after a while | Normal: the JWT ran out. Log in again. |
| Login number is invalid | Enter 10 digits (`+91` is added) or the full `+<code><number>`. |
