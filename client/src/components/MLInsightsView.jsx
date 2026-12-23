import React, { useEffect, useMemo, useState } from 'react';
import { BrainCircuit, Compass, Database, MapPin, Sparkles } from 'lucide-react';
import { clusterFacilityLocations, recommendNearestFacilities } from '../algorithms/mlAlgorithms';

const placeTypes = [
  { value: 'ev', label: 'EV stations' },
  { value: 'petrol', label: 'Petrol pumps' },
  { value: 'hospital', label: 'Hospitals' },
  { value: 'metro', label: 'Metro' },
  { value: 'park', label: 'Parks' },
];

const typeLabels = Object.fromEntries(placeTypes.map(({ value, label }) => [value, label]));

export default function MLInsightsView({ facilities = [], userLocation }) {
  const [preferredTypes, setPreferredTypes] = useState(['ev', 'petrol']);
  const [readiness, setReadiness] = useState(null);
  const [readinessError, setReadinessError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/ml/readiness', { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load model readiness.');
        return result;
      })
      .then(setReadiness)
      .catch((error) => {
        if (error.name !== 'AbortError') setReadinessError(error.message);
      });

    return () => controller.abort();
  }, []);

  const recommendations = useMemo(
    () => recommendNearestFacilities(facilities, userLocation, preferredTypes, 6),
    [facilities, userLocation, preferredTypes]
  );
  const clusters = useMemo(
    () => clusterFacilityLocations(facilities),
    [facilities]
  );

  const togglePreference = (type) => {
    setPreferredTypes((current) => (
      current.includes(type)
        ? current.filter((value) => value !== type)
        : [...current, type]
    ));
  };

  return (
    <div className="space-y-5 pb-10">
      <section className="rounded-2xl border border-violet-500/20 bg-gradient-to-r from-[#171329] via-[#111522] to-[#101927] p-5 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="rounded-xl border border-violet-400/30 bg-violet-500/10 p-2 text-violet-200">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white">AI / ML Insights</h2>
            <p className="mt-1 max-w-3xl text-xs text-gray-300">
              Recommendations and facility-density clusters use the locations already in the database.
              Prediction models stay inactive until real historical observations are collected.
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className="rounded-2xl border border-sky-500/20 bg-[#0d1017]/95 p-4 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-sky-300" />
              <h3 className="text-sm font-bold text-white">KNN Place Recommendations</h3>
            </div>
            <span className="text-[10px] font-bold text-sky-200">Nearest 6</span>
          </div>
          <p className="mt-1 text-[10px] text-gray-400">
            Ranked by distance from {userLocation.isGPS ? 'your GPS location' : 'Bengaluru Central'}.
            Choose the places you are interested in:
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {placeTypes.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={preferredTypes.includes(value)}
                onClick={() => togglePreference(value)}
                className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold transition ${
                  preferredTypes.includes(value)
                    ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                    : 'border-white/10 bg-white/[0.03] text-gray-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-3 divide-y divide-white/[0.06]">
            {recommendations.map((facility, index) => (
              <article
                key={facility._id || `${facility.type}-${facility.name}-${index}`}
                className="flex items-start justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <h4 className="truncate text-xs font-bold text-white">{facility.name}</h4>
                  <p className="mt-0.5 truncate text-[10px] text-gray-400">
                    {typeLabels[facility.type] || facility.type} · {facility.area}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-gray-500">
                    {facility.address || 'Address not listed'}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-sky-500/10 px-2 py-1 text-[10px] font-bold text-sky-200">
                  {facility.distanceKm.toFixed(2)} km
                </span>
              </article>
            ))}
            {recommendations.length === 0 && (
              <p className="py-6 text-center text-xs text-gray-400">
                {preferredTypes.length
                  ? 'No matching places are available in the loaded data.'
                  : 'Select at least one place category to get recommendations.'}
              </p>
            )}
          </div>
          <p className="mt-2 text-[9px] text-gray-500">
            Category preferences apply only to this page session; no personal history is stored.
          </p>
        </section>

        <section className="rounded-2xl border border-amber-500/20 bg-[#0d1017]/95 p-4 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-amber-300" />
              <h3 className="text-sm font-bold text-white">K-Means Facility-Density Clusters</h3>
            </div>
            <span className="text-[10px] text-gray-400">{facilities.length} facilities</span>
          </div>
          <p className="mt-1 text-[10px] text-gray-400">
            Geographic clusters show where listed infrastructure is concentrated. This is a density proxy,
            not measured demand or station utilization.
          </p>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {clusters.map((cluster, index) => (
              <article
                key={`${cluster.area}-${cluster.id}`}
                className="rounded-xl border border-white/[0.08] bg-black/30 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="truncate text-xs font-bold text-white">{cluster.area}</h4>
                  <span className="shrink-0 rounded-full bg-amber-500/10 px-2 py-0.5 text-[9px] font-bold text-amber-200">
                    Cluster {index + 1}
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-amber-200">{cluster.count} mapped places</p>
                <p className="mt-1 text-[9px] text-gray-500">
                  Center: {cluster.latitude.toFixed(4)}, {cluster.longitude.toFixed(4)}
                </p>
                <p className="mt-1 truncate text-[9px] text-gray-500">
                  {cluster.types.map(({ type, count }) => `${typeLabels[type] || type}: ${count}`).join(' · ')}
                </p>
              </article>
            ))}
            {clusters.length === 0 && (
              <p className="py-6 text-center text-xs text-gray-400">No geolocated facilities to cluster.</p>
            )}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-white/[0.08] bg-[#0d1017]/95 p-4 shadow-xl">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-violet-300" />
          <h3 className="text-sm font-bold text-white">Prediction Model Readiness</h3>
        </div>
        <p className="mt-1 text-[10px] text-gray-400">
          The current seed traffic values and EV forecasts are not treated as training history.
          Models below remain untrained until timestamped observations are collected.
        </p>

        {readinessError && (
          <p role="status" className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-[10px] text-amber-200">
            {readinessError}
          </p>
        )}

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {(readiness?.models || []).map((model) => (
            <article key={model.algorithm} className="rounded-xl border border-white/[0.08] bg-black/30 p-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-white">{model.algorithm}</h4>
                {model.status === 'Available from facility locations' ||
                model.status === 'Available; preferences stay in this session' ? (
                  <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                )}
              </div>
              <p className="mt-1 text-[10px] text-gray-400">{model.purpose}</p>
              {typeof model.samples === 'number' && (
                <p className="mt-1 text-[9px] text-gray-500">{model.samples} recorded samples</p>
              )}
              {typeof model.samples === 'object' && model.samples && (
                <p className="mt-1 text-[9px] text-gray-500">
                  Traffic: {model.samples.traffic} · EV demand: {model.samples.evDemand}
                </p>
              )}
              <p className="mt-2 text-[9px] font-semibold text-amber-200">{model.status}</p>
            </article>
          ))}
          {!readiness && !readinessError && (
            <p className="text-[10px] text-gray-500">Checking available observation data…</p>
          )}
        </div>

        <div className="mt-4 rounded-xl border border-white/[0.08] bg-black/25 p-3">
          <h4 className="text-[11px] font-bold text-white">Training data collection</h4>
          <p className="mt-1 text-[10px] text-gray-400">
            Send real observations to <code className="text-violet-200">POST /api/ml/training-data</code>.
            Supported kinds: <code>traffic</code> (area or coordinates and congestion), <code>travel_time</code>
            (distance and observed duration), and <code>ev_demand</code> (measured demand in kW). Include
            <code> observedAt</code> for historical measurements.
          </p>
          <p className="mt-1 text-[9px] text-gray-500">
            Read sample counts and model status from <code>/api/ml/readiness</code>.
          </p>
        </div>
      </section>
    </div>
  );
}
