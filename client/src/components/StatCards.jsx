import React from 'react';
import { Zap, Fuel, Car, HeartPulse, Trees, ArrowUpRight } from 'lucide-react';

export default function StatCards({ stats, onSelectType }) {
  const cards = [
    {
      id: 'ev',
      label: 'EV Charging Stations',
      value: stats ? stats.evStations : 0,
      icon: Zap,
      iconColor: 'text-amber-400',
      iconBg: 'bg-amber-500/10 border-amber-500/30',
      badge: stats?.evStations > 0 ? '↑ 12%' : '0%',
      badgeColor: 'text-emerald-400 bg-emerald-950/60 border-emerald-500/30',
      glow: 'hover:shadow-[0_0_24px_rgba(245,158,11,0.25)] hover:border-amber-500/50',
    },
    {
      id: 'petrol',
      label: 'Petrol Pumps',
      value: stats ? stats.petrolPumps : 0,
      icon: Fuel,
      iconColor: 'text-red-400',
      iconBg: 'bg-red-500/10 border-red-500/30',
      badge: stats?.petrolPumps > 0 ? '↑ 5%' : '0%',
      badgeColor: 'text-emerald-400 bg-emerald-950/60 border-emerald-500/30',
      glow: 'hover:shadow-[0_0_24px_rgba(220,38,38,0.25)] hover:border-red-500/50',
    },
    {
      id: 'traffic',
      label: 'Traffic in Bengaluru',
      value: stats && stats.trafficStatus !== '0' ? stats.trafficStatus : '0',
      isText: stats && stats.trafficStatus !== '0',
      icon: Car,
      iconColor: 'text-amber-300',
      iconBg: 'bg-amber-600/10 border-amber-600/30',
      badge: stats?.trafficAvgSpeed ? `${stats.trafficAvgSpeed} km/h` : '0 km/h',
      badgeColor: 'text-amber-300 bg-amber-950/60 border-amber-500/30',
      glow: 'hover:shadow-[0_0_24px_rgba(245,158,11,0.2)] hover:border-amber-400/40',
    },
    {
      id: 'hospital',
      label: 'Hospitals',
      value: stats ? stats.hospitals : 0,
      icon: HeartPulse,
      iconColor: 'text-red-500',
      iconBg: 'bg-red-600/10 border-red-600/30',
      badge: stats?.hospitals > 0 ? '↑ 2%' : '0%',
      badgeColor: 'text-emerald-400 bg-emerald-950/60 border-emerald-500/30',
      glow: 'hover:shadow-[0_0_24px_rgba(239,68,68,0.25)] hover:border-red-500/50',
    },
    {
      id: 'park',
      label: 'Parks & Green Spaces',
      value: stats ? stats.greenSpaces : 0,
      icon: Trees,
      iconColor: 'text-emerald-400',
      iconBg: 'bg-emerald-500/10 border-emerald-500/30',
      badge: stats?.greenSpaces > 0 ? '↑ 8%' : '0%',
      badgeColor: 'text-emerald-400 bg-emerald-950/60 border-emerald-500/30',
      glow: 'hover:shadow-[0_0_24px_rgba(16,185,129,0.2)] hover:border-emerald-500/50',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5 mb-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            onClick={() => onSelectType && onSelectType(card.id)}
            className={`glass-panel rounded-2xl p-4 transition-all duration-300 cursor-pointer border border-white/[0.07] bg-[#10141d]/90 flex flex-col justify-between ${card.glow}`}
          >
            {/* Top row: Icon and mini badge */}
            <div className="flex items-center justify-between mb-3">
              <div className={`p-2.5 rounded-xl border ${card.iconBg}`}>
                <Icon className={`w-5 h-5 ${card.iconColor}`} />
              </div>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border flex items-center gap-0.5 ${card.badgeColor}`}>
                {card.badge}
              </span>
            </div>

            {/* Metric Value */}
            <div>
              <div className="text-2xl font-extrabold text-white tracking-tight flex items-baseline gap-1">
                <span>{typeof card.value === 'number' ? card.value.toLocaleString() : card.value}</span>
                {typeof card.value === 'number' && card.value > 0 && (
                  <span className="text-xs text-gray-500 font-normal">+</span>
                )}
              </div>
              <p className="text-xs text-gray-400 font-medium mt-1 truncate">
                {card.label}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
