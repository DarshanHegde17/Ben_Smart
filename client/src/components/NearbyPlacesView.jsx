import React, { useEffect, useMemo, useState } from 'react';
import { LocateFixed, MapPin, Navigation, Search } from 'lucide-react';
import { haversineDistanceKm } from '../algorithms/evSearchAlgorithms';
import BengaluruMap from './BengaluruMap';
import GoogleRouteModal from './GoogleRouteModal';

const categories = [
  { value: 'all', label: 'All places' },
  { value: 'ev', label: 'EV stations' },
  { value: 'petrol', label: 'Petrol pumps' },
  { value: 'hospital', label: 'Hospitals' },
  { value: 'metro', label: 'Metro stations' },
  { value: 'park', label: 'Parks' },
];

const radiusOptions = [1, 5, 10];

const categoryLabels = {
  ev: 'EV Station',
  petrol: 'Petrol Pump',
  hospital: 'Hospital',
  metro: 'Metro Station',
  park: 'Park',
};

function getFacilityDescription(facility) {
  if (facility.type === 'ev') {
    return facility.details?.chargerType || facility.details?.operator || 'EV charging';
  }
  if (facility.type === 'petrol') {
    const fuels = Array.isArray(facility.details?.fuels) ? facility.details.fuels.join(', ') : '';
    return facility.brand || facility.details?.brand || fuels || 'Fuel station';
  }
  return facility.status || facility.details?.line || categoryLabels[facility.type] || 'Nearby place';
}

