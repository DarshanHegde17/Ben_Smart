import React, { useEffect, useState } from 'react';
import {
  Info,
  Phone,
  HelpCircle,
  MessageSquarePlus,
  Layers,
  ShieldCheck,
  Database,
  MapPin,
  Cpu,
  Star,
  Send,
  CheckCircle2,
  ArrowLeft,
  Clock,
  ChevronDown,
  ChevronUp,
  Zap,
  Fuel,
  Trash2
} from 'lucide-react';

const HELPLINES = [
  {
    name: 'BBMP Sahaya Civic Helpline',
    phone: '1533',
    tel: 'tel:1533',
    desc: 'Municipal civic services, city roads & smart city assistance',
    tag: '24/7 Toll-Free',
    accent: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
  },
  {
    name: 'BESCOM Power & EV Support',
    phone: '1912',
    tel: 'tel:1912',
    desc: 'Electricity & public EV charging kiosk power helpline',
    tag: '24/7 Grid Desk',
    accent: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
  },
  {
    name: 'Bengaluru Traffic & Emergency',
    phone: '112 / 103',
    tel: 'tel:112',
    desc: 'Emergency response, traffic control room & roadside support',
    tag: 'Emergency',
    accent: 'text-red-300 border-red-500/30 bg-red-500/10',
  },
  {
    name: 'Namma Metro (BMRCL) Helpline',
    phone: '1800-425-12345',
    tel: 'tel:180042512345',
    desc: 'Metro station schedules, smart cards & commuter support',
    tag: 'Toll-Free',
    accent: 'text-sky-300 border-sky-500/30 bg-sky-500/10',
  },
];

const HELP_GUIDES = [
  {
    q: 'How do I find the best EV charging station near me?',
    a: 'Open "EV Stations" from the sidebar, click "Use My Live GPS" (or pick a Bengaluru locality preset), and select an objective mode (Balanced Best, Fastest Charging, Nearest Distance, or Top Rated). Our 2D Spatial KD-Tree + Multi-Criteria algorithm ranks the top 5 stations with Haversine distance and estimated drive time.',
  },
  {
    q: 'How do I filter Petrol Pumps by brand (Indian Oil, HP, BPCL, Shell)?',
    a: 'Open "Petrol Pumps" from the sidebar. Use the brand filter cards at the bottom or the search bar to filter stations by Indian Oil, HP, BPCL, Shell, Jio-bp, or Nayara Energy, toggle CNG Only, and click "Route" for turn-by-turn Google Maps directions.',
  },
  {
    q: 'Why does GPS distance sometimes look inaccurate?',
    a: 'Browsers on desktop without a GPS chip may return an IP-based approximate location. When that happens, the header shows an approximate accuracy warning—turn on Windows Location Services for precise fixes or select a locality preset on the EV Stations tab.',
  },
  {
    q: 'How does Search History work?',
    a: 'Every EV search, Best DSA lookup, Petrol Pump filter, and Route click is automatically logged to MongoDB (with local backup) and displayed inside the "Search History" tab so you can jump back to any station or clear history anytime.',
  },
];

