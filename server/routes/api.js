const express = require('express');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const Facility = require('../models/Facility');
const TrafficRecord = require('../models/TrafficRecord');
const MLInsight = require('../models/MLInsight');
const MLTrainingSample = require('../models/MLTrainingSample');
const QuickInfo = require('../models/QuickInfo');
const UserProfile = require('../models/UserProfile');
const SearchHistory = require('../models/SearchHistory');
const Feedback = require('../models/Feedback');
const { haversineDistanceKm } = require('../algorithms/evSearchAlgorithms');

const FACILITY_TYPES = new Set(['ev', 'petrol', 'hospital', 'metro', 'park']);
const ML_SAMPLE_KINDS = new Set(['traffic', 'travel_time', 'ev_demand']);
const ML_SAMPLE_RANGES = {
  congestionLevel: [0, 100],
  averageSpeedKph: [0, 300],
  distanceKm: [0.01, 10000],
  travelTimeMinutes: [0.01, 10000],
  evDemandKw: [0, 100000],
};

function parseCoordinatePair(latitudeValue, longitudeValue) {
  if (
    latitudeValue === null ||
    longitudeValue === null ||
    typeof latitudeValue === 'boolean' ||
    typeof longitudeValue === 'boolean' ||
    latitudeValue === undefined ||
    longitudeValue === undefined ||
    String(latitudeValue).trim() === '' ||
    String(longitudeValue).trim() === ''
  ) {
    return null;
  }

  const lat = Number(latitudeValue);
  const lng = Number(longitudeValue);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
    return null;
  }

  return { lat, lng };
}

function parseNearbySearch(req, res, defaultLimit) {
  const point = parseCoordinatePair(req.query.lat, req.query.lng);
  if (!point) {
    res.status(400).json({ error: 'Valid latitude and longitude are required.' });
    return null;
  }

  const radiusKm = req.query.radiusKm === undefined ? 5 : Number(req.query.radiusKm);
  if (![1, 5, 10].includes(radiusKm)) {
    res.status(400).json({ error: 'radiusKm must be 1, 5, or 10.' });
    return null;
  }

  const category = req.query.category === undefined ? 'all' : req.query.category;
  if (typeof category !== 'string' || (category !== 'all' && !FACILITY_TYPES.has(category))) {
    res.status(400).json({ error: 'category must be all, ev, petrol, hospital, metro, or park.' });
    return null;
  }

  const limit = req.query.limit === undefined ? defaultLimit : Number(req.query.limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    res.status(400).json({ error: 'limit must be an integer between 1 and 100.' });
    return null;
  }

  return { ...point, radiusKm, category, limit };
}

// Health and DB status
router.get('/health', (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  res.json({
    status: 'ok',
    database: isConnected ? 'Connected' : 'Disconnected',
    mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bengaluru_smart',
  });
});

// Summary Stats - Counts directly from MongoDB or 0 if empty!
router.get('/stats', async (req, res) => {
  try {
    const isConnected = mongoose.connection.readyState === 1;
    if (!isConnected) {
      return res.json({
        evStations: 0,
        petrolPumps: 0,
        trafficStatus: '0',
        hospitals: 0,
        greenSpaces: 0,
        isZeroState: true,
        dbStatus: 'Disconnected',
      });
    }

    const [evCount, petrolCount, hospitalCount, parkCount, latestTraffic] = await Promise.all([
      Facility.countDocuments({ type: 'ev' }),
      Facility.countDocuments({ type: 'petrol' }),
      Facility.countDocuments({ type: 'hospital' }),
      Facility.countDocuments({ type: 'park' }),
      TrafficRecord.findOne().sort({ order: -1 }),
    ]);

    const totalCount = evCount + petrolCount + hospitalCount + parkCount;

    res.json({
      evStations: evCount,
      petrolPumps: petrolCount,
      trafficStatus: latestTraffic ? latestTraffic.status : '0',
      trafficAvgSpeed: latestTraffic ? latestTraffic.avgSpeed : 0,
      hospitals: hospitalCount,
      greenSpaces: parkCount,
      totalFacilities: totalCount,
      isZeroState: totalCount === 0,
      dbStatus: 'Connected',
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: error.message, evStations: 0, petrolPumps: 0, hospitals: 0, greenSpaces: 0 });
  }
});

