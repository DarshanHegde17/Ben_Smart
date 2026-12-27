import React, { useMemo, useState } from 'react';
import {
  History,
  Search,
  Zap,
  Fuel,
  Cpu,
  Navigation,
  MapPin,
  Trash2,
  Clock,
  ArrowUpRight,
  Database,
  Filter
} from 'lucide-react';

const CATEGORY_META = {
  ev: {
    label: 'EV Search',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    icon: Zap,
  },
  dsa: {
    label: 'Best DSA Search',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    icon: Cpu,
  },
  petrol: {
    label: 'Petrol Search',
    badgeClass: 'bg-red-500/15 text-red-300 border-red-500/35',
    icon: Fuel,
  },
  route: {
    label: 'Route & Map',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    icon: Navigation,
  },
  general: {
    label: 'General Search',
    badgeClass: 'bg-white/10 text-gray-300 border-white/20',
    icon: Search,
  },
};

function formatTimestamp(value) {
  if (!value) return 'Just now';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recently';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function SearchHistoryView({
  history = [],
  onDeleteItem,
  onClearAll,
  onReplaySearch,
  onBackToDashboard,
}) {
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [filterText, setFilterText] = useState('');

  const counts = useMemo(() => {
    const map = { all: history.length, ev: 0, dsa: 0, petrol: 0, route: 0 };
    history.forEach((item) => {
      if (map[item.category] !== undefined) {
        map[item.category] += 1;
      }
    });
    return map;
  }, [history]);

  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
      const q = filterText.trim().toLowerCase();
      if (!q) return matchesCat;
      const haystack = [
        item.query,
        item.resultName,
        item.resultArea,
        item.category,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return matchesCat && haystack.includes(q);
    });
  }, [history, categoryFilter, filterText]);

  return (
    <div className="space-y-5 animate-fade-in pb-10">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-[#141825] via-[#10141e] to-[#0c0f17] border border-amber-500/25 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500/20 to-red-600/20 border border-amber-500/35 text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.2)]">
            <History className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl md:text-2xl font-extrabold text-white tracking-wide font-serif">
                Search History
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                {history.length} Logged
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              Every EV Station search, Best DSA lookup, Petrol Pump filter, and Google Route lookup saved automatically
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-gray-300 hover:text-white transition cursor-pointer"
          >
            ← Back to Dashboard
          </button>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600/20 hover:bg-red-600/35 border border-red-500/40 text-xs font-bold text-red-300 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Bar + Search Filter */}
      <div className="glass-panel rounded-2xl p-4 border border-white/[0.08] bg-[#0f131c]/95 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5 text-amber-400" />
            <span>Type:</span>
          </span>
          {[
            { id: 'all', label: `All (${counts.all})` },
            { id: 'ev', label: `EV Stations (${counts.ev})` },
            { id: 'dsa', label: `Best DSA (${counts.dsa})` },
            { id: 'petrol', label: `Petrol Pumps (${counts.petrol})` },
            { id: 'route', label: `Routes & Map (${counts.route})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                categoryFilter === tab.id
                  ? 'bg-gradient-to-r from-red-600 to-amber-600 text-white shadow-md'
                  : 'bg-black/50 text-gray-400 hover:text-white border border-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter your search history..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="w-full bg-black/60 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>

      {/* History List */}
      <div className="glass-panel rounded-2xl border border-white/[0.08] bg-[#0d1017]/95 shadow-2xl overflow-hidden">
        {filteredHistory.length > 0 ? (
          <div className="divide-y divide-white/[0.06]">
            {filteredHistory.map((item, idx) => {
              const meta = CATEGORY_META[item.category] || CATEGORY_META.general;
              const Icon = meta.icon;
              return (
                <div
                  key={item._id || `${item.query}-${item.createdAt}-${idx}`}
                  className="p-4 hover:bg-white/[0.03] transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`p-2 rounded-xl border shrink-0 ${meta.badgeClass}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border uppercase tracking-wider ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                        <span className="text-[11px] text-gray-400 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-gray-500" />
                          <span>{formatTimestamp(item.createdAt)}</span>
                        </span>
                        {typeof item.distanceKm === 'number' && (
                          <span className="text-[11px] font-bold text-sky-300">
                            • {item.distanceKm} km
                          </span>
                        )}
                      </div>

                      <h4 className="text-sm font-bold text-white truncate">
                        {item.query}
                      </h4>

                      {(item.resultName || item.resultArea) && (
                        <p className="text-xs text-gray-400 truncate flex items-center gap-1.5">
                          <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                          <span>
                            {item.resultName}
                            {item.resultName && item.resultArea ? ' • ' : ''}
                            {item.resultArea}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => onReplaySearch?.(item)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-xs font-bold text-amber-300 transition cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteItem?.(item)}
                      className="p-2 rounded-xl bg-white/5 hover:bg-red-600/25 border border-white/10 hover:border-red-500/40 text-gray-400 hover:text-red-300 transition cursor-pointer"
                      title="Delete from history"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-16 px-6 text-center space-y-2.5">
            <History className="w-12 h-12 text-gray-600 mx-auto" />
            <h3 className="text-base font-bold text-gray-200">
              {history.length === 0 ? 'No Search History Yet' : 'No Matching Searches Found'}
            </h3>
            <p className="text-xs text-gray-400 max-w-md mx-auto">
              {history.length === 0
                ? 'Search for EV charging stations, run the Best DSA station finder, filter Petrol Pumps, or inspect a station route—everything will automatically appear here.'
                : 'Try changing the category filter or clearing the search box.'}
            </p>
          </div>
        )}

        <div className="px-4 py-2.5 bg-black/40 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-gray-500">
          <span className="flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span>Synced with MongoDB (`bengaluru_smart.searchhistories`)</span>
          </span>
          <span>Showing {filteredHistory.length} of {history.length} searches</span>
        </div>
      </div>
    </div>
  );
}
