import React from 'react';
import { Brain, TrendingUp } from 'lucide-react';

export default function MLInsightsCard({ mlData }) {
  // If mlData is empty or zero, handle zero state
  const hasData = mlData && mlData.data && mlData.data.length > 0;
  const overallDemand = hasData ? mlData.overallDemand : 0;
  const status = hasData ? mlData.status : '0';

  const defaultBars = [
    { month: 'Dec', value: 0 },
    { month: 'Jan', value: 0 },
    { month: 'Feb', value: 0 },
    { month: 'Mar', value: 0 },
    { month: 'Apr', value: 0 },
    { month: 'May', value: 0 },
  ];

  const bars = hasData 
    ? mlData.data.map((item) => ({ month: item.month, value: item.demandPercentage }))
    : defaultBars;

  return (
    <div className="glass-panel rounded-2xl p-4 border border-white/[0.08] bg-[#0d1017]/95 shadow-xl flex flex-col justify-between h-[220px]">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Brain className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-white tracking-wide">
              ML Insights
            </h3>
          </div>
          <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">
            Predictive AI
          </span>
        </div>

        <p className="text-xs text-gray-400 font-medium">
          EV Charging Demand <span className="text-gray-500">(Next 6 Months)</span>
        </p>
      </div>

      {/* Metric & Demand Bar */}
      <div className="flex items-end justify-between gap-4 my-2">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-400 tracking-tight">
              {overallDemand}%
            </span>
          </div>
          <div className="mt-1">
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
              overallDemand > 0
                ? 'bg-amber-950/80 text-amber-300 border-amber-500/40'
                : 'bg-gray-800 text-gray-400 border-gray-700'
            }`}>
              {status}
            </span>
          </div>
        </div>

        {/* Mini Bar Chart */}
        <div className="flex items-end gap-2 h-20 flex-1 justify-end">
          {bars.map((bar, idx) => {
            const heightPercent = bar.value > 0 ? `${bar.value}%` : '4px';
            return (
              <div key={idx} className="flex flex-col items-center gap-1 w-6">
                <div className="w-full bg-white/[0.04] rounded-t-sm h-16 flex items-end justify-center relative overflow-hidden group">
                  <div
                    style={{ height: heightPercent }}
                    className={`w-full rounded-t-sm transition-all duration-700 ${
                      bar.value > 0
                        ? 'bg-gradient-to-t from-amber-600 via-amber-500 to-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.5)]'
                        : 'bg-gray-800'
                    }`}
                  />
                  {bar.value > 0 && (
                    <div className="absolute -top-7 hidden group-hover:flex bg-black/90 text-amber-300 text-[10px] px-1.5 py-0.5 rounded border border-amber-500/40 z-20">
                      {bar.value}%
                    </div>
                  )}
                </div>
                <span className="text-[9px] text-gray-500 font-medium">{bar.month}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
