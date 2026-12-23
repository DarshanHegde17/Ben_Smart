import React from 'react';
import { 
  LayoutDashboard, 
  MapPin,
  Zap, 
  Fuel, 
  Navigation2, 
  Bus, 
  HeartPulse, 
  Trees, 
  BrainCircuit, 
  Info,
  Heart,
  User
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, onCategorySelect }) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, category: 'all' },
    { id: 'nearby', label: 'Nearby Places', icon: MapPin, category: 'all' },
    { id: 'ev', label: 'EV Stations', icon: Zap, category: 'ev' },
    { id: 'petrol', label: 'Petrol Pumps', icon: Fuel, category: 'petrol' },
    { id: 'traffic', label: 'Traffic', icon: Navigation2, category: 'traffic' },
    { id: 'transport', label: 'Public Transport', icon: Bus, category: 'metro' },
    { id: 'hospitals', label: 'Hospitals', icon: HeartPulse, category: 'hospital' },
    { id: 'parks', label: 'Parks & Places', icon: Trees, category: 'park' },
    { id: 'ml', label: 'ML Insights', icon: BrainCircuit, category: 'all' },
    { id: 'profile', label: 'Admin Profile', icon: User, category: 'profile' },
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
          {/* Vidhana Soudha Golden Crest Icon */}
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/20 to-red-600/20 border border-amber-500/30 flex items-center justify-center mb-3 shadow-[0_0_25px_rgba(245,158,11,0.25)]">
            <svg viewBox="0 0 64 64" className="w-11 h-11 text-amber-400 fill-current drop-shadow-md">
              <path d="M32 4 L36 12 L28 12 Z M31 12 H33 V16 H31 Z" />
              <path d="M22 16 H42 C42 16 44 20 44 24 H20 C20 20 22 16 22 16 Z" />
              <path d="M12 24 L52 24 L50 28 L14 28 Z" fill="#f59e0b" />
              <path d="M16 28 H20 V48 H16 Z M24 28 H28 V48 H24 Z M30 28 H34 V48 H30 Z M36 28 H40 V48 H36 Z M44 28 H48 V48 H44 Z" />
              <path d="M10 48 H54 V56 H10 Z" fill="#d97706" />
              <rect x="26" y="38" width="12" height="10" rx="6" fill="#dc2626" />
            </svg>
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
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Heritage Illustration & Pride Badge */}
      <div className="p-4 border-t border-amber-900/20 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col items-center text-center">
        {/* Vidhana Soudha Architectural Silhouette in Gold */}
        <svg viewBox="0 0 200 60" className="w-44 h-12 text-amber-500/40 fill-current mb-2">
          <path d="M100 2 L103 8 L97 8 Z M99 8 H101 V12 H99 Z" />
          <path d="M92 12 H108 C108 12 110 16 110 20 H90 C90 16 92 12 92 12 Z" />
          <path d="M50 20 H150 V24 H50 Z" />
          <path d="M60 24 H64 V45 H60 Z M70 24 H74 V45 H70 Z M80 24 H84 V45 H80 Z M90 24 H94 V45 H90 Z M106 24 H110 V45 H106 Z M116 24 H120 V45 H116 Z M126 24 H130 V45 H126 Z M136 24 H140 V45 H136 Z" />
          <path d="M40 45 H160 V52 H40 Z" />
          <path d="M20 52 H180 V56 H20 Z" />
        </svg>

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
