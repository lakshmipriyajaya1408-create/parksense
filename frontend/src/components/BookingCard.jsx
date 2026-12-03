import React, { useState } from 'react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRightLeft, 
  XCircle, 
  DollarSign,
  Navigation
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { bookingApi } from '../api/bookingApi';
import { formatDateTime } from '../utils/date';
import { parseApiError } from '../utils/errors';

export function BookingCard({ booking, onUpdate }) {
  const [isArriving, setIsArriving] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [actionError, setActionError] = useState(null);

  const handleArrive = async () => {
    setIsArriving(true);
    setActionError(null);
    try {
      const updated = await bookingApi.markArrived(booking.id);
      if (onUpdate) onUpdate(updated);
    } catch (err) {
      setActionError(parseApiError(err));
    } finally {
      setIsArriving(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    setIsCancelling(true);
    setActionError(null);
    try {
      const updated = await bookingApi.cancelBooking(booking.id);
      if (onUpdate) onUpdate(updated);
    } catch (err) {
      setActionError(parseApiError(err));
    } finally {
      setIsCancelling(false);
    }
  };

  const isOverstay = booking.status === 'overstay';
  const isActive = booking.status === 'active';
  const isReassigned = booking.reassigned_from !== null && booking.reassigned_from !== undefined;

  return (
    <div className={`glass-panel rounded-2xl p-5 border transition-all ${
      isOverstay 
        ? 'border-rose-500/50 bg-rose-950/15 shadow-sm'
        : isReassigned
        ? 'border-amber-500/50 bg-amber-950/10'
        : 'border-slate-800'
    }`}>
      {/* Reassignment Warning Banner */}
      {isReassigned && (
        <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono space-y-1">
          <div className="flex items-center gap-2 font-bold text-amber-400">
            <ArrowRightLeft className="w-4 h-4 shrink-0" />
            <span>YOUR PARKING SLOT HAS CHANGED</span>
          </div>
          <p className="text-[11px] text-amber-200/90 pl-6">
            Previous slot #{booking.reassigned_from} was detected occupied by another car. 
            Backend auto-reassigned you to Slot #{booking.slot_id}.
          </p>
        </div>
      )}

      {/* Overstay Warning Banner */}
      {isOverstay && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-mono flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400 animate-bounce" />
          <span className="font-bold">⚠ Parking time exceeded! Please vacate the slot.</span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between pb-3 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-blue-400 bg-blue-950/60 px-2 py-0.5 rounded border border-blue-800/40">
              Booking #{booking.id}
            </span>
            <StatusBadge status={booking.status} size="sm" />
          </div>
          <h4 className="text-lg font-bold text-white mt-1 flex items-center gap-2">
            Slot {booking.slot_number || `#${booking.slot_id}`}
            {booking.lot_name && (
              <span className="text-xs font-mono text-blue-400 font-normal">
                • {booking.lot_name}
              </span>
            )}
          </h4>
        </div>

        <div className="text-right font-mono">
          <span className="text-[10px] text-slate-500 block">TOTAL FARE</span>
          <span className="text-base font-bold text-emerald-400">₹{booking.price?.toFixed(2)}</span>
        </div>
      </div>

      {/* Timing Details */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
          <span className="text-[10px] text-slate-500 flex items-center gap-1 mb-1">
            <Clock className="w-3 h-3 text-blue-400" />
            START TIME
          </span>
          <p className="text-slate-200 font-semibold">{formatDateTime(booking.start_time)}</p>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
          <span className="text-[10px] text-slate-500 flex items-center gap-1 mb-1">
            <Clock className="w-3 h-3 text-rose-400" />
            END TIME
          </span>
          <p className="text-slate-200 font-semibold">{formatDateTime(booking.end_time)}</p>
        </div>
      </div>

      {/* Arrival Status */}
      <div className="mt-3 p-3 rounded-xl bg-slate-900/40 border border-slate-800/60 text-xs font-mono flex items-center justify-between">
        <span className="text-slate-400">Check-in Status:</span>
        {booking.arrived_at ? (
          <span className="text-emerald-400 flex items-center gap-1.5 font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            ✓ Arrival Confirmed ({formatDateTime(booking.arrived_at)})
          </span>
        ) : (
          <span className="text-amber-400 font-medium">Pending Arrival</span>
        )}
      </div>

      {/* Action Error */}
      {actionError && (
        <div className="mt-3 p-2.5 rounded-lg bg-rose-950/30 border border-rose-500/30 text-rose-300 text-xs font-mono">
          {actionError}
        </div>
      )}

      {/* Cancelled / Completed Status Message */}
      {booking.status === 'cancelled' && (
        <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-500">
          <span className="flex items-center gap-1.5 text-slate-400">
            <XCircle className="w-3.5 h-3.5 text-slate-500" />
            Cancelled Reservation (Pass Inactive)
          </span>
          <span>No action required</span>
        </div>
      )}

      {booking.status === 'completed' && (
        <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-emerald-400/90">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Parking Session Completed
          </span>
          <span className="text-slate-500">Paid ₹{booking.price?.toFixed(2)}</span>
        </div>
      )}

      {/* Actions */}
      {isActive && (
        <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center gap-3">
          {!booking.arrived_at && (
            <button
              onClick={handleArrive}
              disabled={isArriving}
              className="flex-1 py-2 px-3 rounded-xl bg-blue-500 hover:bg-blue-400 text-slate-950 text-xs font-bold font-mono uppercase tracking-wider shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              <Navigation className="w-3.5 h-3.5" />
              {isArriving ? 'Confirming Arrival...' : "I've Arrived"}
            </button>
          )}

          <button
            onClick={handleCancel}
            disabled={isCancelling}
            className="py-2 px-4 rounded-xl bg-slate-900 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 border border-slate-800 hover:border-rose-800/50 text-xs font-mono transition disabled:opacity-50 flex items-center justify-center gap-1"
          >
            <XCircle className="w-3.5 h-3.5" />
            {isCancelling ? 'Cancelling...' : 'Cancel'}
          </button>
        </div>
      )}
    </div>
  );
}
