import React, { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import StatCards from './components/StatCards';
import BengaluruMap from './components/BengaluruMap';
import QuickInfoCard from './components/QuickInfoCard';
import NammaMetroCard from './components/NammaMetroCard';
import BengaluruPlacesGrid from './components/BengaluruPlacesGrid';
import DataControlModal from './components/DataControlModal';
import AddLocationModal from './components/AddLocationModal';
import EVStationsView from './components/EVStationsView';
import PetrolStationsView from './components/PetrolStationsView';
import ProfileView from './components/ProfileView';
import SearchHistoryView from './components/SearchHistoryView';
import AboutView from './components/AboutView';
import IntroOverlay, { INTRO_SESSION_KEY } from './components/IntroOverlay';
import evStationsInitial from './data/ev_stations.json';
import petrolStationsInitial from './data/petrol_stations.json';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showIntro, setShowIntro] = useState(() => {
    try {
      return sessionStorage.getItem(INTRO_SESSION_KEY) !== 'true';
    } catch {
      return true;
    }
  });

  // Preloaded authentic 66 EV stations and 30 Petrol Pumps from KML
  const initialEvCount = Array.isArray(evStationsInitial) ? evStationsInitial.length : 66;
  const initialPetrolCount = Array.isArray(petrolStationsInitial) ? petrolStationsInitial.length : 30;
  const initialAllFacilities = [...(evStationsInitial || []), ...(petrolStationsInitial || [])];

  // Backend state initialized with authentic counts
  const [stats, setStats] = useState({
    evStations: initialEvCount,
    petrolPumps: initialPetrolCount,
    trafficStatus: 'Moderate',
    trafficAvgSpeed: 24,
    hospitals: 0,
    greenSpaces: 0,
    totalFacilities: initialEvCount + initialPetrolCount,
    isZeroState: false,
  });

  const [facilities, setFacilities] = useState(initialAllFacilities);
  const evFacilities = useMemo(
    () => facilities.filter((facility) => facility.type === 'ev'),
    [facilities]
  );
  const petrolFacilities = useMemo(
    () => facilities.filter((facility) => facility.type === 'petrol'),
    [facilities]
  );
  const [dashboardFocusedStation, setDashboardFocusedStation] = useState(null);
  const [dashboardMapCategory, setDashboardMapCategory] = useState('all');

  const [quickItems, setQuickItems] = useState([
    { title: 'Nearest EV Station', name: 'BESCOM Indiranagar (1.1 km)', distance: '1.1 km', type: 'ev' },
    { title: 'Nearest Tech Hub EV', name: 'Volltic EGL Business Park (1.8 km)', distance: '1.8 km', type: 'ev' },
    { title: 'Nearest Petrol Pump', name: 'Indian Oil Koramangala (1.5 km)', distance: '1.5 km', type: 'petrol' },
  ]);

  const [dbStatus, setDbStatus] = useState('Connected');

  // Live GPS User Location State
  const [userLocation, setUserLocation] = useState({
    lat: 12.9716,
    lng: 77.5946,
    name: 'Bengaluru Central (Vidhana Soudha)',
    isGPS: false,
    accuracy: null,
  });
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState(null);
  const initialLocationRequestStarted = useRef(false);
  const gpsRequestInFlight = useRef(false);
  const gpsRequestAttempted = useRef(false);

  // Admin User Profile State (Synchronized with MongoDB)
  const [profile, setProfile] = useState({
    name: 'Darshan R',
    role: 'Senior Smart City Operations Director',
    designation: 'Bengaluru BBMP Admin',
    department: 'BBMP & BESCOM Smart Mobility Command',
    badgeId: 'KA-BBMP-2026-EV09',
    email: 'admin.smartcity@bbmp.gov.in',
    phone: '+91 98450 12345',
    officeLocation: 'BBMP Head Office, Corporation Circle, Nrupathunga Rd, Bengaluru',
    homeLocality: 'Indiranagar, Bengaluru',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
    evVehicle: {
      model: 'Tata Nexon EV Max',
      battery: '40.5 kWh (Lithium-ion)',
      port: 'CCS2 Fast DC & Type 2 AC',
      favoriteStation: 'BESCOM Indiranagar Hub',
    },
    algorithmPreferences: {
      defaultAlgo: '2D Spatial KD-Tree',
      defaultMode: 'Balanced Best',
      defaultMap: 'Google Maps Roadmap',
    },
  });

  // Trigger GPS Geolocation
  const handleGetCurrentLocation = useCallback(() => {
    if (gpsRequestInFlight.current) return;
    if (!navigator.geolocation) {
      setGpsError('Location access is not supported by this browser.');
      return;
    }
    gpsRequestInFlight.current = true;
    setGpsLoading(true);
    setGpsError(null);
    const maximumAge = gpsRequestAttempted.current ? 0 : 15000;
    gpsRequestAttempted.current = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const accuracy = Math.round(pos.coords.accuracy);
        setUserLocation({
          lat,
          lng,
          name: 'My Current Location (GPS)',
          isGPS: true,
          accuracy,
        });
        if (accuracy > 1000) {
          const accuracyDescription = accuracy >= 10000
            ? `${(accuracy / 1000).toFixed(1)} km`
            : `${accuracy} m`;
          setGpsError(
            `Your browser returned an approximate location (±${accuracyDescription}). ` +
            'Turn on precise device location and retry for accurate nearby results.'
          );
        }
        gpsRequestInFlight.current = false;
        setGpsLoading(false);
      },
      (err) => {
        gpsRequestInFlight.current = false;
        setGpsLoading(false);
        const messages = {
          1: 'Location permission is blocked. Allow location access in your browser and retry.',
          2: 'Your device could not determine a location. Turn on device location services and retry.',
          3: 'Location check timed out. Retry with device location services enabled.',
        };
        setGpsError(messages[err.code] || 'Location could not be determined. Check device location settings and retry.');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge }
    );
  }, []);

  useEffect(() => {
    if (showIntro || initialLocationRequestStarted.current) return;
    initialLocationRequestStarted.current = true;
    handleGetCurrentLocation();
  }, [showIntro, handleGetCurrentLocation]);

  // Modals
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Search History State (MongoDB + localStorage fallback)
  const [searchHistory, setSearchHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('bengaluru_smart_search_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Fetch all live data from Express backend & MongoDB
  const fetchDashboardData = async () => {
    try {
      // 1. Health & DB status
      const healthRes = await fetch('/api/health');
      if (healthRes.ok) {
        const health = await healthRes.json();
        setDbStatus(health.database || 'Connected');
      }

      // 2. Facilities
      const facRes = await fetch('/api/facilities');
      if (facRes.ok) {
        const facData = await facRes.json();
        if (facData.data && facData.data.length > 0) {
          setFacilities(facData.data);
        }
      }

      // 3. Stats
      const statsRes = await fetch('/api/stats');
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        if (statsData.evStations > 0 || statsData.totalFacilities > 0) {
          setStats(statsData);
        }
      }

      // 4. Quick info
      const quickRes = await fetch('/api/quick-info');
      if (quickRes.ok) {
        const quickData = await quickRes.json();
        if (quickData.data && quickData.data.length > 0) {
          setQuickItems(quickData.data);
        }
      }

      // 5. User Profile from MongoDB
      const profileRes = await fetch('/api/profile');
      if (profileRes.ok) {
        const profileData = await profileRes.json();
        if (profileData && profileData.name) {
          setProfile(profileData);
        }
      }

      // 6. Search History from MongoDB
      const historyRes = await fetch('/api/search-history');
      if (historyRes.ok) {
        const historyData = await historyRes.json();
        if (Array.isArray(historyData.data)) {
          setSearchHistory(historyData.data);
          try {
            localStorage.setItem('bengaluru_smart_search_history', JSON.stringify(historyData.data));
          } catch {
            // Ignore storage quota errors
          }
        }
      }
    } catch (error) {
      console.warn('Backend connecting or in local mode:', error);
      setDbStatus('Local Standalone');
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Handlers for seed and clear
  const handleSeedData = async () => {
    const res = await fetch('/api/seed', { method: 'POST' });
    if (!res.ok) throw new Error('Seed request failed');
    await fetchDashboardData();
  };

  const handleClearData = async () => {
    const res = await fetch('/api/clear', { method: 'POST' });
    if (!res.ok) throw new Error('Clear request failed');
    await fetchDashboardData();
  };

  const handleAddFacility = async (newFacility) => {
    const res = await fetch('/api/facilities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newFacility),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to save facility');
    }
    await fetchDashboardData();
  };

  const handleSaveProfile = async (updatedProfile) => {
    const res = await fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedProfile),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to update profile');
    }
    const result = await res.json();
    if (result.profile) {
      setProfile(result.profile);
    } else {
      setProfile(updatedProfile);
    }
  };

  const handleSelectStationOnMap = (stn) => {
    if (stn?.type === 'ev') {
      setDashboardFocusedStation(stn);
      setActiveTab('dashboard');
    }
  };

  const logSearchHistory = useCallback(async (entry) => {
    const query = String(entry?.query || '').trim();
    if (!query) return;

    const fallbackItem = {
      _id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      query,
      category: entry.category || 'general',
      resultName: entry.resultName || '',
      resultArea: entry.resultArea || '',
      distanceKm: typeof entry.distanceKm === 'number' ? entry.distanceKm : null,
      lat: typeof entry.lat === 'number' ? entry.lat : null,
      lng: typeof entry.lng === 'number' ? entry.lng : null,
      meta: entry.meta || {},
      createdAt: new Date().toISOString(),
    };

    setSearchHistory((prev) => {
      const latest = prev[0];
      if (
        latest &&
        latest.query.toLowerCase() === query.toLowerCase() &&
        latest.category === fallbackItem.category &&
        latest.resultName === fallbackItem.resultName &&
        Date.now() - new Date(latest.createdAt).getTime() < 8000
      ) {
        return prev;
      }
      const next = [fallbackItem, ...prev].slice(0, 100);
      try {
        localStorage.setItem('bengaluru_smart_search_history', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });

    try {
      const res = await fetch('/api/search-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.entry && !data.deduplicated) {
          setSearchHistory((prev) => {
            const next = [data.entry, ...prev.filter((item) => item._id !== fallbackItem._id && item._id !== data.entry._id)].slice(0, 100);
            try {
              localStorage.setItem('bengaluru_smart_search_history', JSON.stringify(next));
            } catch {
              // Ignore
            }
            return next;
          });
        }
      }
    } catch {
      // Offline / local fallback already stored
    }
  }, []);

  const handleDeleteHistoryItem = async (item) => {
    setSearchHistory((prev) => {
      const next = prev.filter((x) => x._id !== item._id);
      try {
        localStorage.setItem('bengaluru_smart_search_history', JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });

    if (item?._id && !String(item._id).startsWith('local-')) {
      try {
        await fetch(`/api/search-history/${item._id}`, { method: 'DELETE' });
      } catch {
        // Ignore
      }
    }
  };

  const handleClearSearchHistory = async () => {
    setSearchHistory([]);
    try {
      localStorage.removeItem('bengaluru_smart_search_history');
      await fetch('/api/search-history', { method: 'DELETE' });
    } catch {
      // Ignore
    }
  };

  const handleReplayHistoryItem = (item) => {
    if (item.category === 'petrol') {
      setActiveTab('petrol');
    } else if (item.category === 'ev' || item.category === 'dsa') {
      setActiveTab('ev');
    } else if (item.category === 'route' && item.lat && item.lng) {
      const matchingEv = evFacilities.find((f) => f.name === item.resultName);
      if (matchingEv) {
        setDashboardFocusedStation(matchingEv);
        setActiveTab('dashboard');
      } else {
        setActiveTab(item.meta?.stationType === 'petrol' ? 'petrol' : 'ev');
      }
    } else {
      setActiveTab('dashboard');
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0c0f17] text-gray-100 font-sans selection:bg-amber-500 selection:text-black">
      <IntroOverlay
        isVisible={showIntro}
        onComplete={() => setShowIntro(false)}
      />

      {/* Left Navigation Sidebar */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        searchHistoryCount={searchHistory.length}
      />

      {/* Main Dashboard Workspace */}
      <main className="flex-1 flex flex-col h-full overflow-y-auto bg-gradient-to-b from-[#0b0d13] via-[#0e121a] to-[#0a0c12]">
        <div className="max-w-[1600px] w-full mx-auto p-4 md:p-6 space-y-4">
          {/* Top Hero Banner with Vidhana Soudha illumination & Kannada Typography */}
          <Header 
            dbStatus={dbStatus} 
            onOpenDataModal={() => setIsDataModalOpen(true)} 
            userLocation={userLocation}
            facilities={facilities}
            onGetCurrentLocation={handleGetCurrentLocation}
            gpsLoading={gpsLoading}
            profileData={profile}
            onOpenProfile={() => setActiveTab('profile')}
            onReplayIntro={() => setShowIntro(true)}
          />

          {gpsError && (
            <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
              <span>{gpsError}</span>
              <button
                onClick={handleGetCurrentLocation}
                disabled={gpsLoading}
                className="font-bold text-sky-300 underline cursor-pointer"
              >
                {gpsLoading ? 'Checking…' : 'Try again'}
              </button>
            </div>
          )}

          {/* Quick Notice Bar */}
          <div className="px-4 py-2 rounded-xl bg-black/40 border border-amber-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-gray-400">
              <span className={`w-2.5 h-2.5 rounded-full ${userLocation.isGPS ? 'bg-sky-400 animate-ping' : 'bg-emerald-400 animate-pulse'}`}></span>
              <span className="text-gray-300">
                {activeTab === 'about' ? (
                  <span>
                    ℹ️ <strong className="text-amber-400">About Bengaluru Smart</strong> • Phone Support, Helplines, Help Center, Feedback & Extra Info
                  </span>
                ) : activeTab === 'profile' ? (
                  <span>
                    👤 <strong className="text-amber-400">{profile.name}</strong> • Official Administrator Profile & Commuter Settings ({profile.designation})
                  </span>
                ) : activeTab === 'petrol' ? (
                  <span>
                    ⛽ <strong className="text-red-400">{facilities.filter(f => f.type === 'petrol').length} Petrol Pumps</strong> loaded from KML • Divided across Indian Oil, HP, BPCL, Shell, Jio-bp & Nayara
                  </span>
                ) : userLocation.isGPS ? (
                  userLocation.accuracy > 1000 ? (
                    <span>
                      📍 Approximate GPS: <strong className="text-sky-300">{userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}</strong> — nearby distances may be inaccurate (±{userLocation.accuracy >= 10000 ? `${(userLocation.accuracy / 1000).toFixed(1)} km` : `${userLocation.accuracy} m`}).
                    </span>
                  ) : (
                    <span>
                      📍 Live GPS Active: <strong className="text-sky-300">{userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}</strong> — Distances calculated from where you are!
                    </span>
                  )
                ) : (
                  <span>
                    Live Grid Active: <strong className="text-amber-400">{facilities.filter(f => f.type === 'ev').length} EV Stations</strong> & <strong className="text-red-400">{facilities.filter(f => f.type === 'petrol').length} Petrol Pumps</strong> loaded • Click <button onClick={handleGetCurrentLocation} disabled={gpsLoading} className="text-sky-400 underline font-bold cursor-pointer disabled:cursor-wait disabled:opacity-70">"📍 Use My Location"</button>!
                  </span>
                )}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {activeTab !== 'dashboard' && (
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 font-semibold border border-white/10 transition text-[11px] cursor-pointer"
                >
                  ← City Dashboard
                </button>
              )}
              {activeTab !== 'ev' && (
                <button
                  onClick={() => setActiveTab('ev')}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30 transition text-[11px] cursor-pointer"
                >
                  ⚡ EV Stations & Best DSA →
                </button>
              )}
              {activeTab !== 'petrol' && (
                <button
                  onClick={() => setActiveTab('petrol')}
                  className="px-2.5 py-1 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-300 font-semibold border border-red-500/40 transition text-[11px] cursor-pointer"
                >
                  ⛽ Petrol Pumps ({facilities.filter(f => f.type === 'petrol').length || 30}) →
                </button>
              )}
              {activeTab !== 'profile' && (
                <button
                  onClick={() => setActiveTab('profile')}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30 transition text-[11px] cursor-pointer"
                >
                  👤 My Profile →
                </button>
              )}
              {activeTab !== 'history' && (
                <button
                  onClick={() => setActiveTab('history')}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-gray-200 font-semibold border border-white/15 transition text-[11px] cursor-pointer"
                >
                  🕒 Search History ({searchHistory.length})
                </button>
              )}
            </div>
          </div>

          {/* CONDITIONALLY RENDER: ABOUT, SEARCH HISTORY, PROFILE, EV STATIONS, PETROL PUMPS, OR OVERALL DASHBOARD */}
          {activeTab === 'about' ? (
            <AboutView
              profile={profile}
              stats={stats}
              dbStatus={dbStatus}
              onBackToDashboard={() => setActiveTab('dashboard')}
            />
          ) : activeTab === 'history' ? (
            <SearchHistoryView
              history={searchHistory}
              onDeleteItem={handleDeleteHistoryItem}
              onClearAll={handleClearSearchHistory}
              onReplaySearch={handleReplayHistoryItem}
              onBackToDashboard={() => setActiveTab('dashboard')}
            />
          ) : activeTab === 'profile' ? (
            <ProfileView 
              profile={profile}
              onSaveProfile={handleSaveProfile}
              onBackToDashboard={() => setActiveTab('dashboard')}
              userLocation={userLocation}
              facilitiesCount={facilities.filter(f => f.type === 'ev').length}
            />
          ) : activeTab === 'ev' ? (
            <EVStationsView 
              facilities={facilities} 
              userLocation={userLocation}
              onGetCurrentLocation={handleGetCurrentLocation}
              gpsLoading={gpsLoading}
              onSelectStationOnMap={handleSelectStationOnMap}
              onLogSearch={logSearchHistory}
            />
          ) : activeTab === 'petrol' ? (
            <PetrolStationsView 
              facilities={facilities} 
              userLocation={userLocation}
              onGetCurrentLocation={handleGetCurrentLocation}
              gpsLoading={gpsLoading}
              onLogSearch={logSearchHistory}
            />
          ) : (
            <>
              {/* Metric Stat Cards Row */}
              <StatCards 
                stats={stats} 
                onSelectType={(type) => {
                  if (type === 'ev') {
                    setActiveTab('ev');
                  } else if (type === 'petrol') {
                    setActiveTab('petrol');
                  }
                }} 
              />

              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div>
                    <h2 className="text-sm font-bold text-white">Bengaluru City Grid Map (EV & Petrol)</h2>
                    <p className="text-[11px] text-gray-400">
                      Filter {evFacilities.length} EV Stations & {petrolFacilities.length} Petrol Pumps by distance (1 km, 2 km, 5 km, 10 km) or station type.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab(dashboardMapCategory === 'petrol' ? 'petrol' : 'ev')}
                    className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition cursor-pointer"
                  >
                    View all stations & details →
                  </button>
                </div>
                <div className="grid grid-cols-1 xl:grid-cols-[minmax(230px,0.72fr)_minmax(0,2fr)] gap-4 items-start">
                  <div className="xl:sticky xl:top-4 self-start">
                    <NammaMetroCard />
                  </div>

                  <div className="xl:sticky xl:top-4 self-start">
                    <BengaluruMap
                      facilities={facilities}
                      activeCategory={dashboardMapCategory}
                      onCategoryChange={setDashboardMapCategory}
                      userLocation={userLocation}
                      onGetCurrentLocation={handleGetCurrentLocation}
                      gpsLoading={gpsLoading}
                      focusedFacility={dashboardFocusedStation}
                      isCompact={true}
                      showRadiusFilter={true}
                      onLogSearch={logSearchHistory}
                    />
                  </div>
                </div>
              </section>

              <BengaluruPlacesGrid />
            </>
          )}
        </div>
      </main>

      {/* Modals */}
      <DataControlModal
        isOpen={isDataModalOpen}
        onClose={() => setIsDataModalOpen(false)}
        stats={stats}
        dbStatus={dbStatus}
        onSeedData={handleSeedData}
        onClearData={handleClearData}
        onRefresh={fetchDashboardData}
        onOpenAddModal={() => setIsAddModalOpen(true)}
      />

      <AddLocationModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddFacility={handleAddFacility}
      />
    </div>
  );
}
