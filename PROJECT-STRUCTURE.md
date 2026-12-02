# Life Manager: project structure

```
life-manager/
├── package.json                    root scripts: setup, dev, build, start
├── README.md                       full guide: run, JWT, admin, launch checklist
├── PROJECT-STRUCTURE.md            this file
├── .gitignore
├── docs/
│   └── JWT.md                      how JWT works in this project
├── scripts/
│   └── init-env.js                 creates server/.env with a random JWT secret and admin password
│
├── server/                         Node + Express + MongoDB API
│   ├── package.json                scripts: dev, start, test
│   ├── .env.example                every setting, documented
│   ├── server.js                   entry point, routes, error handler, admin seeding
│   ├── config/
│   │   └── db.js                   MongoDB connection
│   ├── middleware/
│   │   └── auth.js                 JWT check (auth) and role check (adminOnly)
│   ├── models/
│   │   ├── User.js                 profile, role, tokenVersion, points, streak, SMS settings
│   │   ├── Activity.js             tasks and goals (kind = task | goal)
│   │   └── Expense.js              amount, category, note, date
│   ├── routes/
│   │   ├── auth.js                 register, login, me, forgot, reset
│   │   ├── admin.js                admin login, stats, user list
│   │   ├── session.js              JWT details, log out of all devices
│   │   ├── activities.js           shared create, read, update, complete, reopen, progress
│   │   ├── tasks.js · goals.js     mount activities.js for each kind
│   │   ├── expenses.js             CRUD, day insights, week and month trends
│   │   ├── calendar.js             one month of tasks, goals and spending
│   │   ├── dashboard.js            today's summary
│   │   └── notify.js               test SMS buttons
│   ├── utils/
│   │   ├── tokens.js               sign and verify JWTs
│   │   ├── seedAdmin.js            creates the admin account from .env
│   │   ├── adminStats.js           phone masking, date helpers for the admin panel
│   │   ├── rewards.js              points, streak and level rules
│   │   ├── sms.js                  console or Twilio sender
│   │   ├── smsMessages.js          wording of the morning and evening texts
│   │   ├── schedule.js             who is due a text right now
│   │   ├── notifications.js        the scheduler
│   │   ├── notifier.js             wires the scheduler to the database and SMS
│   │   ├── phone.js · dates.js · constants.js · asyncHandler.js
│   └── test/
│       ├── tokens.test.js          JWT tests
│       ├── admin.test.js           admin helper tests
│       └── notifications.test.js   scheduler and message tests
│
└── client/                         React (Vite) website
    ├── package.json
    ├── index.html                  favicon and meta tags
    ├── vite.config.js              dev proxy: /api to the server on port 5001
    ├── .env.example                VITE_CONTACT_EMAIL for the legal pages
    ├── public/
    │   ├── favicon.svg · favicon.ico · favicon-32.png · apple-touch-icon.png
    │   └── images/                 original line illustrations (SVG)
    └── src/
        ├── main.jsx · App.jsx      providers and routes
        ├── api.js                  fetch wrapper that sends the JWT
        ├── utils.js                date and money helpers, expense categories
        ├── index.css               all styling
        ├── context/
        │   ├── AuthContext.jsx     login session, auto logout at token expiry
        │   └── ToastContext.jsx    pop-up messages
        ├── hooks/
        │   ├── useReminders.js     watches the clock, fires reminders
        │   └── useCompletion.js    tick, untick, progress, reward pop-up
        ├── components/
        │   ├── Layout.jsx          sidebar, top bar, footer
        │   ├── AuthShell.jsx       frame for login, register, forgot password
        │   ├── PublicPage.jsx      frame for privacy and terms
        │   ├── ActivityCard.jsx · ActivityForm.jsx
        │   └── BrandMark.jsx · Icons.jsx
        └── pages/
            ├── Login.jsx · Register.jsx · ForgotPassword.jsx
            ├── Dashboard.jsx · ActivityPage.jsx (Tasks and Goals)
            ├── Expenses.jsx · CalendarPage.jsx · Settings.jsx
            ├── Session.jsx         JWT details and log out of all devices
            ├── AdminLogin.jsx · AdminDashboard.jsx
            └── Privacy.jsx · Terms.jsx
```

## Added in this version (JWT)

| File | Change |
|---|---|
| `server/routes/session.js` | New |
| `server/test/tokens.test.js` | New |
| `client/src/pages/Session.jsx` | New |
| `docs/JWT.md`, `PROJECT-STRUCTURE.md` | New |
| `server/server.js` | One line: mounts `/api/session` |
| `client/src/App.jsx` | Import and one route: `/session` |
| `client/src/pages/Settings.jsx` | One card with a link to the Session page |
| `server/package.json` | `test` script |
| `README.md` | Structure list, test command, JWT step 7 |

Nothing else was changed.
