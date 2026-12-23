const mongoose = require('mongoose');

const mlInsightSchema = new mongoose.Schema({
  month: {
    type: String, // 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May'
    required: true,
  },
  demandPercentage: {
    type: Number, // 0 - 100
    default: 0,
  },
  predictedDemandKw: {
    type: Number,
    default: 0,
  },
  order: {
    type: Number,
    default: 0,
  },
});

module.exports = mongoose.model('MLInsight', mlInsightSchema);
