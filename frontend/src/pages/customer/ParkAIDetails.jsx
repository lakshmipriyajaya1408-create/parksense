import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { 
  MapPin, 
  Star, 
  Clock, 
  ShieldCheck, 
  Car, 
  Footprints, 
  Zap, 
  CheckCircle2, 
  ArrowLeft, 
  ArrowRight,
  Video,
  Shield,
  Umbrella,
  Compass,
  Share2,
  Heart,
  RefreshCw,
  AlertTriangle,
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { useParkAI } from './ParkAIContext';
import { parkingApi } from '../../api/parkingApi';

export function ParkAIDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { selectedLot, setSelectedLot, destination } = useParkAI();

  const [slots, setSlots] = useState([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(true);
  const [lastUpdated, setLastUpdated] = useState('just now');

  const lotId = id || selectedLot.id || 11;

  // Fetch real YOLO slot detection from backend
  const fetchLiveSlots = async () => {
    setIsLoadingSlots(true);
    try {
      const data = await parkingApi.getLotSlots(lotId);
      setSlots(data);
      setLastUpdated('just now');
    } catch (err) {
      console.error('Error fetching live lot slots:', err);
    } finally {
      setIsLoadingSlots(false);
    }
  };

  useEffect(() => {
    fetchLiveSlots();
    // Poll every 5 seconds for live YOLO detection updates
    const timer = setInterval(() => {
      parkingApi.getLotSlots(lotId).then((data) => {
        setSlots(data);
        setLastUpdated('5 seconds ago');
      }).catch(() => {});
    }, 5000);

    return () => clearInterval(timer);
  }, [lotId]);

  const totalCount = slots.length || selectedLot.totalSlots || 6;
  const occupiedCount = slots.filter((s) => s.status === 'occupied').length;
  const freeCount = slots.filter((s) => s.status === 'free' || s.status === 'vacant').length;
  const isFull = freeCount === 0 && totalCount > 0;
  const isAlmostFull = freeCount === 1 && totalCount > 1;

  const handleSelectSlotNav = () => {
    navigate(`/select-slot/${lotId}`);
  };

  const handleFindNearby = () => {
    navigate('/find-parking');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Back button & top bar */}
      <div className="flex items-center justify-between">
        <Link
          to="/find-parking"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-slate-700 hover:text-blue-600 font-medium text-xs shadow-sm border border-slate-100 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Parking Results</span>
        </Link>

        <div className="flex items-center gap-2">
          <button className="p-2 rounded-full bg-white text-slate-500 hover:text-slate-900 shadow-sm border border-slate-100 transition">
            <Share2 className="w-4 h-4" />
          </button>
          <button className="p-2 rounded-full bg-white text-slate-500 hover:text-rose-500 shadow-sm border border-slate-100 transition">
            <Heart className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Details Card */}
      <div className="bg-white rounded-[2.5rem] overflow-hidden shadow-[0_10px_40px_rgba(0,0,0,0.04)] border border-slate-100">
        {/* Large Premium Vehicle / Parking Image */}
        <div className="relative h-64 sm:h-80 md:h-96 w-full overflow-hidden bg-slate-100">
          <img
            src={selectedLot.image || 'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=1200&q=80'}
            alt={selectedLot.name}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />

          {/* Floating Badges */}
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-bold text-blue-700 shadow-md flex items-center gap-1.5">
              <span>⭐</span> {selectedLot.badge || 'AI Recommended'}
            </span>
            <span className={`backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-bold shadow-md flex items-center gap-1.5 ${
              isFull ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
            }`}>
              <span>{isFull ? '🔴' : '🟢'}</span> {isFull ? 'Full' : 'Open now'}
            </span>
          </div>

          {/* Bottom Title on Image */}
          <div className="absolute bottom-6 left-6 right-6 text-white">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight">
              {selectedLot.name}
            </h1>
            <p className="text-sm text-slate-200 flex items-center gap-1.5 mt-1">
              <MapPin className="w-4 h-4 text-blue-300 shrink-0" />
              <span>{selectedLot.location}</span>
            </p>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-8 space-y-8">
          {/* Rating, Availability & Hourly Rate Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 bg-amber-50 px-3 py-1.5 rounded-2xl border border-amber-200/60 text-amber-800 font-bold text-sm">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>4.7</span>
                <span className="text-xs text-amber-600 font-normal">(125 reviews)</span>
              </div>

              <div className="text-xs font-medium text-slate-500">
                Chennai Central Zone
              </div>
            </div>

            <div className="text-left sm:text-right">
              <span className="text-xs font-medium text-slate-400 block uppercase">Standard Rate</span>
              <span className="text-2xl sm:text-3xl font-extrabold text-blue-600">
                ₹{selectedLot.hourlyRate || 30} <span className="text-sm font-normal text-slate-500">/ hour</span>
              </span>
            </div>
          </div>

          {/* 6. ALMOST FULL OR FULL STATE BANNERS */}
          {isAlmostFull && (
            <div className="p-4 rounded-3xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                    🟠 PARKING ALMOST FULL
                  </p>
                  <p className="text-xs text-amber-800 mt-0.5">
                    {occupiedCount} / {totalCount} spaces are occupied. Only <strong>1 space currently available</strong>.
                  </p>
                </div>
              </div>

              <button
                onClick={handleFindNearby}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition whitespace-nowrap"
              >
                Find Nearby Parking
              </button>
            </div>
          )}

          {isFull && (
            <div className="p-4 rounded-3xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-rose-900">
                    🔴 PARKING FULL
                  </p>
                  <p className="text-xs text-rose-800 mt-0.5">
                    All {totalCount} parking spaces are currently occupied. Let AI find the nearest open bay!
                  </p>
                </div>
              </div>

              <button
                onClick={handleFindNearby}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition whitespace-nowrap"
              >
                Find Nearby Parking
              </button>
            </div>
          )}

          {/* 4. LIVE YOLO SLOT STATUS MODULE */}
          <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-extrabold text-slate-900 tracking-wider uppercase flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 " />
                  LIVE PARKING STATUS (ADMIN YOLO SYNCHRONIZED)
                </span>
                <p className="text-xs text-slate-500 mt-0.5">
                  ● Updated {lastUpdated} • Direct computer vision sensor telemetry
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                  {occupiedCount} / {totalCount} occupied
                </span>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-100/70 px-3 py-1.5 rounded-xl border border-emerald-200">
                  {freeCount} / {totalCount} available
                </span>
              </div>
            </div>

            {/* Visual Real Slot Grid as specified by User:
                ┌────────┬────────┬────────┐
                │ P1 🔴  │ P2 🟢  │ P3 🟢  │
                │Occupied│Available│Available│
                ├────────┼────────┼────────┤
                │ P4 🟢  │ P5 🟢  │ P6 🟢  │
                │Available│Available│Available│
                └────────┴────────┴────────┘
            */}
            {isLoadingSlots ? (
              <div className="py-8 text-center text-xs font-mono text-slate-400">
                Loading live camera bays...
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 pt-2">
                {slots.map((s) => {
                  const isAvailable = s.status === 'free' || s.status === 'vacant';
                  const isOccupied  = s.status === 'occupied';
                  const isReserved  = s.status === 'reserved';
                  const isUnknown   = !isAvailable && !isOccupied && !isReserved;

                  const cardClass = isAvailable
                    ? 'bg-emerald-50/70 border-emerald-300 text-emerald-900 shadow-sm'
                    : isReserved
                    ? 'bg-amber-50/80 border-amber-300 text-amber-900'
                    : isUnknown
                    ? 'bg-slate-100 border-slate-300 text-slate-500 opacity-70'
                    : 'bg-rose-50/70 border-rose-300 text-rose-900';

                  const icon  = isAvailable ? '🟢' : isReserved ? '🟡' : isUnknown ? '⚪' : '🔴';
                  const label = isAvailable ? 'Available' : isReserved ? 'Reserved' : isUnknown ? 'Unverified' : 'Occupied';
                  const sub   = isAvailable ? 'Ready' : isReserved ? 'Temporarily locked' : isUnknown ? 'No camera data' : 'Camera locked';

                  return (
                    <div
                      key={s.id}
                      className={`p-3 rounded-2xl border text-center transition flex flex-col justify-between h-24 ${cardClass}`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span>{s.slot_number}</span>
                        <span>{icon}</span>
                      </div>

                      <div className="my-1">
                        <span className={`text-xs font-extrabold block ${
                          isAvailable ? 'text-emerald-700' : isReserved ? 'text-amber-700' : isUnknown ? 'text-slate-400' : 'text-rose-700'
                        }`}>
                          {label}
                        </span>
                      </div>

                      <div className="text-[10px] text-slate-400">{sub}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Slot Legend */}
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold">
            <span className="flex items-center gap-1 text-emerald-700"><span>🟢</span> Available</span>
            <span className="flex items-center gap-1 text-rose-600"><span>🔴</span> Occupied</span>
            <span className="flex items-center gap-1 text-amber-700"><span>🟡</span> Reserved</span>
            <span className="flex items-center gap-1 text-slate-500"><span>⚪</span> Unverified</span>
          </div>

          {/* Key Facts Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-3xl bg-slate-50 border border-slate-100 text-center">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Distance
              </span>
              <p className="text-lg font-bold text-slate-900 mt-1">
                {selectedLot.distance || '600 m'}
              </p>
              <span className="text-[11px] text-slate-500">to {destination}</span>
            </div>

            <div className="p-4 rounded-3xl bg-slate-50 border border-slate-100 text-center">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Walking Time
              </span>
              <p className="text-lg font-bold text-blue-600 mt-1">
                {selectedLot.walkTime || '8 min'}
              </p>
              <span className="text-[11px] text-slate-500">Pedestrian route</span>
            </div>

            <div className="p-4 rounded-3xl bg-slate-50 border border-slate-100 text-center">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Opening Hours
              </span>
              <p className="text-sm font-bold text-slate-900 mt-1">
                6:00 AM – 11:00 PM
              </p>
              <span className="text-[11px] text-emerald-600 font-medium">Daily operation</span>
            </div>

            <div className="p-4 rounded-3xl bg-slate-50 border border-slate-100 text-center">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                YOLO Camera
              </span>
              <p className="text-sm font-bold text-slate-900 mt-1">
                Real-Time AI
              </p>
              <span className="text-[11px] text-blue-600 font-medium">Direct detection</span>
            </div>
          </div>

          {/* Parking Features & Amenities */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Parking Features & Security
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: '24/7 CCTV', icon: Video, desc: 'High-def surveillance' },
                { label: 'Security Guard', icon: Shield, desc: 'On-duty personnel' },
                { label: 'EV Charging', icon: Zap, desc: 'Type-2 fast charging' },
                { label: 'Covered Parking', icon: Umbrella, desc: 'Weather protection' },
                { label: 'Easy Entry/Exit', icon: Car, desc: 'Automated QR boom barrier' },
              ].map((feat) => {
                const IconComponent = feat.icon;
                return (
                  <div
                    key={feat.label}
                    className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center gap-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{feat.label}</p>
                      <p className="text-[11px] text-slate-400">{feat.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reservation CTA Bottom Bar */}
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-100">
            <div>
              <p className="text-xs text-slate-400">Standard rate</p>
              <p className="text-xl font-bold text-slate-900">
                ₹{selectedLot.hourlyRate || 30} <span className="text-xs font-normal text-slate-500">/ hour</span>
              </p>
            </div>

            <button
              onClick={handleSelectSlotNav}
              disabled={isFull}
              className={`w-full sm:w-auto px-8 py-4 rounded-2xl font-bold text-base shadow-lg transition duration-150 flex items-center justify-center gap-2 group ${
                isFull
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/25'
              }`}
            >
              <span>{isFull ? 'Lot Currently Full' : 'Select an Available Slot'}</span>
              {!isFull && <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition duration-150" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
