import React, { useState, useEffect } from 'react';
import { 
  Edit3, 
  Check, 
  X, 
  RefreshCw, 
  Sparkles, 
  MapPin, 
  Layers, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';
import { parkingApi } from '../api/parkingApi';

const DEFAULT_RECOMMENDED_IOT_NAMES = {
  1: { name: 'Chennai Central IoT Hub', location: 'Chennai Central Railway Concourse' },
  2: { name: 'Dean Medical IoT Station', location: 'Kilpauk Medical & Dean Campus' },
  3: { name: 'Airport North Level IoT Deck', location: 'Airport North Terminal Hub' },
  4: { name: 'Velachery South IoT Mall', location: 'Velachery South City Mall' },
  5: { name: 'Guindy IJEC Smart IoT Park', location: 'Guindy Tech Park & IJEC' },
  6: { name: 'West Tambaram Smart IoT Station', location: 'West Tambaram Station & Market' },
  7: { name: 'Nungambakkam Commercial IoT Hub', location: 'Nungambakkam High Road' },
  8: { name: 'Kapaleeshwarar Temple Parking', location: 'North Mada Street, Mylapore Temple' },
  9: { name: 'Mylapore Parking Zone A', location: 'Luz Church Road, Mylapore' },
  10: { name: 'Beach Road Parking', location: 'Beach Promenade, Marina Beach' },
  11: { name: 'Marina Parking Zone A', location: 'Kamarajar Salai, Marina Beach' },
  12: { name: 'Marina Parking Zone B', location: 'South Beach Road, Marina Beach' },
  13: { name: 'T Nagar Smart Parking', location: 'Panagal Park, T Nagar' },
};

export function EditLotModal({ isOpen, onClose, currentLot, onLotUpdated, lots = [] }) {
  const [activeTab, setActiveTab] = useState('single'); // 'single' | 'batch'
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (currentLot) {
      setName(currentLot.name || '');
      setLocation(currentLot.location || '');
      setFeedback(null);
    }
  }, [currentLot, isOpen]);

  if (!isOpen) return null;

  const handleSingleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    setFeedback(null);
    try {
      const updated = await parkingApi.updateLot(currentLot.id, {
        name: name.trim(),
        location: location.trim(),
      });
      setFeedback({ type: 'success', message: `Renamed to "${name.trim()}" successfully!` });
      if (onLotUpdated) onLotUpdated(updated);
      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.detail || 'Failed to update IoT station name',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApplyCleanNames = async () => {
    setIsSubmitting(true);
    setFeedback(null);
    try {
      let count = 0;
      for (const lot of lots) {
        const rec = DEFAULT_RECOMMENDED_IOT_NAMES[lot.id];
        if (rec && rec.name !== lot.name) {
          await parkingApi.updateLot(lot.id, {
            name: rec.name,
            location: rec.location || lot.location,
          });
          count++;
        }
      }
      setFeedback({ type: 'success', message: `Successfully renamed ${count} IoT stations to clean professional names!` });
      if (onLotUpdated) onLotUpdated();
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      setFeedback({ type: 'error', message: 'Failed to batch rename IoT stations' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150 font-mono">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 text-slate-800">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center">
              <Edit3 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Rename IoT Parking Station</h3>
              <p className="text-xs text-slate-600">Update facility names displayed across Admin & Customer UI</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs: Rename Current vs Batch Rename All */}
        <div className="flex items-center gap-2 p-1 bg-slate-50 rounded-xl border border-slate-200 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('single')}
            className={`flex-1 py-1.5 rounded-lg font-bold transition ${
              activeTab === 'single'
                ? 'bg-white text-slate-900 border border-slate-200 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Rename Current Facility
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('batch')}
            className={`flex-1 py-1.5 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
              activeTab === 'batch'
                ? 'bg-white text-slate-900 border border-slate-200 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-slate-600" />
            <span>Format All IoT Names</span>
          </button>
        </div>

        {/* Feedback message */}
        {feedback && (
          <div
            className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border border-rose-200 text-rose-800'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Single Rename Tab */}
        {activeTab === 'single' && (
          <form onSubmit={handleSingleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-slate-600 mb-1 font-semibold uppercase tracking-wider">
                Facility / IoT Station Name:
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Dean Medical IoT Station, Marina Zone A"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-slate-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">
                Currently named: <strong className="text-slate-800">{currentLot?.name}</strong> (Lot #{currentLot?.id})
              </span>
            </div>

            <div>
              <label className="block text-xs text-slate-600 mb-1 font-semibold uppercase tracking-wider">
                Location / Address:
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Kilpauk Medical & Dean Campus"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-slate-500"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-sm"
              >
                {isSubmitting ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>Save IoT Name</span>
              </button>
            </div>
          </form>
        )}

        {/* Batch Format Tab */}
        {activeTab === 'batch' && (
          <div className="space-y-4 text-xs">
            <p className="text-slate-700 leading-relaxed">
              Format informal lowercase names (<code className="text-blue-700 bg-blue-50 px-1 py-0.5 rounded">dean</code>, <code className="text-blue-700 bg-blue-50 px-1 py-0.5 rounded">north level</code>, <code className="text-blue-700 bg-blue-50 px-1 py-0.5 rounded">ijec</code>, etc.) into clean smart parking titles:
            </p>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 max-h-48 overflow-y-auto space-y-2">
              {lots.map((lot) => {
                const rec = DEFAULT_RECOMMENDED_IOT_NAMES[lot.id];
                return (
                  <div key={lot.id} className="flex items-center justify-between text-xs pb-1.5 border-b border-slate-200 last:border-0">
                    <span className="text-slate-500 line-through truncate max-w-[140px]">{lot.name}</span>
                    <span className="text-slate-800 font-semibold flex items-center gap-1">
                      ➔ {rec?.name || lot.name}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyCleanNames}
                disabled={isSubmitting}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-sm"
              >
                {isSubmitting ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Apply Clean IoT Names</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
