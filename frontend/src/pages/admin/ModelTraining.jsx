import React, { useState, useEffect } from 'react';
import { 
  Cpu, 
  Sparkles, 
  Play, 
  CheckCircle, 
  AlertCircle, 
  Database, 
  Layers,
  Activity
} from 'lucide-react';
import { parkingApi } from '../../api/parkingApi';
import { adminApi } from '../../api/adminApi';
import { parseApiError } from '../../utils/errors';

export function ModelTraining() {
  const [lots, setLots] = useState([]);
  const [selectedLotId, setSelectedLotId] = useState('');

  // Simulation form state
  const [days, setDays] = useState(28);
  const [seed, setSeed] = useState(42);
  const [replace, setReplace] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulateResult, setSimulateResult] = useState(null);
  const [simulateError, setSimulateError] = useState(null);

  // Training state
  const [isTraining, setIsTraining] = useState(false);
  const [trainResult, setTrainResult] = useState(null);
  const [trainError, setTrainError] = useState(null);

  useEffect(() => {
    async function loadLots() {
      try {
        const data = await parkingApi.getLots();
        setLots(data);
        if (data.length > 0) setSelectedLotId(String(data[0].id));
      } catch (err) {
        console.error('Error fetching lots:', err);
      }
    }
    loadLots();
  }, []);

  const handleSimulate = async (e) => {
    e.preventDefault();
    if (!selectedLotId) return;

    setIsSimulating(true);
    setSimulateResult(null);
    setSimulateError(null);

    try {
      const data = await adminApi.simulateHistory({
        lot_id: Number(selectedLotId),
        days: Number(days),
        seed: Number(seed),
        replace: Boolean(replace),
      });
      setSimulateResult(data);
    } catch (err) {
      setSimulateError(parseApiError(err));
    } finally {
      setIsSimulating(false);
    }
  };

  const handleTrain = async () => {
    if (!selectedLotId) return;

    setIsTraining(true);
    setTrainResult(null);
    setTrainError(null);

    try {
      const data = await adminApi.trainPrediction({
        lot_id: Number(selectedLotId),
      });
      setTrainResult(data);
    } catch (err) {
      setTrainError(parseApiError(err));
    } finally {
      setIsTraining(false);
    }
  };

  const currentLot = lots.find((l) => String(l.id) === String(selectedLotId));

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 md:p-8 border border-blue-200">
        <div className="pb-6 border-b border-slate-200">
          <span className="text-xs font-mono text-blue-700 uppercase tracking-widest flex items-center gap-2">
            <Cpu className="w-4 h-4" /> AI Operations & Machine Learning
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 mt-1">
            AI Model Management
          </h1>
          <p className="text-xs text-slate-600 font-mono mt-0.5">
            Train XGBoost / Regression forecasting models for slot availability and dynamic congestion pricing.
          </p>
        </div>


        {/* Target Lot Selector */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 font-mono">
          <span className="text-xs text-slate-700 font-semibold">SELECT TARGET PARKING LOT:</span>
          <select
            value={selectedLotId}
            onChange={(e) => {
              setSelectedLotId(e.target.value);
              setSimulateResult(null);
              setTrainResult(null);
            }}
            className="bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-xs text-blue-700 font-bold focus:outline-none focus:border-blue-500"
          >
            {lots.map((lot) => (
              <option key={lot.id} value={lot.id}>
                {lot.name} ({lot.total_slots} slots)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Step 1 & Step 2 Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Step 1: Simulate History */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-blue-100 border border-blue-200 flex items-center justify-center text-xs font-mono font-bold text-blue-800">
                1
              </span>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider font-mono">
                Simulate History
              </h3>
            </div>
            <span className="text-[10px] font-mono text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              SYNTHETIC DATA
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed font-mono">
            Fills <code className="text-slate-700">occupancy_logs</code> with realistic hourly patterns to bootstrap ML training for new lots.
          </p>

          <form onSubmit={handleSimulate} className="space-y-3 font-mono text-xs">
            <div>
              <label className="block text-[11px] text-slate-600 mb-1">DAYS OF HISTORY (1 - 60)</label>
              <input
                type="number"
                min="1"
                max="60"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-600 mb-1">RANDOM SEED</label>
              <input
                type="number"
                value={seed}
                onChange={(e) => setSeed(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="replaceCheck"
                checked={replace}
                onChange={(e) => setReplace(e.target.checked)}
                className="rounded bg-slate-50 border-slate-300 text-blue-500 focus:ring-0"
              />
              <label htmlFor="replaceCheck" className="text-[11px] text-slate-600 cursor-pointer">
                Replace earlier simulated history for this lot first
              </label>
            </div>

            <button
              type="submit"
              disabled={isSimulating || !selectedLotId}
              className="w-full mt-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm uppercase tracking-wider transition disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed"
            >
              {isSimulating ? 'Injecting Synthetic Logs...' : 'Generate Synthetic Logs'}
            </button>
          </form>

          {simulateError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono">
              {simulateError}
            </div>
          )}

          {simulateResult && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono space-y-1">
              <div className="text-emerald-700 font-bold">✓ Simulation Complete</div>
              <div className="text-slate-700 text-[11px]">
                Rows Inserted: <strong className="text-slate-900">{simulateResult.rows_inserted}</strong> ({simulateResult.days} days)
              </div>
              <div className="text-slate-600 text-[10px]">
                Range: {new Date(simulateResult.from).toLocaleDateString()} — {new Date(simulateResult.to).toLocaleDateString()}
              </div>
            </div>
          )}
        </div>

        {/* Step 2: Train Model */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-blue-100 border border-blue-200 flex items-center justify-center text-xs font-mono font-bold text-blue-800">
                2
              </span>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider font-mono">
                Train Prediction Model
              </h3>
            </div>
            <span className="text-[10px] font-semibold text-blue-800 bg-blue-100 px-2 py-0.5 rounded border border-blue-200">
              POST /admin/train-prediction
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed font-mono">
            Trains an algorithm on available logs and saves the trained model bundle to disk for real-time inference.
          </p>

          <button
            onClick={handleTrain}
            disabled={isTraining || !selectedLotId}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm uppercase tracking-wider shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isTraining ? 'Fitting ML Algorithm...' : 'Train Availability Model'}</span>
          </button>

          {trainError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono">
              {trainError}
            </div>
          )}

          {trainResult && (
            <div className="p-4 rounded-xl bg-slate-50 border border-blue-200 space-y-2.5 font-mono text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-emerald-700 font-bold">✓ Model Successfully Trained</span>
                <span className="text-blue-700 font-bold uppercase">{trainResult.algorithm}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2 rounded bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block text-[10px]">HISTORY HOURS</span>
                  <span className="text-slate-800 font-bold">{trainResult.history_hours} hrs</span>
                </div>
                <div className="p-2 rounded bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block text-[10px]">TRAIN / TEST ROWS</span>
                  <span className="text-slate-800 font-bold">
                    {trainResult.train_rows} / {trainResult.test_rows}
                  </span>
                </div>
              </div>

              {/* Data Provenance: Real vs Simulated */}
              <div className="p-2 rounded bg-slate-50 border border-slate-200 space-y-1 text-[11px]">
                <span className="text-[10px] text-slate-500 uppercase block font-bold">DATA PROVENANCE</span>
                <div className="flex justify-between text-emerald-700">
                  <span>REAL OBSERVATIONS:</span>
                  <span className="font-bold">{trainResult.rows_real}</span>
                </div>
                <div className="flex justify-between text-amber-700">
                  <span>SIMULATED HISTORY:</span>
                  <span className="font-bold">{trainResult.rows_simulated}</span>
                </div>
              </div>

              {/* Metrics */}
              {trainResult.metrics && (
                <div className="p-2 rounded bg-slate-50 border border-slate-200 text-[10px] text-slate-600">
                  <span className="text-slate-500 uppercase block font-bold mb-1">METRICS</span>
                  <pre className="text-blue-700 overflow-x-auto">
                    {JSON.stringify(trainResult.metrics, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