// Facilities list with category filter
router.get('/facilities', async (req, res) => {
  try {
    const { type } = req.query;
    const filter = (type && type !== 'all') ? { type } : {};
    const facilities = await Facility.find(filter).sort({ createdAt: -1 });
    res.json({
      count: facilities.length,
      data: facilities,
    });
  } catch (error) {
    console.error('Error fetching facilities:', error);
    res.status(500).json({ error: error.message, data: [] });
  }
});

// Nearby facilities, ordered by MongoDB's computed geospatial distance.
router.get('/facilities/nearby', async (req, res) => {
  const search = parseNearbySearch(req, res, 100);
  if (!search) return;
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ error: 'MongoDB is unavailable for nearby search.' });
  }

  try {
    const filter = search.category === 'all' ? {} : { type: search.category };
    const data = await Facility.aggregate([
      {
        $geoNear: {
          near: {
            type: 'Point',
            coordinates: [search.lng, search.lat],
          },
          key: 'location',
          distanceField: 'distanceMeters',
          maxDistance: search.radiusKm * 1000,
          spherical: true,
          query: filter,
        },
      },
      { $limit: search.limit },
      {
        $addFields: {
          distanceKm: { $round: [{ $divide: ['$distanceMeters', 1000] }, 2] },
        },
      },
    ]);

    res.json({
      count: data.length,
      source: 'mongodb-geoNear',
      radiusKm: search.radiusKm,
      category: search.category,
      data,
    });
  } catch (error) {
    console.error('Error searching nearby facilities with $geoNear:', error);
    res.status(500).json({ error: 'Nearby geospatial search failed.' });
  }
});

// Nearest facilities using MongoDB's $near query operator.
router.get('/facilities/nearest', async (req, res) => {
  const search = parseNearbySearch(req, res, 5);
  if (!search) return;
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ error: 'MongoDB is unavailable for nearest-place search.' });
  }

  try {
    const filter = search.category === 'all' ? {} : { type: search.category };
    const facilities = await Facility.find({
      ...filter,
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [search.lng, search.lat],
          },
          $maxDistance: search.radiusKm * 1000,
        },
      },
    }).limit(search.limit).lean();

    const data = facilities.map((facility) => ({
      ...facility,
      distanceKm: haversineDistanceKm(search.lat, search.lng, facility.lat, facility.lng),
    }));

    res.json({
      count: data.length,
      source: 'mongodb-near',
      radiusKm: search.radiusKm,
      category: search.category,
      data,
    });
  } catch (error) {
    console.error('Error searching nearest facilities with $near:', error);
    res.status(500).json({ error: 'Nearest-place geospatial search failed.' });
  }
});

router.post('/routes/distance', async (req, res) => {
  const origin = parseCoordinatePair(req.body?.origin?.lat, req.body?.origin?.lng);
  const destination = parseCoordinatePair(req.body?.destination?.lat, req.body?.destination?.lng);
  if (!origin || !destination) {
    return res.status(400).json({ error: 'Valid origin and destination coordinates are required.' });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'Google Routes is not configured. Set GOOGLE_MAPS_API_KEY in the server environment.',
    });
  }

  try {
    const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'routes.distanceMeters,routes.duration',
      },
      body: JSON.stringify({
        origin: { location: { latLng: { latitude: origin.lat, longitude: origin.lng } } },
        destination: { location: { latLng: { latitude: destination.lat, longitude: destination.lng } } },
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_AWARE',
        units: 'METRIC',
      }),
    });
    const result = await response.json();

    if (!response.ok) {
      console.error(`Google Routes API returned ${response.status}: ${result.error?.message || 'Unknown error'}`);
      return res.status(502).json({ error: 'Google Routes could not calculate this trip.' });
    }

    const route = result.routes?.[0];
    const durationSeconds = Number.parseFloat(String(route?.duration || '').replace(/s$/, ''));
    if (!route || !Number.isFinite(route.distanceMeters) || !Number.isFinite(durationSeconds)) {
      return res.status(502).json({ error: 'Google Routes returned no usable route.' });
    }

    res.json({
      distanceMeters: route.distanceMeters,
      distanceKm: Math.round((route.distanceMeters / 1000) * 100) / 100,
      durationSeconds,
      durationMinutes: Math.ceil(durationSeconds / 60),
    });
  } catch (error) {
    console.error('Error calling Google Routes API:', error);
    res.status(502).json({ error: 'Google Routes is temporarily unavailable.' });
  }
});

