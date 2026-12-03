import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  X, 
  Car, 
  Cpu, 
  MapPin, 
  Clock, 
  Sparkles, 
  Calendar, 
  ShieldCheck, 
  DollarSign 
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { predictionApi } from '../api/predictionApi';
import { formatDateTime } from '../utils/date';
import { parseApiError } from '../utils/errors';

export function SlotDetails({ slot, lot, onClose }) {
  const navigate = useNavigate();
  const [prediction, setPrediction] = useState(null);
  const [isLoadingPred, setIsLoadingPred] = useState(false);
  const [predError, setPredError] = useState(null);

  if (!slot) return null;

  const isFree = (slot.status || '').toLowerCase() === 'free' || (slot.status || '').toLowerCase() === 'vacant';

  const handlePredict = async () => {
    if (!lot?.id) return;
    setIsLoadingPred(true);
    setPredError(null);
    try {
      const data = await predictionApi.getAvailability(lot.id, null, slot.id);
      setPrediction(data);
    } catch (err) {
      setPredError(parseApiError(err));
    } finally {
      setIsLoadingPred(false);
    }
  };

  const handleReserve = () => {
    navigate(`/booking?lot_id=${lot.id}&slot_id=${slot.id}`);
  };

  return (
    <div className="glass-panel rounded-2xl p-5 border border-blue-200 text-slate-800">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-mono font-bold">
            {slot.slot_number}
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              Slot {slot.slot_number}
              <StatusBadge status={slot.status} size="xs" />
            </h4>
            <span className="text-[10px] text-slate-600 font-mono">
              Lot: {lot?.name || `Lot #${slot.lot_id || '—'}`}
            </span>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Details Grid */}
      <div className="mt-4 space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-500 text-[10px] block font-mono">BASE PRICE</span>
            <span className="text-emerald-700 font-bold text-sm">
              ₹{lot?.base_price ?? 20} <span className="text-[10px] text-slate-600 font-normal">/ hour</span>
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-500 text-[10px] block font-mono">STATUS</span>
            <span className="text-slate-800 font-semibold uppercase">{slot.status}</span>
          </div>
        </div>

        {/* Real coordinates */}
        {slot.box && (
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-500 text-[10px] block font-mono">YOLO BOUNDING BOX [X1, Y1, X2, Y2]</span>
            <span className="font-mono text-blue-700 text-[11px]">
              [{slot.box.map((v) => Math.round(v * 10) / 10).join(', ')}]
            </span>
          </div>
        )}

        {/* Updated at */}
        {slot.updated_at && (
          <div className="flex items-center justify-between text-slate-600 text-[11px] font-mono px-1">
            <span>Last Sensor Sync:</span>
            <span>{formatDateTime(slot.updated_at)}</span>
          </div>
        )}

        {/* AI Prediction Section */}
        <div className="pt-2 border-t border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono text-slate-700 font-bold flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-blue-700" />
              AI Availability Forecast
            </span>
            <button
              onClick={handlePredict}
              disabled={isLoadingPred}
              className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition disabled:opacity-50"
            >
              {isLoadingPred ? 'Predicting...' : 'Run Forecast'}
            </button>
          </div>

          {prediction && (
            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[11px] space-y-1 font-mono">
              <div className="flex justify-between text-slate-700">
                <span>Free Probability:</span>
                <span className="text-blue-700 font-bold">
                  {prediction.free_probability !== null && prediction.free_probability !== undefined
                    ? `${(prediction.free_probability * 100).toFixed(1)}%`
                    : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Expected Lot Free:</span>
                <span className="text-slate-800">
                  {prediction.expected_free_slots} / {prediction.total_slots}
                </span>
              </div>
              <div className="flex justify-between text-slate-500 text-[10px]">
                <span>Algorithm:</span>
                <span className="text-slate-600">{prediction.algorithm}</span>
              </div>
            </div>
          )}

          {predError && (
            <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {predError}
            </div>
          )}
        </div>
      </div>

      {/* Action CTA */}
      <div className="mt-5 pt-3 border-t border-slate-200 flex items-center gap-2">
        {isFree ? (
          <button
            onClick={handleReserve}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm uppercase tracking-wider shadow-sm transition"
          >
            Reserve Slot {slot.slot_number}
          </button>
        ) : (
          <div className="w-full py-2 text-center text-xs font-mono text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
            Slot Currently {slot.status?.toUpperCase()}
          </div>
        )}
      </div>
    </div>
  );
}
