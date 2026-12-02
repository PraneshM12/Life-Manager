const mongoose = require('mongoose');
const { EXPENSE_CATEGORIES } = require('../utils/constants');

const expenseSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true, min: [0.01, 'Amount must be greater than 0'], max: 1e9 },
    category: { type: String, enum: EXPENSE_CATEGORIES, required: true },
    note: { type: String, default: '', maxlength: 200, trim: true },
    date: { type: String, required: true }, // YYYY-MM-DD (the day the money was spent)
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

expenseSchema.index({ user: 1, date: 1 });

module.exports = mongoose.model('Expense', expenseSchema);