// Create new facility
router.post('/facilities', async (req, res) => {
  try {
    const { name, type, address, area, lat, lng, status, rating, details } = req.body;
    const coordinates = parseCoordinatePair(lat, lng);
    if (!name || !type || !area || !coordinates || !FACILITY_TYPES.has(type)) {
      return res.status(400).json({ error: 'Please provide name, type, area, and valid latitude and longitude.' });
    }
    const facility = new Facility({
      name,
      type,
      address: address || `${area}, Bengaluru`,
      area,
      lat: coordinates.lat,
      lng: coordinates.lng,
      status: status || 'Operational',
      rating: rating ? Number(rating) : 4.5,
      details: details || {},
    });
    await facility.save();
    res.status(201).json({ success: true, data: facility });
  } catch (error) {
    console.error('Error creating facility:', error);
    res.status(500).json({ error: error.message });
  }
});

// Traffic records
router.get('/traffic', async (req, res) => {
  try {
    const records = await TrafficRecord.find().sort({ order: 1 });
    res.json({
      count: records.length,
      data: records,
    });
  } catch (error) {
    console.error('Error fetching traffic:', error);
    res.status(500).json({ error: error.message, data: [] });
  }
});

router.get('/ml/readiness', async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ error: 'MongoDB is unavailable for ML data readiness.' });
  }

  try {
    const groupedCounts = await MLTrainingSample.aggregate([
      { $group: { _id: '$kind', count: { $sum: 1 } } },
    ]);
    const trainingSamples = { traffic: 0, travel_time: 0, ev_demand: 0 };
    groupedCounts.forEach(({ _id, count }) => {
      if (Object.prototype.hasOwnProperty.call(trainingSamples, _id)) {
        trainingSamples[_id] = count;
      }
    });

    res.json({
      trainingSamples,
      models: [
        {
          algorithm: 'Random Forest',
          purpose: 'Traffic congestion prediction',
          samples: trainingSamples.traffic,
          status: trainingSamples.traffic ? 'Collecting data; not trained' : 'Awaiting historical traffic data',
        },
        {
          algorithm: 'XGBoost',
          purpose: 'Travel time prediction',
          samples: trainingSamples.travel_time,
          status: trainingSamples.travel_time ? 'Collecting data; not trained' : 'Awaiting observed trip data',
        },
        {
          algorithm: 'KNN',
          purpose: 'Location-based place recommendations',
          status: 'Available from facility locations',
        },
        {
          algorithm: 'Recommendation System',
          purpose: 'Suggestions based on selected place categories',
          status: 'Available; preferences stay in this session',
        },
        {
          algorithm: 'Time-Series Forecasting',
          purpose: 'Traffic and EV demand forecasts',
          samples: {
            traffic: trainingSamples.traffic,
            evDemand: trainingSamples.ev_demand,
          },
          status: trainingSamples.traffic && trainingSamples.ev_demand
            ? 'Collecting data; not trained'
            : 'Awaiting timestamped traffic and EV demand observations',
        },
        {
          algorithm: 'K-Means',
          purpose: 'Facility-density clusters (demand proxy)',
          status: 'Available from facility locations',
        },
        {
          algorithm: 'Regression',
          purpose: 'Future traffic-level estimates',
          samples: trainingSamples.traffic,
          status: trainingSamples.traffic ? 'Collecting data; not trained' : 'Awaiting historical traffic data',
        },
      ],
    });
  } catch (error) {
    console.error('Error fetching ML data readiness:', error);
    res.status(500).json({ error: 'Unable to load ML data readiness.' });
  }
});

