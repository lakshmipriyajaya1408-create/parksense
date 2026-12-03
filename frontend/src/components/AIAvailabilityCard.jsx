import React, { useState } from 'react';
import { Cpu, Calendar, Clock, Sparkles, TrendingUp, AlertCircle } from 'lucide-react';
import { predictionApi } from '../api/predictionApi';
import { parseApiError } from '../utils/errors';
import { toInputDateTimeString } from '../utils/date';

export function AIAvailabilityCard({ lots = [], defaultLotId = null }) {
  const [lotId, setLotId] = useState(defaultLotId || lots[0]?.id || '');
  const [atDate, setAtDate] = useState(() => {
    const future = new Date();
    future.setHours(future.getHours() + 1);
    return toInputDateTimeString(future);
  });
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handlePredict = async (e) => {
    e?.preventDefault();
    if (!lotId) return;

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const isoTime = new Date(atDate).toISOString();
      const data = await predictionApi.getAvailability(lotId, isoTime);
      setResult(data);
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-6 border border-slate-800">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">AI Parking Forecast</h3>
            <span className="text-[10px] text-blue-400 font-mono">Occupancy & Demand Prediction</span>
          </div>
        </div>
      </div>

      {/* Input controls */}
      <form onSubmit={handlePredict} className="mt-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-mono text-slate-400 mb-1">PARKING LOT</label>
            <select
              value={lotId}
              onChange={(e) => setLotId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
            >
              {lots.map((lot) => (
                <option key={lot.id} value={lot.id}>
                  {lot.name} ({lot.total_slots} slots)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-slate-400 mb-1">TARGET DATE & TIME</label>
            <input
              type="datetime-local"
              value={atDate}
              onChange={(e) => setAtDate(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading || !lotId}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-600 hover:from-blue-500 hover:to-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider shadow-sm transition disabled:opacity-50"
        >
          {isLoading ? 'Running ML Inference...' : 'Generate Forecast'}
        </button>
      </form>

      {/* Error state */}
      {error && (
        <div className="mt-4 p-3 rounded-xl bg-rose-950/30 border border-rose-500/30 text-rose-300 text-xs font-mono flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      {/* Results panel */}
      {result && (
        <div className="mt-5 p-4 rounded-xl bg-slate-900/80 border border-blue-500/30 space-y-3 font-mono">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs">
            <span className="text-slate-400">Target Time:</span>
            <span className="text-blue-400">{new Date(result.at).toLocaleString()}</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
              <span className="text-[10px] text-slate-500 block">EXPECTED OCCUPANCY</span>
              <span className="text-lg font-bold text-slate-100">
                {(result.occupancy_rate * 100).toFixed(1)}%
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
              <span className="text-[10px] text-slate-500 block">EXPECTED FREE SLOTS</span>
              <span className="text-lg font-bold text-emerald-400">
                {result.expected_free_slots} <span className="text-xs text-slate-500 font-normal">/ {result.total_slots}</span>
              </span>
            </div>
          </div>

          {result.free_probability !== null && result.free_probability !== undefined && (
            <div className="p-2.5 rounded-lg bg-blue-950/40 border border-blue-800/40 flex items-center justify-between text-xs">
              <span className="text-slate-300">Slot {result.slot_number} Availability:</span>
              <span className="text-blue-400 font-bold">{(result.free_probability * 100).toFixed(1)}%</span>
            </div>
          )}

          <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
            <span>ML Model: {result.algorithm}</span>
            <span>ParkSense AI Engine</span>
          </div>
        </div>
      )}
    </div>
  );
}
