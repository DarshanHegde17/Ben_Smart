import React from 'react';
import { Car } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function TrafficChart({ trafficRecords }) {
  const hasData = trafficRecords && trafficRecords.length > 0;

  const defaultData = [
    { timeSlot: '6AM', congestionLevel: 0 },
    { timeSlot: '9AM', congestionLevel: 0 },
    { timeSlot: '12PM', congestionLevel: 0 },
    { timeSlot: '3PM', congestionLevel: 0 },
    { timeSlot: '6PM', congestionLevel: 0 },
    { timeSlot: '9PM', congestionLevel: 0 },
  ];

  const data = hasData ? trafficRecords : defaultData;

  const peakRecord = hasData 
    ? [...trafficRecords].sort((a, b) => b.congestionLevel - a.congestionLevel)[0]
    : null;

  return (
    <div className="glass-panel rounded-2xl p-4 border border-white/[0.08] bg-[#0d1017]/95 shadow-xl flex flex-col justify-between h-[210px]">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-lg bg-red-500/10 text-red-400">
            <Car className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-white tracking-wide">
            Traffic Analysis
          </h3>
        </div>

        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
          hasData && peakRecord?.congestionLevel > 50
            ? 'bg-red-950/80 text-red-400 border-red-500/40 animate-pulse'
            : 'bg-gray-800 text-gray-400 border-gray-700'
        }`}>
          {hasData ? (peakRecord?.status || 'Active') : '0 (No Data)'}
        </span>
      </div>

      {/* Chart */}
      <div className="w-full h-36">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
            <defs>
              <linearGradient id="trafficGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="timeSlot"
              stroke="#64748b"
              fontSize={10}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#64748b"
              fontSize={9}
              tickLine={false}
              axisLine={false}
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-black/90 border border-red-500/40 p-2 rounded-lg text-xs shadow-xl">
                      <p className="text-gray-400 font-semibold">{payload[0].payload.timeSlot}</p>
                      <p className="text-red-400 font-bold">Congestion: {payload[0].value}%</p>
                      {payload[0].payload.avgSpeed && (
                        <p className="text-gray-300">Avg Speed: {payload[0].payload.avgSpeed} km/h</p>
                      )}
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="congestionLevel"
              stroke="#f59e0b"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#trafficGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