router.post('/ml/training-data', async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ error: 'MongoDB is unavailable for ML sample collection.' });
  }

  const input = req.body;
  if (!input || typeof input !== 'object' || Array.isArray(input) || !ML_SAMPLE_KINDS.has(input.kind)) {
    return res.status(400).json({ error: 'kind must be traffic, travel_time, or ev_demand.' });
  }

  const requiredFields = {
    traffic: ['congestionLevel'],
    travel_time: ['distanceKm', 'travelTimeMinutes'],
    ev_demand: ['evDemandKw'],
  }[input.kind];

  for (const field of Object.keys(ML_SAMPLE_RANGES)) {
    const value = input[field];
    if (value === undefined || value === null) {
      if (requiredFields.includes(field)) {
        return res.status(400).json({ error: `${field} is required for ${input.kind} samples.` });
      }
      continue;
    }

    const [minimum, maximum] = ML_SAMPLE_RANGES[field];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < minimum || value > maximum) {
      return res.status(400).json({ error: `${field} must be a number between ${minimum} and ${maximum}.` });
    }
  }

  if (input.area !== undefined && typeof input.area !== 'string') {
    return res.status(400).json({ error: 'area must be a string.' });
  }
  const area = typeof input.area === 'string' ? input.area.trim() : '';
  if (area.length > 120) {
    return res.status(400).json({ error: 'area must be 120 characters or fewer.' });
  }

  let point = null;
  const hasLatitude = input.lat !== undefined && input.lat !== null;
  const hasLongitude = input.lng !== undefined && input.lng !== null;
  if (hasLatitude !== hasLongitude) {
    return res.status(400).json({ error: 'lat and lng must be supplied together.' });
  }
  if (hasLatitude) {
    point = parseCoordinatePair(input.lat, input.lng);
    if (!point) return res.status(400).json({ error: 'lat and lng must be valid coordinates.' });
  }

  if (input.kind === 'traffic' && !area && !point) {
    return res.status(400).json({ error: 'Traffic samples require an area or coordinates.' });
  }

  let observedAt;
  if (input.observedAt !== undefined) {
    if (typeof input.observedAt !== 'string' || !input.observedAt.trim()) {
      return res.status(400).json({ error: 'observedAt must be a valid ISO date string.' });
    }
    observedAt = new Date(input.observedAt);
    if (Number.isNaN(observedAt.getTime())) {
      return res.status(400).json({ error: 'observedAt must be a valid date.' });
    }
  }

  if (input.source !== undefined && (typeof input.source !== 'string' || input.source.length > 100)) {
    return res.status(400).json({ error: 'source must be a string of 100 characters or fewer.' });
  }

  try {
    const sample = await MLTrainingSample.create({
      kind: input.kind,
      observedAt,
      area,
      lat: point?.lat,
      lng: point?.lng,
      congestionLevel: input.congestionLevel,
      averageSpeedKph: input.averageSpeedKph,
      distanceKm: input.distanceKm,
      travelTimeMinutes: input.travelTimeMinutes,
      evDemandKw: input.evDemandKw,
      source: input.source?.trim() || 'manual',
    });

    res.status(201).json({
      success: true,
      data: {
        id: sample._id,
        kind: sample.kind,
        observedAt: sample.observedAt,
      },
    });
  } catch (error) {
    console.error('Error saving ML training sample:', error);
    res.status(500).json({ error: 'Unable to save ML training sample.' });
  }
});

router.get('/ml-insights', (req, res) => {
  res.json({
    count: 0,
    overallDemand: 0,
    status: 'Awaiting real historical EV demand data',
    available: false,
    data: [],
  });
});

// Quick Info
router.get('/quick-info', async (req, res) => {
  try {
    const items = await QuickInfo.find();
    res.json({
      count: items.length,
      data: items,
    });
  } catch (error) {
    console.error('Error fetching quick info:', error);
    res.status(500).json({ error: error.message, data: [] });
  }
});

