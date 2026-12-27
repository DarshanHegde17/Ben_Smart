const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  contact: {
    type: String,
    default: '',
    trim: true,
  },
  category: {
    type: String,
    enum: ['General Feedback', 'Feature Request', 'Station Correction', 'Bug Report'],
    default: 'General Feedback',
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    default: 5,
  },
  message: {
    type: String,
    required: true,
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Feedback', feedbackSchema);
