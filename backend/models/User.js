const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
  },
  targetCalories: {
    type: Number,
    default: 2000,
  },
  targetMacros: {
    protein: { type: Number, default: 150 },
    carb: { type: Number, default: 200 },
    fat: { type: Number, default: 65 }
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