// SEED REAL BENGALURU DATA
router.post('/seed', async (req, res) => {
  try {
    // Clear existing
    await Promise.all([
      Facility.deleteMany({}),
      TrafficRecord.deleteMany({}),
      MLInsight.deleteMany({}),
      QuickInfo.deleteMany({}),
    ]);

    // 1. Load authentic EV stations from ev_cha.xlsx dataset
    let realEVStations = [];
    const evDataPath = path.join(__dirname, '../data/ev_stations_cleaned.json');
    if (fs.existsSync(evDataPath)) {
      realEVStations = JSON.parse(fs.readFileSync(evDataPath, 'utf-8'));
    }

    // Real Bengaluru Facilities
    const otherFacilities = [
      // Petrol Pumps
      {
        name: 'Indian Oil Swagat Outlet',
        type: 'petrol',
        address: 'Intermediate Ring Rd, Koramangala',
        area: 'Koramangala',
        lat: 12.9279,
        lng: 77.6271,
        status: 'Operational',
        rating: 4.5,
        details: { fuels: ['XP95', 'XP100', 'Diesel', 'CNG'], open: '24 Hours' }
      },
      {
        name: 'Bharat Petroleum Station - Richmond Town',
        type: 'petrol',
        address: 'Hosur Main Road, Richmond Town',
        area: 'Richmond Town',
        lat: 12.9654,
        lng: 77.6015,
        status: 'Operational',
        rating: 4.4,
        details: { fuels: ['Speed', 'Petrol', 'Diesel'], open: '24 Hours' }
      },
      {
        name: 'Shell Petrol Station - Old Airport Rd',
        type: 'petrol',
        address: 'HAL Old Airport Rd, Kodihalli',
        area: 'Indiranagar',
        lat: 12.9592,
        lng: 77.6534,
        status: 'Operational',
        rating: 4.8,
        details: { fuels: ['V-Power Petrol', 'V-Power Diesel'], open: '24 Hours' }
      },
      {
        name: 'HP Auto Care Centre - Malleshwaram',
        type: 'petrol',
        address: 'Margosa Road, Malleshwaram',
        area: 'Malleshwaram',
        lat: 13.0031,
        lng: 77.5702,
        status: 'Operational',
        rating: 4.3,
        details: { fuels: ['Power 95', 'Diesel', 'Auto LPG'], open: '6 AM - 11 PM' }
      },
      {
        name: 'Indian Oil Corporation - Electronic City',
        type: 'petrol',
        address: 'Velankani Drive, Electronic City Phase 1',
        area: 'Electronic City',
        lat: 12.8452,
        lng: 77.6602,
        status: 'Operational',
        rating: 4.4,
        details: { fuels: ['Petrol', 'Diesel', 'CNG'], open: '24 Hours' }
      },

      // Hospitals
      {
        name: 'Manipal Hospital - Old Airport Road',
        type: 'hospital',
        address: '98 HAL Old Airport Rd, Kodihalli',
        area: 'HAL Airport Rd',
        lat: 12.9587,
        lng: 77.6486,
        status: '24x7 Emergency',
        rating: 4.7,
        details: { beds: 650, emergency: 'Available 24x7', icu: true }
      },
      {
        name: 'Apollo Hospitals - Bannerghatta',
        type: 'hospital',
        address: '154/11 Opp IIM-B, Bannerghatta Main Rd',
        area: 'Bannerghatta Rd',
        lat: 12.8929,
        lng: 77.5982,
        status: '24x7 Emergency',
        rating: 4.6,
        details: { beds: 250, emergency: 'Available 24x7', icu: true }
      },
      {
        name: 'Fortis Hospital - Cunningham Road',
        type: 'hospital',
        address: '14 Cunningham Rd, Vasanth Nagar',
        area: 'Cunningham Rd',
        lat: 12.9866,
        lng: 77.5960,
        status: '24x7 Emergency',
        rating: 4.6,
        details: { beds: 150, emergency: 'Available 24x7', icu: true }
      },
      {
        name: 'Bowring & Lady Curzon Hospital',
        type: 'hospital',
        address: 'Lady Curzon Rd, Tasker Town, Shivaji Nagar',
        area: 'Shivaji Nagar',
        lat: 12.9842,
        lng: 77.6047,
        status: '24x7 Emergency',
        rating: 4.2,
        details: { beds: 686, emergency: 'Government Medical College Hospital' }
      },

      // Parks & Green Spaces
      {
        name: 'Sri Chamarajendra Park (Cubbon Park)',
        type: 'park',
        address: 'Kasturba Road, Sampangi Rama Nagar',
        area: 'Central Bengaluru',
        lat: 12.9763,
        lng: 77.5929,
        status: 'Open (6 AM - 7 PM)',
        rating: 4.8,
        details: { areaAcres: 300, bambooGroves: true, vehicleFreeSunday: true }
      },
      {
        name: 'Lalbagh Botanical Garden',
        type: 'park',
        address: 'Mavalli, South Bengaluru',
        area: 'Lalbagh',
        lat: 12.9507,
        lng: 77.5848,
        status: 'Open (6 AM - 7 PM)',
        rating: 4.8,
        details: { areaAcres: 240, glassHouse: true, floraSpecies: 1854 }
      },
      {
        name: 'JP Park (Jaya Prakash Narayana Bio Park)',
        type: 'park',
        address: '22nd Cross Rd, Brindavan Nagar, Mathikere',
        area: 'Mathikere',
        lat: 13.0335,
        lng: 77.5546,
        status: 'Open (5 AM - 9 AM, 4 PM - 8 PM)',
        rating: 4.5,
        details: { areaAcres: 85, musicalFountain: true, lakes: 4 }
      },
      {
        name: 'Sankey Tank Lake & Park',
        type: 'park',
        address: 'Kodandarampura, Malleshwaram / Sadashiva Nagar',
        area: 'Sadashiva Nagar',
        lat: 13.0084,
        lng: 77.5739,
        status: 'Open (6 AM - 8 PM)',
        rating: 4.6,
        details: { joggingTrack: '2.5 km', boating: true }
      },

      // Metro Stations
      {
        name: 'Vidhana Soudha Metro Station',
        type: 'metro',
        address: 'Dr Ambedkar Rd, Sampangi Rama Nagara',
        area: 'Vidhana Soudha',
        lat: 12.9792,
        lng: 77.5908,
        status: 'Active (Purple Line)',
        rating: 4.8,
        details: { line: 'Purple Line (Underground)', interchange: false }
      },
      {
        name: 'Nadaprabhu Kempegowda Station Majestic',
        type: 'metro',
        address: 'Tank Bund Rd, Kempegowda, Sevashrama',
        area: 'Majestic',
        lat: 12.9781,
        lng: 77.5727,
        status: 'Active Interchange',
        rating: 4.7,
        details: { line: 'Purple & Green Lines Interchange', footfall: 'Highest' }
      },
      {
        name: 'Indiranagar Metro Station',
        type: 'metro',
        address: 'CMH Road, Indiranagar',
        area: 'Indiranagar',
        lat: 12.9783,
        lng: 77.6387,
        status: 'Active (Purple Line)',
        rating: 4.7,
        details: { line: 'Purple Line (Elevated)', parking: true }
      },
      {
        name: 'MG Road Metro Station',
        type: 'metro',
        address: 'Mahatma Gandhi Rd, Shivaji Nagar',
        area: 'MG Road',
        lat: 12.9755,
        lng: 77.6068,
        status: 'Active (Purple Line)',
        rating: 4.8,
        details: { line: 'Purple Line (Elevated)', boulevardWalk: true }
      },
    ];

    await Facility.insertMany(
      [...realEVStations, ...otherFacilities].map((facility) => ({
        ...facility,
        location: {
          type: 'Point',
          coordinates: [facility.lng, facility.lat],
        },
      }))
    );

    // Real Traffic Records
    const realTraffic = [
      { timeSlot: '6AM', congestionLevel: 25, status: 'Low Traffic', avgSpeed: 42, order: 1 },
      { timeSlot: '9AM', congestionLevel: 72, status: 'Peak Traffic', avgSpeed: 18, order: 2 },
      { timeSlot: '12PM', congestionLevel: 45, status: 'Moderate', avgSpeed: 30, order: 3 },
      { timeSlot: '3PM', congestionLevel: 55, status: 'Moderate', avgSpeed: 26, order: 4 },
      { timeSlot: '6PM', congestionLevel: 88, status: 'High Traffic', avgSpeed: 14, order: 5 },
      { timeSlot: '9PM', congestionLevel: 60, status: 'Moderate', avgSpeed: 24, order: 6 },
    ];
    await TrafficRecord.insertMany(realTraffic);

    // Quick Info
    const realQuick = [
      { title: 'Nearest EV Station', name: 'Bescom Indiranagar (1.2 km)', distance: '1.2 km', type: 'ev' },
      { title: 'Nearest Petrol Pump', name: 'Indian Oil Koramangala (1.5 km)', distance: '1.5 km', type: 'petrol' },
      { title: 'Nearest Hospital', name: 'Manipal Hospital HAL (2.1 km)', distance: '2.1 km', type: 'hospital' },
    ];
    await QuickInfo.insertMany(realQuick);

    res.json({
      success: true,
      message: 'Bengaluru facilities and traffic records loaded. ML forecasts remain unavailable until historical training data is collected.',
      facilityCount: realFacilities.length,
    });
  } catch (error) {
    console.error('Error seeding data:', error);
    res.status(500).json({ error: error.message });
  }
});

