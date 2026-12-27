const mongoose = require('mongoose');

const searchHistorySchema = new mongoose.Schema({
  query: {
    type: String,
    required: true,
    trim: true,
  },
  category: {
    type: String,
    enum: ['ev', 'petrol', 'dsa', 'route', 'general'],
    default: 'general',
  },
  resultName: {
    type: String,
    default: '',
  },
  resultArea: {
    type: String,
    default: '',
  },
  distanceKm: {
    type: Number,
    default: null,
  },
  lat: {
    type: Number,
    default: null,
  },
  lng: {
    type: Number,
    default: null,
  },
  meta: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('SearchHistory', searchHistorySchema);
