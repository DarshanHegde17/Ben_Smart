import React, { useState, useMemo } from 'react';
import { 
  Zap, 
  MapPin, 
  Navigation, 
  Cpu, 
  Sparkles, 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  Compass, 
  Star, 
  ArrowRight,
  ExternalLink,
  Sliders
} from 'lucide-react';
import { findBestEVStations } from '../algorithms/evSearchAlgorithms';
import GoogleRouteModal from './GoogleRouteModal';
import BengaluruMap from './BengaluruMap';

export default function EVStationsView({ 
  facilities, 
  userLocation,
  onGetCurrentLocation,
  gpsLoading,
  onSelectStationOnMap,
  onLogSearch
}) {
  const [selectedRouteStation, setSelectedRouteStation] = useState(null);
  const [isRouteModalOpen, setIsRouteModalOpen] = useState(false);
  const [focusedStation, setFocusedStation] = useState(null);

  // Preset User Locations in Bengaluru
  const BENGALURU_PRESETS = [
    { name: 'Koramangala (5th Block)', lat: 12.9352, lng: 77.6245 },
    { name: 'Indiranagar (100ft Rd)', lat: 12.9784, lng: 77.6408 },
    { name: 'Whitefield (GR Tech Park)', lat: 12.9845, lng: 77.7432 },
    { name: 'Electronic City (Phase 1)', lat: 12.8519, lng: 77.6666 },
    { name: 'MG Road / CBD', lat: 12.9756, lng: 77.6066 },
    { name: 'Hebbal Flyover', lat: 13.0358, lng: 77.5970 },
    { name: 'Peenya Industrial Area', lat: 13.0285, lng: 77.5195 },
    { name: 'Jayanagar (4th Block)', lat: 12.9298, lng: 77.5828 },
  ];

  const initialPreset = userLocation?.isGPS 
    ? { name: 'My Current Location (GPS)', lat: userLocation.lat, lng: userLocation.lng }
    : BENGALURU_PRESETS[0];

  const [selectedPreset, setSelectedPreset] = useState(initialPreset);
  const [customLat, setCustomLat] = useState(userLocation?.lat || BENGALURU_PRESETS[0].lat);
  const [customLng, setCustomLng] = useState(userLocation?.lng || BENGALURU_PRESETS[0].lng);
  const [optMode, setOptMode] = useState('balanced'); // 'balanced', 'fastest', 'nearest', 'rated'
  const [searchQuery, setSearchQuery] = useState('');
  const [operatorFilter, setOperatorFilter] = useState('ALL');

  // Sync if live GPS changes
  React.useEffect(() => {
    if (userLocation?.isGPS) {
      setSelectedPreset({ name: 'My Current Location (GPS)', lat: userLocation.lat, lng: userLocation.lng });
      setCustomLat(userLocation.lat);
      setCustomLng(userLocation.lng);
    }
  }, [userLocation]);

  // Filter EV stations from facilities prop
  const evList = useMemo(() => {
    return (facilities || []).filter((f) => f.type === 'ev');
  }, [facilities]);

  // Execute Advanced DSA Algorithm (KD-Tree + MCDA Multi-Objective Optimization)
  const { bestStations, telemetry } = useMemo(() => {
    return findBestEVStations(evList, customLat, customLng, optMode, 5);
  }, [evList, customLat, customLng, optMode]);

  // Directory filter
  const filteredDirectory = useMemo(() => {
    return evList.filter((stn) => {
      const matchQuery =
        (stn.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (stn.area || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (stn.address || '').toLowerCase().includes(searchQuery.toLowerCase());

      const op = (stn.details?.operator || '').toUpperCase();
      const matchOp =
        operatorFilter === 'ALL' ||
        (operatorFilter === 'BESCOM' && op.includes('BESCOM')) ||
        (operatorFilter === 'VOLLTIC' && op.includes('VOLLTIC')) ||
        (operatorFilter === 'TATA' && (op.includes('TATA') || op.includes('KEY MOTORS')));

      return matchQuery && matchOp;
    });
  }, [evList, searchQuery, operatorFilter]);

  const championStation = bestStations[0] || null;

  const handlePresetChange = (preset) => {
    setSelectedPreset(preset);
    setCustomLat(preset.lat);
    setCustomLng(preset.lng);
    const ranked = findBestEVStations(evList, preset.lat, preset.lng, optMode, 1);
    const top = ranked.bestStations?.[0];
    onLogSearch?.({
      query: `Best EV DSA near ${preset.name}`,
      category: 'dsa',
      resultName: top?.name || 'Optimal EV Station Search',
      resultArea: top?.area || preset.name,
      distanceKm: top?.distanceKm ?? null,
      lat: preset.lat,
      lng: preset.lng,
      meta: { optMode },
    });
  };

  // Debounced logging when typing in EV search box
  React.useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) return undefined;
    const timer = setTimeout(() => {
      onLogSearch?.({
        query: q,
        category: 'ev',
        resultName: `${filteredDirectory.length} EV station(s) matched`,
        resultArea: operatorFilter === 'ALL' ? 'All Operators' : operatorFilter,
        meta: { operatorFilter, matchCount: filteredDirectory.length },
      });
    }, 850);
    return () => clearTimeout(timer);
  }, [searchQuery, operatorFilter, filteredDirectory.length, onLogSearch]);

  const handleUseGPS = () => {
    onGetCurrentLocation?.();
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* View Header with Title and Badges */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-2xl bg-[#111522]/90 border border-amber-500/20 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500/20 to-red-600/20 border border-amber-500/30 text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.25)]">
            <Zap className="w-6 h-6 text-amber-400 fill-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl md:text-2xl font-extrabold text-white tracking-wide font-serif">
                Bengaluru EV Charging Grid
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                {evList.length} Verified Stations
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              Powered by <strong className="text-amber-400 font-mono">2D Spatial KD-Tree</strong> & Multi-Criteria Decision Optimization
            </p>
          </div>
        </div>

        {/* Telemetry pill */}
        {telemetry && (
          <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-black/60 border border-white/10 text-xs">
            <div className="flex items-center gap-1.5 text-emerald-400 font-mono font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>DSA Query: {telemetry.searchLatencyMs} ms</span>
            </div>
            <span className="text-gray-500">|</span>
            <div className="text-gray-300">
              Pruned: <strong className="text-amber-300 font-mono">{telemetry.nodesPruned} nodes</strong>
            </div>
          </div>
        )}
      </div>

      {/* Advanced DSA Search Control Panel */}
      <div className="glass-panel rounded-2xl p-5 border border-white/[0.08] bg-[#0f131c]/95 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-white tracking-wide uppercase">
              Optimal Station Finder (Advanced DSA Engine)
            </h3>
          </div>
          <button
            onClick={handleUseGPS}
            disabled={gpsLoading}
            className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold transition cursor-pointer disabled:cursor-wait disabled:opacity-60"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{gpsLoading ? 'Locating…' : 'Use My Live GPS'}</span>
          </button>
        </div>

        {/* Locality Selector & Mode Tabs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* User Starting Point Selection */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-red-400" />
              <span>Your Current Location in Bengaluru:</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {BENGALURU_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => handlePresetChange(preset)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                    selectedPreset.name === preset.name
                      ? 'bg-gradient-to-r from-red-600 to-amber-600 text-white font-bold shadow-md border border-amber-400/40'
                      : 'bg-black/50 text-gray-400 hover:text-white border border-white/5 hover:border-white/10'
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          {/* DSA Optimization Heuristic Mode */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-amber-400" />
              <span>Optimization Priority (DSA Objective Function):</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {[
                { id: 'balanced', label: '⚖️ Balanced Best', desc: 'Distance + Speed + Rating' },
                { id: 'fastest', label: '⚡ Fastest Charging', desc: 'Prioritizes 50kW+ DC' },
                { id: 'nearest', label: '📍 Nearest Distance', desc: 'O(log N) Spatial Min' },
                { id: 'rated', label: '⭐ Top Rated', desc: 'Highest Reliability' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => setOptMode(mode.id)}
                  className={`p-2 rounded-xl text-left transition cursor-pointer border ${
                    optMode === mode.id
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                      : 'bg-black/40 border-white/5 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  <span className="text-xs font-bold block">{mode.label}</span>
                  <span className="text-[10px] text-gray-500 block truncate">{mode.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* #1 BEST STATION CHAMPION CARD */}
      {championStation ? (
        <div className="relative rounded-2xl overflow-hidden p-6 border-2 border-amber-500/50 bg-gradient-to-br from-[#181d2a] via-[#121622] to-[#0c0f17] shadow-[0_8px_32px_rgba(245,158,11,0.2)] group">
          {/* Subtle Ambient Glow */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-gradient-to-r from-red-600 to-amber-600 text-white shadow-[0_0_12px_rgba(220,38,38,0.5)] flex items-center gap-1.5 uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                  <span>#1 Optimal EV Charging Station</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-950/70 text-emerald-300 border border-emerald-500/30">
                  Calculated Score: {championStation.compositeScore} / 100
                </span>
                <span className="text-xs text-amber-400 font-semibold">
                  ★ {championStation.rating} User Rating
                </span>
              </div>

              <h3 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                {championStation.name}
              </h3>

              <p className="text-xs md:text-sm text-gray-300 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-red-500 shrink-0" />
                <span>{championStation.address || championStation.area}</span>
              </p>

              {/* Specs Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs">
                <div className="p-2.5 rounded-xl bg-black/50 border border-white/5">
                  <span className="text-[10px] text-gray-500 block uppercase font-bold">Network Operator</span>
                  <span className="font-bold text-amber-400">{championStation.details?.operator || 'Public Grid'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-black/50 border border-white/5">
                  <span className="text-[10px] text-gray-500 block uppercase font-bold">Charging Technology</span>
                  <span className="font-bold text-gray-200 truncate block">{championStation.details?.chargerType || 'Fast DC'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-black/50 border border-white/5">
                  <span className="text-[10px] text-gray-500 block uppercase font-bold">Haversine Distance</span>
                  <span className="font-extrabold text-white">{championStation.distanceKm} km</span>
                </div>
                <div className="p-2.5 rounded-xl bg-black/50 border border-white/5">
                  <span className="text-[10px] text-gray-500 block uppercase font-bold">Estimated Travel Time</span>
                  <span className="font-extrabold text-emerald-400">~{championStation.estimatedTravelTimeMins} mins</span>
                </div>
              </div>
            </div>

            {/* Right Action Box */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 lg:min-w-[200px]">
              <button
                onClick={() => {
                  setSelectedRouteStation(championStation);
                  setIsRouteModalOpen(true);
                }}
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-red-600 via-amber-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-extrabold text-xs shadow-[0_0_20px_rgba(245,158,11,0.4)] flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Navigation className="w-4 h-4" />
                <span>Google Map Route ({championStation.distanceKm} km)</span>
              </button>

              {onSelectStationOnMap && (
                <button
                  onClick={() => onSelectStationOnMap(championStation)}
                  className="px-4 py-2.5 rounded-xl bg-black/60 hover:bg-black/90 border border-amber-500/30 text-amber-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Highlight on City Map</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* TOP 5 RANKED ALTERNATIVES */}
      {bestStations.length > 1 && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
            <span>Next Best Candidates Ranked by Algorithm:</span>
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {bestStations.slice(1, 5).map((stn, idx) => (
              <div
                key={stn.name + idx}
                className="glass-panel rounded-xl p-3.5 border border-white/[0.06] bg-[#10141d]/90 hover:border-amber-500/40 transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/30">
                      Rank #{idx + 2} • Score {stn.compositeScore}/100
                    </span>
                    <span className="text-xs font-bold text-white">{stn.distanceKm} km</span>
                  </div>
                  <h5 className="text-sm font-bold text-white truncate">{stn.name}</h5>
                  <p className="text-[11px] text-gray-400 truncate">{stn.address || stn.area}</p>
                  <p className="text-[10px] text-amber-300/80 font-medium mt-1">
                    ⚡ {stn.details?.operator} • {stn.details?.chargerType || 'Fast DC'}
                  </p>
                </div>

                <div className="pt-3 flex items-center justify-between border-t border-white/5 mt-2">
                  <span className="text-[10px] text-gray-400">~{stn.estimatedTravelTimeMins} mins</span>
                  <button
                    onClick={() => {
                      setSelectedRouteStation(stn);
                      setIsRouteModalOpen(true);
                    }}
                    className="text-xs text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>Route & KM</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-4 items-start">
        <div className="lg:sticky lg:top-4 self-start">
          <BengaluruMap
            facilities={evList}
            activeCategory="ev"
            userLocation={userLocation}
            onGetCurrentLocation={onGetCurrentLocation}
            gpsLoading={gpsLoading}
            focusedFacility={focusedStation}
            evStationsOnly={true}
          />
        </div>

        <div className="glass-panel rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0d1017]/95 shadow-xl">
          <div className="p-4 border-b border-white/[0.06] space-y-3 bg-[#111520]/80">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-white">All {evList.length} Bengaluru EV Stations</h4>
                <p className="text-[11px] text-gray-400">Showing {filteredDirectory.length} • Select a station to locate it on the map</p>
              </div>
              <span className="shrink-0 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-300 border border-amber-500/30">
                {evList.length} total
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[180px] flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search area or station..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-black/60 border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <select
                value={operatorFilter}
                onChange={(e) => setOperatorFilter(e.target.value)}
                className="bg-[#161a24] border border-white/10 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
              >
                <option value="ALL">All Operators</option>
                <option value="BESCOM">BESCOM</option>
                <option value="VOLLTIC">Volltic</option>
                <option value="TATA">Tata / Key Motors</option>
              </select>
            </div>
          </div>

          <div className="max-h-[490px] overflow-y-auto divide-y divide-white/[0.06]">
            {filteredDirectory.map((stn, idx) => (
              <div key={`${stn.name}-${idx}`} className="p-3 hover:bg-white/[0.03] transition">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h5 className="text-xs font-bold text-white truncate">{stn.name}</h5>
                    <p className="mt-1 text-[11px] text-gray-400 truncate">{stn.area} · {stn.details?.operator || 'Public'}</p>
                    <p className="mt-1 text-[10px] text-gray-500 truncate">{stn.details?.chargerType || 'Charging station'}</p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      onClick={() => {
                        setFocusedStation(stn);
                        onLogSearch?.({
                          query: `Locate EV: ${stn.name}`,
                          category: 'route',
                          resultName: stn.name,
                          resultArea: stn.area || 'Bengaluru',
                          lat: stn.lat,
                          lng: stn.lng,
                          meta: { stationType: 'ev' },
                        });
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1.5 text-[10px] font-bold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                    >
                      <MapPin className="w-3 h-3" />
                      Map
                    </button>
                    <button
                      onClick={() => {
                        setSelectedRouteStation(stn);
                        setIsRouteModalOpen(true);
                        onLogSearch?.({
                          query: `Route to ${stn.name}`,
                          category: 'route',
                          resultName: stn.name,
                          resultArea: stn.area || 'Bengaluru',
                          lat: stn.lat,
                          lng: stn.lng,
                          meta: { stationType: 'ev' },
                        });
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-[10px] font-bold text-gray-300 hover:text-white cursor-pointer"
                    >
                      Route
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {filteredDirectory.length === 0 && (
              <p className="p-6 text-center text-xs text-gray-400">No EV stations match your search.</p>
            )}
          </div>
        </div>
      </div>

      {/* Google Maps Route & Distance Modal */}
      <GoogleRouteModal
        isOpen={isRouteModalOpen}
        onClose={() => setIsRouteModalOpen(false)}
        destination={selectedRouteStation}
        userLocation={{ lat: customLat, lng: customLng, name: selectedPreset.name }}
        onGetCurrentLocation={onGetCurrentLocation}
        gpsLoading={gpsLoading}
      />
    </div>
  );
}