// CLEAR ALL DATA (Returns all to 0 strictly)
router.post('/clear', async (req, res) => {
  try {
    await Promise.all([
      Facility.deleteMany({}),
      TrafficRecord.deleteMany({}),
      MLInsight.deleteMany({}),
      MLTrainingSample.deleteMany({}),
      QuickInfo.deleteMany({}),
    ]);
    res.json({
      success: true,
      message: 'All collections emptied. All counts and metrics now strictly 0 in MongoDB.',
    });
  } catch (error) {
    console.error('Error clearing data:', error);
    res.status(500).json({ error: error.message });
  }
});

// EV ANALYTICS & INSIGHTS (From ev_cha.xlsx dataset)
router.get('/ev/analytics', async (req, res) => {
  try {
    const evStations = await Facility.find({ type: 'ev' });
    const count = evStations.length;

    if (count === 0) {
      return res.json({
        total: 0,
        message: 'No EV stations in database. Run ingestion or seed to load ev_cha.xlsx data.',
      });
    }

    const operators = {};
    const areas = {};
    const zones = {
      'South-East (HSR / BTM / Electronic City)': 0,
      'North-East (Whitefield / Mahadevapura)': 0,
      'North-West (Peenya / Yelahanka / Mathikere)': 0,
      'South-West (Bannerghatta / Jayanagar)': 0,
      'Central Bengaluru': 0,
    };

    evStations.forEach((s) => {
      const op = s.details?.operator || 'Public Network';
      operators[op] = (operators[op] || 0) + 1;

      const area = s.area || 'Other';
      areas[area] = (areas[area] || 0) + 1;

      const dLat = s.lat - 12.9716;
      const dLng = s.lng - 77.5946;
      if (Math.abs(dLat) < 0.02 && Math.abs(dLng) < 0.02) zones['Central Bengaluru']++;
      else if (dLat >= 0 && dLng > 0) zones['North-East (Whitefield / Mahadevapura)']++;
      else if (dLat < 0 && dLng > 0) zones['South-East (HSR / BTM / Electronic City)']++;
      else if (dLat >= 0 && dLng <= 0) zones['North-West (Peenya / Yelahanka / Mathikere)']++;
      else zones['South-West (Bannerghatta / Jayanagar)']++;
    });

    res.json({
      total: count,
      topOperators: operators,
      zoneDistribution: zones,
      topAreas: Object.entries(areas)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([name, count]) => ({ name, count })),
      highDemandCorridor: 'South-East Corridor (HSR, BTM, Electronic City)',
      datasetSource: 'ev_cha.xlsx (Learned & Cleaned)',
    });
  } catch (error) {
    console.error('Error in /ev/analytics:', error);
    res.status(500).json({ error: error.message });
  }
});

