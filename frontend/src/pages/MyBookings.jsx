import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  CalendarCheck, 
  Car, 
  ArrowRight, 
  Clock, 
  AlertTriangle, 
  Filter, 
  RefreshCw 
} from 'lucide-react';
import { bookingApi } from '../api/bookingApi';
import { BookingCard } from '../components/BookingCard';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { parseApiError } from '../utils/errors';

export function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('all'); // all | active | completed | overstay | cancelled
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchBookings = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await bookingApi.getMyBookings();
      setBookings(data);
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleBookingUpdate = (updated) => {
    setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
  };

  const filteredBookings = bookings.filter((b) => {
    if (filter === 'all') return true;
    return b.status === filter;
  });

  const countByStatus = bookings.reduce(
    (acc, b) => {
      acc[b.status] = (acc[b.status] || 0) + 1;
      return acc;
    },
    { active: 0, completed: 0, overstay: 0, cancelled: 0 }
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono text-blue-400 uppercase tracking-widest flex items-center gap-1.5">
            <CalendarCheck className="w-4 h-4" /> Driver Reservation History
          </span>
          <h1 className="text-2xl font-bold text-white mt-1">My Parking Passes</h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Manage check-in, track slot reassignments, and view digital parking receipts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchBookings}
            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition"
            title="Refresh bookings"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <Link
            to="/parking"
            className="px-4 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-slate-950 font-bold text-xs uppercase tracking-wider font-mono transition flex items-center gap-1.5"
          >
            <Car className="w-3.5 h-3.5" />
            <span>Book New Slot</span>
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-mono">
        {[
          { id: 'all', label: `All (${bookings.length})` },
          { id: 'active', label: `Active (${countByStatus.active || 0})` },
          { id: 'overstay', label: `Overstay (${countByStatus.overstay || 0})` },
          { id: 'completed', label: `Completed (${countByStatus.completed || 0})` },
          { id: 'cancelled', label: `Cancelled (${countByStatus.cancelled || 0})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-xl whitespace-nowrap transition border ${
              filter === tab.id
                ? 'bg-blue-500/15 text-blue-300 border-blue-500/40 font-bold shadow-sm'
                : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {isLoading ? (
        <LoadingState message="Fetching your bookings..." />
      ) : error ? (
        <ErrorState error={error} onRetry={fetchBookings} />
      ) : filteredBookings.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center border border-slate-800 text-slate-400">
          <CalendarCheck className="w-10 h-10 mx-auto mb-3 text-slate-600" />
          <h3 className="text-base font-bold text-slate-200">No Reservations Found</h3>
          <p className="text-xs font-mono text-slate-500 mt-1">
            {filter === 'all'
              ? 'You have not made any parking reservations yet.'
              : `No reservations with status "${filter}".`}
          </p>
          <Link
            to="/parking"
            className="inline-flex items-center gap-2 mt-5 px-5 py-2.5 rounded-xl bg-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider font-mono shadow-sm"
          >
            <span>Explore Parking Map</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBookings.map((b) => (
            <BookingCard key={b.id} booking={b} onUpdate={handleBookingUpdate} />
          ))}
        </div>
      )}
    </div>
  );
}
