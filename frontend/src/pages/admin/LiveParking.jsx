import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Radio, MapPin, RefreshCw, Layers, ShieldCheck, Edit3 } from 'lucide-react';
import { parkingApi } from '../../api/parkingApi';
import { useParkingSlots } from '../../hooks/useParkingSlots';
import { ParkingMap } from '../../components/ParkingMap';
import { SlotDetails } from '../../components/SlotDetails';
import { LoadingState } from '../../components/LoadingState';
import { ErrorState } from '../../components/ErrorState';
import { SlotManager } from '../../components/SlotManager';
import { EditLotModal } from '../../components/EditLotModal';

export function LiveParking() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [lots, setLots] = useState([]);
  const [selectedLotId, setSelectedLotId] = useState(() => searchParams.get('lot_id') || '');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [isLoadingLots, setIsLoadingLots] = useState(true);
  const [isEditLotOpen, setIsEditLotOpen] = useState(false);

  useEffect(() => {
    async function loadLots() {
      setIsLoadingLots(true);
      try {
        const data = await parkingApi.getLots();
        setLots(data);
        if (data.length > 0 && !selectedLotId) {
          setSelectedLotId(String(data[0].id));
        }
      } catch (err) {
        console.error('Error fetching lots:', err);
      } finally {
        setIsLoadingLots(false);
      }
    }
    loadLots();
  }, []);

  const handleSelectLot = (id) => {
    setSelectedLotId(String(id));
    setSearchParams({ lot_id: String(id) });
    setSelectedSlot(null);
  };

  const { slots, isLoading: slotsLoading, error: slotsError, wsStatus, events, refetch } = useParkingSlots(selectedLotId);
  const currentLot = lots.find((l) => String(l.id) === String(selectedLotId));

  if (isLoadingLots) {
    return <LoadingState message="Loading parking lots..." />;
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_4px_25px_rgba(0,0,0,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-widest flex items-center gap-1.5">
              <Radio className="w-4 h-4  text-blue-600" />
              Real-Time WebSocket Monitor
            </span>
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold">
              <span className={`w-1.5 h-1.5 rounded-full ${wsStatus === 'connected' ? 'bg-emerald-500 ' : 'bg-amber-500'}`} />
              <span className={wsStatus === 'connected' ? 'text-emerald-700' : 'text-amber-700'}>
                {wsStatus === 'connected' ? '● LIVE' : '○ RECONNECTING'}
              </span>
            </div>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            {currentLot?.name || 'Live Facility Grid'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Streaming bay status updates directly from backend camera events.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs text-slate-600 font-bold uppercase whitespace-nowrap">LOT:</label>
          <select
            value={selectedLotId}
            onChange={(e) => handleSelectLot(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:border-blue-500 transition"
          >
            {lots.map((lot) => (
              <option key={lot.id} value={lot.id}>
                {lot.name} ({lot.total_slots} slots)
              </option>
            ))}
          </select>
          <button
            onClick={refetch}
            className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-500 transition"
            title="Force refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsEditLotOpen(true)}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-500 text-blue-600 text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
            title="Rename IoT Station"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Rename</span>
          </button>
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={selectedSlot ? 'lg:col-span-2' : 'lg:col-span-3'}>
          {slotsLoading ? (
            <LoadingState message="Connecting to WebSocket slot feed..." />
          ) : slotsError ? (
            <ErrorState error={slotsError} onRetry={refetch} />
          ) : (
            <ParkingMap
              slots={slots}
              selectedSlot={selectedSlot}
              onSelectSlot={(s) => setSelectedSlot(s)}
              title={`${currentLot?.name} Sensor Grid`}
            />
          )}

          {/* WebSocket Event Stream */}
          {events.length > 0 && (
            <div className="mt-4 p-4 rounded-2xl glass-panel border border-slate-200 text-xs">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-2 font-bold">
                Live Sensor Rule Dispatches
              </span>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {events.map((ev, i) => (
                  <div key={i} className="text-slate-600 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                    <span>{ev}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {selectedSlot && (
          <div>
            <SlotDetails
              slot={selectedSlot}
              lot={currentLot}
              onClose={() => setSelectedSlot(null)}
            />
          </div>
        )}
      </div>

      {/* PARKING SLOT MANAGEMENT */}
      <SlotManager
        lotId={selectedLotId}
        lotName={currentLot?.name}
        onSlotsChanged={refetch}
      />

      {/* RENAME LOT / IOT MODAL */}
      <EditLotModal
        isOpen={isEditLotOpen}
        onClose={() => setIsEditLotOpen(false)}
        currentLot={currentLot}
        lots={lots}
        onLotUpdated={async () => {
          const fresh = await parkingApi.getLots();
          setLots(fresh);
          refetch();
        }}
      />
    </div>
  );
}