// ADVANCED DSA: Optimal EV Station Finder (2D KD-Tree + MCDA Scoring)
const { findBestEVStationsBackend } = require('../algorithms/evSearchAlgorithms');

router.get('/ev/best-station', async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat) || 12.9716; // default Bengaluru center
    const lng = parseFloat(req.query.lng) || 77.5946;
    const mode = req.query.mode || 'balanced';
    const limit = parseInt(req.query.limit, 10) || 5;

    const evStations = await Facility.find({ type: 'ev' });
    if (evStations.length === 0) {
      return res.status(404).json({ error: 'No EV stations found in database' });
    }

    const result = findBestEVStationsBackend(evStations, lat, lng, mode, limit);
    res.json(result);
  } catch (error) {
    console.error('Error in /ev/best-station:', error);
    res.status(500).json({ error: error.message });
  }
});

// USER PROFILE API (MERN Profile Management)
router.get('/profile', async (req, res) => {
  try {
    let profile = await UserProfile.findOne();
    if (!profile) {
      profile = new UserProfile();
      await profile.save();
    }
    res.json(profile);
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/profile', async (req, res) => {
  try {
    let profile = await UserProfile.findOne();
    if (!profile) {
      profile = new UserProfile(req.body);
    } else {
      Object.assign(profile, req.body);
      profile.updatedAt = new Date();
    }
    await profile.save();
    res.json({ success: true, profile });
  } catch (error) {
    console.error('Error saving profile:', error);
    res.status(500).json({ error: error.message });
  }
});

// SEARCH HISTORY API (MERN Persistent Search History)
router.get('/search-history', async (req, res) => {
  try {
    const isConnected = mongoose.connection.readyState === 1;
    if (!isConnected) {
      return res.json({ count: 0, data: [] });
    }
    const items = await SearchHistory.find().sort({ createdAt: -1 }).limit(100);
    res.json({ count: items.length, data: items });
  } catch (error) {
    console.error('Error fetching search history:', error);
    res.status(500).json({ error: error.message, data: [] });
  }
});

router.post('/search-history', async (req, res) => {
  try {
    const query = String(req.body?.query || '').trim();
    if (!query) {
      return res.status(400).json({ error: 'Search query is required' });
    }
    const category = ['ev', 'petrol', 'dsa', 'route', 'general'].includes(req.body?.category)
      ? req.body.category
      : 'general';
    const resultName = String(req.body?.resultName || '').trim();

    // Prevent duplicate consecutive entries for the exact same query within 10 seconds
    const latest = await SearchHistory.findOne().sort({ createdAt: -1 });
    if (
      latest &&
      latest.query.toLowerCase() === query.toLowerCase() &&
      latest.category === category &&
      latest.resultName === resultName &&
      Date.now() - new Date(latest.createdAt).getTime() < 10000
    ) {
      return res.json({ success: true, deduplicated: true, entry: latest });
    }

    const entry = new SearchHistory({
      query,
      category,
      resultName,
      resultArea: String(req.body?.resultArea || '').trim(),
      distanceKm: typeof req.body?.distanceKm === 'number' ? req.body.distanceKm : null,
      lat: typeof req.body?.lat === 'number' ? req.body.lat : null,
      lng: typeof req.body?.lng === 'number' ? req.body.lng : null,
      meta: req.body?.meta || {},
    });
    await entry.save();
    res.status(201).json({ success: true, entry });
  } catch (error) {
    console.error('Error saving search history:', error);
    res.status(500).json({ error: error.message });
  }
});

router.delete('/search-history/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid search history id' });
    }
    await SearchHistory.findByIdAndDelete(id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting search history entry:', error);
    res.status(500).json({ error: error.message });
  }
});

