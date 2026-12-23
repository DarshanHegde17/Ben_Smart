import React, { useEffect, useState } from 'react';
import { 
  X, 
  MapPin, 
  Navigation, 
  ExternalLink, 
  Clock, 
  Zap, 
  Star, 
  Compass, 
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import { haversineDistanceKm } from '../algorithms/evSearchAlgorithms';

export default function GoogleRouteModal({ 
  isOpen, 
  onClose, 
  destination, 
  userLocation = { lat: 12.9716, lng: 77.5946, name: 'Bengaluru Center (Vidhana Soudha)' } 
}) {
  const [currentOrigin, setCurrentOrigin] = useState(userLocation);
  const [routeDetails, setRouteDetails] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState(null);

  const BENGALURU_POINTS = [
    { name: 'Koramangala (5th Block)', lat: 12.9352, lng: 77.6245 },
    { name: 'Indiranagar (100ft Rd)', lat: 12.9784, lng: 77.6408 },
    { name: 'Whitefield (ITPL)', lat: 12.9698, lng: 77.7499 },
    { name: 'Electronic City (Phase 1)', lat: 12.8519, lng: 77.6666 },
    { name: 'MG Road Metro', lat: 12.9756, lng: 77.6066 },
    { name: 'Hebbal Flyover', lat: 13.0358, lng: 77.5970 },
    { name: 'Jayanagar (4th Block)', lat: 12.9298, lng: 77.5828 },
  ];

  useEffect(() => {
    setCurrentOrigin(userLocation);
  }, [userLocation.lat, userLocation.lng, userLocation.name]);

  useEffect(() => {
    if (!isOpen || !destination) return undefined;

    const controller = new AbortController();
    setRouteDetails(null);
    setRouteError(null);
    setRouteLoading(true);

    fetch('/api/routes/distance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin: { lat: currentOrigin.lat, lng: currentOrigin.lng },
        destination: { lat: destination.lat, lng: destination.lng },
      }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to calculate the road route.');
        return result;
      })
      .then(setRouteDetails)
      .catch((error) => {
        if (error.name !== 'AbortError') setRouteError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setRouteLoading(false);
      });

    return () => controller.abort();
  }, [isOpen, destination?.lat, destination?.lng, currentOrigin.lat, currentOrigin.lng]);

  if (!isOpen || !destination) return null;

  const destinationLabel = {
    ev: 'EV Station',
    petrol: 'Petrol Pump',
    hospital: 'Hospital',
    metro: 'Metro Station',
    park: 'Park',
  }[destination.type] || 'Place';
  const destinationFuels = Array.isArray(destination.fuels)
    ? destination.fuels
    : Array.isArray(destination.details?.fuels)
      ? destination.details.fuels
      : [];
  const distanceKm = haversineDistanceKm(
    currentOrigin.lat, 
    currentOrigin.lng, 
    destination.lat, 
    destination.lng
  );

  const travelTimeMins = routeDetails?.durationMinutes;
  const routeDistanceKm = routeDetails?.distanceKm;

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${currentOrigin.lat},${currentOrigin.lng}&destination=${destination.lat},${destination.lng}&travelmode=driving`;
  const googleMapsEmbedUrl = `https://maps.google.com/maps?saddr=${currentOrigin.lat},${currentOrigin.lng}&daddr=${destination.lat},${destination.lng}&hl=en&output=embed`;

  const handleUseGPS = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCurrentOrigin({
            name: 'Live Device GPS',
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        (err) => alert('Could not get GPS: ' + err.message)
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="bg-[#10141d] border-2 border-amber-500/40 rounded-2xl w-full max-w-3xl overflow-hidden shadow-[0_0_50px_rgba(245,158,11,0.25)] flex flex-col max-h-[92vh]">
        {/* Modal Top Header */}
        <div className="p-4 bg-gradient-to-r from-[#171b26] via-[#141823] to-[#10141d] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-br from-red-600 to-amber-600 text-white shadow-md">
              <Navigation className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-white">Google Maps Navigation & Route</h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  routeLoading
                    ? 'bg-amber-950/80 text-amber-300 border-amber-500/30'
                    : routeDetails
                      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/30'
                      : 'bg-red-950/80 text-red-300 border-red-500/30'
                }`}>
                  {routeLoading ? 'Calculating route' : routeDetails ? 'Google Routes' : 'Route unavailable'}
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Driving route to {destinationLabel}
              </p>
            </div>
          </div>

          {routeError && (
            <p role="alert" className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              {routeError} Showing straight-line distance; use Google Maps for directions.
            </p>
          )}

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Container (Scrollable) */}
        <div className="p-4 md:p-5 overflow-y-auto space-y-4 flex-1">
          {/* Key Metrics Row (Distance, Time, Tech) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-black/50 border border-amber-500/30 flex flex-col items-center text-center">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Road Distance</span>
              <span className="text-2xl font-black text-amber-400 tracking-tight">
                {routeDistanceKm === undefined ? `${distanceKm} km` : `${routeDistanceKm} km`}
              </span>
              <span className="text-[10px] text-gray-500 font-medium">
                {routeDetails ? 'Google Routes' : 'Straight-line (Haversine)'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-black/50 border border-emerald-500/30 flex flex-col items-center text-center">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Driving Time</span>
              <span className="text-2xl font-black text-emerald-400 tracking-tight">
                {routeLoading ? '…' : travelTimeMins === undefined ? '—' : `${travelTimeMins} min`}
              </span>
              <span className="text-[10px] text-gray-500 font-medium">Google Routes traffic-aware</span>
            </div>

            <div className="p-3 rounded-xl bg-black/50 border border-white/10 flex flex-col items-center text-center">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                {destination.type === 'petrol'
                  ? 'Fuel Types'
                  : destination.type === 'ev'
                    ? 'Charging Speed'
                    : 'Facility Type'}
              </span>
              <span className="text-sm font-bold text-white truncate max-w-full mt-1">
                {destination.type === 'petrol'
                  ? destinationFuels.join(', ') || 'Not listed'
                  : destination.type === 'ev'
                    ? destination.details?.chargerType || 'Not listed'
                    : destinationLabel}
              </span>
              <span className="text-[10px] text-amber-300/80 font-medium">
                {destination.type === 'petrol'
                  ? destination.brand || destination.details?.brand || 'Petrol station'
                  : destination.type === 'ev'
                    ? destination.details?.operator || 'Public'
                    : destination.area}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-black/50 border border-white/10 flex flex-col items-center text-center">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Station Rating</span>
              <div className="flex items-center gap-1 mt-1 text-amber-400 font-extrabold text-base">
                <Star className="w-4 h-4 fill-amber-400" />
                <span>{destination.rating || 4.8} / 5</span>
              </div>
              <span className="text-[10px] text-emerald-400 font-medium">{destination.status || 'Status not listed'}</span>
            </div>
          </div>

          {/* Route Origin & Destination Breakdown */}
          <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-2.5">
            {/* Origin */}
            <div className="flex items-start gap-2.5 text-xs">
              <div className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/40 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-[10px] font-bold">A</span>
              </div>
              <div className="flex-1">
                <span className="text-[10px] text-gray-400 font-bold uppercase">Starting Point (Origin):</span>
                <div className="font-semibold text-white flex flex-wrap items-center gap-2">
                  <span>{currentOrigin.name}</span>
                  <button 
                    onClick={handleUseGPS}
                    className="text-[10px] text-blue-400 hover:text-blue-300 font-bold underline flex items-center gap-0.5"
                  >
                    <Compass className="w-3 h-3" />
                    <span>Use My GPS</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Origin Switcher Pills */}
            <div className="pl-7 flex flex-wrap gap-1 text-[11px]">
              <span className="text-gray-500 text-[10px] self-center mr-1">Switch:</span>
              {BENGALURU_POINTS.map((pt) => (
                <button
                  key={pt.name}
                  onClick={() => setCurrentOrigin(pt)}
                  className={`px-2 py-0.5 rounded-lg transition cursor-pointer ${
                    currentOrigin.name === pt.name
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold'
                      : 'bg-white/5 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {pt.name.split(' ')[0]}
                </button>
              ))}
            </div>

            <div className="border-t border-white/5 my-1 pl-7"></div>

            {/* Destination */}
            <div className="flex items-start gap-2.5 text-xs">
              <div className="w-5 h-5 rounded-full bg-red-500/20 text-red-400 border border-red-500/40 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-[10px] font-bold">B</span>
              </div>
              <div className="flex-1">
                <span className="text-[10px] text-red-400 font-bold uppercase">
                  {destinationLabel} Destination:
                </span>
                <h4 className="text-sm font-extrabold text-white">{destination.name}</h4>
                <p className="text-gray-300 text-[11px] mt-0.5">{destination.address || destination.area}</p>
                <div className="text-[10px] text-gray-500 font-mono mt-0.5">
                  Lat: {destination.lat}, Lng: {destination.lng}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Google Maps Route Embed */}
          <div className="rounded-xl overflow-hidden border border-white/10 h-64 sm:h-72 w-full relative bg-[#0b0f17]">
            <iframe
              title={`Google Maps route to ${destination.name}`}
              src={googleMapsEmbedUrl}
              className="w-full h-full border-0 filter contrast-110"
              loading="lazy"
              allowFullScreen
            />
          </div>
        </div>

        {/* Modal Footer with Actions */}
        <div className="p-4 bg-[#141823] border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-gray-400 text-center sm:text-left">
            <span>
              Straight-line: <strong className="text-white">{distanceKm} km</strong>
              {routeDetails && <> • Road: <strong className="text-white">{routeDistanceKm} km</strong> • Drive: <strong className="text-emerald-400">{travelTimeMins} min</strong></>}
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-semibold transition"
            >
              Close
            </button>

            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 via-amber-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-extrabold text-xs shadow-lg flex items-center justify-center gap-2 transition"
            >
              <span>Open in Google Maps App</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
