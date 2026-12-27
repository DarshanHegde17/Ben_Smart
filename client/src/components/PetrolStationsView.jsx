import React, { useState, useMemo } from 'react';
import { 
  Fuel, 
  MapPin, 
  Search, 
  ExternalLink,
  Star,
  ArrowUpDown
} from 'lucide-react';
import GoogleRouteModal from './GoogleRouteModal';
import { haversineDistanceKm } from '../algorithms/evSearchAlgorithms';
import BengaluruMap from './BengaluruMap';

const getStationBrand = (station) => station.brand || station.details?.brand || 'Petrol Pump';

export default function PetrolStationsView({ 
  facilities = [], 
  userLocation = { lat: 12.9716, lng: 77.5946, name: 'Bengaluru Center' },
  onGetCurrentLocation,
  gpsLoading,
  onLogSearch,
}) {
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cngOnly, setCngOnly] = useState(false);
  const [sortBy, setSortBy] = useState('distance'); // 'distance', 'rating', 'name'
  const [focusedStation, setFocusedStation] = useState(null);
  const [selectedStationForRoute, setSelectedStationForRoute] = useState(null);
  const [isRouteModalOpen, setIsRouteModalOpen] = useState(false);

  const allPetrolStations = useMemo(() => {
    return facilities.filter((f) => f.type === 'petrol');
  }, [facilities]);
  const petrolStations = useMemo(() => allPetrolStations.slice(0, 100), [allPetrolStations]);

  // Brand Metadata & Colors
  const BRANDS = [
    { id: 'all', label: 'All Brands', color: '#f59e0b', count: petrolStations.length },
    { id: 'Indian Oil', label: 'Indian Oil (IOCL)', color: '#ea580c', count: petrolStations.filter(s => getStationBrand(s) === 'Indian Oil').length },
    { id: 'Hindustan Petroleum (HP)', label: 'HP Petrol', color: '#2563eb', count: petrolStations.filter(s => getStationBrand(s) === 'Hindustan Petroleum (HP)').length },
    { id: 'Bharat Petroleum (BPCL)', label: 'BPCL (Speed)', color: '#eab308', count: petrolStations.filter(s => getStationBrand(s) === 'Bharat Petroleum (BPCL)').length },
    { id: 'Shell', label: 'Shell V-Power', color: '#dc2626', count: petrolStations.filter(s => getStationBrand(s) === 'Shell').length },
    { id: 'Jio-bp', label: 'Jio-bp Mobility', color: '#0284c7', count: petrolStations.filter(s => getStationBrand(s) === 'Jio-bp').length },
    { id: 'Nayara Energy', label: 'Nayara Energy', color: '#0d9488', count: petrolStations.filter(s => getStationBrand(s) === 'Nayara Energy').length },
  ];

  // Filter and compute distances
  const filteredStations = useMemo(() => {
    let result = petrolStations.map((stn) => {
      const distKm = haversineDistanceKm(
        userLocation.lat,
        userLocation.lng,
        stn.lat,
        stn.lng
      );
      const estMins = Math.max(3, Math.round((distKm / 22) * 60));
      return {
        ...stn,
        distanceKm: distKm,
        estimatedTravelTimeMins: estMins,
      };
    });

    if (selectedBrand !== 'all') {
      result = result.filter((s) => getStationBrand(s) === selectedBrand);
    }

    if (cngOnly) {
      result = result.filter((s) => s.hasCNG || s.details?.hasCNG);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((s) => 
        s.name.toLowerCase().includes(q) ||
        (s.address && s.address.toLowerCase().includes(q)) ||
        (s.area && s.area.toLowerCase().includes(q)) ||
        getStationBrand(s).toLowerCase().includes(q)
      );
    }

    if (sortBy === 'distance') {
      result.sort((a, b) => a.distanceKm - b.distanceKm);
    } else if (sortBy === 'rating') {
      result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sortBy === 'name') {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [petrolStations, selectedBrand, cngOnly, searchQuery, sortBy, userLocation]);

  const handleOpenRoute = (stn) => {
    setSelectedStationForRoute(stn);
    setIsRouteModalOpen(true);
    onLogSearch?.({
      query: `Route to ${stn.name}`,
      category: 'route',
      resultName: stn.name,
      resultArea: stn.area || stn.location?.locality || 'Bengaluru',
      distanceKm: stn.distanceKm ?? null,
      lat: stn.lat,
      lng: stn.lng,
      meta: { stationType: 'petrol', brand: getStationBrand(stn) },
    });
  };

  // Debounced logging when typing in Petrol search box
  React.useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) return undefined;
    const timer = setTimeout(() => {
      onLogSearch?.({
        query: q,
        category: 'petrol',
        resultName: `${filteredStations.length} Petrol station(s) matched`,
        resultArea: selectedBrand === 'all' ? 'All Brands' : selectedBrand,
        meta: { brand: selectedBrand, cngOnly, matchCount: filteredStations.length },
      });
    }, 850);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedBrand, cngOnly, filteredStations.length, onLogSearch]);

  return (
    <div className="space-y-5 animate-fade-in pb-10">
      {/* Top Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-red-500/30 bg-gradient-to-r from-[#170e13] via-[#15121c] to-[#0c0f17] p-4 sm:p-5 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-red-600/20 border border-red-500/40 text-red-400">
                <Fuel className="w-6 h-6 text-red-500" />
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-amber-400 to-yellow-200 font-['Noto_Sans_Kannada']">
                ಬೆಂಗಳೂರು ಇಂಧನ ಜಾಲ • Fuel Station Network
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-gray-300 max-w-2xl leading-relaxed">
              Showing <strong className="text-amber-400">{petrolStations.length} of {allPetrolStations.length} Bengaluru petrol stations</strong> with brand, fuel, price, amenity, and location details.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-600/20 text-red-300 border border-red-500/40 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
              <span>Stations shown: {petrolStations.length}</span>
            </span>
            <span className="text-[11px] text-gray-400 font-medium">
              📍 Distances computed from: <strong className="text-sky-300">{userLocation.name || 'Current Position'}</strong>
            </span>
          </div>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-4 items-start">
        <div className="lg:sticky lg:top-4 self-start">
          <BengaluruMap
            facilities={petrolStations}
            activeCategory="petrol"
            userLocation={userLocation}
            onGetCurrentLocation={onGetCurrentLocation}
            gpsLoading={gpsLoading}
            focusedFacility={focusedStation}
            petrolStationsOnly={true}
          />
        </div>

        <section className="glass-panel rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0d1017]/95 shadow-xl">
          <div className="p-4 border-b border-white/[0.06] space-y-3 bg-[#111520]/80">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">All {petrolStations.length} Petrol Stations</h3>
                <p className="text-[11px] text-gray-400">
                  Showing {filteredStations.length} of {petrolStations.length} displayed • {allPetrolStations.length} in dataset
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-red-500/10 px-2.5 py-1 text-xs font-bold text-red-300 border border-red-500/30">
                Petrol only
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-gray-400" />
              <input
                type="text"
                placeholder="Search petrol station or area..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="w-full bg-black/60 border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="max-h-[490px] overflow-y-auto divide-y divide-white/[0.06]">
            {filteredStations.map((station, index) => {
              const brand = getStationBrand(station);
              const brandColor = station.brandColor || station.details?.brandColor || '#ea580c';
              const fuels = station.fuels || station.details?.fuels || [];
              const amenities = station.amenities || station.details?.amenities || [];
              const hasCNG = station.hasCNG || station.details?.hasCNG;

              return (
                <article key={station.osmId || station._id || `${station.name}-${index}`} className="p-3 hover:bg-white/[0.03] transition">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span
                          className="rounded-full border px-2 py-0.5 text-[10px] font-bold"
                          style={{ color: brandColor, borderColor: `${brandColor}66`, backgroundColor: `${brandColor}18` }}
                        >
                          {brand}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300">
                          <Star className="h-3 w-3 fill-amber-300" />
                          {station.rating || 'Not rated'}
                          {station.ratingsCount ? ` (${station.ratingsCount})` : ''}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white">{station.name}</h4>
                      <p className="mt-1 text-[11px] text-gray-400">{station.area || station.location?.locality || 'Bengaluru'}</p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setFocusedStation(station);
                          onLogSearch?.({
                            query: `Locate Petrol: ${station.name}`,
                            category: 'route',
                            resultName: station.name,
                            resultArea: station.area || station.location?.locality || 'Bengaluru',
                            distanceKm: station.distanceKm ?? null,
                            lat: station.lat,
                            lng: station.lng,
                            meta: { stationType: 'petrol', brand },
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1.5 text-[10px] font-bold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                      >
                        <MapPin className="h-3 w-3" />
                        Map
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenRoute(station)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-[10px] font-bold text-gray-300 hover:text-white cursor-pointer"
                      >
                        Route
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-2 text-[10px]">
                    <p className="rounded-lg bg-black/40 p-2 text-gray-300">
                      Petrol: <strong className="text-amber-300">₹{station.pricePetrol ?? station.details?.pricePetrol ?? '—'}/L</strong>
                    </p>
                    <p className="rounded-lg bg-black/40 p-2 text-gray-300">
                      Diesel: <strong className="text-sky-300">₹{station.priceDiesel ?? station.details?.priceDiesel ?? '—'}/L</strong>
                    </p>
                    <p className="text-gray-400">Status: <strong className="text-emerald-300">{station.status || 'Not listed'}</strong></p>
                    <p className="text-gray-400">Hours: <strong className="text-gray-200">{station.operatingHours || station.details?.operatingHours || 'Not listed'}</strong></p>
                    <p className="text-gray-400">Distance: <strong className="text-white">{station.distanceKm} km</strong></p>
                    <p className="text-gray-400">CNG: <strong className={hasCNG ? 'text-emerald-300' : 'text-gray-300'}>{hasCNG ? 'Available' : 'Not listed'}</strong></p>
                  </div>

                  <details className="mt-2 rounded-lg border border-white/[0.06] bg-black/20 px-2.5 py-2">
                    <summary className="cursor-pointer text-[10px] font-semibold text-amber-300">Full station details</summary>
                    <div className="mt-2 space-y-2 text-[10px] text-gray-300">
                      <p><strong className="text-gray-400">Address:</strong> {station.address || station.location?.address || 'Not listed'}</p>
                      <p><strong className="text-gray-400">Coordinates:</strong> {station.lat}, {station.lng}</p>
                      <p><strong className="text-gray-400">Fuel types:</strong> {fuels.length ? fuels.join(', ') : 'Not listed'}</p>
                      <p><strong className="text-gray-400">Amenities:</strong> {amenities.length ? amenities.join(', ') : 'Not listed'}</p>
                      <p><strong className="text-gray-400">Dataset source:</strong> {station.datasetSource || 'Not listed'}</p>
                    </div>
                  </details>
                </article>
              );
            })}
            {filteredStations.length === 0 && (
              <p className="p-6 text-center text-xs text-gray-400">No petrol stations match your filters.</p>
            )}
          </div>
        </section>
      </div>

      {/* Brand Selection Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {BRANDS.map((brand) => {
          const isActive = selectedBrand === brand.id;
          return (
            <button
              key={brand.id}
              onClick={() => {
                setSelectedBrand(brand.id);
                if (brand.id !== 'all') {
                  onLogSearch?.({
                    query: `Petrol Brand Filter: ${brand.label}`,
                    category: 'petrol',
                    resultName: `${brand.count} station(s) shown`,
                    resultArea: 'Bengaluru Fuel Network',
                    meta: { brand: brand.id },
                  });
                }
              }}
              className={`p-3 rounded-2xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                isActive
                  ? 'bg-[#181d2c] border-amber-400 shadow-[0_0_18px_rgba(245,158,11,0.3)] translate-y-[-2px]'
                  : 'bg-[#0f131c]/90 border-white/[0.08] hover:border-white/20 hover:bg-[#141926]'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: brand.color, boxShadow: `0 0 8px ${brand.color}` }}
                />
                <span className={`text-xs font-black px-1.5 py-0.5 rounded-md ${
                  isActive ? 'bg-amber-400 text-black' : 'bg-white/10 text-gray-300'
                }`}>
                  {brand.count}
                </span>
              </div>
              <span className={`text-xs font-extrabold truncate ${isActive ? 'text-amber-300' : 'text-gray-200'}`}>
                {brand.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="glass-panel rounded-2xl p-4 border border-white/[0.08] bg-[#0f131c]/90 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 w-full justify-end">
          <button
            onClick={() => setCngOnly(!cngOnly)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
              cngOnly
                ? 'bg-emerald-950/80 border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                : 'bg-black/40 border-white/10 text-gray-400 hover:text-white'
            }`}
          >
            <span>🟢 CNG Only</span>
          </button>

          <div className="flex items-center gap-1 bg-black/60 p-1 rounded-xl border border-white/10 text-xs">
            <span className="text-gray-400 px-1 font-semibold flex items-center gap-1">
              <ArrowUpDown className="w-3 h-3 text-amber-400" />
              <span>Sort:</span>
            </span>
            <button
              onClick={() => setSortBy('distance')}
              className={`px-2 py-0.5 rounded-lg font-bold transition ${
                sortBy === 'distance' ? 'bg-amber-500/20 text-amber-300' : 'text-gray-400 hover:text-white'
              }`}
            >
              Nearest
            </button>
            <button
              onClick={() => setSortBy('rating')}
              className={`px-2 py-0.5 rounded-lg font-bold transition ${
                sortBy === 'rating' ? 'bg-amber-500/20 text-amber-300' : 'text-gray-400 hover:text-white'
              }`}
            >
              Rating
            </button>
          </div>
        </div>
      </div>

      {filteredStations.length === 0 && (
        <div className="text-center py-16 bg-[#0f131c]/60 rounded-3xl border border-white/5">
          <Fuel className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-base font-bold text-gray-300">No petrol stations found matching your search</p>
          <p className="text-xs text-gray-500 mt-1">Try clearing filters or selecting another brand.</p>
        </div>
      )}

      {/* Google Route Navigation Modal */}
      <GoogleRouteModal
        isOpen={isRouteModalOpen}
        onClose={() => setIsRouteModalOpen(false)}
        destination={selectedStationForRoute}
        userLocation={userLocation}
        onGetCurrentLocation={onGetCurrentLocation}
        gpsLoading={gpsLoading}
      />
    </div>
  );
}
