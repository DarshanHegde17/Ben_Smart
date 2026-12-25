import React, { useMemo } from 'react';
import { Bell, ShieldCheck, MapPin, PlayCircle } from 'lucide-react';
import nammaKarnatakaImg from '../assets/namma-karnataka-transparent.png';
import { haversineDistanceKm } from '../algorithms/evSearchAlgorithms';

export default function Header({ 
  dbStatus, 
  onOpenDataModal, 
  userLocation, 
  facilities = [],
  onGetCurrentLocation, 
  gpsLoading,
  profileData,
  onOpenProfile,
  onReplayIntro
}) {
  const nearestFacility = useMemo(() => {
    if (!Number.isFinite(userLocation?.lat) || !Number.isFinite(userLocation?.lng)) return null;
    if (userLocation.isGPS && userLocation.accuracy > 1000) return null;

    return facilities.reduce((nearest, facility) => {
      if (!Number.isFinite(facility.lat) || !Number.isFinite(facility.lng)) return nearest;
      const distanceKm = haversineDistanceKm(
        userLocation.lat,
        userLocation.lng,
        facility.lat,
        facility.lng
      );
      return !nearest || distanceKm < nearest.distanceKm
        ? { facility, distanceKm }
        : nearest;
    }, null);
  }, [facilities, userLocation]);
  const approximateGps = userLocation?.isGPS && userLocation.accuracy > 1000;
  const gpsAccuracyLabel = userLocation?.accuracy >= 10000
    ? `±${(userLocation.accuracy / 1000).toFixed(1)} km`
    : `±${userLocation?.accuracy} m`;

  return (
    <header className="relative w-full rounded-2xl overflow-hidden border border-amber-500/20 shadow-2xl mb-5 group">
      {/* Background Hero Image - Illuminated Vidhana Soudha at Night */}
      <div 
        className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=1600&q=80')`,
          filter: 'brightness(0.68) contrast(1.15)',
        }}
      />

      {/* Deep Obsidian Gradient Overlay with Karnataka Theme Tint */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0c0e14] via-[#0c0e14]/85 to-transparent backdrop-blur-[2px]" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d13] via-transparent to-black/30" />

      {/* Content Content Container */}
      <div className="relative z-10 px-6 py-5 md:py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Left Side: Kannada Heritage Branding */}
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h2 className="text-3xl md:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-200 tracking-wide font-['Noto_Sans_Kannada'] drop-shadow-[0_2px_12px_rgba(245,158,11,0.5)]">
              ನಮ್ಮ ಬೆಂಗಳೂರು
            </h2>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-600/30 text-amber-300 border border-red-500/40">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping"></span>
              Live City Grid
            </span>
          </div>
          <p className="text-gray-300 text-sm md:text-base font-medium tracking-wide">
            Smart Today. <span className="text-amber-400 font-semibold">Better Tomorrow.</span>
          </p>
          <div className="mt-3 flex max-w-[560px] items-start gap-2.5 rounded-xl border border-sky-400/20 bg-black/55 px-3 py-2 backdrop-blur-md">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
            <div className="min-w-0">
              <p className="text-[9px] font-extrabold uppercase tracking-wider text-sky-200">
                {approximateGps
                  ? `Approximate GPS location · ${gpsAccuracyLabel}`
                  : userLocation?.isGPS
                    ? 'Your current location · GPS'
                    : 'Bengaluru reference location'}
              </p>
              <p
                className="truncate text-xs font-semibold text-white"
                title={nearestFacility?.facility.address || nearestFacility?.facility.area || ''}
              >
                {nearestFacility
                  ? nearestFacility.facility.address || nearestFacility.facility.area
                  : `${userLocation?.lat?.toFixed(5)}, ${userLocation?.lng?.toFixed(5)}`}
              </p>
              <p className="text-[9px] text-gray-400">
                {nearestFacility
                  ? `Nearest mapped address · ${nearestFacility.distanceKm.toFixed(2)} km away`
                  : approximateGps
                    ? 'Location accuracy is too low to identify a nearby address'
                  : 'No nearby address in the locally loaded map data'}
                {userLocation?.isGPS && userLocation.accuracy && !approximateGps
                  ? ` · GPS accuracy ${gpsAccuracyLabel}`
                  : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Right Side: Karnataka Badge, Alerts, DB Status & Profile */}
        <div className="flex items-center gap-3 md:gap-5 self-end md:self-center">
          {/* Current Location / Live GPS Trigger */}
          <button
            onClick={onGetCurrentLocation}
            disabled={gpsLoading}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border backdrop-blur-md transition-all text-xs font-medium shadow-md cursor-pointer disabled:cursor-wait disabled:opacity-70 ${
              userLocation?.isGPS
                ? 'bg-sky-950/70 border-sky-400/50 text-sky-300 hover:border-sky-300 shadow-[0_0_15px_rgba(56,189,248,0.25)]'
                : 'bg-black/60 hover:bg-black/90 border-amber-500/30 text-amber-300 hover:border-amber-400'
            }`}
            title={userLocation?.isGPS ? 'Check for a fresh GPS fix' : 'Use my current GPS location to calculate distances'}
          >
            <MapPin className={`w-3.5 h-3.5 ${userLocation?.isGPS ? 'text-sky-400 animate-pulse' : 'text-amber-400'}`} />
            <span>
              {gpsLoading 
                ? 'Locating...' 
                : approximateGps
                  ? '📍 Approximate GPS · refresh'
                : userLocation?.isGPS 
                  ? '📍 Live GPS Active' 
                  : '📍 Use My Location'}
            </span>
          </button>

          {/* Database Zero State / Seeding Quick Trigger */}
          <button
            onClick={onOpenDataModal}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/60 hover:bg-black/90 border border-amber-500/30 text-xs font-medium text-amber-300 backdrop-blur-md transition-all hover:border-amber-400 shadow-md cursor-pointer"
            title="Manage MongoDB Data & Zero-State"
          >
            <span className={`w-2 h-2 rounded-full ${dbStatus === 'Connected' ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-red-500'}`} />
            <span>MongoDB: {dbStatus || 'Connected'}</span>
          </button>

          {/* Namma Karnataka Heritage Map & Pride Emblem */}
          <div className="hidden sm:flex items-center">
            <img
              src={nammaKarnatakaImg}
              onError={(e) => {
                e.currentTarget.src = '/namma-karnataka.png';
              }}
              alt="ನಮ್ಮ ಕರ್ನಾಟಕ - Heritage in Gold and Red"
              className="h-10 sm:h-12 md:h-14 lg:h-16 w-auto max-w-[130px] sm:max-w-[160px] md:max-w-[190px] lg:max-w-[220px] object-contain drop-shadow-[0_2px_16px_rgba(245,158,11,0.45)] hover:scale-105 transition-all duration-300 select-none cursor-pointer"
              title="State Pride • ನಮ್ಮ ಕರ್ನಾಟಕ (Heritage in Gold and Red)"
            />
          </div>

          {/* Notification Bell */}
          <button className="relative p-2.5 rounded-xl bg-black/50 hover:bg-black/70 border border-white/10 text-gray-300 hover:text-white transition cursor-pointer">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-black" />
          </button>

          {/* Replay Intro Video Button */}
          {onReplayIntro && (
            <button
              type="button"
              onClick={onReplayIntro}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-black/50 hover:bg-black/80 border border-amber-500/25 hover:border-amber-400/60 text-xs font-medium text-amber-300 transition cursor-pointer"
              title="Watch Bengaluru Smart Intro Video"
            >
              <PlayCircle className="w-4 h-4 text-amber-400" />
              <span className="hidden xl:inline">Intro</span>
            </button>
          )}

          {/* User Profile Avatar - Clickable to open Profile View */}
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-2.5 pl-2 border-l border-white/10 hover:bg-white/5 py-1 px-2 rounded-xl transition cursor-pointer group/prof text-left focus:outline-none"
            title="Open Profile & Settings"
          >
            <div className="relative">
              <img
                src={profileData?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80"}
                alt={profileData?.name || "City Admin"}
                className="w-9 h-9 rounded-xl object-cover border-2 border-amber-400 shadow-lg group-hover/prof:border-amber-300 group-hover/prof:scale-105 transition duration-200"
              />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#0c0e14]"></span>
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="text-xs font-bold text-white leading-tight group-hover/prof:text-amber-300 transition">
                {profileData?.name ? profileData.name.split(' ')[0] + ' (Admin)' : 'Admin Portal'}
              </span>
              <span className="text-[10px] text-gray-400 group-hover/prof:text-gray-300 transition">
                {profileData?.designation || 'Bengaluru BBMP'}
              </span>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
}
