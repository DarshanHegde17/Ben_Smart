import React from 'react';
import { BarChart3 } from 'lucide-react';

export default function InfrastructureChart({ stats }) {
  const ev = stats?.evStations || 0;
  const petrol = stats?.petrolPumps || 0;
  const hospital = stats?.hospitals || 0;
  const park = stats?.greenSpaces || 0;

  const maxVal = Math.max(ev, petrol, hospital, park, 10);

  const items = [
    { label: 'EV Stations', count: ev, icon: '⚡', color: 'from-amber-500 to-amber-400', shadow: 'shadow-amber-500/50' },
    { label: 'Petrol Pumps', count: petrol, icon: '⛽', color: 'from-red-600 to-red-500', shadow: 'shadow-red-500/50' },
    { label: 'Hospitals', count: hospital, icon: '➕', color: 'from-slate-200 to-slate-100', shadow: 'shadow-white/30' },
    { label: 'Parks', count: park, icon: '🌳', color: 'from-amber-400 to-yellow-500', shadow: 'shadow-yellow-500/50' },
  ];

  return (
    <div className="glass-panel rounded-2xl p-4 border border-white/[0.08] bg-[#0d1017]/95 shadow-xl flex flex-col justify-between h-[210px]">
      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        <div className="p-1 rounded-lg bg-amber-500/10 text-amber-400">
          <BarChart3 className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-bold text-white tracking-wide">
          Infrastructure Distribution
        </h3>
      </div>

      {/* Bar Chart Visualizer */}
      <div className="flex items-end justify-around gap-3 h-36 px-2 pb-1">
        {items.map((item, idx) => {
          const heightPercent = maxVal > 0 && item.count > 0 
            ? Math.max(12, Math.round((item.count / maxVal) * 100))
            : 6;

          return (
            <div key={idx} className="flex flex-col items-center flex-1 h-full justify-end group">
              {/* Value floating above bar */}
              <span className="text-[10px] font-bold text-gray-300 mb-1 transition-opacity">
                {item.count.toLocaleString()}
              </span>

              {/* Bar */}
              <div className="w-full max-w-[36px] bg-white/[0.04] rounded-t-md h-24 flex items-end justify-center relative overflow-hidden">
                <div
                  style={{ height: `${heightPercent}%` }}
                  className={`w-full rounded-t-md bg-gradient-to-t ${item.color} shadow-lg ${item.shadow} transition-all duration-700`}
                />
              </div>

              {/* Icon and label */}
              <div className="flex flex-col items-center mt-1.5">
                <span className="text-xs">{item.icon}</span>
                <span className="text-[9px] text-gray-400 font-medium text-center truncate max-w-[50px] leading-tight">
                  {item.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
