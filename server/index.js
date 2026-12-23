require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// API Routes
app.use('/api', apiRoutes);

// Serve built React client assets
const clientDist = path.join(__dirname, '../client/dist');
app.use(express.static(clientDist));

// Catch-all route to serve React index.html for client-side routing
app.use((req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Bengaluru Smart Server running on http://localhost:${PORT}`);
  console.log(`📡 Connected to MongoDB at ${process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bengaluru_smart'}`);
});