export default function AboutView({
  profile,
  stats,
  dbStatus,
  onBackToDashboard,
}) {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  // Feedback state (persisted in MongoDB bengaluru_smart.feedbacks)
  const [feedbackList, setFeedbackList] = useState([]);
  const [loadingFeedback, setLoadingFeedback] = useState(true);
  const [formData, setFormData] = useState({
    name: profile?.name || '',
    contact: profile?.phone || profile?.email || '',
    category: 'General Feedback',
    rating: 5,
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    const loadFeedback = async () => {
      try {
        const res = await fetch('/api/feedback');
        if (!res.ok) throw new Error('Unable to load feedback from MongoDB');
        const payload = await res.json();
        if (Array.isArray(payload.data)) {
          setFeedbackList(payload.data);
        }
      } catch (err) {
        setSubmitError(err.message || 'Unable to connect to MongoDB for feedback.');
      } finally {
        setLoadingFeedback(false);
      }
    };
    loadFeedback();
  }, []);

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess(false);

    if (!formData.name.trim() || !formData.message.trim()) {
      setSubmitError('Please enter your name and feedback message.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          contact: formData.contact.trim(),
          category: formData.category,
          rating: formData.rating,
          message: formData.message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save feedback to MongoDB.');
      }
      if (data.entry) {
        setFeedbackList((prev) => [data.entry, ...prev]);
      }
      setFormData((prev) => ({ ...prev, message: '', rating: 5 }));
      setSubmitSuccess(true);
      setTimeout(() => setSubmitSuccess(false), 5000);
    } catch (err) {
      setSubmitError(err.message || 'Error storing feedback in MongoDB.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteFeedback = async (id) => {
    if (!id) return;
    try {
      const res = await fetch(`/api/feedback/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setFeedbackList((prev) => prev.filter((item) => item._id !== id));
      }
    } catch (err) {
      setSubmitError(err.message || 'Could not delete feedback.');
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-fade-in pb-10">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToDashboard}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-black/60 hover:bg-black/90 border border-white/10 text-xs font-semibold text-gray-300 hover:text-white transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to City Dashboard</span>
        </button>

        <span className="text-xs text-amber-400 font-semibold flex items-center gap-1.5 font-['Noto_Sans_Kannada']">
          <span>ನಮ್ಮ ಬೆಂಗಳೂರು</span>
          <span className="text-gray-600">•</span>
          <span className="text-gray-400 font-sans">About, Phone Support, Help & Feedback</span>
        </span>
      </div>

      {/* Hero Info Card */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-amber-500/30 bg-gradient-to-br from-[#181d2a] via-[#121622] to-[#0c0f17] p-6 sm:p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-[11px] font-extrabold bg-gradient-to-r from-red-600 to-amber-600 text-white shadow-md uppercase tracking-wider flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5" />
                <span>About Bengaluru Smart</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-500/30">
                MERN Stack • v2.0
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-200 tracking-tight">
              Bengaluru Smart Mobility & Energy Grid
            </h1>

            <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
              Built for Bengaluru commuters and civic administrators to locate verified EV charging stations, petrol/CNG fuel pumps, live GPS distances, and optimal routes without fake data.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 shrink-0 text-xs">
            <div className="p-3 rounded-2xl bg-black/50 border border-white/10">
              <span className="text-[10px] text-gray-400 uppercase font-bold block">EV Stations</span>
              <span className="text-lg font-extrabold text-amber-400 flex items-center gap-1">
                <Zap className="w-4 h-4" />
                {stats?.evStations ?? 0}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-black/50 border border-white/10">
              <span className="text-[10px] text-gray-400 uppercase font-bold block">Petrol Pumps</span>
              <span className="text-lg font-extrabold text-red-400 flex items-center gap-1">
                <Fuel className="w-4 h-4" />
                {stats?.petrolPumps ?? 0}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-black/50 border border-white/10">
              <span className="text-[10px] text-gray-400 uppercase font-bold block">Database</span>
              <span className="text-xs font-extrabold text-emerald-400">{dbStatus || 'Connected'}</span>
            </div>
            <div className="p-3 rounded-2xl bg-black/50 border border-white/10">
              <span className="text-[10px] text-gray-400 uppercase font-bold block">Search DSA</span>
              <span className="text-xs font-extrabold text-sky-400">2D KD-Tree</span>
            </div>
          </div>
        </div>
      </div>

      {/* Section 1: Phone Support & Emergency Helplines */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6 border border-white/[0.08] bg-[#0f131c]/95 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/25">
              <Phone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Phone Support & Bengaluru Helplines
              </h2>
              <p className="text-[11px] text-gray-400">
                Direct portal contact and verified civic / utility helpline numbers
              </p>
            </div>
          </div>

          {profile?.phone && (
            <a
              href={`tel:${profile.phone.replace(/\s+/g, '')}`}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-bold text-emerald-300 flex items-center gap-1.5 transition"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Portal Admin Desk: {profile.phone}</span>
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {HELPLINES.map((item) => (
            <div
              key={item.name}
              className="p-4 rounded-2xl bg-black/45 border border-white/[0.07] hover:border-amber-500/35 transition flex items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${item.accent}`}>
                  {item.tag}
                </span>
                <h3 className="text-sm font-bold text-white">{item.name}</h3>
                <p className="text-xs text-gray-400">{item.desc}</p>
              </div>
              <a
                href={item.tel}
                className="shrink-0 px-3 py-2 rounded-xl bg-white/5 hover:bg-amber-500/20 border border-white/10 hover:border-amber-500/40 text-xs font-extrabold text-amber-300 flex items-center gap-1.5 transition"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{item.phone}</span>
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Help Center & Feedback Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Help & User Guide */}
        <section className="glass-panel rounded-2xl p-5 sm:p-6 border border-white/[0.08] bg-[#0f131c]/95 shadow-xl space-y-4">
          <div className="flex items-center gap-2.5 border-b border-white/[0.06] pb-3">
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/25">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Help & How To Use
              </h2>
              <p className="text-[11px] text-gray-400">Quick answers for maps, GPS, DSA finder & history</p>
            </div>
          </div>

          <div className="space-y-2.5">
            {HELP_GUIDES.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={faq.q}
                  className="rounded-xl border border-white/[0.08] bg-black/45 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 text-xs font-bold text-white hover:bg-white/[0.03] transition cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-3.5 text-xs text-gray-300 leading-relaxed border-t border-white/[0.05] pt-2.5">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Feedback Form */}
        <section className="glass-panel rounded-2xl p-5 sm:p-6 border border-white/[0.08] bg-[#0f131c]/95 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-red-500/10 text-red-400 border border-red-500/25">
                <MessageSquarePlus className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                  Send Feedback
                </h2>
                <p className="text-[11px] text-gray-400">Report missing stations, bugs, or suggestions</p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
              {feedbackList.length} Submitted
            </span>
          </div>

          {submitSuccess && (
            <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Feedback saved permanently to MongoDB (`bengaluru_smart.feedbacks`)!</span>
            </div>
          )}

          {submitError && (
            <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-300 text-xs font-semibold">
              {submitError}
            </div>
          )}

          <form onSubmit={handleFeedbackSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-400 font-semibold mb-1">Your Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter your name"
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="block text-gray-400 font-semibold mb-1">Phone or Email</label>
                <input
                  type="text"
                  value={formData.contact}
                  onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                  placeholder="+91 ... or email"
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-400 font-semibold mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full bg-[#161a24] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="General Feedback">General Feedback</option>
                  <option value="Station Correction">Station / Location Correction</option>
                  <option value="Feature Request">Feature Request</option>
                  <option value="Bug Report">Bug / Issue Report</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-400 font-semibold mb-1">Experience Rating</label>
                <div className="flex items-center gap-1.5 bg-black/60 border border-white/10 rounded-xl px-3 py-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFormData({ ...formData, rating: star })}
                      className="p-0.5 cursor-pointer transition transform hover:scale-110"
                      title={`${star} star${star > 1 ? 's' : ''}`}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= formData.rating
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-gray-600'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-auto text-[11px] font-bold text-amber-300">
                    {formData.rating}/5
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-gray-400 font-semibold mb-1">Feedback Message *</label>
              <textarea
                rows={3}
                required
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="Share suggestions, corrections, or issues..."
                className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-red-600 via-amber-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-extrabold text-xs shadow-lg flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Submitting Feedback...' : 'Submit Feedback'}</span>
            </button>
          </form>
        </section>
      </div>

      {/* Recent Submitted Feedback (Zero Fake Data — loaded live from MongoDB) */}
      <section className="glass-panel rounded-2xl p-5 border border-white/[0.08] bg-[#0f131c]/95 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span>MongoDB Feedback Records ({feedbackList.length})</span>
          </h3>
          <span className="text-[11px] text-gray-500">Collection: `bengaluru_smart.feedbacks`</span>
        </div>

        {loadingFeedback ? (
          <p className="text-xs text-gray-400 py-4 text-center">Loading feedback from MongoDB...</p>
        ) : feedbackList.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {feedbackList.slice(0, 10).map((fb, idx) => (
              <div
                key={fb._id || idx}
                className="p-3.5 rounded-xl bg-black/45 border border-white/[0.06] space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white">{fb.name}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                      {fb.category} • ★ {fb.rating}/5
                    </span>
                    {fb._id && (
                      <button
                        type="button"
                        onClick={() => handleDeleteFeedback(fb._id)}
                        className="p-1 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                        title="Delete feedback"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-gray-300 leading-relaxed">{fb.message}</p>
                <div className="flex items-center justify-between gap-2 text-[10px] text-gray-500 pt-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(fb.createdAt).toLocaleString('en-IN')}</span>
                  </span>
                  {fb.contact && <span className="truncate">{fb.contact}</span>}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-400 py-4 text-center">
            No feedback stored in MongoDB yet (0 records). Submit the form above to store feedback in the database.
          </p>
        )}
      </section>

      {/* Section 3: Extra Info, Datasets, Privacy & Tech Architecture */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6 border border-white/[0.08] bg-[#0f131c]/95 shadow-xl space-y-4">
        <div className="flex items-center gap-2.5 border-b border-white/[0.06] pb-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">
              Extra Info • Data Sources, Algorithms & Privacy
            </h2>
            <p className="text-[11px] text-gray-400">Transparency notes on datasets, routing, and zero fake data policy</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-black/45 border border-white/[0.07] space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-bold">
              <Database className="w-4 h-4" />
              <span>Verified Data Sources</span>
            </div>
            <ul className="space-y-1.5 text-gray-400 list-disc list-inside leading-relaxed">
              <li>EV Stations: Cleaned from <span className="text-gray-200 font-mono">ev_cha.xlsx</span> (BESCOM, Volltic, Tata/Key Motors).</li>
              <li>Petrol Pumps: Bengaluru fuel network mapped across Indian Oil, HP, BPCL, Shell, Jio-bp & Nayara.</li>
              <li>Zero Fake Data Policy: Unpopulated categories remain strictly at <strong className="text-white">0</strong>.</li>
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-black/45 border border-white/[0.07] space-y-2">
            <div className="flex items-center gap-2 text-sky-300 font-bold">
              <Cpu className="w-4 h-4" />
              <span>Spatial Algorithms & Maps</span>
            </div>
            <ul className="space-y-1.5 text-gray-400 list-disc list-inside leading-relaxed">
              <li><strong className="text-gray-200">2D Spatial KD-Tree</strong> with branch-and-bound pruning for fast nearest-neighbor EV lookup.</li>
              <li><strong className="text-gray-200">Haversine Formula</strong> computes accurate great-circle distance (km) from your coordinates.</li>
              <li>Interactive Leaflet + Google Maps tile layers & direct route handoff.</li>
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-black/45 border border-white/[0.07] space-y-2">
            <div className="flex items-center gap-2 text-emerald-300 font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>Office & Privacy Notice</span>
            </div>
            <ul className="space-y-1.5 text-gray-400 list-disc list-inside leading-relaxed">
              <li>Office: {profile?.officeLocation || 'BBMP Head Office, Nrupathunga Rd, Bengaluru'}.</li>
              <li>GPS coordinates stay in your browser session for distance calculations only.</li>
              <li>Profile, Search History & Feedback persist in local MongoDB (`bengaluru_smart`).</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
