import React, { useState, useEffect } from 'react';
import { Cpu, Calendar, Clock, Layers, Sparkles } from 'lucide-react';
import { parkingApi } from '../../api/parkingApi';
import { predictionApi } from '../../api/predictionApi';
import { LoadingState } from '../../components/LoadingState';
import { ErrorState } from '../../components/ErrorState';
import { parseApiError } from '../../utils/errors';
import { toInputDateTimeString } from '../../utils/date';

export function Prediction() {
  const [lots, setLots] = useState([]);
  const [selectedLotId, setSelectedLotId] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [targetTime, setTargetTime] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 2);
    return toInputDateTimeString(d);
  });

  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadLots() {
      try {
        const data = await parkingApi.getLots();
        setLots(data);
        if (data.length > 0) setSelectedLotId(String(data[0].id));
      } catch (err) {
        setError(parseApiError(err));
      }
    }
    loadLots();
  }, []);

  useEffect(() => {
    if (!selectedLotId) return;
    async function loadSlots() {
      try {
        const data = await parkingApi.getLotSlots(selectedLotId);
        setSlots(data);
        setSelectedSlotId('');
      } catch (err) {
        console.error('Error fetching slots:', err);
      }
    }
    loadSlots();
  }, [selectedLotId]);

  const handlePredict = async (e) => {
    e?.preventDefault();
    if (!selectedLotId) return;

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const iso = new Date(targetTime).toISOString();
      const slotParam = selectedSlotId ? Number(selectedSlotId) : null;
      const data = await predictionApi.getAvailability(selectedLotId, iso, slotParam);
      setResult(data);
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 border border-slate-200">
        <span className="text-xs font-mono text-blue-700 uppercase tracking-widest flex items-center gap-1.5">
          <Cpu className="w-4 h-4" /> Machine Learning Inference
        </span>
        <h1 className="text-2xl font-bold text-slate-900 mt-1">AI Availability Forecasting</h1>
        <p className="text-xs text-slate-600 font-mono mt-0.5">
          Query model forecasts for future occupancy rates and slot-level availability probabilities.
        </p>
      </div>

      <div className="glass-panel rounded-2xl p-6 border border-slate-200">
        <form onSubmit={handlePredict} className="space-y-4 font-mono text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] text-slate-600 mb-1">PARKING LOT</label>
              <select
                value={selectedLotId}
                onChange={(e) => setSelectedLotId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              >
                {lots.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.total_slots} slots)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-600 mb-1">SPECIFIC SLOT (OPTIONAL)</label>
              <select
                value={selectedSlotId}
                onChange={(e) => setSelectedSlotId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              >
                <option value="">All Lot Bays (General Occupancy)</option>
                {slots.map((s) => (
                  <option key={s.id} value={s.id}>
                    Slot {s.slot_number}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-600 mb-1">TARGET DATE & TIME</label>
              <input
                type="datetime-local"
                value={targetTime}
                onChange={(e) => setTargetTime(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || !selectedLotId}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm uppercase tracking-wider shadow-sm transition disabled:opacity-50"
          >
            {isLoading ? 'Running ML Inference...' : 'Evaluate Forecast'}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-6 p-5 rounded-2xl bg-slate-50 border border-blue-200 space-y-4 font-mono">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 text-xs">
              <span className="text-slate-600">Target Time:</span>
              <span className="text-blue-700 font-bold">{new Date(result.at).toLocaleString()}</span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 block uppercase">OCCUPANCY RATE</span>
                <span className="text-xl font-bold text-slate-800">
                  {(result.occupancy_rate * 100).toFixed(1)}%
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 block uppercase">EXPECTED FREE</span>
                <span className="text-xl font-bold text-emerald-700">
                  {result.expected_free_slots} / {result.total_slots}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 block uppercase">ALGORITHM</span>
                <span className="text-base font-bold text-blue-700 uppercase">{result.algorithm}</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 block uppercase">SLOT PROBABILITY</span>
                <span className="text-xl font-bold text-blue-700">
                  {result.free_probability !== null && result.free_probability !== undefined
                    ? `${(result.free_probability * 100).toFixed(1)}%`
                    : 'N/A'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
