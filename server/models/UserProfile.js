const mongoose = require('mongoose');

const userProfileSchema = new mongoose.Schema({
  name: {
    type: String,
    default: 'Darshan R',
  },
  role: {
    type: String,
    default: 'Senior Smart City Director',
  },
  department: {
    type: String,
    default: 'BBMP & BESCOM Smart Mobility Command',
  },
  designation: {
    type: String,
    default: 'Bengaluru BBMP Admin',
  },
  badgeId: {
    type: String,
    default: 'KA-BBMP-2026-EV09',
  },
  email: {
    type: String,
    default: 'admin.smartcity@bbmp.gov.in',
  },
  phone: {
    type: String,
    default: '+91 98450 12345',
  },
  officeLocation: {
    type: String,
    default: 'BBMP Head Office, Corporation Circle, Nrupathunga Rd, Bengaluru',
  },
  homeLocality: {
    type: String,
    default: 'Indiranagar, Bengaluru',
  },
  avatar: {
    type: String,
    default: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
  },
  evVehicle: {
    model: { type: String, default: 'Tata Nexon EV Max' },
    battery: { type: String, default: '40.5 kWh' },
    port: { type: String, default: 'CCS2 Fast DC' },
    favoriteStation: { type: String, default: 'BESCOM Indiranagar Hub' },
  },
  algorithmPreferences: {
    defaultAlgo: { type: String, default: '2D Spatial KD-Tree' },
    defaultMode: { type: String, default: 'balanced' },
    defaultMap: { type: String, default: 'google' },
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('UserProfile', userProfileSchema);
