import React, { useState, useRef } from 'react';
import { 
  User, 
  ShieldCheck, 
  Mail, 
  Phone, 
  MapPin, 
  Building2, 
  Zap, 
  Car, 
  Cpu, 
  Save, 
  CheckCircle2, 
  ArrowLeft, 
  Sparkles, 
  Camera, 
  Key, 
  Database,
  Compass,
  BadgeCheck,
  Upload,
  Image as ImageIcon,
  Link as LinkIcon,
  X,
  Check,
  Trash2,
  RefreshCw,
  Edit3
} from 'lucide-react';

export default function ProfileView({ 
  profile, 
  onSaveProfile, 
  onBackToDashboard, 
  userLocation,
  facilitiesCount = 66 
}) {
  const [formData, setFormData] = useState({
    name: profile?.name || 'Darshan R',
    role: profile?.role || 'Senior Smart City Operations Director',
    designation: profile?.designation || 'Bengaluru BBMP Admin',
    department: profile?.department || 'BBMP & BESCOM Smart Mobility Command',
    badgeId: profile?.badgeId || 'KA-BBMP-2026-EV09',
    email: profile?.email || 'admin.smartcity@bbmp.gov.in',
    phone: profile?.phone || '+91 98450 12345',
    officeLocation: profile?.officeLocation || 'BBMP Head Office, Corporation Circle, Nrupathunga Rd, Bengaluru',
    homeLocality: profile?.homeLocality || 'Indiranagar, Bengaluru',
    avatar: profile?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
    evModel: profile?.evVehicle?.model || 'Tata Nexon EV Max',
    evBattery: profile?.evVehicle?.battery || '40.5 kWh (Lithium-ion)',
    evPort: profile?.evVehicle?.port || 'CCS2 Fast DC & Type 2 AC',
    evFavorite: profile?.evVehicle?.favoriteStation || 'BESCOM Indiranagar Hub',
    defaultAlgo: profile?.algorithmPreferences?.defaultAlgo || '2D Spatial KD-Tree',
    defaultMode: profile?.algorithmPreferences?.defaultMode || 'Balanced Best',
    defaultMap: profile?.algorithmPreferences?.defaultMap || 'Google Maps Roadmap',
  });

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showAvatarPresets, setShowAvatarPresets] = useState(false);

  // Edit / Custom Photo Modal States
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [tempAvatar, setTempAvatar] = useState(formData.avatar);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);
  const fileInputRef = useRef(null);

  const AVATAR_PRESETS = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80',
  ];

  // Process user's uploaded local photo: center crops to 1:1 square & compresses
  const processImageFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (PNG, JPG, JPEG, WEBP).');
      return;
    }

    setProcessingImage(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const MAX_SIZE = 512;
          let width = img.width;
          let height = img.height;

          // Square center crop math
          let sx = 0, sy = 0, sSize = Math.min(width, height);
          if (width > height) {
            sx = (width - height) / 2;
          } else {
            sy = (height - width) / 2;
          }

          canvas.width = MAX_SIZE;
          canvas.height = MAX_SIZE;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, sx, sy, sSize, sSize, 0, 0, MAX_SIZE, MAX_SIZE);

          const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
          setTempAvatar(dataUrl);
        } catch (err) {
          console.error('Canvas processing error:', err);
          setTempAvatar(event.target.result);
        } finally {
          setProcessingImage(false);
        }
      };
      img.onerror = () => {
        setProcessingImage(false);
        alert('Could not decode the selected image file. Please try another image.');
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleOpenImageModal = () => {
    setTempAvatar(formData.avatar);
    setImageUrlInput('');
    setIsImageModalOpen(true);
  };

  const handleApplyImage = async () => {
    if (!tempAvatar) return;
    const updated = { ...formData, avatar: tempAvatar };
    setFormData(updated);
    setIsImageModalOpen(false);

    // Auto save to MongoDB immediately so the user doesn't have to scroll
    if (onSaveProfile) {
      try {
        setSaving(true);
        await onSaveProfile({
          name: updated.name,
          role: updated.role,
          designation: updated.designation,
          department: updated.department,
          badgeId: updated.badgeId,
          email: updated.email,
          phone: updated.phone,
          officeLocation: updated.officeLocation,
          homeLocality: updated.homeLocality,
          avatar: tempAvatar,
          evVehicle: {
            model: updated.evModel,
            battery: updated.evBattery,
            port: updated.evPort,
            favoriteStation: updated.evFavorite,
          },
          algorithmPreferences: {
            defaultAlgo: updated.defaultAlgo,
            defaultMode: updated.defaultMode,
            defaultMap: updated.defaultMap,
          },
        });
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4000);
      } catch (err) {
        console.error('Failed to auto-save new photo:', err);
      } finally {
        setSaving(false);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);

    const updatedProfile = {
      name: formData.name,
      role: formData.role,
      designation: formData.designation,
      department: formData.department,
      badgeId: formData.badgeId,
      email: formData.email,
      phone: formData.phone,
      officeLocation: formData.officeLocation,
      homeLocality: formData.homeLocality,
      avatar: formData.avatar,
      evVehicle: {
        model: formData.evModel,
        battery: formData.evBattery,
        port: formData.evPort,
        favoriteStation: formData.evFavorite,
      },
      algorithmPreferences: {
        defaultAlgo: formData.defaultAlgo,
        defaultMode: formData.defaultMode,
        defaultMap: formData.defaultMap,
      },
    };

    try {
      if (onSaveProfile) {
        await onSaveProfile(updatedProfile);
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      alert('Error saving profile: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-fade-in pb-10">
      {/* Top Breadcrumb & Return Action */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBackToDashboard}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-black/60 hover:bg-black/90 border border-white/10 text-xs font-semibold text-gray-300 hover:text-white transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>← Back to City Dashboard</span>
        </button>

        <span className="text-xs text-amber-400 font-semibold flex items-center gap-1.5 font-['Noto_Sans_Kannada']">
          <span>ನಮ್ಮ ಬೆಂಗಳೂರು</span>
          <span className="text-gray-600">•</span>
          <span className="text-gray-400 font-sans">Official Administrator Profile</span>
        </span>
      </div>

      {/* Success Notification Banner */}
      {saveSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-semibold flex items-center gap-2.5 shadow-lg animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>Profile details successfully updated and saved to MongoDB database!</span>
        </div>
      )}

      {/* Hero Profile Identity Card */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-amber-500/30 bg-gradient-to-br from-[#181d2a] via-[#121622] to-[#0c0f17] shadow-2xl p-6 sm:p-8 group">
        {/* Ambient Vidhana Soudha silhouette background */}
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-15 pointer-events-none"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=1600&q=80')`,
            filter: 'contrast(1.2)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d1017] via-[#0d1017]/85 to-transparent pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6">
          {/* Avatar with Status Beacon & Edit Image Launcher */}
          <div className="flex flex-col items-center">
            <div 
              onClick={handleOpenImageModal}
              className="relative group/avatar cursor-pointer"
              title="Click to edit or upload your custom photo"
            >
              <img
                src={formData.avatar}
                alt={formData.name}
                className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl object-cover border-4 border-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.35)] group-hover/avatar:border-amber-300 transition"
              />
              <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-emerald-500 border-4 border-[#0c0f17] shadow-md"></span>

              <div className="absolute inset-0 rounded-3xl bg-black/60 opacity-0 group-hover/avatar:opacity-100 transition flex flex-col items-center justify-center gap-1 text-white text-xs font-bold">
                <Camera className="w-5 h-5 text-amber-300 animate-bounce" />
                <span>Edit Photo</span>
              </div>
            </div>

            {/* Direct Edit / Upload Image Button */}
            <button
              type="button"
              onClick={handleOpenImageModal}
              className="mt-3 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 via-red-600/20 to-amber-500/20 hover:from-amber-500/30 hover:to-red-600/30 border border-amber-500/40 text-amber-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition shadow-md cursor-pointer group"
            >
              <Camera className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition" />
              <span>Edit / Upload Photo</span>
            </button>
          </div>

          {/* User Name & Badges */}
          <div className="flex-1 text-center md:text-left space-y-2">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="px-3 py-1 rounded-full text-[11px] font-extrabold bg-gradient-to-r from-red-600 to-amber-600 text-white shadow-md uppercase tracking-wider flex items-center gap-1">
                <BadgeCheck className="w-3.5 h-3.5" />
                <span>Super Administrator</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-500/30">
                Verified Civic Officer
              </span>
              <span className="text-xs text-amber-400 font-mono font-bold">
                ID: {formData.badgeId}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {formData.name}
            </h1>

            <p className="text-sm font-semibold text-amber-300/90 flex items-center justify-center md:justify-start gap-2">
              <Building2 className="w-4 h-4 text-amber-400" />
              <span>{formData.role}</span>
            </p>

            <p className="text-xs text-gray-400 max-w-xl">
              {formData.department} • Government of Karnataka
            </p>

            {/* Live Stats Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3">
              <div className="p-2.5 rounded-xl bg-black/50 border border-white/5 text-center md:text-left">
                <span className="text-[10px] text-gray-500 block uppercase font-bold">EV Grid Nodes</span>
                <span className="text-base font-extrabold text-amber-400">{facilitiesCount} Stations</span>
              </div>
              <div className="p-2.5 rounded-xl bg-black/50 border border-white/5 text-center md:text-left">
                <span className="text-[10px] text-gray-500 block uppercase font-bold">BBMP Wards</span>
                <span className="text-base font-extrabold text-white">198 Wards</span>
              </div>
              <div className="p-2.5 rounded-xl bg-black/50 border border-white/5 text-center md:text-left">
                <span className="text-[10px] text-gray-500 block uppercase font-bold">Avg Traffic Speed</span>
                <span className="text-base font-extrabold text-emerald-400">24 km/h</span>
              </div>
              <div className="p-2.5 rounded-xl bg-black/50 border border-white/5 text-center md:text-left">
                <span className="text-[10px] text-gray-500 block uppercase font-bold">Current Location</span>
                <span className="text-xs font-extrabold text-sky-400 truncate block">
                  {userLocation?.isGPS ? 'Live GPS Active' : 'Bengaluru Central'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Profile Details Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Card 1: Official & Administrative Credentials */}
          <div className="glass-panel rounded-2xl p-5 border border-white/[0.08] bg-[#0f131c]/95 shadow-xl space-y-4">
            <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3">
              <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-white tracking-wide uppercase">
                Official Administrative Information
              </h3>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-400 font-semibold mb-1">Full Official Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 font-medium"
                />
              </div>

              <div>
                <label className="block text-gray-400 font-semibold mb-1">Designation & Role</label>
                <input
                  type="text"
                  required
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-400 font-semibold mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-gray-400 font-semibold mb-1">Official Mobile</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-400 font-semibold mb-1">Official Department</label>
                <input
                  type="text"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 font-medium"
                />
              </div>

              <div>
                <label className="block text-gray-400 font-semibold mb-1">Office Location</label>
                <input
                  type="text"
                  value={formData.officeLocation}
                  onChange={(e) => setFormData({ ...formData, officeLocation: e.target.value })}
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 font-medium"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Electric Vehicle & Commuter Profile */}
          <div className="glass-panel rounded-2xl p-5 border border-white/[0.08] bg-[#0f131c]/95 shadow-xl space-y-4">
            <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3">
              <div className="p-1.5 rounded-lg bg-red-500/10 text-red-400">
                <Car className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-white tracking-wide uppercase">
                My Electric Vehicle Profile & Charging
              </h3>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-400 font-semibold mb-1">Primary EV Model</label>
                  <input
                    type="text"
                    value={formData.evModel}
                    onChange={(e) => setFormData({ ...formData, evModel: e.target.value })}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-gray-400 font-semibold mb-1">Battery Capacity</label>
                  <input
                    type="text"
                    value={formData.evBattery}
                    onChange={(e) => setFormData({ ...formData, evBattery: e.target.value })}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-400 font-semibold mb-1">Charging Connector Standard</label>
                <select
                  value={formData.evPort}
                  onChange={(e) => setFormData({ ...formData, evPort: e.target.value })}
                  className="w-full bg-[#161a24] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 font-medium"
                >
                  <option value="CCS2 Fast DC & Type 2 AC">CCS2 Fast DC (50kW+) & Type 2 AC (Standard)</option>
                  <option value="Bharat DC001 (15kW)">Bharat DC001 Fast (15kW)</option>
                  <option value="CHAdeMO / Type 2">CHAdeMO / Type 2 AC</option>
                  <option value="AC Slow 3.3kW (16A)">AC Slow 3.3kW (16A Socket)</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-400 font-semibold mb-1">Home / Preferred Neighborhood</label>
                <input
                  type="text"
                  value={formData.homeLocality}
                  onChange={(e) => setFormData({ ...formData, homeLocality: e.target.value })}
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 font-medium"
                />
              </div>

              <div>
                <label className="block text-gray-400 font-semibold mb-1">Favorite Frequent EV Hub</label>
                <input
                  type="text"
                  value={formData.evFavorite}
                  onChange={(e) => setFormData({ ...formData, evFavorite: e.target.value })}
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 font-medium"
                />
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between">
                <div>
                  <span className="text-gray-300 font-bold block">Live Geolocation (GPS)</span>
                  <span className="text-[10px] text-gray-500">Auto-calculates distance from your coordinates</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-950/80 text-sky-400 border border-sky-500/40">
                  {userLocation?.isGPS ? 'GPS Active' : 'Ready'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Smart City System & Algorithm Preferences */}
        <div className="glass-panel rounded-2xl p-5 border border-white/[0.08] bg-[#0f131c]/95 shadow-xl space-y-4">
          <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
              <Cpu className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-white tracking-wide uppercase">
              Smart City Algorithms & System Preferences
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-gray-400 font-semibold mb-1">Primary Search Algorithm</label>
              <select
                value={formData.defaultAlgo}
                onChange={(e) => setFormData({ ...formData, defaultAlgo: e.target.value })}
                className="w-full bg-[#161a24] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 font-medium"
              >
                <option value="2D Spatial KD-Tree">2D Spatial KD-Tree (Branch-and-Bound O(log N))</option>
                <option value="Dijkstra Shortest Path">Dijkstra Shortest Path</option>
                <option value="A* Heuristic Graph">A* Heuristic Graph Search</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-400 font-semibold mb-1">Default Optimization Heuristic</label>
              <select
                value={formData.defaultMode}
                onChange={(e) => setFormData({ ...formData, defaultMode: e.target.value })}
                className="w-full bg-[#161a24] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 font-medium"
              >
                <option value="Balanced Best">⚖️ Balanced Best (Distance + Speed + Rating)</option>
                <option value="Fastest Charging First">⚡ Fastest Charging First (50kW+ DC)</option>
                <option value="Nearest Distance First">📍 Nearest Distance First</option>
                <option value="Top Rated">⭐ Top Reliability Rating</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-400 font-semibold mb-1">Default Map Layer</label>
              <select
                value={formData.defaultMap}
                onChange={(e) => setFormData({ ...formData, defaultMap: e.target.value })}
                className="w-full bg-[#161a24] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 font-medium"
              >
                <option value="Google Maps Roadmap">🗺️ Google Maps Roadmap</option>
                <option value="Google Hybrid">🛰️ Google Maps Hybrid</option>
                <option value="Dark Satellite">🌌 Dark Satellite</option>
              </select>
            </div>
          </div>
        </div>

        {/* Action Buttons Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span>Profile stored securely in MongoDB (`bengaluru_smart.userprofiles`)</span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-semibold transition"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-gradient-to-r from-red-600 via-amber-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-extrabold text-xs shadow-[0_0_20px_rgba(245,158,11,0.35)] flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save All Profile Details'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* EDIT & CUSTOM IMAGE UPLOADER MODAL */}
      {isImageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-lg bg-[#111520] border-2 border-amber-500/40 rounded-3xl p-6 shadow-2xl space-y-5 text-gray-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-gradient-to-br from-amber-500/20 to-red-500/20 border border-amber-500/30 text-amber-400">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Edit Profile Photo</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium">Custom Upload</span>
                  </h3>
                  <p className="text-xs text-gray-400">Upload your own photo or enter an image link</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setIsImageModalOpen(false)}
                className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Preview Area */}
            <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-black/50 border border-white/10">
              <div className="relative shrink-0">
                <img
                  src={tempAvatar || formData.avatar}
                  alt="Preview"
                  className="w-24 h-24 rounded-2xl object-cover border-2 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.35)]"
                />
                <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#111520]"></span>
              </div>
              <div className="flex-1 text-center sm:text-left space-y-1">
                <span className="text-xs font-bold text-amber-300 flex items-center justify-center sm:justify-start gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Real-time Preview</span>
                </span>
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  This photo will appear on your Administrator Badge and in the top-right header across the dashboard.
                </p>
              </div>
            </div>

            {/* Upload from Computer Zone */}
            <div 
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) processImageFile(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`p-6 rounded-2xl border-2 border-dashed transition flex flex-col items-center justify-center text-center gap-2 cursor-pointer ${
                isDragging 
                  ? 'border-amber-400 bg-amber-500/10' 
                  : 'border-white/20 hover:border-amber-400/70 bg-white/[0.02] hover:bg-white/[0.05]'
              }`}
            >
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processImageFile(file);
                }}
              />
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500/20 to-red-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-md">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  {processingImage ? 'Processing & Optimizing Image...' : 'Click to Browse File or Drag & Drop'}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  Choose any photo from your device (PNG, JPG, JPEG, WEBP)
                </p>
              </div>
            </div>

            {/* Paste URL Option */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-gray-300">Or Paste Image Link (URL)</label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <LinkIcon className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    placeholder="https://example.com/my-photo.jpg"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    className="w-full bg-black/60 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400 font-medium"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (imageUrlInput.trim()) {
                      setTempAvatar(imageUrlInput.trim());
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition cursor-pointer"
                >
                  Load
                </button>
              </div>
            </div>

            {/* Preset Avatars Bar */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-gray-400">Sample Avatars</span>
              <div className="flex items-center gap-2 overflow-x-auto py-1">
                {AVATAR_PRESETS.map((url, i) => (
                  <img
                    key={i}
                    src={url}
                    alt={`Preset ${i + 1}`}
                    onClick={() => setTempAvatar(url)}
                    className={`w-9 h-9 rounded-xl object-cover cursor-pointer transition transform hover:scale-110 border-2 ${
                      tempAvatar === url ? 'border-amber-400 ring-2 ring-amber-400/50' : 'border-white/20'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between border-t border-white/10 pt-4 gap-3">
              <button
                type="button"
                onClick={() => {
                  setTempAvatar('https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80');
                }}
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-400 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsImageModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleApplyImage}
                  disabled={processingImage}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-red-600 via-amber-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-bold text-xs shadow-lg flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Use This Photo</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
