const mongoose = require('mongoose');

const quickInfoSchema = new mongoose.Schema({
  title: {
    type: String, // e.g. "Nearest EV Station"
    required: true,
  },
  name: {
    type: String, // e.g. "Indiranagar 100ft Rd"
    required: true,
  },
  distance: {
    type: String, // e.g. "1.2 km"
    required: true,
  },
  type: {
    type: String,
    enum: ['ev', 'petrol', 'hospital'],
    required: true,
  },
});

module.exports = mongoose.model('QuickInfo', quickInfoSchema);
