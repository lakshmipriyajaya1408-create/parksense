import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { 
  Car, 
  MapPin, 
  Sparkles, 
  Radio, 
  ArrowRight, 
  DollarSign, 
  Filter, 
  Cpu, 
  Layers, 
  CheckCircle2, 
  AlertCircle,
  Navigation
} from 'lucide-react';
import { parkingApi } from '../api/parkingApi';
import { predictionApi } from '../api/predictionApi';
import { useParkingSlots } from '../hooks/useParkingSlots';
import { ParkingMap } from '../components/ParkingMap';
import { SlotDetails } from '../components/SlotDetails';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { parseApiError } from '../utils/errors';
import { useAuth } from '../hooks/useAuth';

export function Parking() {
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [lots, setLots] = useState([]);
  const [selectedLotId, setSelectedLotId] = useState(() => searchParams.get('lot_id') || '');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [lotsLoading, setLotsLoading] = useState(true);
  const [recommendedSlots, setRecommendedSlots] = useState([]);
  const [slotProbabilities, setSlotProbabilities] = useState({});

  // Fetch lots list
  useEffect(() => {
    async function fetchLots() {
      setLotsLoading(true);
      try {
        const data = await parkingApi.getLots();
        setLots(data);
        if (data.length > 0 && !selectedLotId) {
          setSelectedLotId(String(data[0].id));
        }
      } catch (err) {
        console.error('Error fetching lots:', err);
      } finally {
        setLotsLoading(false);
      }
    }
    fetchLots();
  }, []);

  // Update query param when lot changes
  const handleSelectLot = (id) => {
    setSelectedLotId(String(id));
    setSearchParams({ lot_id: String(id) });
    setSelectedSlot(null);
  };

  // Real-time slot subscription via WebSocket and REST fallback
  const { slots, isLoading: slotsLoading, error: slotsError, wsStatus, events, refetch } = useParkingSlots(selectedLotId);

  const currentLot = lots.find((l) => String(l.id) === String(selectedLotId));

  // Compute AI Recommended Slots from REAL bookable slots and availability
  useEffect(() => {
    async function computeRecommendations() {
      if (!selectedLotId || slots.length === 0) {
        setRecommendedSlots([]);
        return;
      }

      // Filter to only bookable slots (status is 'free' or 'vacant')
      const bookable = slots.filter((s) => s.status === 'free' || s.status === 'vacant');
      if (bookable.length === 0) {
        setRecommendedSlots([]);
        return;
      }

      try {
        // Query prediction API for the lot to check if model exists and get slot-level probabilities
        const avail = await predictionApi.getAvailability(selectedLotId);
        
        // If availability model returned successfully, compute probabilities for first few bookable slots
        const probs = {};
        const scored = await Promise.all(
          bookable.slice(0, 5).map(async (slot) => {
            try {
              const res = await predictionApi.getAvailability(selectedLotId, null, slot.id);
              probs[slot.id] = res.free_probability ?? (1 - avail.occupancy_rate);
              return { slot, prob: probs[slot.id] };
            } catch {
              probs[slot.id] = 1 - avail.occupancy_rate;
              return { slot, prob: probs[slot.id] };
            }
          })
        );

        setSlotProbabilities(probs);
        scored.sort((a, b) => b.prob - a.prob);
        setRecommendedSlots(scored.map((item) => ({ ...item.slot, predicted_prob: item.prob })));
      } catch (err) {
        // No prediction model trained yet for this lot; recommend based on real available bookable slots normally
        setRecommendedSlots(bookable.slice(0, 4));
      }
    }

    computeRecommendations();
  }, [selectedLotId, slots]);

  if (lotsLoading) {
    return <LoadingState message="Loading parking lots..." />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header & Lot Selector */}
      <div className="glass-panel rounded-3xl p-6 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-blue-400 uppercase tracking-widest">
              Live Map Visualizer
            </span>
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-[10px] font-mono">
              <span className={`w-1.5 h-1.5 rounded-full ${wsStatus === 'connected' ? 'bg-emerald-400 ' : 'bg-amber-400'}`} />
              <span className={wsStatus === 'connected' ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                {wsStatus === 'connected' ? '● LIVE' : '○ RECONNECTING'}
              </span>
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white mt-1">
            {currentLot?.name || 'Interactive Parking Grid'}
          </h1>
          {currentLot?.location && (
            <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 font-mono">
              <MapPin className="w-3.5 h-3.5 text-slate-500" />
              {currentLot.location}
            </p>
          )}
        </div>

        {/* Lot Selector & AI Trip button */}
        <div className="flex items-center gap-3 flex-wrap">
          {!isAdmin && (
            <Link
              to="/trip-planner"
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-500/20 to-blue-500/20 hover:from-blue-500/30 hover:to-blue-500/30 border border-blue-500/40 text-blue-300 text-xs font-mono font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span>AI Trip Navigator</span>
            </Link>
          )}

          <label className="text-xs font-mono text-slate-400 whitespace-nowrap">SWITCH LOT:</label>
          <select
            value={selectedLotId}
            onChange={(e) => handleSelectLot(e.target.value)}
            className="bg-slate-900 border border-slate-700/80 rounded-xl px-4 py-2 text-xs text-blue-300 font-mono font-semibold focus:outline-none focus:border-blue-500"
          >
            {lots.map((lot) => (
              <option key={lot.id} value={lot.id}>
                {lot.name} ({lot.total_slots} bays) - ₹{lot.base_price}/hr
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* AI Slot Recommendations Strip (Only real bookable slots) */}
      {recommendedSlots.length > 0 && (
        <div className="glass-panel rounded-2xl p-5 border border-blue-500/30">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                AI RECOMMENDED SPACES
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              Ranked from live availability & machine learning
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {recommendedSlots.map((slot) => (
              <div
                key={slot.id}
                onClick={() => setSelectedSlot(slot)}
                className="cursor-pointer p-3 rounded-xl bg-slate-900/80 hover:bg-blue-950/40 border border-blue-800/40 hover:border-blue-400/60 transition group flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-mono font-bold text-blue-300 group-hover:text-blue-200">
                    Slot {slot.slot_number}
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/60">
                    AVAILABLE
                  </span>
                </div>

                <div className="mt-2 space-y-1 font-mono text-xs">
                  {slot.predicted_prob !== undefined && (
                    <div className="text-[11px] text-slate-300">
                      <span className="text-blue-400 font-bold">{(slot.predicted_prob * 100).toFixed(0)}%</span> predicted availability
                    </div>
                  )}
                  <div className="text-slate-400 text-[10px]">
                    Base rate: ₹{currentLot?.base_price ?? 20}/hour
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/booking?lot_id=${selectedLotId}&slot_id=${slot.id}`);
                  }}
                  className="mt-3 w-full py-1.5 rounded-lg bg-blue-500 hover:bg-blue-400 text-slate-950 text-[11px] font-bold font-mono uppercase tracking-wider transition"
                >
                  Quick Reserve
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Grid: Live Parking Map and Slot Details Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={selectedSlot ? 'lg:col-span-2' : 'lg:col-span-3'}>
          {slotsLoading ? (
            <LoadingState message="Connecting to parking sensors..." subtext="Receiving real-time coordinates from YOLO pipeline" />
          ) : slotsError ? (
            <ErrorState error={slotsError} onRetry={refetch} />
          ) : (
            <ParkingMap
              slots={slots}
              selectedSlot={selectedSlot}
              onSelectSlot={(slot) => setSelectedSlot(slot)}
              title={`${currentLot?.name || 'Parking Lot'} Live Grid`}
              slotProbabilities={slotProbabilities}
            />
          )}

          {/* Real-time WebSocket Event Log */}
          {events.length > 0 && (
            <div className="mt-4 p-4 rounded-2xl glass-panel border border-slate-800 font-mono text-xs">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-2">
                Live Sensor & Rule Events
              </span>
              <div className="space-y-1 max-h-24 overflow-y-auto">
                {events.map((ev, i) => (
                  <div key={i} className="text-slate-400 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                    <span>{ev}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Slot Details Sidebar */}
        {selectedSlot && (
          <div className="space-y-4">
            <SlotDetails
              slot={selectedSlot}
              lot={currentLot}
              onClose={() => setSelectedSlot(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
