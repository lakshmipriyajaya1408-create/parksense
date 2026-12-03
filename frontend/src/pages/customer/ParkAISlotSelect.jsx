import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  ArrowRight, 
  Car, 
  ShieldCheck, 
  Check, 
  Sparkles, 
  Info,
  Zap,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { useParkAI } from './ParkAIContext';
import { parkingApi } from '../../api/parkingApi';

export function ParkAISlotSelect() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { selectedLot, selectedSlot, setSelectedSlot, vehicleType, setVehicleType } = useParkAI();

  const lotId = id || selectedLot.id || 11;
  const [liveSlots, setLiveSlots] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastSync, setLastSync] = useState('just now');
  const [warningMessage, setWarningMessage] = useState(null);

  // Fetch real YOLO slots from backend
  const loadSlots = async () => {
    setIsLoading(true);
    setWarningMessage(null);
    try {
      const data = await parkingApi.getLotSlots(lotId);
      setLiveSlots(data);
      setLastSync('just now');

      // Auto-select the first available slot if none currently selected or selected is occupied
      const firstFree = data.find((s) => s.status === 'free' || s.status === 'vacant');
      if (firstFree) {
        setSelectedSlot(firstFree);
      }
    } catch (err) {
      console.error('Error fetching live slots for selection:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSlots();
    // Real-time synchronization interval
    const interval = setInterval(() => {
      parkingApi.getLotSlots(lotId).then((data) => {
        setLiveSlots(data);
        setLastSync('just now');
      }).catch(() => {});
    }, 4000);

    return () => clearInterval(interval);
  }, [lotId]);

  const handleSelectSlot = (slot) => {
    const isAvailable = slot.status === 'free' || slot.status === 'vacant';
    if (!isAvailable) {
      setWarningMessage(
        `${slot.slot_number} is currently occupied (detected by Admin YOLO). Please select a green available slot.`
      );
      return;
    }
    setWarningMessage(null);
    setSelectedSlot(slot);
  };

  const handleProceed = () => {
    // Final verification check against live slots
    const current = liveSlots.find((s) => s.id === selectedSlot?.id || s.slot_number === selectedSlot?.slot_number);
    if (current && current.status === 'occupied') {
      setWarningMessage(`${current.slot_number} is no longer available. Please select another live available slot.`);
      return;
    }
    navigate('/book');
  };

  const freeSlotsCount = liveSlots.filter((s) => s.status === 'free' || s.status === 'vacant').length;
  const occupiedSlotsCount = liveSlots.filter((s) => s.status === 'occupied').length;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top back bar */}
      <div className="flex items-center justify-between">
        <Link
          to={`/parking-details/${lotId}`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-slate-700 hover:text-blue-600 font-medium text-xs shadow-sm border border-slate-100 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Facility Details</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 " />
          <span className="text-xs font-semibold text-slate-500">
            Live YOLO Sync: {lastSync}
          </span>
        </div>
      </div>

      {/* Main Selection Card */}
      <div className="bg-white rounded-[2.5rem] p-6 sm:p-8 shadow-[0_10px_40px_rgba(0,0,0,0.04)] border border-slate-100 space-y-8">
        <div>
          <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block">
            {selectedLot.name}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
            Select an Available Parking Slot
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Slots are synchronized with the Admin YOLO camera. You can select <strong>only green available bays</strong>.
          </p>
        </div>

        {/* Warning notification banner if user clicked occupied */}
        {warningMessage && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-3 animate-shake">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{warningMessage}</span>
          </div>
        )}

        {/* Vehicle Compatibility Filter */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
            Vehicle Compatibility
          </label>
          <div className="flex items-center gap-2 flex-wrap">
            {['Compact', 'Sedan / SUV', 'Large Vehicle'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setVehicleType(type)}
                className={`px-5 py-2.5 rounded-2xl text-xs font-bold border transition flex items-center gap-2 ${
                  vehicleType === type
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <Car className="w-4 h-4" />
                <span>{type}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Real-time Legend as specified */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between flex-wrap gap-4 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-lg bg-emerald-500" />
            <span className="text-emerald-700 font-bold">🟢 Available ({freeSlotsCount})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-lg bg-rose-500" />
            <span className="text-rose-700 font-bold">🔴 Occupied ({occupiedSlotsCount})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-lg bg-blue-600" />
            <span className="text-blue-700 font-bold">🔵 Selected</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-lg bg-amber-400" />
            <span className="text-amber-700">🟠 Reserved</span>
          </div>
        </div>

        {/* LIVE YOLO SLOTS GRID */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Live Slot Detection Matrix
            </span>
            <button
              onClick={loadSlots}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh YOLO Sensor</span>
            </button>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-xs font-mono text-slate-400">
              Synchronizing with camera sensor...
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {liveSlots.map((s) => {
                const isAvailable = s.status === 'free' || s.status === 'vacant';
                const isOccupied = s.status === 'occupied';
                const isReserved = s.status === 'reserved';
                const isSelected = selectedSlot?.id === s.id || selectedSlot?.slot_number === s.slot_number;

                return (
                  <div
                    key={s.id}
                    onClick={() => handleSelectSlot(s)}
                    className={`p-4 rounded-2xl border text-center transition flex flex-col justify-between h-28 relative ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-500/25 ring-2 ring-blue-600/30 cursor-pointer scale-102'
                        : isAvailable
                        ? 'bg-emerald-50/70 border-emerald-300 hover:bg-emerald-100/80 cursor-pointer shadow-sm text-emerald-950'
                        : isReserved
                        ? 'bg-amber-50/80 border-amber-200 text-amber-700 cursor-not-allowed opacity-75'
                        : 'bg-rose-50/70 border-rose-200 text-rose-700 cursor-not-allowed opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className={isSelected ? 'text-blue-100' : 'text-slate-500'}>
                        Bay
                      </span>
                      <span>
                        {isSelected ? '🔵' : isAvailable ? '🟢' : isReserved ? '🟠' : '🔴'}
                      </span>
                    </div>

                    <div className="my-1">
                      <span className={`text-xl font-extrabold ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                        {s.slot_number}
                      </span>
                    </div>

                    <div>
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider block ${
                          isSelected
                            ? 'text-white'
                            : isAvailable
                            ? 'text-emerald-700'
                            : isReserved
                            ? 'text-amber-700'
                            : 'text-rose-600'
                        }`}
                      >
                        {isSelected ? 'Selected' : isAvailable ? 'Available' : isReserved ? 'Reserved' : 'Occupied'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Slot Confirmation Bar */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-extrabold text-base shadow-sm">
              {selectedSlot?.slot_number || 'P2'}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                {selectedSlot?.slot_number || 'P2'} — Selected
              </p>
              <p className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                <span>✓</span> Verified live available by YOLO
              </p>
            </div>
          </div>

          <button
            onClick={handleProceed}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 transition flex items-center justify-center gap-2 group"
          >
            <span>Reserve {selectedSlot?.slot_number || 'P2'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition duration-150" />
          </button>
        </div>
      </div>
    </div>
  );
}
