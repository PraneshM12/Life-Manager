const mongoose = require('mongoose');

// One model for both "task" and "goal" - they share date + time window + reward logic.
// Goals additionally use target / unit / progress (e.g. "Read 20 pages").
const activitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: ['task', 'goal'], required: true },

    title: { type: String, required: true, trim: true, maxlength: 120 },
    notes: { type: String, default: '', maxlength: 500 },

    date: { type: String, required: true }, // YYYY-MM-DD
    startTime: { type: String, required: true }, // HH:mm
    endTime: { type: String, required: true }, // HH:mm
    reminderMinutes: { type: Number, default: 5, min: 0, max: 1440 },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },

    target: { type: Number, default: 1, min: 1 },
    unit: { type: String, default: '', maxlength: 20 },
    progress: { type: Number, default: 0, min: 0 },

    status: { type: String, enum: ['pending', 'completed'], default: 'pending' },
    completedAt: { type: Date, default: null },
    onTime: { type: Boolean, default: null },
    pointsAwarded: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

activitySchema.index({ user: 1, kind: 1, date: 1, startTime: 1 });

module.exports = mongoose.model('Activity', activitySchema);