router.delete('/search-history', async (req, res) => {
  try {
    await SearchHistory.deleteMany({});
    res.json({ success: true });
  } catch (error) {
    console.error('Error clearing search history:', error);
    res.status(500).json({ error: error.message });
  }
});

// FEEDBACK API (MERN About & Support Feedback)
router.get('/feedback', async (req, res) => {
  try {
    const isConnected = mongoose.connection.readyState === 1;
    if (!isConnected) {
      return res.json({ count: 0, data: [] });
    }
    const items = await Feedback.find().sort({ createdAt: -1 }).limit(50);
    res.json({ count: items.length, data: items });
  } catch (error) {
    console.error('Error fetching feedback:', error);
    res.status(500).json({ error: error.message, data: [] });
  }
});

router.post('/feedback', async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const message = String(req.body?.message || '').trim();
    if (!name || !message) {
      return res.status(400).json({ error: 'Name and feedback message are required.' });
    }
    const rating = Math.min(5, Math.max(1, Number(req.body?.rating) || 5));
    const category = ['General Feedback', 'Feature Request', 'Station Correction', 'Bug Report'].includes(req.body?.category)
      ? req.body.category
      : 'General Feedback';

    const entry = new Feedback({
      name,
      contact: String(req.body?.contact || '').trim(),
      category,
      rating,
      message,
    });
    await entry.save();
    res.status(201).json({ success: true, entry });
  } catch (error) {
    console.error('Error saving feedback:', error);
    res.status(500).json({ error: error.message });
  }
});

router.delete('/feedback/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid feedback id' });
    }
    await Feedback.findByIdAndDelete(id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting feedback:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
