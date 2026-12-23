const mongoose = require('mongoose');
const Facility = require('../models/Facility');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bengaluru_smart', {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`✅ MongoDB Connected successfully: ${conn.connection.host}/${conn.connection.name}`);

    try {
      const migration = await Facility.updateMany(
        {
          location: { $exists: false },
          lat: { $type: 'number' },
          lng: { $type: 'number' },
        },
        [{
          $set: {
            location: {
              type: 'Point',
              coordinates: ['$lng', '$lat'],
            },
          },
        }],
        { updatePipeline: true }
      );
      await Facility.createIndexes();
      if (migration.modifiedCount > 0) {
        console.log(`Backfilled geospatial locations for ${migration.modifiedCount} facilities.`);
      }
    } catch (error) {
      console.error(`Facility geospatial setup failed: ${error.message}`);
    }
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    // We do not crash the app so the frontend still reports database status gracefully
  }
};

module.exports = connectDB;
