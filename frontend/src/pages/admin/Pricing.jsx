import React, { useState, useEffect } from 'react';
import { DollarSign, TrendingUp, Clock, AlertCircle, Info, Sparkles } from 'lucide-react';
import { parkingApi } from '../../api/parkingApi';
import { DynamicPriceCard } from '../../components/DynamicPriceCard';
import { toInputDateTimeString } from '../../utils/date';

export function Pricing() {
  const [lots, setLots] = useState([]);
  const [selectedLotId, setSelectedLotId] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedSlotId, setSelectedSlotId] = useState('');

  const [startTime, setStartTime] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + 10);
    return toInputDateTimeString(d);
  });
  const [endTime, setEndTime] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 3);
    return toInputDateTimeString(d);
  });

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

  useEffect(() => {
    if (!selectedLotId) return;
    async function loadSlots() {
      try {
        const data = await parkingApi.getLotSlots(selectedLotId);
        setSlots(data);
        if (data.length > 0) setSelectedSlotId(String(data[0].id));
      } catch (err) {
        console.error('Error fetching slots:', err);
      }
    }
    loadSlots();
  }, [selectedLotId]);

  const currentLot = lots.find((l) => String(l.id) === String(selectedLotId));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 border border-slate-200">
        <span className="text-xs font-mono font-semibold text-blue-800 uppercase tracking-widest flex items-center gap-1.5">
          <DollarSign className="w-4 h-4" /> Congestion & Demand Pricing Engine
        </span>
        <h1 className="text-2xl font-bold text-slate-900 mt-1">Dynamic Pricing Inspector</h1>
        <p className="text-xs text-slate-600 font-mono mt-0.5">
          Simulate how backend pricing rules dynamically scale hourly multipliers based on predicted lot occupancy.
        </p>
      </div>

      {/* Simulator Form */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4 font-mono text-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] text-slate-600 mb-1">PARKING LOT</label>
            <select
              value={selectedLotId}
              onChange={(e) => setSelectedLotId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            >
              {lots.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} (Base ₹{l.base_price}/hr)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-600 mb-1">PARKING SLOT</label>
            <select
              value={selectedSlotId}
              onChange={(e) => setSelectedSlotId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            >
              {slots.map((s) => (
                <option key={s.id} value={s.id}>
                  Slot {s.slot_number} ({s.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-600 mb-1">SIMULATION START</label>
            <input
              type="datetime-local"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-600 mb-1">SIMULATION END</label>
            <input
              type="datetime-local"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        {selectedSlotId && (
          <div className="pt-4">
            <DynamicPriceCard
              slotId={Number(selectedSlotId)}
              startTime={startTime}
              endTime={endTime}
              basePrice={currentLot?.base_price ?? 20}
            />
          </div>
        )}
      </div>
    </div>
  );
}
