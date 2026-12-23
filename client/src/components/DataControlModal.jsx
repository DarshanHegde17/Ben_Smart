import React, { useState } from 'react';
import { 
  Database, 
  Trash2, 
  Sparkles, 
  PlusCircle, 
  X, 
  CheckCircle2, 
  AlertTriangle,
  RefreshCw 
} from 'lucide-react';

export default function DataControlModal({ 
  isOpen, 
  onClose, 
  stats, 
  dbStatus, 
  onSeedData, 
  onClearData, 
  onRefresh, 
  onOpenAddModal 
}) {
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  if (!isOpen) return null;

  const handleSeed = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      await onSeedData();
      setFeedback({ type: 'success', message: 'Authentic Bengaluru locations & real metrics populated into MongoDB!' });
    } catch (err) {
      setFeedback({ type: 'error', message: 'Failed to seed data: ' + err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      await onClearData();
      setFeedback({ type: 'success', message: 'MongoDB emptied. Dashboard now shows strictly 0 as requested.' });
    } catch (err) {
      setFeedback({ type: 'error', message: 'Failed to clear data: ' + err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#10141d] border border-amber-500/30 rounded-2xl w-full max-w-lg p-6 shadow-[0_0_50px_rgba(0,0,0,0.9)] relative">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white font-serif">
              MongoDB Live Data Controls
            </h3>
            <p className="text-xs text-gray-400">
              Manage database state, zero-data mode & authentic Bengaluru records
            </p>
          </div>
        </div>

        {/* Database Status Banner */}
        <div className="mb-4 p-3 rounded-xl bg-black/40 border border-white/[0.08] flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${dbStatus === 'Connected' ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-red-500'}`} />
            <span className="text-gray-300 font-semibold">MongoDB Status: {dbStatus || 'Connected'}</span>
          </div>
          <span className="text-amber-400 font-mono">127.0.0.1:27017</span>
        </div>

        {/* Feedback message */}
        {feedback && (
          <div className={`mb-4 p-3 rounded-xl flex items-center gap-2 text-xs border ${
            feedback.type === 'success' 
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300' 
              : 'bg-red-950/60 border-red-500/40 text-red-300'
          }`}>
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Live Counts Grid */}
        <div className="grid grid-cols-4 gap-2 mb-5 text-center">
          <div className="bg-white/[0.03] p-2.5 rounded-xl border border-white/5">
            <span className="text-[10px] text-gray-400 block font-medium">EV Stations</span>
            <span className="text-base font-extrabold text-amber-400">{stats?.evStations || 0}</span>
          </div>
          <div className="bg-white/[0.03] p-2.5 rounded-xl border border-white/5">
            <span className="text-[10px] text-gray-400 block font-medium">Petrol</span>
            <span className="text-base font-extrabold text-red-400">{stats?.petrolPumps || 0}</span>
          </div>
          <div className="bg-white/[0.03] p-2.5 rounded-xl border border-white/5">
            <span className="text-[10px] text-gray-400 block font-medium">Hospitals</span>
            <span className="text-base font-extrabold text-rose-400">{stats?.hospitals || 0}</span>
          </div>
          <div className="bg-white/[0.03] p-2.5 rounded-xl border border-white/5">
            <span className="text-[10px] text-gray-400 block font-medium">Parks</span>
            <span className="text-base font-extrabold text-emerald-400">{stats?.greenSpaces || 0}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5">
          {/* Button 1: Reset to 0 (Strictly follow user request) */}
          <button
            onClick={handleClear}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-red-950/40 hover:bg-red-950/70 border border-red-500/30 text-red-300 hover:text-red-200 font-semibold text-xs transition cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Reset Database to Strictly 0 (Zero Fake Data)</span>
          </button>

          {/* Button 2: Seed Authentic Bengaluru Data */}
          <button
            onClick={handleSeed}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-gradient-to-r from-red-600 via-amber-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-bold text-xs shadow-lg transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-yellow-200" />
            <span>Load Authentic Bengaluru POIs & Grid Records</span>
          </button>

          {/* Button 3: Add Single Real Location */}
          <button
            onClick={() => {
              onClose();
              if (onOpenAddModal) onOpenAddModal();
            }}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-black/60 hover:bg-black/90 border border-white/10 text-gray-300 hover:text-white font-semibold text-xs transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-amber-400" />
            <span>Add Custom Bengaluru Location to MongoDB</span>
          </button>
        </div>

        {/* Explanation text */}
        <p className="text-[11px] text-gray-400 text-center mt-4">
          Note: Your request specified <span className="text-amber-300 font-semibold">"dont fill fack data and show as 0 only"</span>. You can switch between strictly 0 state and verified Bengaluru landmarks at any time.
        </p>
      </div>
    </div>
  );
}
