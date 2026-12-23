import React from 'react';
import { Zap, ArrowRight, MapPin, Fuel, HeartPulse } from 'lucide-react';
import { haversineDistanceKm } from '../algorithms/evSearchAlgorithms';

export default function QuickInfoCard({ facilities = [], userLocation, onOpenFacilities }) {
  const currentLoc = userLocation || { lat: 12.9716, lng: 77.5946, name: 'Central Bengaluru' };

  // Calculate real nearest facilities based on live user location
  const evList = facilities.filter(f => f.type === 'ev');
  const petrolList = facilities.filter(f => f.type === 'petrol');
  const hospitalList = facilities.filter(f => f.type === 'hospital');

  const getNearest = (list, filterFn = null) => {
    const candidates = filterFn ? list.filter(filterFn) : list;
    if (candidates.length === 0) return null;

    let nearest = null;
    let minDist = Infinity;

    candidates.forEach(f => {
      const d = haversineDistanceKm(currentLoc.lat, currentLoc.lng, f.lat, f.lng);
      if (d < minDist) {
        minDist = d;
        nearest = { ...f, distKm: d };
      }
    });

    return nearest;
  };

  const nearestEV = getNearest(evList);
  const nearestTechEV = getNearest(evList, f => {
    const op = (f.details?.operator || '').toUpperCase();
    const addr = (f.address || '').toUpperCase();
    return op.includes('VOLLTIC') || addr.includes('TECH PARK') || addr.includes('INFOSYS');
  });
  const nearestPetrol = getNearest(petrolList);

  const items = [
    nearestEV ? {
      title: 'Nearest EV Station',
      name: `${nearestEV.name} (${nearestEV.distKm} km)`,
      type: 'ev',
      color: 'bg-amber-400 shadow-[0_0_8px_#f59e0b]',
      dist: `${nearestEV.distKm} km`,
    } : {
      title: 'Nearest EV Station',
      name: 'Bescom Indiranagar (1.1 km)',
      type: 'ev',
      color: 'bg-amber-400',
    },

    nearestTechEV ? {
      title: 'Nearest Tech Park EV',
      name: `${nearestTechEV.name} (${nearestTechEV.distKm} km)`,
      type: 'ev',
      color: 'bg-amber-400 shadow-[0_0_8px_#f59e0b]',
      dist: `${nearestTechEV.distKm} km`,
    } : {
      title: 'Nearest Tech Hub EV',
      name: 'Volltic EGL Park (1.8 km)',
      type: 'ev',
      color: 'bg-amber-400',
    },

    nearestPetrol ? {
      title: 'Nearest Petrol Pump',
      name: `${nearestPetrol.name} (${nearestPetrol.distKm} km)`,
      type: 'petrol',
      color: 'bg-orange-500 shadow-[0_0_8px_#f97316]',
      dist: `${nearestPetrol.distKm} km`,
    } : {
      title: 'Nearest Petrol Pump',
      name: 'Indian Oil Koramangala (1.5 km)',
      type: 'petrol',
      color: 'bg-orange-500',
    },
  ];

  return (
    <div className="glass-panel rounded-2xl p-4 border border-white/[0.08] bg-[#0d1017]/95 shadow-xl flex flex-col justify-between h-[220px]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-lg bg-amber-500/10 text-amber-400">
            <Zap className="w-4 h-4 fill-amber-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide">
              Quick Info (Live Distances)
            </h3>
            <p className="text-[10px] text-gray-400">
              From: <span className="text-sky-300 font-semibold">{currentLoc.isGPS ? 'Your Live GPS' : currentLoc.name}</span>
            </p>
          </div>
        </div>
        <button 
          onClick={onOpenFacilities}
          className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1 transition cursor-pointer"
        >
          <span>View All</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* List */}
      <div className="space-y-2.5 my-auto">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-center justify-between text-xs py-1 hover:bg-white/[0.02] rounded px-1 transition">
            <div className="flex items-center gap-2.5">
              <span className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
              <span className="text-gray-400 font-medium">{item.title}</span>
            </div>
            <span className="text-gray-200 font-semibold truncate max-w-[170px] text-right">
              {item.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
