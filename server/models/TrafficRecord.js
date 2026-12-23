const mongoose = require('mongoose');

const trafficRecordSchema = new mongoose.Schema({
  timeSlot: {
    type: String, // e.g., '6AM', '9AM', '12PM', '3PM', '6PM', '9PM'
    required: true,
  },
  congestionLevel: {
    type: Number, // 0 - 100 percentage
    default: 0,
  },
  status: {
    type: String, // 'Low', 'Moderate', 'High Traffic'
    default: 'Normal',
  },
  avgSpeed: {
    type: Number, // km/h
    default: 0,
  },
  order: {
    type: Number,
    default: 0,
  },
});

module.exports = mongoose.model('TrafficRecord', trafficRecordSchema);
