const mongoose = require('mongoose');

const mlTrainingSampleSchema = new mongoose.Schema({
  kind: {
    type: String,
    required: true,
    enum: ['traffic', 'travel_time', 'ev_demand'],
  },
  observedAt: {
    type: Date,
    required: true,
    default: Date.now,
  },
  area: {
    type: String,
    trim: true,
    maxlength: 120,
    default: '',
  },
  facilityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Facility',
  },
  lat: {
    type: Number,
    min: -90,
    max: 90,
  },
  lng: {
    type: Number,
    min: -180,
    max: 180,
  },
  congestionLevel: {
    type: Number,
    min: 0,
    max: 100,
  },
  averageSpeedKph: {
    type: Number,
    min: 0,
    max: 300,
  },
  distanceKm: {
    type: Number,
    min: 0,
    max: 10000,
  },
  travelTimeMinutes: {
    type: Number,
    min: 0,
    max: 10000,
  },
  evDemandKw: {
    type: Number,
    min: 0,
    max: 100000,
  },
  source: {
    type: String,
    trim: true,
    maxlength: 100,
    default: 'manual',
  },
}, { timestamps: true });

mlTrainingSampleSchema.index({ kind: 1, observedAt: 1 });

module.exports = mongoose.model('MLTrainingSample', mlTrainingSampleSchema);