export default function NearbyPlacesView({
  facilities = [],
  userLocation,
  onGetCurrentLocation,
  gpsLoading,
  dbStatus,
}) {
  const [category, setCategory] = useState('all');
  const [radiusKm, setRadiusKm] = useState(5);
  const [searchMode, setSearchMode] = useState('radius');
  const [searchText, setSearchText] = useState('');
  const [serverResults, setServerResults] = useState(null);
  const [serverSource, setServerSource] = useState(null);
  const [searchError, setSearchError] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [focusedFacility, setFocusedFacility] = useState(null);
  const [routeDestination, setRouteDestination] = useState(null);

  const localResults = useMemo(() => {
    return facilities
      .filter((facility) => (
        Number.isFinite(facility.lat) &&
        Number.isFinite(facility.lng) &&
        (category === 'all' || facility.type === category)
      ))
      .map((facility) => ({
        ...facility,
        distanceKm: haversineDistanceKm(
          userLocation.lat,
          userLocation.lng,
          facility.lat,
          facility.lng
        ),
      }))
      .filter((facility) => facility.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, searchMode === 'nearest' ? 5 : 100);
  }, [facilities, userLocation.lat, userLocation.lng, category, radiusKm, searchMode]);

  useEffect(() => {
    if (dbStatus !== 'Connected') {
      setServerResults(null);
      setServerSource(null);
      setIsSearching(false);
      setSearchError('MongoDB is unavailable; using locally loaded places and Haversine distances.');
      return undefined;
    }

    const controller = new AbortController();
    const endpoint = searchMode === 'nearest'
      ? '/api/facilities/nearest'
      : '/api/facilities/nearby';
    const params = new URLSearchParams({
      lat: String(userLocation.lat),
      lng: String(userLocation.lng),
      category,
      radiusKm: String(radiusKm),
      limit: String(searchMode === 'nearest' ? 5 : 100),
    });

    setServerResults(null);
    setServerSource(null);
    setSearchError(null);
    setIsSearching(true);

    fetch(`${endpoint}?${params.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Nearby search failed.');
        return result;
      })
      .then((result) => {
        setServerResults(result.data);
        setServerSource(result.source);
        if (result.data.length === 0 && localResults.length > 0) {
          setSearchError('MongoDB returned no nearby records; showing locally loaded places instead.');
        }
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setServerResults(null);
          setServerSource(null);
          setSearchError(`${error.message} Showing locally loaded places with Haversine distances.`);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsSearching(false);
      });

    return () => controller.abort();
  }, [
    dbStatus,
    userLocation.lat,
    userLocation.lng,
    category,
    radiusKm,
    searchMode,
    localResults.length,
  ]);

  const searchResults = serverResults?.length ? serverResults : localResults;
  const filteredResults = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    if (!query) return searchResults;
    return searchResults.filter((facility) =>
      [facility.name, facility.area, facility.address, facility.type]
        .some((value) => String(value || '').toLowerCase().includes(query))
    );
  }, [searchResults, searchText]);
  const usingMongoResults = Boolean(serverResults?.length);

  const handleOpenRoute = (facility) => setRouteDestination(facility);

  return (
    <div className="space-y-5 animate-fade-in pb-10">
      <section className="rounded-2xl border border-sky-500/20 bg-gradient-to-r from-[#101927] via-[#111522] to-[#15121c] p-4 shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-white">Nearby Places</h2>
            <p className="mt-1 text-xs text-gray-300">
              Search Bengaluru facilities around {userLocation.name || 'your location'}.
            </p>
            <p className="mt-1 text-[10px] text-gray-500">
              {!userLocation.isGPS
                ? 'Using Bengaluru Central until GPS is enabled.'
                : userLocation.accuracy > 1000
                  ? `Using an approximate GPS position (±${userLocation.accuracy >= 10000 ? `${(userLocation.accuracy / 1000).toFixed(1)} km` : `${userLocation.accuracy} m`}); nearby results may be inaccurate.`
                  : 'Using your current GPS position.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onGetCurrentLocation}
            disabled={gpsLoading}
            className="inline-flex items-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-200 transition hover:bg-sky-500/20 disabled:cursor-wait disabled:opacity-60"
          >
            <LocateFixed className="h-4 w-4" />
            {gpsLoading ? 'Locating…' : 'Use my location'}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.08] bg-[#0d1017]/95 p-3 shadow-xl">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex min-w-[180px] flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/50 px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-gray-400" />
            <input
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search nearby places..."
              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-gray-500"
            />
          </label>

          <label className="flex items-center gap-2 text-[11px] text-gray-400">
            Category
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="rounded-xl border border-white/10 bg-[#151a24] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
            >
              {categories.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-[11px] text-gray-400">
            Radius
            <select
              value={radiusKm}
              onChange={(event) => setRadiusKm(Number(event.target.value))}
              className="rounded-xl border border-white/10 bg-[#151a24] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
            >
              {radiusOptions.map((radius) => (
                <option key={radius} value={radius}>{radius} km</option>
              ))}
            </select>
          </label>

          <div className="flex rounded-xl border border-white/10 bg-black/40 p-1">
            <button
              type="button"
              onClick={() => setSearchMode('radius')}
              aria-pressed={searchMode === 'radius'}
              className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition ${
                searchMode === 'radius' ? 'bg-amber-500/20 text-amber-200' : 'text-gray-400 hover:text-white'
              }`}
            >
              Within radius
            </button>
            <button
              type="button"
              onClick={() => setSearchMode('nearest')}
              aria-pressed={searchMode === 'nearest'}
              className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition ${
                searchMode === 'nearest' ? 'bg-amber-500/20 text-amber-200' : 'text-gray-400 hover:text-white'
              }`}
            >
              Nearest 5
            </button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-500">
          <span>
            {isSearching ? 'Searching nearby…' : `${filteredResults.length} results within ${radiusKm} km`}
          </span>
          <span>
            {usingMongoResults
              ? `MongoDB ${serverSource === 'mongodb-near' ? '$near' : '$geoNear'}`
              : 'Haversine local search'}
          </span>
        </div>
        {searchError && (
          <p role="status" className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-[10px] text-amber-200">
            {searchError}
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="xl:sticky xl:top-4 xl:self-start">
          <BengaluruMap
            facilities={filteredResults}
            activeCategory={category}
            userLocation={userLocation}
            onGetCurrentLocation={onGetCurrentLocation}
            gpsLoading={gpsLoading}
            focusedFacility={focusedFacility}
            nearbyFacilitiesOnly={true}
            searchRadiusKm={radiusKm}
            isCompact={true}
          />
        </div>

        <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d1017]/95 shadow-xl">
          <div className="border-b border-white/[0.06] bg-[#111520]/80 p-3">
            <h3 className="text-sm font-bold text-white">Places near you</h3>
            <p className="mt-1 text-[10px] text-gray-400">
              Ordered by straight-line distance; select Map to focus a marker or Route for driving directions.
            </p>
          </div>

          <div className="max-h-[340px] divide-y divide-white/[0.06] overflow-y-auto">
            {filteredResults.map((facility, index) => (
              <article key={facility._id || `${facility.type}-${facility.name}-${index}`} className="p-3 transition hover:bg-white/[0.03]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="truncate text-xs font-bold text-white">{facility.name}</h4>
                      <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[9px] font-bold text-amber-200">
                        {categoryLabels[facility.type] || facility.type}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[10px] text-gray-400">
                      {facility.area}{facility.address ? ` · ${facility.address}` : ''}
                    </p>
                    <p className="mt-1 text-[10px] text-gray-500">{getFacilityDescription(facility)}</p>
                    <p className="mt-1 text-[10px] font-semibold text-sky-300">{facility.distanceKm.toFixed(2)} km away</p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFocusedFacility(facility)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1.5 text-[10px] font-bold text-amber-200 hover:bg-amber-500/20"
                    >
                      <MapPin className="h-3 w-3" />
                      Map
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenRoute(facility)}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-1.5 text-[10px] font-bold text-sky-200 hover:bg-sky-500/20"
                    >
                      <Navigation className="h-3 w-3" />
                      Route
                    </button>
                  </div>
                </div>
              </article>
            ))}
            {filteredResults.length === 0 && (
              <p className="p-8 text-center text-xs text-gray-400">
                {searchText ? 'No nearby places match your search.' : `No places found within ${radiusKm} km.`}
              </p>
            )}
          </div>
        </section>
      </div>

      <GoogleRouteModal
        isOpen={Boolean(routeDestination)}
        onClose={() => setRouteDestination(null)}
        destination={routeDestination}
        userLocation={userLocation}
        onGetCurrentLocation={onGetCurrentLocation}
        gpsLoading={gpsLoading}
      />
    </div>
  );
}
