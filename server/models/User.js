const mongoose = require('mongoose');
const { today, addDays } = require('../utils/dates');
const { POINTS_PER_LEVEL } = require('../utils/rewards');

const RANKS = ['Beginner', 'Planner', 'Achiever', 'Pro', 'Master', 'Legend'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: [2, 'Name is too short'], maxlength: [60, 'Name is too long'] },
    age: { type: Number, required: [true, 'Age is required'], min: [5, 'Age must be at least 5'], max: [120, 'Please enter a valid age'] },
    phone: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false },

    // access control: only the seeded admin has role "admin" (see utils/seedAdmin.js)
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    // bumped on password reset so older JWTs stop working
    tokenVersion: { type: Number, default: 0 },
    lastLoginAt: { type: Date, default: null },

    // rewards
    points: { type: Number, default: 0, min: 0 },
    streak: { type: Number, default: 0, min: 0 },
    lastRewardDate: { type: String, default: null },
    onTimeCount: { type: Number, default: 0, min: 0 },

    // settings
    dailyBudget: { type: Number, default: 0, min: 0 },
    dayEndTime: { type: String, default: '21:00' }, // evening summary time (app reminder + SMS)

    // SMS messages: off until the user switches it on (sign-up checkbox or Settings)
    smsEnabled: { type: Boolean, default: false },
    morningTime: { type: String, default: '07:00' },
    timezone: { type: String, default: () => process.env.DEFAULT_TIMEZONE || 'Asia/Kolkata' },
    lastMorningSmsDate: { type: String, default: null },
    lastEveningSmsDate: { type: String, default: null },

    // password reset (code is stored hashed, never in plain text)
    resetCodeHash: { type: String, select: false },
    resetExpiresAt: { type: Date },
    resetAttempts: { type: Number, default: 0 },
    resetLastSentAt: { type: Date },
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function toPublic() {
  const level = Math.floor(this.points / POINTS_PER_LEVEL) + 1;
  const t = today();
  const streakAlive = this.lastRewardDate === t || this.lastRewardDate === addDays(t, -1);
  return {
    id: this._id,
    name: this.name,
    age: this.age,
    phone: this.phone,
    role: this.role,
    points: this.points,
    level,
    rank: RANKS[Math.min(level - 1, RANKS.length - 1)],
    levelProgress: this.points % POINTS_PER_LEVEL,
    pointsPerLevel: POINTS_PER_LEVEL,
    streak: streakAlive ? this.streak : 0,
    onTimeCount: this.onTimeCount,
    dailyBudget: this.dailyBudget,
    dayEndTime: this.dayEndTime,
    smsEnabled: this.smsEnabled === true,
    morningTime: this.morningTime || '07:00',
    timezone: this.timezone,
  };
};

module.exports = mongoose.model('User', userSchema);
