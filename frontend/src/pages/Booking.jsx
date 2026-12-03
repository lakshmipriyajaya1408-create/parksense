import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  DollarSign, 
  AlertCircle, 
  CheckCircle, 
  Car, 
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { parkingApi } from '../api/parkingApi';
import { bookingApi } from '../api/bookingApi';
import { DynamicPriceCard } from '../components/DynamicPriceCard';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { parseApiError } from '../utils/errors';
import { toInputDateTimeString } from '../utils/date';

export function Booking() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [lots, setLots] = useState([]);
  const [selectedLotId, setSelectedLotId] = useState(() => searchParams.get('lot_id') || '');
  const [slots, setSlots] = useState([]);
  const [selectedSlotId, setSelectedSlotId] = useState(() => searchParams.get('slot_id') || '');

  // Timestamps
  const [startTime, setStartTime] = useState(() => {
    const p = searchParams.get('start_time');
    if (p) {
      try {
        return toInputDateTimeString(new Date(p));
      } catch {
        // fallback
      }
    }
    const d = new Date();
    d.setMinutes(d.getMinutes() + 5);
    return toInputDateTimeString(d);
  });
  const [endTime, setEndTime] = useState(() => {
    const p = searchParams.get('end_time');
    if (p) {
      try {
        return toInputDateTimeString(new Date(p));
      } catch {
        // fallback
      }
    }
    const d = new Date();
    d.setHours(d.getHours() + 2);
    return toInputDateTimeString(d);
  });

  const [isLoadingLots, setIsLoadingLots] = useState(true);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clientError, setClientError] = useState(null);
  const [apiError, setApiError] = useState(null);
  const [successBooking, setSuccessBooking] = useState(null);

  // Fetch lots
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
        setApiError(parseApiError(err));
      } finally {
        setIsLoadingLots(false);
      }
    }
    loadLots();
  }, []);

  // Fetch slots whenever lot changes
  useEffect(() => {
    if (!selectedLotId) return;
    async function loadSlots() {
      setIsLoadingSlots(true);
      try {
        const data = await parkingApi.getLotSlots(selectedLotId);
        setSlots(data);
        // If current selectedSlotId is not in this lot, select first free slot if any
        const found = data.find((s) => String(s.id) === String(selectedSlotId));
        if (!found) {
          const firstFree = data.find((s) => s.status === 'free' || s.status === 'vacant');
          setSelectedSlotId(firstFree ? String(firstFree.id) : data[0] ? String(data[0].id) : '');
        }
      } catch (err) {
        setApiError(parseApiError(err));
      } finally {
        setIsLoadingSlots(false);
      }
    }
    loadSlots();
  }, [selectedLotId]);

  const currentLot = lots.find((l) => String(l.id) === String(selectedLotId));
  const currentSlot = slots.find((s) => String(s.id) === String(selectedSlotId));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setClientError(null);
    setApiError(null);

    // Client-side validation
    const start = new Date(startTime);
    const end = new Date(endTime);
    const now = new Date();

    if (end <= start) {
      setClientError('End time must be after start time.');
      return;
    }

    if (end <= now) {
      setClientError('Booking window cannot be in the past.');
      return;
    }

    const durationHours = (end - start) / (1000 * 60 * 60);
    if (durationHours > 24) {
      setClientError('Bookings are limited to a maximum of 24 hours.');
      return;
    }

    if (!selectedSlotId) {
      setClientError('Please select a parking slot.');
      return;
    }

    setIsSubmitting(true);

    try {
      const booking = await bookingApi.createBooking({
        slot_id: Number(selectedSlotId),
        start_time: start.toISOString(),
        end_time: end.toISOString(),
      });
      setSuccessBooking(booking);
      // Wait a moment then redirect to my-bookings
      setTimeout(() => {
        navigate('/my-bookings');
      }, 1500);
    } catch (err) {
      setApiError(parseApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingLots) {
    return <LoadingState message="Loading booking parameters..." />;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="glass-panel rounded-3xl p-6 md:p-8 border border-blue-500/30">
        {/* Header */}
        <div className="pb-6 border-b border-slate-800">
          <span className="text-xs font-mono text-blue-400 uppercase tracking-widest flex items-center gap-1.5">
            <Car className="w-4 h-4" /> Smart Reservation Desk
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
            Reserve Parking Slot
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Prices and availability are verified in real time by ParkSense AI.
          </p>
        </div>

        {/* Success message banner */}
        {successBooking && (
          <div className="mt-6 p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/50 text-emerald-300 font-mono text-xs flex items-center gap-3 ">
            <CheckCircle className="w-5 h-5 shrink-0 text-emerald-400" />
            <div>
              <p className="font-bold">✓ Booking Confirmed! ID: #{successBooking.id}</p>
              <p className="text-slate-400 mt-0.5">Redirecting to your digital parking pass...</p>
            </div>
          </div>
        )}

        {/* Validation or API error banners */}
        {(clientError || apiError) && (
          <div className="mt-6 p-4 rounded-2xl bg-rose-950/40 border border-rose-500/50 text-rose-300 font-mono text-xs flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" />
            <div>
              <p className="font-bold">Reservation Not Completed</p>
              <p className="text-slate-300 mt-0.5">{clientError || apiError}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Lot Selection */}
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">
                1. SELECT PARKING LOT
              </label>
              <select
                value={selectedLotId}
                onChange={(e) => setSelectedLotId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-blue-500"
              >
                {lots.map((lot) => (
                  <option key={lot.id} value={lot.id}>
                    {lot.name} ({lot.total_slots} slots) — Base ₹{lot.base_price}/hr
                  </option>
                ))}
              </select>
            </div>

            {/* Slot Selection */}
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">
                2. SELECT PARKING SLOT
              </label>
              <select
                value={selectedSlotId}
                onChange={(e) => setSelectedSlotId(e.target.value)}
                disabled={isLoadingSlots || slots.length === 0}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-blue-500 disabled:opacity-50"
              >
                {slots.map((s) => (
                  <option key={s.id} value={s.id}>
                    Slot {s.slot_number} — Status: {s.status?.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            {/* Start Time */}
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">
                3. START TIME
              </label>
              <input
                type="datetime-local"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* End Time */}
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">
                4. END TIME (MAX 24 HOURS)
              </label>
              <input
                type="datetime-local"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Dynamic AI Price Estimate */}
          {selectedSlotId && (
            <div className="pt-2">
              <DynamicPriceCard
                slotId={Number(selectedSlotId)}
                startTime={startTime}
                endTime={endTime}
                basePrice={currentLot?.base_price ?? 20}
              />
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            <span className="text-[11px] font-mono text-slate-500">
              * Backend automatically checks conflicts and locks the bay.
            </span>

            <button
              type="submit"
              disabled={isSubmitting || !!successBooking}
              className="px-8 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold text-xs uppercase tracking-wider shadow-sm transition disabled:opacity-50 flex items-center gap-2"
            >
              <span>{isSubmitting ? 'Confirming Reservation...' : 'Confirm & Book Slot'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
