import React from 'react';
import { 
  LayoutDashboard, 
  Zap, 
  Fuel, 
  History,
  Info,
  Heart,
  User
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, onCategorySelect, searchHistoryCount = 0 }) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, category: 'all' },
    { id: 'ev', label: 'EV Stations', icon: Zap, category: 'ev' },
    { id: 'petrol', label: 'Petrol Pumps', icon: Fuel, category: 'petrol' },
    { id: 'history', label: 'Search History', icon: History, category: 'history', badge: searchHistoryCount },
    { id: 'profile', label: 'Profile', icon: User, category: 'profile' },
    { id: 'about', label: 'About', icon: Info, category: 'all' },
  ];

  const handleNavClick = (item) => {
    setActiveTab(item.id);
    if (onCategorySelect && item.category) {
      onCategorySelect(item.category);
    }
  };

  return (
    <aside className="w-64 min-w-[16rem] bg-[#0c0f17] border-r border-amber-900/20 flex flex-col justify-between select-none shadow-2xl z-20">
      {/* Brand Header */}
      <div>
        <div className="p-5 border-b border-amber-900/20 flex flex-col items-center text-center">
          {/* Real Vidhana Soudha photo mark */}
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/20 to-red-600/20 border border-amber-500/30 flex items-center justify-center mb-3 shadow-[0_0_25px_rgba(245,158,11,0.25)]">
            <img
              src="https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=256&q=80"
              alt="Vidhana Soudha, Bengaluru"
              className="h-full w-full rounded-2xl object-cover"
              title="Vidhana Soudha, Bengaluru"
            />
          </div>

          <h1 className="text-xl font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-400 to-amber-100 font-serif uppercase">
            Bengaluru Smart
          </h1>
          <p className="text-xs text-amber-500/90 font-medium mt-1 font-['Noto_Sans_Kannada']">
            ನಮ್ಮ ಬೆಂಗಳೂರು - ನಮ್ಮ ಹೆಮ್ಮೆ
          </p>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item)}
                className={`w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-red-600 via-red-700 to-amber-700 text-white shadow-[0_4px_18px_rgba(220,38,38,0.45)] border-l-4 border-amber-400 font-semibold translate-x-1'
                    : 'text-gray-400 hover:text-amber-200 hover:bg-white/[0.04]'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-300' : 'text-gray-400'}`} />
                <span className="flex-1 text-left">{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isActive ? 'bg-black/35 text-amber-200' : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Heritage Real Logo & Pride Badge */}
      <div className="p-4 border-t border-amber-900/20 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col items-center text-center">
        {/* Real Bengaluru Heritage Landmark Logo (Bengaluru Palace) */}
        <div className="relative w-44 h-16 rounded-xl overflow-hidden border border-amber-500/35 bg-gradient-to-br from-amber-500/15 to-red-600/15 mb-2.5 shadow-[0_0_22px_rgba(245,158,11,0.28)] group">
          <img
            src="https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Bangalore_Mysore_Maharaja_Palace.jpg/960px-Bangalore_Mysore_Maharaja_Palace.jpg"
            onError={(e) => {
              e.currentTarget.src = '/namma-karnataka-transparent.png';
            }}
            alt="Bengaluru Palace Heritage Emblem"
            className="w-full h-full object-cover brightness-95 contrast-110 transition-transform duration-500 group-hover:scale-105"
            title="Bengaluru Palace • Our City, Our Pride"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-amber-500/10" />
        </div>

        <p className="text-amber-300 font-semibold text-sm tracking-wide flex items-center justify-center gap-1.5 italic font-serif">
          Our City, Our Pride. <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500 inline animate-pulse" />
        </p>

        {/* Karnataka Flag Dual Colors Ribbon (Yellow Top, Red Bottom) */}
        <div className="w-28 h-1.5 rounded-full mt-2.5 overflow-hidden flex shadow-[0_0_12px_rgba(245,158,11,0.5)]">
          <div className="w-1/2 h-full bg-amber-400"></div>
          <div className="w-1/2 h-full bg-red-600"></div>
        </div>
      </div>
    </aside>
  );
}
