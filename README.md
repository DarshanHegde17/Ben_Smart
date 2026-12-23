# 🏛️ Bengaluru Smart City Dashboard (MERN Stack)
> **ನಮ್ಮ ಬೆಂಗಳೂರು - Smart Today. Better Tomorrow.**

A full-stack MERN (MongoDB, Express, React, Node.js) application designed with the exact visual identity and theme of the Bengaluru Smart City operations dashboard.


---




## 🎨 Theme & Visual Features
- **Karnataka Heritage Palette**: Rich obsidian dark-glass theme (#0c0e14) accented with Karnataka state pride colors (Karnataka Crimson Red `#DC2626` and Solar Gold `#F59E0B`).
- **Vidhana Soudha Night Panoramic Banner**: High-resolution night illumination photograph of Vidhana Soudha, with Kannada typography: **"ನಮ್ಮ ಬೆಂಗಳೂರು"** and subtitle *"Smart Today. Better Tomorrow."*.
- **Karnataka State Outline**: Dual-color (Yellow & Red) Karnataka flag state map silhouette with "Namma Karnataka" badge.
- **Left Navigation Bar**:
  - Bengaluru Smart golden architectural crest.
  - Subtitle: *ನಮ್ಮ ಬೆಂಗಳೂರು - ನಮ್ಮ ಹೆಮ್ಮೆ* (Our Bengaluru - Our Pride).
  - Navigation links: Dashboard, Nearby Places, EV Stations, Petrol Pumps, Traffic, Public Transport, Hospitals, Parks & Places, ML Insights, About.
  - Bottom: Vidhana Soudha line art illustration with *"Our City, Our Pride. ❤️"*.
- **Interactive Bengaluru Map**:
  - Centered on Bengaluru (`12.9716° N, 77.5946° E`).
  - Dark satellite imagery with illuminated BBMP municipal boundary polygon ring.
  - Interactive custom category pins (EV Charging, Petrol Pumps, Hospitals, Metro, Parks) with detailed popups and Google Maps navigation links.
  - **Google Maps Toggle**: One-click switcher between Dark Satellite View and Google Maps.
  - Dynamic filter pills: **All**, **EV**, **Petrol**, **Hospitals**, **Metro**.
- **Nearby Places Search**:
  - GPS-based search across EV stations, petrol pumps, hospitals, metro stations, and parks.
  - Radius options of 1 km, 5 km, and 10 km, with nearest-five and map-marker views.
  - Haversine distances are available locally; MongoDB uses `$near`, `$geoNear`, and a `2dsphere` index when connected.
  - Google Routes road distance and travel time require a server-side `GOOGLE_MAPS_API_KEY`.
- **Data Transparency & Zero Fake Data Policy**:
  - As requested, no fake numbers are hardcoded.
  - When MongoDB has no records, all counts (EV Stations, Petrol Pumps, Hospitals, Green Spaces) show strictly as **0**.
  - A **Database Control Panel** allows you to:
    1. View real-time MongoDB connection status and counts.
    2. Reset all collections to strictly **0** at any time.
    3. Seed authentic, verified Bengaluru POIs (Bescom EV Chargers in Indiranagar, Indian Oil Koramangala, Manipal Hospital HAL Old Airport Rd, Cubbon Park, Vidhana Soudha Metro, etc.).
    4. Add your own custom Bengaluru facilities directly into MongoDB.
- **Analytics & Cards**:
  - **ML Insights**: KNN-based nearby recommendations, K-Means facility-density clusters, and prediction-model readiness.
  - **Quick Info**: Real nearest facilities with live distances.
  - **Traffic Analysis**: Time-series congestion area chart (6AM to 9PM) with peak traffic tags.
  - **Infrastructure Distribution**: Real-time bar chart comparing facility distribution.
  - **Namma Metro**: Showcase card featuring Bengaluru Metro train.

---

## 🏗️ Tech Stack
- **Database**: MongoDB (Mongoose models: `Facility`, `TrafficRecord`, `MLInsight`, `MLTrainingSample`, `QuickInfo`)
- **Backend**: Node.js & Express.js
- **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons, Leaflet & Recharts
- **Language**: JavaScript (ES6+ / JSX)

---

## 🚀 How to Run

### Prerequisites
- Node.js (v18+ or v24+)
- MongoDB running on `mongodb://127.0.0.1:27017`

### 1. Production Mode (Single Command)
The backend serves both the Express API and the React production build:
```bash
# In project root (d:\Ben_Smart)
npm start
```
Then open: **`http://localhost:5000`** in your browser.

### 2. Development Mode (Hot Reloading)
Open two terminal tabs:

**Terminal 1 (Backend API):**
```bash
cd server
npm run dev
# Starts on http://localhost:5000
```

**Terminal 2 (React Vite Client):**
```bash
cd client
npm run dev
# Starts on http://localhost:3000 (proxies /api to localhost:5000)
```

---



## 📡 REST API Endpoints
| Endpoint | Method | Description |
|---|---|---|
| `/api/health` | GET | Checks MongoDB connection state |
| `/api/stats` | GET | Returns dynamic counts from MongoDB (0 when empty) |
| `/api/facilities` | GET | List facilities (supports `?type=ev`, `?type=petrol`, etc.) |
| `/api/facilities` | POST | Add a new facility to MongoDB |
| `/api/facilities/nearby` | GET | Radius search with `$geoNear` (`lat`, `lng`, `radiusKm`, `category`) |
| `/api/facilities/nearest` | GET | Nearest-place search with `$near` |
| `/api/routes/distance` | POST | Traffic-aware Google Routes distance and duration |
| `/api/ml/readiness` | GET | Counts training samples and reports ML model readiness |
| `/api/ml/training-data` | POST | Collects timestamped traffic, trip-time, or EV-demand observations |
| `/api/traffic` | GET | Hourly traffic congestion records |
| `/api/ml-insights` | GET | Legacy-compatible empty response until real EV-demand history exists |
| `/api/quick-info` | GET | Nearest facility distances |
| `/api/seed` | POST | Loads authentic Bengaluru locations and records |
| `/api/clear` | POST | Empties collections (sets all counts to 0) |

### ML Training Data

The ML page computes KNN recommendations and K-Means facility-density clusters from saved facility locations. These clusters are infrastructure-density proxies, not measured demand. Random Forest, XGBoost, time-series forecasting, and regression remain untrained until real historical observations are collected; existing seed/chart values are not used as training data.

Submit observations to `POST /api/ml/training-data`:

```json
{
  "kind": "traffic",
  "observedAt": "2026-12-23T09:00:00+05:30",
  "area": "Indiranagar",
  "congestionLevel": 72,
  "averageSpeedKph": 18,
  "source": "traffic sensor"
}
```

Supported `kind` values are `traffic` (area or coordinates and congestion level), `travel_time` (distance and observed travel duration), and `ev_demand` (measured demand in kW). Include an ISO `observedAt` timestamp for historical imports. Use `GET /api/ml/readiness` to check sample counts and model status. Samples are stored in MongoDB; they are not automatically collected or used to train models yet.

Set `GOOGLE_MAPS_API_KEY` in the server process environment to enable road-distance and travel-time estimates. Enable the Google Routes API for the key and keep it server-side; do not expose it in the client. If the key is not configured, straight-line Haversine distance and the Google Maps directions link remain available. On server startup, existing facilities are backfilled with GeoJSON points and the `2dsphere` index is created.
